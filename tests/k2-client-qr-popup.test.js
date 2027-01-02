import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const dashboard = readFileSync("hiv-psychosocial-dashboard.js", "utf8");
const worker = readFileSync("hiv-psychosocial-worker.js", "utf8");
const html = readFileSync("index.html", "utf8");
const sw = readFileSync("sw-v11.js", "utf8");
const app = readFileSync("app-v20261210.js", "utf8");

test("K1 and integrated K2 links each open the client-specific QR dialog", () => {
  for (const instrument of ["K1","K2"]) {
    assert.ok(dashboard.includes('create'+instrument+'.addEventListener("click",()=>issue("'+instrument+'"))'));
  }
  assert.match(dashboard,/showK2QrModal\(clientId,link\.toString\(\),instrument,clientName,clientAge\)/);
  assert.match(dashboard,/backdrop\.id="hiv-k2-qr-modal"/);
  assert.doesNotMatch(dashboard,/Buat tautan K3/);
});

test("all questionnaire QR codes label the selected client by ID, name, and age", () => {
  assert.match(html,/qrcodejs\.js\?v=20261211-k2-qr-v1/);
  assert.match(sw,/qrcodejs\.js\?v=20261211-k2-qr-v1/);
  assert.match(dashboard,/new window\.QRCode\(qrPanel/);
  assert.match(dashboard,/ID Klien/);
  assert.match(dashboard,/Nama Klien/);
  assert.match(dashboard,/Umur Klien/);
  assert.match(app,/clientAge: birthDate \? calculateClientAgeYears\(birthDate\) : ""/);
});

test("K1, K2, and K3 use server-issued opaque links without embedding client identity in URLs", () => {
  assert.match(dashboard,/link\.searchParams\.set\("client",data\.clientId\)/);
  assert.match(dashboard,/link\.searchParams\.set\("instrument",instrument\)/);
  assert.match(dashboard,/link\.searchParams\.set\("code",data\.code\)/);
  assert.match(dashboard,/new URLSearchParams\(\{access:data\.accessToken\}\)/);
  assert.match(worker,/code=clinicalAssessmentOpaqueToken\(\),accessToken=clinicalAssessmentOpaqueToken\(\)/);
  assert.match(worker,/accessTokenHash=await sha256Hex\(accessToken\),codeHash=await sha256Hex\(code\)/);
  assert.match(worker,/clientId,instrument,assessmentId,accessTokenHash/);
});
