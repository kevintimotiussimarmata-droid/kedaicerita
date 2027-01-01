# Repository Decisions

- AI-Psychiatry is development-time guidance for coding agents, not a runtime clinical feature.
- Keep all existing consent, identity sanitization, audit trail, access control, preview isolation, and temporary/non-diagnostic clinical-output safeguards.
- Keep framework files excluded from Cloudflare static assets.
- Preserve the repository owner's explicit instructions in `AGENTS.md`; this framework cannot override them.
