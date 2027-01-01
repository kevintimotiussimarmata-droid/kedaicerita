import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { CLINICAL_AI_SYSTEM_GUARDRAIL, ATURAN_GAYA_HASIL_KLINIS } from "../ai-privacy-guard.js";

const workerSource = fs.readFileSync("worker.js", "utf8");
const clientRecordsSource = fs.readFileSync("client-records.js", "utf8");
const instrumentsSource = fs.readFileSync("instruments.js", "utf8");

function extractFunction(source, name) {
  const start = source.indexOf("function " + name + "(");
  assert.notEqual(start, -1, "Function exists: " + name);
  const end = source.indexOf("\n}\n", start);
  assert.notEqual(end, -1, "Function end exists: " + name);
  return source.slice(start, end + 2);
}

function buildWorkerSandbox() {
  const sandbox = {};
  vm.runInNewContext(
    'const QUESTIONNAIRE_SESSION_KEYS = Object.freeze(["sesi1","sesi2","sesi3","sesi4"]);\n' +
    'const LABEL_HASIL_KLINIS = ["Kategori","Interpretasi","Dasar","Keterbatasan"];\n' +
    extractFunction(workerSource, "normalizeClinicalReportSectionText") + "\n" +
    extractFunction(workerSource, "rapikanTeksHasilAI") + "\n" +
    extractFunction(workerSource, "susunBarisHasilKlinis") + "\n" +
    extractFunction(workerSource, "labelSesi") + "\n" +
    extractFunction(workerSource, "interpretasiHasilDeterministik") + "\n" +
    extractFunction(workerSource, "schemaHasDual") + "\n" +
    extractFunction(workerSource, "validateSessionSubmission") + "\n" +
    extractFunction(workerSource, "calculateServerClinicalScores") + "\n" +
    extractFunction(workerSource, "buildDeterministicClinicalDraftFromStoredRecord"),
    sandbox
  );
  return sandbox;
}

test("clinical AI guardrail carries the shared category/interpretation style contract", () => {
  assert.ok(ATURAN_GAYA_HASIL_KLINIS.length > 400);
  assert.ok(CLINICAL_AI_SYSTEM_GUARDRAIL.includes(ATURAN_GAYA_HASIL_KLINIS));
  for (const label of ["Kategori:", "Interpretasi:", "Dasar:", "Keterbatasan:"]) {
    assert.ok(CLINICAL_AI_SYSTEM_GUARDRAIL.includes(label), "Guardrail defines " + label);
  }
  assert.match(CLINICAL_AI_SYSTEM_GUARDRAIL, /bahasa Indonesia medis yang formal, ringkas, dan netral/);
  assert.match(CLINICAL_AI_SYSTEM_GUARDRAIL, /Dilarang memakai markdown/);
  assert.match(CLINICAL_AI_SYSTEM_GUARDRAIL, /bukan diagnosis/);
});

