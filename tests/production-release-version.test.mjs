import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const worker = fs.readFileSync(new URL("../worker.js", import.meta.url), "utf8");
const mainWorkflow = fs.readFileSync(new URL("../.github/workflows/main.yml", import.meta.url), "utf8");
const fallbackWorkflow = fs.readFileSync(new URL("../.github/workflows/deploy-cloudflare.yml", import.meta.url), "utf8");

function productionVersion() {
  const start = worker.indexOf("function appVersionInfo(env)");
  assert.ok(start >= 0, "Worker appVersionInfo must exist");
  const end = worker.indexOf("\n}", start);
  assert.ok(end > start, "Worker appVersionInfo must be closed");
  const match = worker.slice(start, end).match(/version:\s*"([^"]+)"/);
  assert.ok(match, "Worker must declare a semantic application release");
  return match[1];
}

test("automatic Cloudflare deployment smoke test follows the Worker semantic release", () => {
  const version = productionVersion();
  assert.ok(mainWorkflow.includes('wait_for_api_release "$base" "' + version + '" "apex domain"'),
    "automatic production smoke test must expect Worker version " + version);
  assert.ok(mainWorkflow.includes('wait_for_api_release "https://kedaicerita.kevintimotiussimarmata.workers.dev" "' + version + '" "www domain"'),
    "www production smoke test must expect Worker version " + version);
  assert.ok(mainWorkflow.includes("Production smoke test passed: Worker API v" + version + " and app shell v" + version),
    "production smoke summary must report the same semantic release");
});

test("manual fallback Cloudflare deployment smoke test follows the Worker semantic release", () => {
  const version = productionVersion();
  assert.ok(fallbackWorkflow.includes('d.get("version") == "' + version + '"'),
    "manual fallback smoke test must expect Worker version " + version);
  assert.ok(fallbackWorkflow.includes("Production Worker API did not report version " + version + " after deployment."),
    "manual fallback error must report the same semantic release");
});
