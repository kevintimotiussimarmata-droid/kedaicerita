# KedaiCerita Repository Map

- `worker.js`: Cloudflare Worker entry point; server-side API, authentication, access control, KV/DO/R2/AI integrations.
- `index.html`, `app.js`, `*.css`, and feature-specific browser scripts: static web/PWA interface.
- `wrangler.toml`: Worker name, bindings, static assets, runtime variables, preview isolation, and triggers. Never expose secrets here.
- `tests/`: JavaScript regression and integration-oriented checks.
- `.github/workflows/`: repository validation, provider synthetic checks, Android build, and Cloudflare deployment workflows.
- `android/`: Android WebView wrapper and Gradle build.
- `AI_GOVERNANCE_SETUP.md` and related docs: AI provider governance, consent, privacy, and clinical safety boundaries.
- `.ai/`: canonical coding-agent rules, operational skills, context, memory, state, policies, manifests, and scenario cases.
- `skills/all-the-medicine/`: upstream AI-Psychiatry skill references used by manifests; development-time guidance only.
- `scripts/executive_control.py`: deterministic assessor for observable task state; it does not access client data or production services.

For current truth, inspect source/configuration and workflows rather than relying on this map alone.
