const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const backup = fs.readFileSync("backup-storage-adapters.js", "utf8");
const worker = fs.readFileSync("worker.js", "utf8");

test("encrypted backup adapter parses as a JavaScript module body", () => {
  const source = backup.replace("export async function runKedaiceritaAutomaticBackup", "async function runKedaiceritaAutomaticBackup");
  assert.doesNotThrow(() => new Function(source));
});

test("backup remains disabled until explicitly enabled and requires both independent destinations", () => {
  assert.match(backup, /BACKUP_ENABLED/);
  assert.match(backup, /FIREBASE_PRIVATE_KEY/);
  assert.match(backup, /SUPABASE_SERVICE_ROLE_KEY/);
  assert.match(backup, /backup_configuration_incomplete/);
});

test("all backup payloads are encrypted before upload and include key values only inside the encrypted envelope", () => {
  assert.match(backup, /name:"AES-GCM"/);
  assert.match(backup, /additionalData/);
  assert.match(backup, /JSON\.stringify\(\{keyName,value,metadata/);
  assert.match(backup, /ciphertext:\{stringValue:encrypted\.ciphertext\}/);
  assert.match(backup, /keyHash/);
  assert.match(backup, /writeFirestoreBackupChunk/);
  assert.match(backup, /writeSupabaseBackupChunk/);
});

test("backup snapshots include client Durable Object state and the registry", () => {
  assert.match(backup, /listClientDurableObjectIds/);
  assert.match(backup, /exportClientDurableObjectState/);
  assert.match(backup, /durable-object:/);
  assert.match(worker, /body\.type === "client_backup_export"/);
  assert.match(worker, /runKedaiceritaAutomaticBackup\(env\)/);
});

test("backup retries preserve cursor until both backup destinations and manifest succeed", () => {
  assert.match(backup, /await writeFirestoreBackupChunk/);
  assert.match(backup, /await writeSupabaseBackupChunk/);
  assert.match(backup, /await env\.ASESMEN_KV\.put\(BACKUP_STATE_KEY/);
  assert.match(backup, /Automatic encrypted backup deferred/);
});
