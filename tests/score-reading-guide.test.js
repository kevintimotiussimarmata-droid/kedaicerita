const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");

for (const file of ["app.js", "app-v20261210.js"]) {
  test(file + " menampilkan panduan skor pada ringkasan sesi", () => {
    const source = fs.readFileSync(file, "utf8");
    assert.match(source, /function appendScoreReadingGuide\(/);
    assert.match(source, /appendScoreReadingGuide\(grid, state\.meta\.activeSessionKey, scoreIds\)/);
  });
}
