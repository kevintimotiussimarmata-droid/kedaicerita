import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const worker = fs.readFileSync(new URL("../worker.js", import.meta.url), "utf8");
const nativeActivity = fs.readFileSync(
  new URL("../android/app/src/main/java/id/my/asesmenklinis/NativeClientWorkspaceActivity.java", import.meta.url),
  "utf8"
);

test("client secure-message POST queues a counselor notification after the message is saved", () => {
  const route = worker.indexOf('if (url.pathname === "/api/client-messages"');
  const handlerStart = worker.indexOf("async function handleClientMessages");
  const handlerEnd = worker.indexOf("async function handleClientPortalSnapshot", handlerStart);
  assert.ok(route >= 0 && handlerStart >= 0 && handlerEnd > handlerStart);
  assert.match(worker.slice(route, route + 220), /handleClientMessages\(request,url,env,ctx\)/);
  const handler = worker.slice(handlerStart, handlerEnd);
  assert.match(handler, /client_message_mutate/);
  assert.match(handler, /ctx\.waitUntil\(notificationTask\)/);
  assert.match(handler, /eventType:"secure_client_message"/);
  assert.match(handler, /title:"Pesan aman baru dari klien"/);
  assert.match(handler, /membaca isi pesan/);
});

test("secure-message notification metadata does not include the private message body", () => {
  const start = worker.indexOf('if(role==="client"&&ctx&&typeof ctx.waitUntil==="function")');
  const end = worker.indexOf("ctx.waitUntil(notificationTask)", start);
  assert.ok(start >= 0 && end > start);
  const notification = worker.slice(start, end);
  assert.match(notification, /clientName/);
  assert.doesNotMatch(notification, /result\.message\.text|message\.text|parsed\.body\.text/);
});

test("native messaging UI shows success only after the server confirms the exact saved text", () => {
  assert.match(nativeActivity, /JSONObject confirmed = response\.optJSONObject\("message"\)/);
  assert.match(nativeActivity, /value\.equals\(confirmed\.optString\("text", ""\)\)/);
  assert.match(nativeActivity, /Pesan berhasil dikirim dan tersimpan/);
});
