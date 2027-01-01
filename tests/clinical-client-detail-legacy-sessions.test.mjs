import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const worker = fs.readFileSync("worker.js", "utf8");
const start = worker.indexOf("async function handleClinicalClientDetail(");
const end = worker.indexOf("\nasync function handleClinicalClientPhoto(", start);
assert.ok(start >= 0 && end > start, "clinical client detail handler must exist");
const handler = worker.slice(start, end);

function harness(sessionsRaw) {
  const values = new Map([
    ["client:CLI-LEGACY", JSON.stringify({
      clientId: "CLI-LEGACY",
      clientName: "Synthetic Legacy Client",
      submissions: { sesi1: { completed: true, answers: { Q1: 1 } } },
      consentLog: {}
    })],
    ["clinical-profile:CLI-LEGACY", JSON.stringify({ identity: { fullName: "Synthetic Legacy Client" } })],
    ["clinical-sessions:CLI-LEGACY", sessionsRaw]
  ]);
  const sandbox = {
    Date, JSON, Object, Array, String, Number, Math, Response,
    QUESTIONNAIRE_SESSION_KEYS: ["sesi1", "sesi2"],
    verifyClinicalUnlock: async () => ({ ok: true }),
    validClientId: value => typeof value === "string" && /^[A-Z0-9-]+$/.test(value),
    jsonResponse: (body, status = 200) => new Response(JSON.stringify(body), {
      status, headers: { "Content-Type": "application/json" }
    })
  };
  vm.runInNewContext(handler + "\nglobalThis.invoke = handleClinicalClientDetail;", sandbox);
  const env = { ASESMEN_KV: { async get(key) { return values.has(key) ? values.get(key) : null; } } };
  return async () => {
    const response = await sandbox.invoke(new Request("https://example.test/api/clients/CLI-LEGACY"), env, "CLI-LEGACY");
    return { status: response.status, body: await response.json() };
  };
}

test("legacy non-array session snapshots do not prevent a client record from opening", async () => {
  for (const legacyValue of ["{}", "null", '"legacy-session-string"']) {
    const result = await harness(legacyValue)();
    assert.equal(result.status, 200, JSON.stringify(result.body));
    assert.equal(result.body.ok, true);
    assert.deepEqual(result.body.record.sessions, []);
    assert.equal(result.body.record.clientId, "CLI-LEGACY");
  }
});

test("valid clinical session arrays are preserved when opening a client record", async () => {
  const result = await harness(JSON.stringify([{ sessionNumber: 3, label: "Sesi 3" }]))();
  assert.equal(result.status, 200, JSON.stringify(result.body));
  assert.deepEqual(result.body.record.sessions, [{ sessionNumber: 3, label: "Sesi 3" }]);
  assert.equal(result.body.record.currentSession, 3);
});

test("malformed session JSON remains an explicit invalid-data response", async () => {
  const result = await harness("{invalid-json")();
  assert.equal(result.status, 500);
  assert.equal(result.body.code, "CLINICAL_CLIENT_DATA_INVALID");
});
