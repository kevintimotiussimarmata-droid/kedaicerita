import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../psychiatry-laboratory.html", import.meta.url), "utf8");
const css = await readFile(new URL("../psychiatry-laboratory.css", import.meta.url), "utf8");
const workflow = await readFile(new URL("../psych-tools-workflow-htp-v3.js", import.meta.url), "utf8");
const index = await readFile(new URL("../index.html", import.meta.url), "utf8");
const serviceWorker = await readFile(new URL("../sw-v11.js", import.meta.url), "utf8");
const engines = await readFile(new URL("../psychiatry-engines.js", import.meta.url), "utf8");
const worker = await readFile(new URL("../worker.js", import.meta.url), "utf8");
const instruments = await readFile(new URL("../instruments.js", import.meta.url), "utf8");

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
  assert.match(html, /psychiatry-laboratory\.css\?v=20270102-psychiatry-hub-v2/);
  assert.match(css, /@media\(max-width:680px\)/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion:reduce/);
});

test("psychiatry hub is linked from the app and included in the PWA shell", () => {
  assert.match(index, /psych-tools-workflow-htp-v3\.js\?v=20270102-psychiatry-hub-v2/);
  assert.match(serviceWorker, /psychiatry-laboratory\.html/);
  assert.match(serviceWorker, /psychiatry-laboratory\.css\?v=20270102-psychiatry-hub-v2/);
  assert.match(serviceWorker, /asesmen-klinis-shell-v95-counsel-relationship-v1-/);
});

