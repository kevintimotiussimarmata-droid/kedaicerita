import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const worker = fs.readFileSync(new URL("../worker.js", import.meta.url), "utf8");
const journalClient = fs.readFileSync(new URL("../client-journaling-v20261210.js", import.meta.url), "utf8");
const nativeClient = fs.readFileSync(new URL("../android/app/src/main/java/id/my/asesmenklinis/NativeClientWorkspaceActivity.java", import.meta.url), "utf8");

test("generated counselor journal reply IDs can be marked read through the client API", () => {
  const routeStart = worker.indexOf("async function handleJournalClientMessages");
  const routeEnd = worker.indexOf("async function handleJournalNotificationSettings", routeStart);
  assert.ok(routeStart >= 0 && routeEnd > routeStart);
  const route = worker.slice(routeStart, routeEnd);
  assert.match(route, /jr-\[a-f0-9\]\{32\}/);
  assert.match(route, /action:"mark_read"/);

  const mutationStart = worker.indexOf('if (body.type === "journal_messages_mutation")');
  const mutationEnd = worker.indexOf('if (body.type === "client_record_registration_create")', mutationStart);
  assert.ok(mutationStart >= 0 && mutationEnd > mutationStart);
  const mutation = worker.slice(mutationStart, mutationEnd);
  assert.match(mutation, /jr-\[a-f0-9\]\{32\}/);

  assert.match(journalClient, /async function openJournalMessage\(id\)/);
  assert.match(journalClient, /body:JSON\.stringify\(\{ids:\[id\]\}\)/);
  assert.match(nativeClient, /api\("\/api\/journal\/messages\?clientId=" \+ clientId, "POST"/);
});

test("client message read IDs are bounded and deduplicated before the Durable Object write", () => {
  assert.match(worker, /\[\.\.\.new Set\(parsed\.body\.ids\.filter/);
  assert.match(worker, /slice\(0,100\)/);
  assert.match(worker, /messages\.map\(item=>\{/);
});
