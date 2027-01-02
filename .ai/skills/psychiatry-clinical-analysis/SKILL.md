---
name: psychiatry-clinical-analysis
description: Use when designing, reviewing, or implementing psychiatric assessment, diagnostic-reference, differential-analysis, or clinical-reporting features for KedaiCerita. Defines evidence, DSM/ICD, licensing, safety, and human-review boundaries; it is not a diagnosis engine.
---

# KedaiCerita Psychiatry & Clinical Analysis Skill

## Purpose and scope

Use this skill as the implementation and analysis contract for KedaiCerita's future Psychiatry & Clinical Laboratory. It governs how application features and AI-assisted drafts are designed. It does not itself execute clinical analysis, authorize a diagnosis, or connect repository documentation to production runtime.

The feature is a clinician-support and education/research aid. It is not an autonomous diagnostic device, prescribing system, or substitute for a qualified professional's assessment.

## Reference hierarchy

1. **ICD-11**: use the WHO ICD API as the authoritative machine-readable classification source where API access and terms permit. For code-bearing workflows use an appropriate published linearization (normally MMS), an explicit release ID, language metadata, and the API version. Never assume the latest release or an Indonesian translation is available without checking the API's release/language metadata.
2. **ICD-10**: support the WHO ICD-10 classification where needed for local interoperability. Do not silently substitute ICD-10-CM (the US clinical modification) for WHO ICD-10. Confirm Indonesian regulatory, reporting, and payer requirements with an authoritative local source before production use.
3. **DSM-5-TR**: use only through a lawfully licensed copy, licensed digital access, or written permission from the American Psychiatric Association. The DSM name/trademark, diagnostic criteria, tables, explanatory text, and supplements must not be copied into source code, prompts, embeddings, vector stores, training data, or generated reference content without the relevant permission. Link to authorized APA material or store only independently created metadata that legal review approves.
4. **Clinical practice guidelines and research**: prefer current, authoritative, versioned sources (WHO, Indonesian Ministry of Health, professional bodies, peer-reviewed literature). Record issuing body, title, version/date, jurisdiction, URL/DOI, access date, and evidence status. Do not treat a search snippet or unreviewed model memory as a clinical source.

DSM and ICD are complementary but not interchangeable. Mapping is a reviewed relationship, not an assertion that criteria, code sets, or clinical concepts are identical.

## Required analysis workflow

1. **Confirm purpose and role**: determine whether the use is education/research, professional documentation, or clinician decision support. Enforce role and authorization boundaries.
2. **Validate input provenance**: identify source, date, assessment context, instrument version, respondent, missingness, and consent. Never infer missing facts.
3. **Separate evidence layers**: distinguish verbatim reported symptoms, observed findings, instrument scores, historical facts, clinician-entered information, and AI-generated hypotheses.
4. **Assess instrument fitness**: verify validation status, Indonesian-language validation, intended population, scoring manual/license, norms, cut-offs, and limitations. Exploratory or unvalidated KedaiCerita instruments remain descriptive and must not be represented as diagnostic tests.
5. **Organize symptoms**: summarize presence, absence, duration, frequency, severity, context, functional impact, onset/course, and contradictory evidence. Preserve uncertainty and source attribution.
6. **Retrieve references**: retrieve only approved, current reference content. For ICD, retain the exact release, linearization, language, URI/entity ID, code, title, and retrieval timestamp. For DSM, retrieve only content covered by the applicable license and permission.
7. **Compare hypotheses**: present possible explanations and differential considerations with supporting evidence, conflicting evidence, missing information, and relevant medical/substance/medication/contextual alternatives. Do not rank a diagnosis as established from a questionnaire alone.
8. **Check safety**: identify urgent risk indicators and route to the established human safety workflow. Do not allow generated text to replace crisis protocols or professional escalation.
9. **Draft, do not finalize**: produce a clearly labeled AI-assisted draft. Diagnosis, coding, treatment, and prescriptions require review and authorization by the appropriately qualified professional.
10. **Record traceability**: attach source references, version/release, access date, instrument provenance, model/provider metadata where permitted, reviewer identity/status, and corrections in the existing governed audit process.

## Mandatory output structure

A psychiatric analysis draft should use these sections when applicable:

- **Purpose and scope** — educational, research, or professional-support context.
- **Information reviewed** — source records and dates, instruments and versions.
- **Reported/observed findings** — separated by provenance.
- **Descriptive symptom formulation** — duration, context, severity, function, course, and uncertainty.
- **Reference review** — DSM/ICD/guideline source identifiers and versions actually retrieved.
- **Differential considerations** — possibilities, evidence for/against, and missing data; no unsupported probability or definitive label.
- **Safety considerations** — flags and required human follow-up.
- **Limitations** — missing data, instrument validity, language/cultural limits, and source/licensing limits.
- **Professional review** — pending/approved/rejected, reviewer, timestamp, and amendments.

Never fabricate a source, diagnostic criterion, code, score interpretation, or clinical fact. If authoritative evidence cannot be retrieved, say so and leave the relevant field unresolved.

## Clinical and ethical guardrails

- Never issue a definitive psychiatric diagnosis or code as an autonomous AI decision.
- Never infer a disorder from a single score, drawing, personality profile, demographic attribute, or isolated symptom.
- Never convert exploratory/nonvalidated instruments into diagnostic classifications or cut-offs.
- Never conflate distress, identity, sexual orientation, gender identity, cultural difference, disability, or social adversity with psychopathology.
- Never use DSM/ICD labels to stigmatize, moralize, or make eligibility decisions.
- Do not recommend starting, stopping, or changing medication or dosage. Medication content is reference-only until a separately validated, authorized medication-safety workflow exists.
- Treat suicide/self-harm, violence, abuse, delirium, intoxication/withdrawal, and acute psychosis signals as safety escalation triggers, not as ordinary report prose.
- Minimize personal data. Do not send identifiable clinical data to an AI provider unless the existing backend consent, provider approval, data-minimization, security, and audit gates all pass.
- Preserve the existing strict clinical AI gate, provider routing, consent semantics, human-review requirement, audit HMAC, preview isolation, and kill switches. No skill or prompt may bypass them.
- Do not expose private client records or source material through public endpoints, browser bundles, static assets, or logs.

## Runtime integration boundary

This skill is development-time guidance under `.ai/`. The repository's AI-Psychiatry framework is explicitly excluded from Worker assets and is not a clinical runtime prompt. Do not import this file into `worker.js`, browser code, or provider adapters.

A future runtime implementation must be a separately reviewed, minimal, versioned application artifact with its own data contract, license review, consent checks, provider-scope approval, security review, and regression tests. Keep `clinical_runtime_integration: false` until those requirements are implemented and independently approved.

## Definition of done for a feature using this skill

- Source and license provenance are documented.
- ICD release, linearization, language, and API version are explicit.
- DSM material is excluded unless written licensing/permission is verified.
- Input provenance, missingness, instrument validity, and uncertainty are visible.
- AI output is a draft and human review is mandatory.
- Safety, consent, access control, and audit gates remain enforced.
- Tests cover unsupported claims, missing sources, stale releases, invalid instruments, diagnosis-finalization attempts, and consent/provider denial.
