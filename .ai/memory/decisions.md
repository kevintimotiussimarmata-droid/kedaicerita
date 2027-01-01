# Durable Decisions

- Install AI-Psychiatry as repository-level development guidance through `.ai/`, `AGENTS.md`, `CODEX.md`, and GitHub Copilot instructions.
- Do not add AI-Psychiatry runtime dependencies, endpoints, model calls, telemetry, or clinical-data access to the deployed application.
- Exclude `.ai/`, `skills/`, `scripts/`, and agent adapter files from Cloudflare static assets.
- Keep existing repository-specific owner rules authoritative.
