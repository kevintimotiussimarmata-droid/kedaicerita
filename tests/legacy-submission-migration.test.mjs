import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const worker=fs.readFileSync("worker.js","utf8");
const start=worker.indexOf("async function handleGetClientSession(");
const end=worker.indexOf("\nfunction validateSessionSubmission(",start);
assert.ok(start>=0&&end>start,"client session handler must exist");
const handler=worker.slice(start,end);

test("legacy submission backfill is scoped and checkpointed once per client",()=>{
  assert.match(handler,/legacySubmissionMigrationKey="system:migration:legacy-submissions-v1:"\+clientId/);
  assert.match(handler,/client_record_submission_backfill/);
  assert.match(handler,/allowIncomplete:true/);
  assert.match(handler,/createIfMissing:legacyRecordCreationAllowed/);
  assert.match(worker,/client:record-created/);
  assert.match(handler,/await env\.ASESMEN_KV\.put\(legacySubmissionMigrationKey/);
  assert.doesNotMatch(handler,/ASESMEN_KV\.put\(["']client:/);
});

test("failed source reads or Durable Object writes cannot mark a client migration complete",()=>{
  const writeFailure=handler.indexOf('if(!saved||saved.ok!==true)throw new Error("LEGACY_SUBMISSION_BACKFILL_FAILED")');
  const checkpoint=handler.indexOf("await env.ASESMEN_KV.put(legacySubmissionMigrationKey");
  assert.ok(writeFailure>=0&&checkpoint>writeFailure);
  assert.match(handler,/catch \(_\) \{\s*return jsonResponse\(\{ok:false,message:"Riwayat jawaban lama belum dapat dimuat lengkap/);
  assert.match(handler,/LEGACY_SUBMISSION_CURSOR_INVALID/);
});

test("malformed legacy JSON is skipped without deleting or rewriting the source key",()=>{
  assert.match(handler,/try \{ legacy=JSON\.parse\(legacyRaw\); \} catch \(_\) \{ continue; \}/);
  assert.doesNotMatch(handler,/ASESMEN_KV\.delete\(item\.name\)/);
});

test("partial legacy answers remain eligible for backfill but are not falsely marked complete",()=>{
  assert.match(handler,/validateSessionSubmission\(sessionKey,submission,false\)/);
  assert.match(handler,/allowIncomplete:true/);
  assert.match(worker,/completed:false/);
});