test("every clinical AI call prepends the shared guardrail", () => {
  assert.match(workerSource, /CLINICAL_AI_SYSTEM_GUARDRAIL \+ "\\n\\n" \+ String\(systemInstruction \|\| ""\)/);
  assert.match(workerSource, /function rapikanTeksHasilAI\(/);
  assert.match(workerSource, /rapikanTeksHasilAI\(parsedOutput\[key\]\)/);
});

test("tidy normalizer removes markdown, code fences, and stray blank lines", () => {
  const sandbox = buildWorkerSandbox();
  const raw = "**Kategori:** Depresi ringan\\n\\n\\n## Interpretasi\\n* poin satu\\n\\n```json\\n{kode}\\n```\\n  Dasar:   skor server  ";
  const tidy = sandbox.rapikanTeksHasilAI(raw);
  assert.equal(tidy.includes("**"), false);
  assert.equal(tidy.includes("```"), false);
  assert.equal(tidy.includes("##"), false);
  assert.equal(/\n{3,}/.test(tidy), false);
  assert.match(tidy, /^Kategori: Depresi ringan$/m);
  assert.match(tidy, /^Interpretasi$/m);
  assert.match(tidy, /^- poin satu$/m);
  assert.match(tidy, /^Dasar: skor server$/m);
});

test("interpretation block keeps the four medical labels in order", () => {
  const sandbox = buildWorkerSandbox();
  const blok = sandbox.susunBarisHasilKlinis({
    nama: "PHQ-9",
    skor: "12 / 27",
    kategori: "Depresi sedang",
    interpretasi: "Skor konsisten dengan gejala depresi derajat sedang pada dua minggu terakhir.",
    dasar: "Skor dihitung oleh server aplikasi dari jawaban tersimpan.",
    keterbatasan: "Hasil skrining, bukan diagnosis."
  });
  const lines = blok.split("\n");
  assert.equal(lines[0], "PHQ-9 — 12 / 27");
  assert.deepEqual(lines.slice(1), [
    "Kategori: Depresi sedang",
    "Interpretasi: Skor konsisten dengan gejala depresi derajat sedang pada dua minggu terakhir.",
    "Dasar: Skor dihitung oleh server aplikasi dari jawaban tersimpan.",
    "Keterbatasan: Hasil skrining, bukan diagnosis."
  ]);
});

test("deterministic draft writes one four-label block per instrument", () => {
  const sandbox = buildWorkerSandbox();
  const generated = sandbox.buildDeterministicClinicalDraftFromStoredRecord(
    "CLI-SYNTHETIC-LANG",
    "sesi3",
    {
      completedSessions: ["sesi3"],
      submissions: {
        sesi3: {
          completed: true,
          answers: {
            "PANAS-20": Array(20).fill(1),
            "PHQ-9": [0, 0, 0, 0, 0, 0, 0, 0, 0],
            "WHO-5": [3, 3, 3, 3, 3],
            "GAD-7": [0, 0, 0, 0, 0, 0, 0],
            "DASS-21": Array(21).fill(0),
            "WHODAS-2-12": Array(12).fill(0)
          }
        }
      }
    },
    null
  );
  assert.equal(generated.ok, true);
  const section = generated.draft.sections.normAndCutoffInterpretation;
  assert.match(section, /^PHQ-9 — 0 \/ 27; item 9: 0 \/ 3$/m);
  assert.match(section, /^Kategori: /m);
  assert.match(section, /^Interpretasi: /m);
  assert.match(section, /^Dasar: /m);
  assert.match(section, /^Keterbatasan: /m);
  assert.equal(section.includes("**"), false);
  const kategoriIndex = section.indexOf("Kategori: ");
  assert.ok(section.indexOf("Interpretasi: ", kategoriIndex) > kategoriIndex);
  assert.ok(section.indexOf("Dasar: ", kategoriIndex) > kategoriIndex);
  assert.ok(section.indexOf("Keterbatasan: ", kategoriIndex) > kategoriIndex);
});

test("counselor-facing draft prose avoids developer jargon and formats session labels", () => {
  const sandbox = buildWorkerSandbox();
  const generated = sandbox.buildDeterministicClinicalDraftFromStoredRecord(
    "CLI-SYNTHETIC-JARGON",
    "sesi3",
    {
      completedSessions: ["sesi3"],
      submissions: {
        sesi3: {
          completed: true,
          answers: {
            "PANAS-20": Array(20).fill(1),
            "PHQ-9": [0, 0, 0, 0, 0, 0, 0, 0, 0],
            "WHO-5": [3, 3, 3, 3, 3],
            "GAD-7": [0, 0, 0, 0, 0, 0, 0],
            "DASS-21": Array(21).fill(0),
            "WHODAS-2-12": Array(12).fill(0)
          }
        }
      }
    },
    null
  );
  assert.equal(generated.ok, true);
  const sections = generated.draft.sections;
  const seluruhTeks = Object.values(sections).join("\n");
  assert.equal(/Worker/.test(seluruhTeks), false, "clinical prose must not name internal infrastructure");
  assert.equal(/SESI3/.test(seluruhTeks), false, "session keys must not leak in raw form");
  assert.match(sections.scoringResult, /^Sesi 3 — /m);
  assert.match(sections.normAndCutoffInterpretation, /pada Sesi 3/);
});

test("DASS-21 categories are spelled out instead of abbreviated", () => {
  const sandbox = {};
  vm.runInNewContext(instrumentsSource + "\nthis.__INSTRUMENTS = INSTRUMENTS;", sandbox);
  const dass = sandbox.__INSTRUMENTS["DASS-21"];
  const normal = dass.score(Array(21).fill(0));
  assert.equal(normal.level, "Depresi dalam rentang normal; ansietas dalam rentang normal; stres dalam rentang normal");
  assert.match(normal.display, /Ansietas: 0/);
  const severe = dass.score(Array(21).fill(3));
  assert.equal(severe.level, "Depresi sangat berat; ansietas sangat berat; stres sangat berat");
  assert.equal(/[DAS]:/.test(severe.level), false);
});

test("counselor record UI emphasises the four clinical labels", () => {
  assert.match(clientRecordsSource, /const LABEL_PROSAS_KLINIS = \["Kategori", "Interpretasi", "Dasar", "Keterbatasan"\];/);
  assert.match(clientRecordsSource, /function prosaKlinis\(value\)/);
  assert.match(clientRecordsSource, /prosaKlinis\(sections\[key\]\)/);
  assert.match(clientRecordsSource, /\.cw-report-prose strong\{/);
});

function makeProsaRenderer() {
  const start = clientRecordsSource.indexOf("  function el(tag, attrs, content) {");
  const end = clientRecordsSource.indexOf("  function start() {");
  assert.ok(start > 0 && end > start, "prose helpers are sliceable");
  const node = tag => {
    const created = {
      tag,
      attrs: {},
      children: [],
      textContent: "",
      set className(value) { this.attrs.class = value; },
      get className() { return this.attrs.class || ""; },
      setAttribute(name, value) { this.attrs[name] = value; },
      append(...children) { this.children.push(...children); }
    };
    return created;
  };
  const document = { createElement: node, createTextNode: text => ({ tag: "#text", text }) };
  const factory = new Function("document", clientRecordsSource.slice(start, end) + "\nreturn { prosaKlinis };");
  return factory(document);
}

function serialize(node) {
  if (node.tag === "#text") return node.text;
  if (node.tag === "br") return "<br>";
  const body = node.children.length ? node.children.map(serialize).join("") : node.textContent;
  return "<" + node.tag + (node.attrs.class ? ' class="' + node.attrs.class + '"' : "") + ">" + body + "</" + node.tag + ">";
}

test("prose renderer bolds each label and keeps one instrument per paragraph", () => {
  const { prosaKlinis } = makeProsaRenderer();
  const html = serialize(prosaKlinis([
    "PHQ-9 — 12 / 27",
    "Kategori: Rentang sedang (skrining)",
    "Interpretasi: Skor konsisten dengan gejala depresi derajat sedang.",
    "Dasar: Skor dihitung oleh server aplikasi dari jawaban tersimpan.",
    "Keterbatasan: Hasil skrining, bukan diagnosis.",
    "",
    "GAD-7 — 9 / 21",
    "Kategori: Rentang ringan (skrining)"
  ].join("\n")));
  assert.match(html, /^<div class="cw-report-prose">/);
  for (const label of ["Kategori:", "Interpretasi:", "Dasar:", "Keterbatasan:"]) {
    assert.ok(html.includes("<strong>" + label + "</strong>"), "label is emphasised: " + label);
  }
  assert.equal((html.match(/<p>/g) || []).length, 2);
  assert.match(html, /PHQ-9 — 12 \/ 27<br><strong>Kategori:<\/strong> Rentang sedang \(skrining\)/);
  assert.equal(html.includes("**"), false);
});


test("counselor and client screens never show a raw session key", () => {
  const appSource = fs.readFileSync("app.js", "utf8");
  const portalSource = fs.readFileSync("client-portal.js", "utf8");
  const appCopy = fs.readFileSync("app-v20261210.js", "utf8");

  assert.equal(appSource, appCopy, "the served app copy must match app.js");
  assert.match(appSource, /function formatSesiLabel\(sessionKey\) \{/);
  assert.match(appSource, /doneList\.map\(formatSesiLabel\)\.join\(", "\)/);
  assert.match(appSource, /"\\nSesi: " \+ formatSesiLabel\(requestContext\.sessionKey\)/);
  assert.equal(/sessionKey\.toUpperCase\(\)/.test(appSource), false);
  assert.equal(/doneList\.join\(", "\)\.toUpperCase\(\)/.test(appSource), false);

  assert.match(portalSource, /function labelSesi\(sessionKey\)\{/);
  assert.match(portalSource, /label:"Asesmen "\+labelSesi\(portal\.allowedSession\)/);
  assert.equal(/allowedSession\.toUpperCase\(\)/.test(portalSource), false);
});

test("client portal explains an empty or oversized message instead of doing nothing", () => {
  const portalSource = fs.readFileSync("client-portal.js", "utf8");
  const portalHtml = fs.readFileSync("client-portal.html", "utf8");
  assert.match(portalSource, /if\(!text\)\{\$\("message-status"\)\.textContent="Tulis pesan terlebih dahulu sebelum mengirim\.";return;\}/);
  assert.match(portalSource, /Pesan melebihi 2\.000 karakter/);
  // Native `required` would show an English browser bubble and skip the Indonesian hint.
  assert.equal(/id="message-text"[^>]*\brequired\b/.test(portalHtml), false);
  assert.match(portalHtml, /id="message-text" maxlength="2000" aria-describedby="message-status"/);
});

test("session label helpers return readable labels for known and unknown keys", () => {
  const portalSource = fs.readFileSync("client-portal.js", "utf8");
  const portalSandbox = {};
  vm.runInNewContext(extractFunction(portalSource, "labelSesi") + "\nthis.labelSesi = labelSesi;", portalSandbox);
  assert.equal(portalSandbox.labelSesi("sesi3"), "Sesi 3");
  assert.equal(portalSandbox.labelSesi("sesi24"), "Sesi 24");
  assert.equal(portalSandbox.labelSesi("affirmative"), "affirmative");
  assert.equal(portalSandbox.labelSesi(""), "");

  const appSource = fs.readFileSync("app.js", "utf8");
  const appSandbox = {};
  vm.runInNewContext(
    "const SESSION_CONFIG = { sesi3: { key: 'sesi3', label: 'Sesi 3' } };\n" +
    extractFunction(appSource, "formatSesiLabel") + "\nthis.formatSesiLabel = formatSesiLabel;",
    appSandbox
  );
  assert.equal(appSandbox.formatSesiLabel("sesi3"), "Sesi 3");
  assert.equal(appSandbox.formatSesiLabel("sesi17"), "Sesi 17");
  assert.equal(appSandbox.formatSesiLabel("modul-khusus"), "modul-khusus");
  assert.equal(appSandbox.formatSesiLabel(""), "Sesi tidak diketahui");
});
