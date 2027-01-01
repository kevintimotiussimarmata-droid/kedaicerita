import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const worker=fs.readFileSync(new URL("../worker.js",import.meta.url),"utf8");
const portal=fs.readFileSync(new URL("../client-portal.js",import.meta.url),"utf8");
const page=fs.readFileSync(new URL("../client-portal.html",import.meta.url),"utf8");
const counselor=fs.readFileSync(new URL("../client-records-v20261210.js",import.meta.url),"utf8");
const serviceWorker=fs.readFileSync(new URL("../sw-v11.js",import.meta.url),"utf8");

test("secure messages require a valid client ID and counselor or claimed client authorization",()=>{
 const start=worker.indexOf("async function handleClientMessages");
 const end=worker.indexOf("async function handleClientPortalSnapshot",start);
 assert.ok(start>=0&&end>start);
 const handler=worker.slice(start,end);
 assert.match(handler,/validClientId\(clientId\)/);
 assert.match(handler,/authorizeClientRequest\(request,clientId,env\)/);
 assert.match(handler,/Akses pesan tidak valid/);
 assert.match(worker,/url\.pathname === "\/api\/client-messages"/);
});

test("secure message input is bounded and sender identity is assigned by the server",()=>{
 const start=worker.indexOf("async function handleClientMessages");
 const end=worker.indexOf("async function handleClientPortalSnapshot",start);
 const handler=worker.slice(start,end);
 assert.match(handler,/text\.length>2000/);
 assert.match(handler,/senderRole:role/);
 assert.match(handler,/senderName=String\(actor\?\.name/);
 assert.doesNotMatch(handler,/parsed\.body\?\.senderRole|parsed\.body\?\.senderName/);
});

test("Durable Object serializes message writes, limits history, and rate-limits each sender",()=>{
 const start=worker.indexOf('if (body.type === "client_message_mutate")');
 const end=worker.indexOf('if (body.type === "clinical_client_photo_update")',start);
 assert.ok(start>=0&&end>start);
 const handler=worker.slice(start,end);
 assert.match(handler,/blockConcurrencyWhile/);
 assert.match(handler,/client-messages:/);
 assert.match(handler,/messages\.length>200/);
 assert.match(handler,/recent\.length>=8/);
 assert.match(handler,/client:deleted/);
 assert.match(worker,/"client-messages:" \+ clientId/);
});

test("client portal securely sends and receives messages without overwriting authentication headers",()=>{
 assert.match(portal,/Object\.assign\(\{"X-Client-Share-Token":token,"X-Client-Device-ID":deviceId,"Accept":"application\/json"\},opts\.headers\|\|\{\}\)/);
 assert.match(portal,/\/api\/client-messages\?clientId=/);
 assert.match(page,/maxlength="2000"/);
 assert.match(page,/id="message-list"/);
 assert.match(page,/id="message-form"/);
 assert.match(page,/no-referrer/);
});

test("counselor workspace includes a client-scoped secure messaging panel",()=>{
 assert.match(counselor,/\/api\/client-messages\?clientId=/);
 assert.match(counselor,/Pesan Aman/);
 assert.match(counselor,/messageInput\.value\.trim\(\)/);
 assert.match(counselor,/selected\.clientId!==r\.clientId/);
});

test("service worker refreshes portal messaging assets and message content is rendered as text",()=>{
 assert.match(serviceWorker,/client-portal\.html\?v=20261231-portal-perangkat-v4/);
 assert.match(serviceWorker,/client-portal\.js\?v=20261231-portal-perangkat-v4/);
 assert.match(portal,/body\.textContent=String\(item\.text\|\|""\)/);
});
