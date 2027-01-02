import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const dashboard = await readFile(new URL("../dashboard-ui.js", import.meta.url), "utf8");
const index = await readFile(new URL("../index.html", import.meta.url), "utf8");
const serviceWorker = await readFile(new URL("../sw-v11.js", import.meta.url), "utf8");

const routes = [
  ["kedai-psikiatri", "psychiatry-laboratory.html#kedai-psikiatri"],
  ["klinik-psikiatri", "psychiatry-laboratory.html#klinik-psikiatri"],
  ["counsel-intelligence", "counsel-intelligence.html"],
  ["cognitive-lab", "cognitive-lab.html"],
  ["visual-stimulus-lab", "visual-stimulus-lab.html"],
  ["computational-psychiatry", "tapas-computational-lab.html"]
];

test("existing primary dashboard workspaces remain registered", () => {
  for (const id of ["overview", "psych-tests", "client-journaling", "documentation", "worksheets", "adult-record", "telehealth-session"]) {
    assert.match(dashboard, new RegExp('id:"' + id + '"'));
  }
  assert.match(dashboard, /id="dashboard-tab-billing"/);
  assert.match(dashboard, /id="dashboard-section-billing"/);
});

test("all previously separate learning and psychiatry modules have first-level dashboard routes", () => {
  for (const [id, href] of routes) {
    assert.ok(dashboard.includes('id:"' + id + '"'), "missing dashboard route: " + id);
    assert.ok(dashboard.includes('externalHref:"' + href + '"'), "incorrect or missing route target: " + href);
  }
});

test("external module navigation uses the existing dashboard navigation handler", () => {
  assert.match(dashboard, /if\(selectedSection && selectedSection\.externalHref\)\s*\{\s*window\.location\.assign\(selectedSection\.externalHref\)/);
});

test("dashboard navigation cache version is synchronized with the PWA shell", () => {
  const version = "dashboard-ui.js?v=20261216-telehealth-legacy-route-v1-journal-single-owner-v3-unified-nav-v1";
  assert.ok(index.includes(version), "index.html must load the new dashboard navigation version");
  assert.ok(serviceWorker.includes("/" + version), "service worker must precache the same dashboard navigation version");
});

test("all standalone destinations exist in the checked-in application", async () => {
  for (const [, href] of routes) {
    const path = href.split("#")[0];
    await readFile(new URL("../" + path, import.meta.url), "utf8");
  }
});
