import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("the drawing session asks the client for handwriting on the HTP sheet", () => {
  const page = read("sesi-menggambar.html");
  assert.match(page, /Tulis 3–5 baris dengan tangan Anda sendiri pada lembar yang sama/);
  assert.match(page, /ciri tulisan tangan Anda ikut terbaca/);
});

test("the drawing AI must cross-reference graphology with the HTP observations and the client answers", () => {
  const source = read("drawing-ai-gemini.js");
  assert.match(source, /silangkan setiap ciri dengan observasi HTP yang terkait dan pernyataan klien pada PDI/);
  assert.match(source, /9\) Analisa grafologi tulisan tangan \(ciri teramati, hipotesis, silang dengan observasi HTP dan jawaban PDI, keterbatasan\)/);
  assert.match(source, /12\) Integrasi hasil HTP dan grafologi dengan PDI/);
});

test("the drawing AI states missing handwriting instead of guessing", () => {
  const source = read("drawing-ai-gemini.js");
  assert.match(source, /tulis bahwa tulisan tidak tampak dan grafologi tidak dapat dinilai/);
  assert.match(source, /teks yang diketik tidak dapat dianalisis secara grafologi/);
  assert.match(source, /dukungan ilmiah grafologi lemah/);
});

test("the drawing AI keeps the graphology feature list for the observation pass", () => {
  const source = read("drawing-ai-gemini.js");
  for (const feature of ["margin", "arah garis dasar", "ukuran", "kemiringan", "jarak huruf/kata/baris", "tekanan", "bentuk sambungan", "kerapian", "konsistensi"]) {
    assert.ok(source.includes(feature), feature);
  }
});

test("the cross-check provider is told to audit the graphology/HTP cross-references", () => {
  const source = read("drawing-ai-gemini.js");
  assert.match(source, /silang grafologi dengan observasi HTP/);
});

test("the vision providers still receive the HTP photo and the 14 report sections", () => {
  const source = read("drawing-ai-gemini.js");
  assert.match(source, /inlineData:\{mimeType,data:imageData\}/);
  assert.match(source, /type:"image_url",image_url:\{url:"data:"\+mimeType\+";base64,"\+imageData\}/);
  assert.match(source, /reportSections:14/);
});
