# General AI Assistant / Copilot

## Scope

The floating Copilot is a general-purpose knowledge, productivity, and application-navigation assistant for authenticated counselors. It is separate from clinical inference routes and must never receive identifiable client data, assessment responses, clinical notes, records, photos, or reports.

## Production provider configuration — Cloudflare snapshot 2 January 2027

| Provider | General assistant state | Model | Credential |
|---|---|---|---|
| DeepSeek | Enabled | `deepseek-flash` | Worker Secret `DEEPSEEK_API_KEY` |
| GLM (Z.ai) | Enabled | `glm-5.3` | Worker Secret `GLM_API_KEY` |
| RelinkGateway | Enabled | `deepseek-v4.1` | Worker Secret `RELINKGATEWAY_API_KEY` |
| Cloudflare Workers AI | Enabled | `@cf/openai/gpt-oss-20b` | Worker binding `AI` |
| OpenAI | Enabled | `gpt-4.1-mini` | Worker Secret `OPENAI_API_KEY` |

The active automatic provider order is `deepseek,glm,relink,cloudflare,openai`. Runtime flags for all five general-assistant providers are enabled in the production Worker snapshot. This documents configuration only; it does not guarantee provider uptime, valid credentials, successful requests, or availability in every UI mode. Provider keys remain Worker Secrets and must never be placed in browser assets, source code, README examples, workflow logs, or static configuration.

The separate clinical router does not use this general-assistant fallback order. The model name `deepseek-v4.1` is configured for RelinkGateway general-assistant use only and is not a clinical provider adapter.

## Privacy and operational limits

- Counselor authentication is required for assistant status and chat endpoints.
- The counselor must actively acknowledge the privacy notice before a provider request. The acknowledgement is not permission to submit client data.
- No client/session/report context may be loaded into assistant requests. Never include names, identifiers, questionnaire answers, journals, photos, clinical records, counseling notes, or health information.
- Server-side pattern checks are not a complete DLP system. Do not rely on them to make sensitive client data safe.
- Conversation history and any supported text attachment are transient assistant context, not a client record. Do not upload clinical material.
- Provider failures must not expose prompts, responses, identifiers, or secret values in logs.
- Provider comparison mode can create a request to each selected enabled provider and may incur separate provider charges.
- Web search is a separate capability and must not be treated as an authorization to send client data to an external search provider.

## Clinical boundary and runtime mismatch

The clinical router currently accepts provider IDs `gemini`, `grok`, `qwen`, `openrouter`, `xai`, and `compat`. The Cloudflare runtime snapshot currently sets `ACTIVE_AI_PROVIDERS` and `CLINICAL_AI_PRIMARY_PROVIDER` to `deepseek v4.1`, which is not one of those IDs. As a result, clinical requests must remain fail-closed before provider invocation. The general assistant's RelinkGateway model setting does not implement a clinical adapter.

Cloudflare currently reports `AI_CLINICAL_CLOUDFLARE_APPROVED=true`, `AI_CLINICAL_CLOUDFLARE_MODEL_VALIDATED=true`, and Qwen license approval true. Those flags do not override the unsupported active provider ID. The clinical allowlists, contractual/legal provider approval, provider-specific client consent, authentication, PII sanitization, HMAC audit, session checkpoints, and technical/model validation are separate requirements. There is no `DPA_APPROVED_PROVIDERS` runtime binding in the production Worker snapshot. No cross-provider fallback is permitted for client data.

Do not claim clinical inference is enabled until the provider ID, adapter, runtime allowlists, validation evidence, and provider-specific consent flow are all aligned and tested. All future permitted AI clinical outputs remain drafts for professional review; AI does not finalize diagnoses.

## Tests

Regression tests live in `tests/general-ai-assistant.test.js`, `tests/general-assistant-adapters.test.mjs`, and `tests/clinical-ai-routing.test.js`.

Run with:

```sh
node --test tests/*.test.js tests/*.test.mjs
```
