# WHO ICD-11 API setup

The psychiatry ICD lookup uses the official WHO ICD API v2 and fails closed until credentials are configured.

## Required Worker Secrets

Set these as Cloudflare Worker Secrets for the production Worker. Do not put values in `wrangler.toml`, Git, GitHub Actions variables, or client-side JavaScript:

- `WHO_ICD_CLIENT_ID`
- `WHO_ICD_CLIENT_SECRET`

Create the client credentials through the WHO ICD API registration process. These credentials are separate from the Cloudflare deployment API token used by GitHub Actions.

## Pinned lookup metadata

- Classification: ICD-11
- Release: `2026-01`
- Linearization: `mms`
- API version: `v2`
- Language: `en`

The UI displays English results only. Do not claim Indonesian terminology support unless WHO's current supported-language list confirms it. Search terms must be generic classification terms, never patient identifiers or clinical notes.

## Safety behavior

- Professional authentication is required before the Worker route is reached.
- Missing WHO secrets return HTTP 503 without making an external request.
- Likely email addresses, long numeric identifiers, phone numbers, and date-like identifiers are rejected before an external request.
- The route returns references only; it does not diagnose, finalize a code, or create a patient record.
- Do not use lookup output as a substitute for professional review or applicable Indonesian coding policy.
