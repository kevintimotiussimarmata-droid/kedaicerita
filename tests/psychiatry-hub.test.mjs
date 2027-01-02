import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const page = fs.readFileSync("psychiatry-laboratory.html", "utf8");
const css = fs.readFileSync("psychiatry-laboratory.css", "utf8");
const workflow = fs.readFileSync("psych-tools-workflow-htp-v3.js", "utf8");
const serviceWorker = fs.readFileSync("sw-v11.js", "utf8");

test("psychiatry hub exposes separate education and professional areas", () => {
  assert.match(page, /id="kedai-psikiatri"/);
  assert.match(page, /id="klinik-psikiatri"/);
  assert.match(page, /Kedai Psikiatri/);
  assert.match(page, /Klinik Psikiatri/);
  assert.match(workflow, /psych-tools-kedai-psikiatri-entry/);
  assert.match(workflow, /psych-tools-klinik-psikiatri-entry/);
});

test("psychiatry hub is responsive and keyboard accessible", () => {
  assert.match(page, /aria-label="Navigasi ruang psikiatri"/);
  assert.match(page, /rel="noopener noreferrer"/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /@media\(max-width:680px\)/);
  assert.match(css, /prefers-reduced-motion/);
});

test("psychiatry hub does not collect patient data or expose a diagnostic engine", () => {
  assert.match(page, /tidak menerima atau menyimpan data pasien/i);
  assert.match(page, /bukan alat diagnosis/i);
  assert.match(page, /belum diaktifkan/i);
  assert.doesNotMatch(page, /\/api\/(?:clinical|psychiatry|icd)/i);
  assert.doesNotMatch(page, /type="password"|name="patient|name="client/i);
});

test("psychiatry references preserve WHO and APA source boundaries", () => {
  assert.match(page, /icd\.who\.int\/icdapi/);
  assert.match(page, /psychiatry\.org\/copyright/);
  assert.match(page, /DSM-5-TR tidak direproduksi/i);
  assert.match(page, /ICD-10 WHO tidak boleh diam-diam diganti dengan ICD-10-CM/i);
});

test("psychiatry hub is included in the offline shell", () => {
  assert.match(serviceWorker, /psychiatry-laboratory\.html/);
  assert.match(serviceWorker, /psychiatry-laboratory\.css/);
});
