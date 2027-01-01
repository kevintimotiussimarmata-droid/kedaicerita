import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const scriptPath = "scripts/deploy-production.sh";
const script = fs.readFileSync(scriptPath, "utf8");
const workflow = fs.readFileSync(".github/workflows/main.yml", "utf8");

function runScript(args, env = {}) {
  const cleanEnv = { ...process.env };
  delete cleanEnv.CLOUDFLARE_API_TOKEN;
  delete cleanEnv.CF_API_TOKEN;
  return spawnSync("bash", [scriptPath, ...args], {
    encoding: "utf8",
    env: { ...cleanEnv, ...env },
    timeout: 30_000,
  });
}

test("deploy script is executable and fails closed", () => {
  const mode = fs.statSync(scriptPath).mode;
  assert.ok(mode & 0o111, "scripts/deploy-production.sh must be executable");
  assert.match(script, /^#!\/usr\/bin\/env bash/);
  assert.match(script, /^set -euo pipefail$/m);
});

test("deploy script verifies the same release assets as the workflow", () => {
  const declaration = workflow.match(/page_assets=\(([^)]*)\)/);
  assert.ok(declaration, "workflow must declare the page_assets array");
  const markers = [...declaration[1].matchAll(/'([^']+)'/g)].map((match) => match[1]);
  assert.ok(markers.length >= 4, "workflow must list the release assets");
  for (const marker of markers) {
    assert.ok(script.includes(marker), `deploy script must check ${marker}`);
  }
});

test("deploy script never prints the Cloudflare token", () => {
  // The shared preflight emits an ::add-mask:: line that contains the token.
  assert.match(script, /grep -v '\^::add-mask::'/);
});

test("deploy script explains the missing token and exits non-zero", () => {
  // The test runs from a feature branch; bypass only the deploy-branch guard so
  // the missing-token preflight is the condition under test.
  const result = runScript([], { DEPLOY_ALLOW_DIRTY: "1" });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /CLOUDFLARE_API_TOKEN is required/);
});

test("deploy script documents its modes", () => {
  const result = runScript(["--help"]);
  assert.equal(result.status, 0);
  assert.match(result.stdout, /--dry-run/);
  assert.match(result.stdout, /--smoke-only/);
  assert.match(result.stdout, /--skip-smoke/);
});

test("deploy script rejects unknown flags", () => {
  const result = runScript(["--nope"]);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /Unknown option: --nope/);
});

test("deploy script resolves the account id from wrangler.toml", () => {
  const accountId = fs
    .readFileSync(path.join("wrangler.toml"), "utf8")
    .match(/^CLOUDFLARE_ACCOUNT_ID = "([^"]+)"/m)?.[1];
  assert.ok(accountId, "wrangler.toml must carry the account id");
  assert.match(script, /toml_value CLOUDFLARE_ACCOUNT_ID/);
});
