import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("Cloudflare runtime snapshot stays synchronized and unsupported clinical provider remains rejected", async () => {
  const [wrangler, worker, readme, governance] = await Promise.all([
    read("../wrangler.toml"),
    read("../worker.js"),
    read("../README.md"),
    read("../AI_GOVERNANCE_SETUP.md")
  ]);

  assert.match(wrangler, /ACTIVE_AI_PROVIDERS = "deepseek v4\.1"/);
  assert.match(wrangler, /CLINICAL_AI_PRIMARY_PROVIDER = "deepseek v4\.1"/);
  assert.match(wrangler, /CLINICAL_AI_CLINICAL_SCOPE_APPROVED_PROVIDERS = "deepseek v4\.1"/);
  assert.match(wrangler, /CLINICAL_AI_MEDIA_SCOPE_APPROVED_PROVIDERS = "deepseek v4\.1"/);
  assert.match(wrangler, /PREVIEW_AI_ISOLATED_ENABLED = "true"/);
  assert.match(wrangler, /\[previews\.vars\][\s\S]*?PREVIEW_AI_ISOLATED_ENABLED = "false"/);

  // The current Cloudflare label is not a supported clinical provider ID.
  assert.match(worker, /if \(!\["gemini", "grok", "qwen", "openrouter", "xai", "compat"\]\.includes\(requestedProvider\)\)/);
  assert.match(readme, /deepseek v4\.1.*bukan provider ID yang didukung/s);
  assert.match(governance, /deepseek v4\.1.*bukan provider ID yang dikenali/s);

  // Only secret names may be documented; no secret values belong in Wrangler config.
  for (const name of [
    "COUNSELOR_NAME", "COUNSELOR_PASSWORD", "TOKEN_SECRET",
    "DEEPSEEK_API_KEY", "GLM_API_KEY", "RELINKGATEWAY_API_KEY", "OPENAI_API_KEY"
  ]) {
    assert.match(wrangler, new RegExp(name));
    assert.doesNotMatch(wrangler, new RegExp("^" + name + "\\s*=", "m"));
  }
});
