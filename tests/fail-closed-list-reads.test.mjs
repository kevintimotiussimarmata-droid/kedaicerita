import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const worker = fs.readFileSync("worker.js", "utf8");
function extract(startMarker, endMarker) {
  const start = worker.indexOf(startMarker);
  assert.notEqual(start, -1, "Missing " + startMarker);
  const end = worker.indexOf(endMarker, start);
  assert.notEqual(end, -1, "Missing " + endMarker);
  return worker.slice(start, end);
}

const clinicalListSource = extract(
  "async function handleListClinicalAssessments(request, url, env) {",
  "\nasync function handleSaveClinicalAssessmentReview"
);
const clientsListSource = extract(
  "async function handleListSubmittedClients(request, env, ctx) {",
  "\nasync function handleDeleteClient"
);

function harness(records, listKeys) {
  const values = new Map(Object.entries(records));
  const env = {
    ASESMEN_KV: {
      get: async key => values.has(key) ? values.get(key) : null,
      list: async ({ prefix }) => ({
        keys: listKeys.filter(key => key.startsWith(prefix)).map(name => ({ name })),
        list_complete: true
      })
    }
  };
  const sandbox = {
    authenticateCounselor: async () => ({ user: "synthetic-counselor" }),
    validClientId: value => /^[A-Za-z0-9_-]{1,100}$/.test(String(value || "")),
    QUESTIONNAIRE_SESSION_KEYS: ["sesi1","sesi2","sesi3","sesi4"],
    jsonResponse: (body, status = 200) => ({ body, status }),
    defaultClientRecord: clientId => ({ clientId, submissions: {}, completedSessions: [] }),
    validateSessionSubmission: () => ({ ok: true }),
    callClientAccessLock: async (_name,_env,operation) => {
      if(operation && operation.type==="client_registry_list") {
        const ids=listKeys.map(key=>{
          if(key.startsWith("client:"))return key.slice("client:".length);
          if(key.startsWith("journal30:"))return key.slice("journal30:".length);
          if(key.startsWith("submission:"))return key.slice("submission:".length).split(":")[0];
          return "";
        }).filter(id=>/^[A-Za-z0-9_-]{1,100}$/.test(id));
        return {ok:true,clientIds:Array.from(new Set(ids))};
      }
      return {ok:true};
    }
  };
  vm.runInNewContext(
    clinicalListSource + "\n" + clientsListSource +
    "\nglobalThis.__clinicalList = handleListClinicalAssessments;" +
    "\nglobalThis.__clientsList = handleListSubmittedClients;",
    sandbox
  );
  env.CLIENT_ACCESS_LOCKS = {};
  return { sandbox, env };
}

test("clinical assessment list fails closed on malformed stored JSON", async () => {
  const { sandbox, env } = harness(
    { "clinical-assessment:SYNTHETIC-CLIENT:one": "{broken-json" },
    ["clinical-assessment:SYNTHETIC-CLIENT:one"]
  );
  const result = await sandbox.__clinicalList(
    { headers: new Headers() },
    new URL("https://example.test/?clientId=SYNTHETIC-CLIENT"),
    env
  );
  assert.equal(result.status, 503);
  assert.equal(result.body.ok, false);
});

test("clinical assessment list fails closed when a listed record disappears", async () => {
  const { sandbox, env } = harness({}, ["clinical-assessment:SYNTHETIC-CLIENT:one"]);
  const result = await sandbox.__clinicalList(
    { headers: new Headers() },
    new URL("https://example.test/?clientId=SYNTHETIC-CLIENT"),
    env
  );
  assert.equal(result.status, 503);
  assert.equal(result.body.ok, false);
});

test("client list keeps a malformed client visible and marks its record for repair", async () => {
  const { sandbox, env } = harness(
    {
      "system:migration:legacy-submissions-v1": "done",
      "client:SYNTHETIC-CLIENT": "{broken-json"
    },
    ["client:SYNTHETIC-CLIENT"]
  );
  const result = await sandbox.__clientsList({ headers: new Headers() }, env);
  assert.equal(result.status, 200);
  assert.equal(result.body.ok, true);
  assert.equal(result.body.clients.length, 1);
  assert.equal(result.body.clients[0].clientId, "SYNTHETIC-CLIENT");
  assert.equal(result.body.clients[0].recordStatus, "unreadable");
  assert.equal(env.ASESMEN_KV.get && await env.ASESMEN_KV.get("client:SYNTHETIC-CLIENT"), "{broken-json");
});

