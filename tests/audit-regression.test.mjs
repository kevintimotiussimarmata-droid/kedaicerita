import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (path) => fs.readFileSync(path, "utf8");

function functionSource(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  assert.notEqual(start, -1, `missing ${startMarker}`);
  const end = source.indexOf(endMarker, start);
  assert.notEqual(end, -1, `missing ${endMarker}`);
  return source.slice(start, end);
}

test("clinical AI orchestration declares the provider outcome instead of assigning globals", () => {
  const worker = read("worker.js");
  const body = functionSource(worker, "async function callClinicalAiModel(", "\nasync function claimAiGenerationSlot(");
  assert.match(body, /const providerOutcome = attempts;/);
  assert.match(body, /const selectedProvider = attempts\.provider \|\| "";/);
  // A bare assignment in a module throws ReferenceError at runtime and aborts the AI draft.
  assert.doesNotMatch(body, /^\s*providerOutcome = attempts;$/m);
  assert.doesNotMatch(body, /^\s*selectedProvider = attempts\.provider/m);
});

test("journal 30-day summary uses the regulation average it actually computes", () => {
  for (const path of ["app.js", "app-v20261210.js"]) {
    const app = read(path);
    assert.match(app, /const avgRegulation = average\(entries, "emotion_regulation_ease_scale"\);/);
    assert.match(app, /fmt\(avgRegulation\)/);
    assert.doesNotMatch(app, /fmt\(avgReg\)/);
  }
});

test("the counselor app and its versioned copy stay identical", () => {
  assert.equal(read("app.js"), read("app-v20261210.js"));
  assert.equal(read("integrated-assessment-report.js"), read("integrated-assessment-report-v20261210.js"));
});

test("the A4 integrated report no longer references examiner archives it never loads", () => {
  for (const path of ["integrated-assessment-report.js", "integrated-assessment-report-v20261210.js"]) {
    const source = read(path);
    assert.match(source, /renderDocument\(record,journal,clinical,hiv,null,null,drawing,reportSnapshots,personality\)/);
    assert.doesNotMatch(source, /const html=renderDocument\(record,journal,clinical,hiv,tat,ssct,/);
  }
});

test("the dashboard recovery shell defines the integrated results host it mounts", () => {
  const recovery = read("dashboard-recovery.js");
  assert.match(recovery, /const integratedResultsHost = byId\("integrated-results-host"\) \|\| document\.createElement\("section"\);/);
  const declarationIndex = recovery.indexOf('const integratedResultsHost = byId("integrated-results-host")');
  const usageIndex = recovery.indexOf("nodes:[integratedResultsHost]");
  assert.ok(declarationIndex !== -1 && usageIndex > declarationIndex, "host must be declared before it is mounted");
});

test("the portal tells clients to press a reset control the counselor screen really shows", () => {
  const portal = read("client-portal.js");
  const index = read("index.html");
  assert.match(portal, /Reset akses perangkat/);
  const button = index.match(/<button id="btn-reset-client-device"[^>]*>([^<]*)<\/button>/);
  assert.ok(button, "counselor reset button must exist");
  assert.match(button[1], /Reset akses perangkat/);
});

test("the portal does not link clients to a session URL the app rejects", () => {
  const portal = read("client-portal.js");
  assert.doesNotMatch(portal, /link\.href *= *"\/\?client="/);
  assert.match(portal, /Tautan pengisian tiap sesi dikirim terpisah oleh konselor/);
  const worker = read("worker.js");
  assert.match(worker, /Kode tautan khusus wajib disertakan untuk pengiriman jawaban/);
});

test("the portal warns when it is opened inside an in-app browser", () => {
  const portal = read("client-portal.js");
  const page = read("client-portal.html");
  assert.match(page, /id="inapp-notice"[^>]*hidden/);
  assert.match(portal, /function isInAppBrowser\(\)/);
  assert.match(portal, /WhatsApp\|TikTok/);
  assert.match(portal, /showInAppNotice\(\);\nload\(\);/);
});
