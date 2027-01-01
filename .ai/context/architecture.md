# KedaiCerita Architecture

KedaiCerita is a static web/PWA and Android WebView application served by a Cloudflare Worker. The Worker owns server-side authentication, API routing, access control, and integrations. KV stores application state; Durable Objects coordinate client/device locks; R2 stores private drawing media; Workers AI is available through a binding. Preview configuration is intentionally isolated from production resources and secrets.

AI-Psychiatry is installed as a development-time coding-agent control framework only. It must not be imported into `worker.js`, browser bundles, clinical AI adapters, or runtime client-data processing. It does not process clinical records, make diagnoses, alter provider routing, or change consent/governance gates.

The `.assetsignore` file explicitly excludes framework source and agent instructions from the Worker static-asset upload. Never weaken this exclusion to make the framework accessible to app users.