test("client list keeps a recently-created key visible during KV propagation", async () => {
  const { sandbox, env } = harness(
    { "system:migration:legacy-submissions-v1": "done" },
    ["client:SYNTHETIC-CLIENT"]
  );
  const result = await sandbox.__clientsList({ headers: new Headers() }, env);
  assert.equal(result.status, 200);
  assert.equal(result.body.ok, true);
  assert.equal(result.body.clients.length, 1);
  assert.equal(result.body.clients[0].clientId, "SYNTHETIC-CLIENT");
  assert.equal(result.body.clients[0].recordStatus, "pending");
});

test("client list retains healthy clients when another client's record is malformed", async () => {
  const { sandbox, env } = harness(
    {
      "system:migration:legacy-submissions-v1": "done",
      "client:HEALTHY-CLIENT": JSON.stringify({ clientId:"HEALTHY-CLIENT", submissions:{}, completedSessions:[] }),
      "client:BROKEN-CLIENT": "{broken-json"
    },
    ["client:HEALTHY-CLIENT", "client:BROKEN-CLIENT"]
  );
  const result = await sandbox.__clientsList({ headers: new Headers() }, env);
  assert.equal(result.status, 200);
  assert.deepEqual(Array.from(result.body.clients, item => item.clientId).sort(), ["BROKEN-CLIENT", "HEALTHY-CLIENT"]);
  assert.equal(result.body.clients.find(item => item.clientId === "BROKEN-CLIENT").recordStatus, "unreadable");
  assert.equal(result.body.clients.find(item => item.clientId === "HEALTHY-CLIENT").recordStatus, "ok");
});

test("client registry returns newly registered IDs even when KV list propagation is delayed", async () => {
  const { sandbox, env } = harness(
    {"system:migration:legacy-submissions-v1":"done"},
    []
  );
  env.CLIENT_ACCESS_LOCKS = {};
  sandbox.callClientAccessLock = async (name, _env, operation) => {
    assert.equal(name,"system:client-registry");
    if (operation.type === "client_registry_list") return {ok:true,clientIds:["CLI-NEWLY-CREATED"]};
    if (operation.type === "client_registry_sync") return {ok:true};
    return {ok:false,reason:"unknown_operation"};
  };
  const result = await sandbox.__clientsList({headers:new Headers()},env);
  assert.equal(result.status,200);
  assert.equal(result.body.ok,true);
  assert.equal(result.body.clients.length,1);
  assert.equal(result.body.clients[0].clientId,"CLI-NEWLY-CREATED");
  assert.equal(result.body.clients[0].recordStatus,"pending");
});

test("journal-only legacy clients are discovered and included in the counselor registry", async () => {
  const { sandbox, env } = harness(
    {
      "system:migration:legacy-submissions-v1": "done",
      "journal30:LEGACY-JOURNAL-CLIENT": JSON.stringify({
        client_name: "Klien Jurnal Lama",
        entries: { "1": { day_number: 1, reflection: "synthetic" } }
      })
    },
    ["journal30:LEGACY-JOURNAL-CLIENT"]
  );
  const result = await sandbox.__clientsList({ headers: new Headers() }, env);
  assert.equal(result.status, 200);
  assert.equal(result.body.ok, true);
  assert.equal(result.body.clients.length, 1);
  assert.equal(result.body.clients[0].clientId, "LEGACY-JOURNAL-CLIENT");
  assert.equal(result.body.clients[0].clientName, "Klien Jurnal Lama");
  assert.equal(result.body.clients[0].journalEntries, 1);
});

test("client registry continues serving registered clients when KV key enumeration is unavailable", async () => {
  const { sandbox, env } = harness(
    {"system:migration:legacy-submissions-v1":"done"},
    []
  );
  env.ASESMEN_KV.list = async () => { throw new Error("synthetic KV list outage"); };
  sandbox.callClientAccessLock = async (_name, _env, operation) =>
    operation.type === "client_registry_list"
      ? {ok:true,clientIds:["CLI-REGISTRY-ONLY"]}
      : {ok:true};
  const result = await sandbox.__clientsList({headers:new Headers()},env);
  assert.equal(result.status,200);
  assert.equal(result.body.ok,true);
  assert.equal(result.body.clients.length,1);
  assert.equal(result.body.clients[0].clientId,"CLI-REGISTRY-ONLY");
  assert.equal(result.body.recoveryPending,true);
});
