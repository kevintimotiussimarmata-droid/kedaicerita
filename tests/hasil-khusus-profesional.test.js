const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");

test("narasi skor hanya untuk profesional terautentikasi dan tanpa identitas ke AI", () => {
  const worker = fs.readFileSync("worker.js", "utf8");
  const body = worker.slice(worker.indexOf("async function handlePersonalityNarrative"), worker.indexOf("async function handleAllowSession"));
  assert.match(body, /authenticateCounselor/);
  assert.match(body, /!== "counselor"/);
  const prompt = body.slice(body.indexOf("const messages"), body.indexOf("for (const provider"));
  assert.doesNotMatch(prompt, /participantName|clientId|signature|answers/);
});

test("halaman klien tidak memuat panduan interpretasi", () => {
  for (const page of ["personality.html", "personality-assessment.html", "sesi-menggambar.html"]) {
    assert.doesNotMatch(fs.readFileSync(page, "utf8"), /interpretation-guide|narrative-guide/);
  }
});