test("six psychiatry engines are rendered with distinct scope and explicit implementation status", () => {
  for (const id of ["assessment", "diagnostic", "medication", "knowledge", "patient-management", "ai-assistant"]) {
    assert.match(engines, new RegExp('id: "' + id + '"'));
  }
  assert.match(html, /data-psychiatry-engines/);
  assert.match(html, /psychiatry-engines\.js\?v=20270102-six-engines-v4/);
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
  assert.match(engines, /knowledgeSources/);
  for (const id of ["WHO-ICD-API-V2", "WHO-ICD-SUPPORTED-CLASSIFICATIONS", "KEMKES-PNPK-SKIZOFRENIA-2025", "WHO-MHGAP-IG-2", "WHO-MHGAP-IG-3", "OPENFDA-DRUG-LABEL", "KEMKES-PNPK-JIWA-2015", "DAILYMED", "PUBMED"]) {
    assert.ok(engines.includes(id), `knowledge base includes ${id}`);
  }
  assert.match(engines, /aiPromptComposer/);
  assert.match(engines, /Perancang pertanyaan klinis yang aman/);
  assert.match(engines, /Draf prompt untuk ditinjau sebelum digunakan/);
  assert.match(engines, /navigator\.clipboard\.writeText/);
  assert.match(engines, /Jangan menetapkan diagnosis atau kode diagnosis untuk individu/);
  assert.match(engines, /Jangan memberi resep, dosis personal/);
  assert.match(engines, /provider gate dan consent yang sudah ada/);
  assert.match(engines, /Jangan gunakan alat ini untuk mengirim data klinis rahasia/);
  assert.match(engines, /patientManagementWorkflow/);
  assert.match(engines, /Alur kerja rekam dan tindak lanjut/);
  assert.match(engines, /index.html#dashboard-summary-view/);
  assert.match(engines, /index.html#client-summary-menu/);
  assert.match(engines, /index.html#assessment-score-section/);
  assert.match(engines, /tidak membuat basis data pasien baru/);
  assert.match(engines, /setelah autentikasi/);
  assert.match(engines, /medicationReferenceDirectory/);
  assert.match(engines, /Direktori informasi obat Indonesia/);
  for (const id of ["FORNAS-2025", "BPOM-CEK-PRODUK", "BPOM-PIONAS", "BPOM-EMESO"]) {
    assert.ok(engines.includes(id), `medication directory includes ${id}`);
  }
  assert.match(engines, /KMK HK.01.07\/MENKES\/1199\/2025; berlaku 1 April 2026/);
  assert.match(engines, /Izin edar bukan bukti bahwa obat sesuai untuk pasien/);
  assert.match(engines, /tidak ada kalkulator dosis/);
  assert.match(worker, /createWhoIcdApi/);
  assert.match(worker, /\/api\/psychiatry\/icd\/search/);
  assert.match(engines, /whoIcdSearch/);
  assert.match(engines, /WHO ICD API v2/);
  assert.match(engines, /release 2026-01/);
  assert.match(engines, /linearization MMS/);
  assert.match(engines, /Login profesional diperlukan/);
  assert.match(engines, /diagnosticReviewWorksheet/);
  assert.match(engines, /Lembar peninjauan klinis terstruktur/);
  assert.match(engines, /tidak disimpan, tidak dikirim ke server, dan bukan alat diagnosis/);
  assert.match(engines, /Bukti yang mendukung dan yang bertentangan/);
  assert.match(engines, /Kesimpulan, kode, dan rencana hanya ditetapkan profesional berwenang/);
  assert.match(engines, /Catatan pada lembar ini hilang saat halaman ditutup/);
  assert.match(engines, /Cari sumber pengetahuan klinis/);
  assert.match(engines, /noopener noreferrer/);
  assert.match(engines, /full-text semantic search dan sinkronisasi otomatis belum aktif/);
  assert.match(engines, /Status: /);
  assert.match(engines, /DSM-5-TR hanya melalui akses berlisensi/);
  assert.match(engines, /AI tidak boleh menetapkan diagnosis atau kode final/);
});

test("psychiatry assessment catalog covers every instrument registry entry and labels exploratory items", () => {
  const catalog = engines.slice(engines.indexOf("const assessmentCatalog"), engines.indexOf("const knowledgeSources"));
  const registryIds = [...instruments.matchAll(/^\s{2}"([^"]+)":\s*\{/gm)].map((match) => match[1]);
  assert.equal(registryIds.length, 14);
  for (const id of registryIds) {
    assert.ok(catalog.includes('"id": "' + id + '"'), "psychiatry catalog includes registry instrument " + id);
  }
  assert.match(catalog, /bukan instrumen tervalidasi atau alat diagnosis/);
  assert.match(catalog, /memerlukan persetujuan terpisah/);
  assert.match(engines, /entry\.limitation/);
});

test("clinical knowledge directory includes WHO, Indonesian, literature, and medicine sources", () => {
  assert.match(engines, /knowledgeSources/);
  for (const id of ["WHO-ICD-API-V2", "KEMKES-PNPK-SKIZOFRENIA-2025", "WHO-MHGAP-IG-2", "KEMKES-PNPK-JIWA-2015", "WHO-MENTAL-HEALTH", "WHO-MHGAP-3-2023", "WHO-ICD-SUPPORTED-RELEASES", "DAILYMED", "PUBMED", "OPENFDA-DRUG-LABEL"]) {
    assert.ok(engines.includes(id), "knowledge directory includes " + id);
  }
  assert.match(engines, /Cari judul, penerbit, kategori, atau yurisdiksi/);
  assert.match(engines, /full-text semantic search dan sinkronisasi otomatis belum aktif/);
  assert.match(engines, /noopener noreferrer/);
});

test("psychiatry engine links are safe and the PWA cache includes the new module", () => {
  assert.match(engines, /noopener noreferrer/);
  assert.match(serviceWorker, /psychiatry-engines\.js\?v=20270102-six-engines-v4/);
  assert.match(serviceWorker, /asesmen-klinis-shell-v95-counsel-relationship-v1-/);
});

test("searchable clinical knowledge directory renders each source ID only once", () => {
  assert.match(engines, /const searchableKnowledgeSources = knowledgeSources\.filter/);
  assert.match(engines, /searchableKnowledgeSources\.filter\(\(source\) =>/);
  assert.match(engines, /knowledgeSourceIds\.has\(source\.id\)/);
  assert.match(engines, /knowledgeSourceIds\.add\(source\.id\)/);
});
