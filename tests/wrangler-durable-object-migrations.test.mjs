import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("Wrangler preserves the preview Durable Object migration checkpoint without recreating retired classes", async () => {
  const config = await readFile(new URL("../wrangler.toml", import.meta.url), "utf8");
  const v1 = config.indexOf('tag = "v1"');
  const v2 = config.indexOf('tag = "v2"');
  assert.ok(v1 >= 0, "ClientAccessLock v1 migration must remain recorded");
  assert.ok(v2 > v1, "The preview's existing v2 migration checkpoint must remain recorded");
  assert.match(config.slice(v1, v2), /new_sqlite_classes = \["ClientAccessLock"\]/);
  assert.doesNotMatch(config.slice(v2), /new_sqlite_classes|new_classes|renamed_classes|deleted_classes/,
    "v2 must remain a no-op checkpoint; do not recreate or delete retired namespaces");
  assert.doesNotMatch(config, /name = "BILLING_LEDGER"/, "Retired BillingLedger must not be rebound at runtime");
});

test("drawing photo uploads in Worker previews use a separate empty R2 bucket", async () => {
  const config = await readFile(new URL("../wrangler.toml", import.meta.url), "utf8");
  const previewBindingStart = config.indexOf("[[previews.r2_buckets]]");
  assert.ok(previewBindingStart >= 0, "Worker preview must declare its own R2 binding");
  const nextSection = config.indexOf("\n[[", previewBindingStart + 2);
  const previewBinding = config.slice(previewBindingStart, nextSection > 0 ? nextSection : undefined);
  assert.match(previewBinding, /binding = "DRAWING_PHOTOS"/);
  assert.match(previewBinding, /bucket_name = "kedaicerita-sesi-menggambar-preview"/);
  assert.doesNotMatch(previewBinding, /bucket_name = "kedaicerita-sesi-menggambar"/,
    "Preview must never bind the production client-photo bucket");
});

test("production Worker bindings stay within the Cloudflare Free plan variable limit", async () => {
  const config = await readFile(new URL("../wrangler.toml", import.meta.url), "utf8");
  const varsStart = config.indexOf("[vars]");
  const varsEnd = config.indexOf("\n[triggers]", varsStart);
  assert.ok(varsStart >= 0 && varsEnd > varsStart, "production [vars] section must be present");
  const productionVars = config.slice(varsStart, varsEnd);
  const names = [...productionVars.matchAll(/^([A-Z][A-Z0-9_]*)\s*=/gm)].map((match) => match[1]);
  assert.ok(names.length <= 56,
    `production text variables (${names.length}) plus the eight provisioned Worker secrets must not exceed Cloudflare Free's 64-variable limit`);
  assert.ok(!names.includes("AI_ASSISTANT_COMPAT_MODEL"),
    "unused empty compatibility model binding must not consume a production variable slot");
  assert.ok(names.includes("APP_VERSION"), "release version binding must remain available");
});

test("unused empty compatibility bindings do not consume Worker variable slots", async () => {
  const config = await readFile(new URL("../wrangler.toml", import.meta.url), "utf8");
  const varsStart = config.indexOf("[vars]");
  const varsEnd = config.indexOf("\n[triggers]", varsStart);
  const names = [...config.slice(varsStart, varsEnd).matchAll(/^([A-Z][A-Z0-9_]*)\s*=/gm)].map((match) => match[1]);
  assert.ok(names.length <= 54,
    `production text variables (${names.length}) leave room for ten Worker secrets within Cloudflare Free's 64-variable limit`);
  assert.ok(!names.includes("OPENAI_COMPAT_BASE_URL"));
  assert.ok(!names.includes("OPENAI_COMPAT_VISION_MODEL"));
  assert.ok(!names.includes("OPENAI_COMPAT_MODEL"),
    "Unused compatibility model selector must not consume a production variable slot without a configured API key");
});
