import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const worker=fs.readFileSync(new URL("../worker.js",import.meta.url),"utf8");
const page=fs.readFileSync(new URL("../client-portal.html",import.meta.url),"utf8");
const client=fs.readFileSync(new URL("../client-portal.js",import.meta.url),"utf8");
const clientRecords=fs.readFileSync(new URL("../client-records-v20261210.js",import.meta.url),"utf8");
test("client portal snapshot requires a claimed client share token and device",()=>{
 const start=worker.indexOf("async function handleClientPortalSnapshot");
 const end=worker.indexOf("async function handleClinicalClientProfileUpdate",start);
 assert.ok(start>=0&&end>start);
 const handler=worker.slice(start,end);
 assert.match(handler,/authorizeClientRequest\(request,clientId,env,true\)/);
 assert.match(handler,/accessRole !== "client"/);
 assert.match(handler,/Cache-Control|jsonResponse/);
});
test("client portal response excludes private clinical notes and unreleased results",()=>{
 const start=worker.indexOf("async function handleClientPortalSnapshot");
 const end=worker.indexOf("async function handleClinicalClientProfileUpdate",start);
 const handler=worker.slice(start,end);
 assert.match(handler,/displayName/);
 assert.match(handler,/allowedQuestionnaires/);
 assert.match(handler,/completedSessions/);
 assert.doesNotMatch(handler,/clinical-sessions:|adult-clinical-record:|private_examiner_observation|aiAssessments|sessionNotes/);
});
test("client portal uses a no-referrer token link and presents no counselor-only workspace",()=>{
 assert.match(page,/<meta name="referrer" content="no-referrer">/);
 assert.match(page,/client-portal\.js/);
 assert.match(client,/X-Client-Share-Token/);
 assert.match(client,/X-Client-Device-ID/);
 assert.match(client,/\/api\/client-portal/);
 assert.doesNotMatch(client,/clinical-notes|catatan privat|aiAssessments/);
});

test("client portal keeps one stable device identity and never claims with an unpersisted id",()=>{
 assert.match(client,/const deviceKey="asesmen_device_"\+clientId/);
 assert.match(client,/readStored\(localStorage\)/);
 assert.match(client,/readStored\(sessionStorage\)/);
 assert.match(client,/try\{localStorage\.setItem\(deviceKey,value\);stored=true;\}catch\(_\)\{\}/);
 assert.match(client,/try\{sessionStorage\.setItem\(deviceKey,value\);stored=true;\}catch\(_\)\{\}/);
 assert.match(client,/return stored\?value:""/);
 assert.match(client,/if\(!deviceId\)\{/);
 assert.doesNotMatch(client,/localStorage\.setItem\(deviceKey,value\);try/);
});

test("client portal authorizes before claiming and recovers from a device-bound link",()=>{
 const loadStart=client.indexOf("async function load()");
 const loadEnd=client.indexOf('$("reload")',loadStart);
 assert.ok(loadStart>=0&&loadEnd>loadStart);
 const load=client.slice(loadStart,loadEnd);
 assert.ok(load.indexOf("/api/client-portal")<load.indexOf("/api/client-access/claim"),"authorize must be attempted before a new claim");
 assert.match(load,/if\(error\.status!==401\)throw error/);
 assert.match(load,/error\.status===409/);
 assert.match(load,/error\.status===401/);
 assert.match(client,/function recoveryLinkTarget\(raw\)/);
 assert.match(client,/return "\/client-portal\.html\?client="/);
 assert.match(client,/location\.replace\(recoveryLinkTarget\(/);
 assert.match(page,/id="portal-recovery"/);
 assert.match(page,/id="portal-recovery-link"/);
 assert.match(page,/id="portal-recovery-connect"/);
 assert.match(client,/Reset akses perangkat/);
});

test("counselor portal card can reset the client device and reissue the link in place",()=>{
 const start=clientRecords.indexOf('const portalBox=el("div",{class:"cw-report-note","aria-label":"Tautan Portal Klien"});');
 assert.ok(start>=0);
 const section=clientRecords.slice(start,clientRecords.indexOf('const loading=el("p"',start));
 assert.match(section,/Reset akses perangkat/);
 assert.match(section,/action:"reissue"/);
 assert.match(section,/window\.confirm\("Reset akses perangkat klien /);
 assert.match(section,/Akses perangkat direset\./);
 assert.match(section,/issuePortalLink/);
});

test("counselor workspace can issue and copy a client portal link",()=>{
 const start=clientRecords.indexOf('const portalBox=el("div",{class:"cw-report-note","aria-label":"Tautan Portal Klien"});');
 assert.ok(start>=0);
 const section=clientRecords.slice(start,clientRecords.indexOf('const loading=el("p"',start));
 assert.match(section,/request\("\/api\/client-share"/);
 assert.match(section,/client-portal\.html/);
 assert.match(section,/navigator\.clipboard\.writeText/);
 assert.match(section,/daysValid:7/);
});

test("native client profile onboarding is bound to the active share token and claimed device",()=>{
 const start=worker.indexOf("async function handleClientSelfProfile");
 const end=worker.indexOf("async function handleClinicalClientProfileUpdate",start);
 assert.ok(start>=0&&end>start);
 const handler=worker.slice(start,end);
 assert.match(handler,/authorizeClientRequest\(request,clientId,env,true\)/);
 assert.match(handler,/type:"client_portal_profile_update"/);
 assert.match(handler,/tokenHash:await sha256Hex\(token\)/);
 assert.match(handler,/deviceHash:await sha256Hex\(device\)/);
 assert.match(handler,/Nama berbeda dari identitas klien yang sudah dikunci/);
 assert.match(handler,/birthDate/);
 assert.match(handler,/gender/);
 assert.match(handler,/address/);
 assert.doesNotMatch(handler,/kv\.put\([^\n]*token|shareToken/);
});
test("native profile mutation keeps the deletion fence and checks the existing one-device claim",()=>{
 const start=worker.indexOf('if (body.type === "client_portal_profile_update")');
 const end=worker.indexOf('if (body.type === "clinical_client_profile_update")',start);
 assert.ok(start>=0&&end>start);
 const mutation=worker.slice(start,end);
 assert.match(mutation,/storage\.get\("client:deleted"\)/);
 assert.match(mutation,/active\.tokenHash!==tokenHash/);
 assert.match(mutation,/claim\.deviceHash!==deviceHash/);
 assert.match(mutation,/normalizeClientIdentityName/);
 assert.match(mutation,/kv\.put\(profileKey,JSON\.stringify\(profile\)\)/);
 assert.match(mutation,/kv\.put\(clientKey,JSON\.stringify\(clientRecord\)\)/);
});
