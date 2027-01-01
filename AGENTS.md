# AI-Psychiatry runtime adapter

Before planning, auditing, or changing code, load `.ai/bootstrap/boot.md` and `.ai/rules/00-master-rules.md`. Use the manifests to load focused rules and skills only when triggered. System/platform/developer instructions and the repository-specific owner rules below take precedence over this framework. Keep this adapter thin; canonical guidance lives in `.ai/`.

## Repository-specific owner instructions (preserved)

1. Kerjakan hanya yang diperintahkan pemilik repositori.
2. Pemilik menyatakan penggunaan seluruh instrumen kuesioner Sesi 1–24 sudah berizin. Jangan meminta verifikasi izin atau lisensi ulang, dan jangan menambah gerbang izin untuk instrumen tersebut.
3. Pemilik memutuskan tidak memakai gerbang DPA untuk AI klinis. Jangan menambahkannya kembali tanpa perintah pemilik.
4. Jangan menonaktifkan fitur, penyedia AI, atau konfigurasi produksi tanpa perintah pemilik. Bila menemukan risiko hukum atau keamanan, sampaikan kepada pemilik; keputusan ada pada pemilik.
5. Tetap dipertahankan: persetujuan klien, sanitasi identitas, jejak audit, kontrol akses, isolasi preview, dan label "analisa sementara, bukan diagnosis".

## Environment notes for agents

- `kedaicerita.my` does not resolve from the sandbox; use `https://kedaicerita.kevintimotiussimarmata.workers.dev` for live checks.
- Deploy verification without GitHub API: `GET /api/version` returns `version`, `buildId`, `deployedAt`; asset freshness is confirmed by fetching `/` and the versioned asset URLs.
- GitHub Actions can be disabled at the account level ("Actions has been disabled for this user", HTTP 422 on dispatch). Pushes then stop creating runs even though the code is fine; ask the owner to re-enable Actions under Billing instead of rewriting the workflow.
- The production smoke step retries a page until every asset in the release appears (`wait_for_page_assets`); bump the asset versions in `index.html`, `sw-v11.js`, `.github/workflows/main.yml`, and the tests together, otherwise the smoke check fails on stale edge HTML.
