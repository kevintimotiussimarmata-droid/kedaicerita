# Psychiatry Clinical Analysis — Domain Context

## Product intent

KedaiCerita plans a distinct **Psychiatry & Clinical Laboratory** area under **Alat Tes Psikologi**. It is separate from personality, cognitive, projective, and other psychological assessment modules. A psychological assessment result is not automatically a psychiatric diagnosis.

## Reference policy

- WHO ICD API documentation: https://icd.who.int/icdapi and https://icd.who.int/docs/icd-api/APIDoc-Version2/
- ICD API v2 requires the `API-Version: v2` header and OAuth 2 client-credentials authentication. The API covers ICD Foundation, ICD-11 linearizations (including MMS), and ICD-10. Use the correct release ID and linearization for code-bearing use; do not query the Foundation as if it were a coding tabular list.
- Query API release and language metadata rather than hardcoding that an Indonesian translation exists. Keep client credentials server-side; never put WHO client secrets in browser assets, source control, or wrangler plaintext.
- DSM-5-TR is copyrighted APA content. APA's published copyright policy reserves rights for electronic application reuse and AI/ML input. Do not place DSM criteria or copied text in prompts, embeddings, code, or app content without written permission. Use licensed access or link to authorized source material.
- Do not assume ICD-11, ICD-10, DSM terminology, and Indonesian reporting requirements are one-to-one. Mapping must include source release, scope, provenance, and human review.

## Existing repository constraints

- The app is a static web/PWA and Android WebView served by Cloudflare Workers.
- `.ai/` is development-time agent guidance only and is explicitly excluded from Worker static assets.
- `.ai/manifests/install.json` must keep `repository_runtime.clinical_runtime_integration` set to `false` until a separately reviewed runtime integration exists.
- Clinical AI is governed by `strict-clinical-ai-gate.js`, consent records, provider allowlists, audit HMAC, human-review flags, and preview isolation. Do not weaken or bypass these controls.
- The current application contains exploratory and non-validated instruments. Their outputs must remain descriptive, not diagnostic.
- No psychiatric menu, diagnostic engine, ICD API integration, or licensed DSM content is claimed to be implemented by this domain document.

## Analysis contract

For any future psychiatry feature, follow `.ai/skills/psychiatry-clinical-analysis/SKILL.md`. Keep source observations, instrument results, clinical interpretation, hypotheses, and professional diagnosis as separate data layers. AI may summarize evidence and surface differential considerations; it must not autonomously finalize a diagnosis, assign a definitive code, or prescribe medication.

## Primary external references

- WHO ICD API home: https://icd.who.int/icdapi
- WHO ICD API v2 documentation: https://icd.who.int/docs/icd-api/APIDoc-Version2/
- APA copyright information: https://www.psychiatry.org/copyright
- APA DSM-5-TR product/reference page: https://psychiatryonline.org/doi/book/10.1176/appi.books.9780890425787
