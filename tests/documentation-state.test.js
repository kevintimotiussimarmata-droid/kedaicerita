const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const readme = fs.readFileSync("README.md", "utf8");
const assistantDocs = fs.readFileSync("docs/GENERAL-AI-ASSISTANT.md", "utf8");
const providerValidationDocs = fs.readFileSync("docs/PROVIDER-SYNTHETIC-VALIDATION.md", "utf8");

test("README documents current assessment sessions and Cloudflare clinical provider mismatch", () => {
  assert.match(readme, /WHODAS 2\.0/);
  assert.match(readme, /tidak ada binding runtime `DPA_APPROVED_PROVIDERS`/);
  assert.match(readme, /CLINICAL_AI_CLINICAL_SCOPE_APPROVED_PROVIDERS/);
  assert.match(readme, /AI Assistant umum/);
  assert.match(readme, /Cari Web/);
  assert.match(readme, /deepseek v4\.1.*bukan provider ID yang didukung/s);
  assert.doesNotMatch(readme, /gemini-3\.8-flash/);
  assert.doesNotMatch(readme, /Google Gemini API is the only generative AI provider for clinical workflows/);
});

test("general AI documentation matches the current five-provider Cloudflare runtime snapshot", () => {
  for (const [provider, secret, model] of [
    ["DeepSeek", "DEEPSEEK_API_KEY", "deepseek-flash"],
    ["GLM (Z.ai)", "GLM_API_KEY", "glm-5.3"],
    ["RelinkGateway", "RELINKGATEWAY_API_KEY", "deepseek-v4.1"],
    ["Cloudflare Workers AI", "AI", "@cf/openai/gpt-oss-20b"],
    ["OpenAI", "OPENAI_API_KEY", "gpt-4.1-mini"]
  ]) {
    assert.ok(assistantDocs.includes(provider), provider);
    assert.ok(assistantDocs.includes(secret), secret);
    assert.ok(assistantDocs.includes(model), model);
  }
  assert.match(assistantDocs, /deepseek,glm,relink,cloudflare,openai/);
  assert.match(assistantDocs, /deepseek v4\.1.*not one of those IDs/s);
  assert.match(assistantDocs, /no `DPA_APPROVED_PROVIDERS` runtime binding/i);
  assert.match(assistantDocs, /never.*client data/i);
  assert.doesNotMatch(assistantDocs, /active automatic provider order is `cloudflare` only/);
});

test("provider validation instructions separate offline synthetic checks from clinical approval", () => {
  assert.match(providerValidationDocs, /VALIDATION_DRY_RUN=1/);
  assert.match(providerValidationDocs, /VALIDATION_LIVE_SYNTHETIC=1/);
  assert.match(providerValidationDocs, /bukan uji klinis/i);
  assert.match(providerValidationDocs, /data klien nyata tidak digunakan/i);
  assert.match(providerValidationDocs, /fail-closed/i);
});
