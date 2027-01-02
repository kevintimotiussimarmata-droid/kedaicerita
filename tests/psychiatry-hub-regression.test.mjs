import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../psychiatry-laboratory.html", import.meta.url), "utf8");
const css = await readFile(new URL("../psychiatry-laboratory.css", import.meta.url), "utf8");
const workflow = await readFile(new URL("../psych-tools-workflow-htp-v3.js", import.meta.url), "utf8");
const index = await readFile(new URL("../index.html", import.meta.url), "utf8");
const serviceWorker = await readFile(new URL("../sw-v11.js", import.meta.url), "utf8");
const engines = await readFile(new URL("../psychiatry-engines.js", import.meta.url), "utf8");

test("psychiatry hub exposes separate Kedai and Klinik sections with working navigation", () => {
  assert.match(html, /id="kedai-psikiatri"/);
  assert.match(html, /id="klinik-psikiatri"/);
  assert.match(html, /href="#kedai-psikiatri"/);
  assert.match(html, /href="#klinik-psikiatri"/);
  assert.match(workflow, /Kedai Psikiatri/);
  assert.match(workflow, /Klinik Psikiatri/);
  assert.match(workflow, /psychiatry-laboratory\.html#kedai-psikiatri/);
  assert.match(workflow, /psychiatry-laboratory\.html#klinik-psikiatri/);
});

test("psychiatry hub states clinical, privacy, and copyright boundaries", () => {
  assert.match(html, /bukan alat diagnosis/i);
  assert.match(html, /tidak menerima atau menyimpan data pasien/i);
  assert.match(html, /Keputusan klinis tetap berada pada/i);
  assert.match(html, /AI tidak menetapkan diagnosis atau kode secara mandiri/i);
  assert.match(html, /DSM-5-TR tidak direproduksi/i);
  assert.match(html, /release, linearization, bahasa, dan versi API wajib dicatat/i);
});

test("psychiatry hub uses the versioned stylesheet and remains responsive/accessibility-aware", () => {
  assert.match(html, /psychiatry-laboratory\.css\?v=20270102-psychiatry-hub-v1/);
  assert.match(css, /@media\(max-width:680px\)/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion:reduce/);
});

test("psychiatry hub is linked from the app and included in the PWA shell", () => {
  assert.match(index, /psych-tools-workflow-htp-v3\.js\?v=20270102-psychiatry-hub-v1/);
  assert.match(serviceWorker, /psychiatry-laboratory\.html/);
  assert.match(serviceWorker, /psychiatry-laboratory\.css\?v=20270102-psychiatry-hub-v1/);
  assert.match(serviceWorker, /asesmen-klinis-shell-v94-psychiatry-knowledge-base-v1-/);
});

test("six psychiatry engines are rendered with distinct scope and explicit implementation status", () => {
  for (const id of ["assessment", "diagnostic", "medication", "knowledge", "patient-management", "ai-assistant"]) {
    assert.match(engines, new RegExp('id: "' + id + '"'));
  }
  assert.match(html, /data-psychiatry-engines/);
  assert.match(html, /psychiatry-engines\.js\?v=20270102-six-engines-v1/);
  assert.match(engines, /assessmentCatalog/);
  for (const id of ["DERS-16", "LEC-5", "PCL-5", "ACES", "PANAS-20", "WHO-5", "PHQ-9", "GAD-7", "DASS-21", "WHODAS-2-12"]) {
    assert.ok(engines.includes(`"id": "${id}"`), `assessment catalog includes ${id}`);
  }
  assert.match(engines, /Cari instrumen asesmen psikiatri/);
  assert.match(engines, /aria-live/);
  assert.match(engines, /Skor tidak menetapkan diagnosis/);
  assert.match(engines, /Buka dashboard asesmen profesional/);
  assert.doesNotMatch(engines, /link: \{ href: "assessment\.html"/);
  assert.match(engines, /status validasi, lisensi, bahasa, populasi/);
  assert.match(engines, /Status: /);
  assert.match(engines, /DSM-5-TR hanya melalui akses berlisensi/);
  assert.match(engines, /AI tidak boleh menetapkan diagnosis atau kode final/);
});

test("clinical knowledge base exposes traceable official source links and searchable metadata", () => {
  assert.match(engines, /knowledgeCatalog/);
  for (const id of ["who-mental-health", "who-mhgap-2023", "who-icd-api-v2", "who-icd-supported", "pubmed", "dailymed", "openfda-label"]) {
    assert.ok(engines.includes('id: "' + id + '"'), "knowledge source includes " + id);
  }
  assert.match(engines, /Cari judul, penerbit, atau topik/);
  assert.match(engines, /aria-live/);
  assert.match(engines, /noopener noreferrer/);
  assert.match(engines, /belum mengindeks teks penuh/);
});
\ntest("psychiatry engine links are safe and the PWA cache includes the new module", () => {
  assert.match(engines, /noopener noreferrer/);
  assert.match(serviceWorker, /psychiatry-engines\.js\?v=20270102-six-engines-v1/);
  assert.match(serviceWorker, /asesmen-klinis-shell-v94-psychiatry-knowledge-base-v1-/);
});
