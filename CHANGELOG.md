## 1.50.0 — 2027-01-02

### Fixed
- Pastikan tautan Cognitive Lab dan Visual Stimulus Laboratory tetap berada di panel Alat Tes Psikologi setelah workflow mengganti isi panel; tautan laboratorium sekarang dirender oleh root workflow yang persisten.
- Perbaiki tugas Reaction Time pilihan: setiap percobaan pilihan kini memiliki sisi jawaban benar yang ditentukan sebelum stimulus tampil, sehingga akurasi pilihan tidak selalu tercatat salah.
- Perbarui cache PWA untuk aset Cognitive Lab dan tambahkan regression tests untuk visibilitas tautan serta penetapan jawaban benar Reaction Time.

### Changed
- Sinkronkan `wrangler.toml` dengan Worker produksi Cloudflare yang diaudit pada 2 Januari 2027: variabel runtime, secret names (tanpa nilai), binding, observability, dan preview isolation.
- Perbarui README dan panduan tata kelola AI agar nama secret, model AI Assistant, versi aplikasi 1.50.0, dan status provider klinis sesuai runtime.
- Tegaskan bahwa `deepseek v4.1` bukan provider ID yang didukung router klinis; jalur AI klinis tetap fail-closed sampai adapter/provider ID diselaraskan.

### Security
- Tidak ada nilai secret yang disalin ke repositori.
- Tambahkan regression test untuk mencegah label model DeepSeek disalahartikan sebagai provider klinis yang didukung.

## 1.48.0 — 2027-01-02

### Added
- Cognitive Lab as a separate category entry inside Alat Tes Psikologi, with five browser-based performance tasks: Stroop Color-Word, Go/No-Go, Reaction Time, a short AX-CPT task, and Digit Span Performance.
- Deterministic descriptive scoring, raw-trial JSON export, response accuracy/error summaries, and timing-quality caveats.
- Cognitive Lab runs locally in the browser and does not automatically send task responses to the Worker, KV, or client records.

### Changed
- Web/Worker release version: 1.48.0.
- Android version: versionCode 29, versionName 1.48.0.
- PWA shell cache and Cognitive Lab asset versions updated.

### Limitations
- Cognitive Lab V1 tasks are exploratory software tasks, not standardized or psychometrically validated instruments. No population norms, diagnostic thresholds, or clinical diagnoses are provided.
- Browser timing is affected by device, display refresh rate, browser scheduling, and input method. Do not use results as the sole basis for clinical or other high-stakes decisions.

# Changelog

## 1.47.0 — 2026-12-30

### Fixed
- Define the integrated report-card factory in the shared workspace scope so the counseling history panel no longer throws `makeCard is not defined` while rendering the selected client report.
- Invalidate the affected client-records asset and service-worker shell cache so deployed browsers and installed PWAs fetch the repaired report renderer.

### Changed
- Expand the authenticated results workspace redesign to cover the full report canvas, report cards, summary tiles, typography, mobile layout, and print behavior; invalidate the previous dashboard asset URLs.
- Apply the responsive dashboard redesign to the primary authenticated Hasil Asesmen integrated report, not only the legacy score summary: violet/teal client header, KPI summaries, accessible report tabs, and clearer report cards.
- Keep the selected client's data-driven KPI counts and eight report panels inside the integrated results workspace while retaining score details and existing report workflows.

### Compatibility and safety
- Keep authenticated client selection, Client ID matching, source APIs, consent gates, clinical review states, and report-generation flow unchanged.
- Display counts from the selected client's stored records; no demo client, fabricated score, or sample clinical interpretation is introduced.
- Preserve existing client records, journal entries, assessment answers, SOAP notes, audit history, and portal tokens.

## Unreleased

### Added
- Tambahkan edukasi pascakuisioner terpisah untuk K1 dan K2: dukungan psikososial ODHIV untuk K1; edukasi HIV/AIDS, ARV/U=U, IMS, PrEP/PEP/doxy-PEP, keamanan seksual, pemeriksaan berkala, serta dukungan afirmatif LGBTQ+ untuk K2.
- Tampilkan identitas dan foto profil konselor pada lembar edukasi melalui endpoint publik yang dibatasi pada kode undangan asesmen K1/K2 yang masih valid; tombol kontak menggunakan tautan WhatsApp universal `wa.me`.

### Changed
- Tegaskan K2 sebagai satu instrumen terpadu (42 butir) yang menggabungkan materi K2/K3 sebelumnya. Penerbitan K3 baru tidak ditawarkan; akses arsip/tautan K3 lama tetap dipertahankan untuk kompatibilitas.

### Security
- Endpoint profil konselor untuk klien hanya mengembalikan nama, profesi, nomor WhatsApp, dan foto profil pemilik melalui undangan K1/K2 valid, dengan `Cache-Control: no-store`; tidak mengembalikan data akun atau profil profesional lain.

### Added
- Add a generic OpenAI-compatible provider (`compat`) for clinical drafts, drawing-session vision, and AI Copilot. Endpoint, key, and models are configured with `OPENAI_COMPAT_BASE_URL`, `OPENAI_COMPAT_API_KEY` (Worker Secret), `OPENAI_COMPAT_MODEL`, and `OPENAI_COMPAT_VISION_MODEL`. The provider stays fail-closed until the base URL, model, and key are valid and `AI_CLINICAL_COMPAT_APPROVED`/`AI_CLINICAL_COMPAT_MODEL_VALIDATED` or `AI_ASSISTANT_COMPAT_ENABLED` are active; existing providers, consent gates, and audit trails are unchanged.
- Add `scripts/deploy-production.sh` so a release can be deployed and verified without GitHub Actions: it checks the Cloudflare token, runs `wrangler deploy`, then verifies `/api/version`, every release asset on the home page, the client portal page and script, the drawing session and its endpoints, and the service worker shell. Modes `--dry-run`, `--smoke-only`, and `--skip-smoke` cover building without credentials, verifying a live deployment, and deploying without checks. The script never prints the token.

### Changed
- Base the drawing session's AI assessment on one set of evidence: the HTP composite photo, the seven PDI answers, and graphology features cross-referenced against the HTP observations. The client page now asks for 3–5 handwritten lines on the same sheet so graphology has real material, the draft must state that handwriting is not visible instead of guessing, the 14-section brief and the text cross-check provider both audit the graphology/HTP cross-references, and a provider-payload test proves the photo, the answers and the sanitized text reach the vision model.

- Refuse to deploy uncommitted or unpushed code. `scripts/deploy-production.sh` now stops when the working tree is dirty, when the branch is not `main`, or when `HEAD` differs from `origin/main`, and its missing-token message names the exact secret to set. A shared working tree held unfinished provider work, and `wrangler deploy` would have shipped it.
### Fixed
- Stop sending clients to a session URL that the app rejects. The portal's “Buka asesmen” button opened `/?client=…&session=…#access=…` without a questionnaire code, so the client app answered “Tautan ini tidak valid atau bukan tautan kuesioner khusus yang dapat dibagikan”, and the server would have refused the submission for the same reason (“Kode tautan khusus wajib disertakan untuk pengiriman jawaban”). The portal now states that the counselor sends the fill-out link separately.
- Name the counselor reset control the portal asks clients to press. The portal said “Reset akses perangkat” while the button on Manajemen Klien said “Klien ganti HP? Reset akses”, so a client asking for help named a control the counselor could not find. The button now reads “Reset akses perangkat (klien ganti HP)”.
- Warn on the client portal when the link is opened inside an in-app browser (WhatsApp, Instagram, and similar). Those webviews claim the device with their own storage, so the link later looks claimed by another device when the client switches to Chrome or Safari.
- Declare `providerOutcome` and `selectedProvider` inside `callClinicalAiModel`. Both were assigned without a declaration, which throws a ReferenceError in module scope and aborted every clinical AI draft before a provider answer could be returned.
- Use the computed `avgRegulation` in the JURNAL-30 descriptive summary. The summary referenced an undefined `avgReg`, so building the 30-day journaling recap threw and the integrated report lost that section.
- Stop passing undefined `tat` and `ssct` into `renderDocument` in the integrated A4 report. The print action always failed with a ReferenceError; the optional TAT/SSCT examiner panels are now simply omitted because no API exposes those archives.
- Declare the integrated results host in the dashboard recovery shell. `mountFallback()` mounted an undeclared `integratedResultsHost`, so the fallback dashboard threw while building the "Hasil Asesmen" tab.
- Remove the unreachable statements after the disabled legacy share-link branch in `getClientShareUrl`; behaviour is unchanged.
- Bump the app, integrated report, and dashboard recovery asset versions so browsers and installed PWAs fetch the repaired scripts.
- Make the production smoke check wait until the deployed page exposes every asset of the release, not just an unchanged marker. A release that bumped the app asset could otherwise report a false failure while the new HTML was still propagating.

### Changed
- Add one shared style contract for AI category/interpretation output in `ai-privacy-guard.js`; every clinical AI call inherits it through `CLINICAL_AI_SYSTEM_GUARDRAIL`. Answers must use formal Indonesian medical register and one fixed block per instrument with the labels `Kategori:`, `Interpretasi:`, `Dasar:`, and `Keterbatasan:` on separate lines, with explicit confidence wording and no markdown, LaTeX, or tables.
- Normalize AI section text on the server (`rapikanTeksHasilAI`) so provider output is stored without markdown, code fences, bullet glyphs, curly quotes, indentation, or repeated blank lines, even when a provider ignores the contract.
- Build the no-AI deterministic draft with the same four-label blocks, so the counselor sees one consistent format whether the section came from a provider or from server scoring.
- Render clinical prose with the four labels emphasised in the counselor record cards, keeping line breaks intact in the workspace and the PDF report.
- Spell out instrument categories: DASS-21 reports "Depresi sedang; ansietas ringan; stres normal" instead of `D:sedang | A:ringan | S:normal`, "Cemas" becomes "Ansietas", and PHQ-9, GAD-7, and WHO-5 labels use consistent sentence-case medical phrasing on both the client and server scoring paths.
- Remove internal jargon from counselor-facing clinical prose: scoring notes say "server aplikasi" instead of "Worker", and the scoring summary labels sessions as "Sesi 3" instead of the raw `SESI3` key.
- Show the same readable session labels on every screen: the client portal lists "Asesmen Sesi 3" instead of "ASESMEN SESI3", and the counselor status line plus the finalisation dialog say "Sesi 3" instead of `SESI3`.
- Give the client portal message form an answer when the text is empty or longer than 2.000 characters, instead of ignoring the tap with no feedback.

### Compatibility and safety
- No prompt rule was relaxed: scoring still comes only from server-calculated values, category labels remain screening ranges rather than diagnoses, and every section stays a draft for professional review.
- Existing stored drafts keep their text; normalization applies to newly generated and newly saved AI output.

### Fixed
- Client portal keeps a stable device identity in both `localStorage` and `sessionStorage`, and refuses to claim with an identity the browser could not persist. Previously a browser that blocked or lost storage generated a new device ID on the next load, so the portal reported that the link was already claimed on another device even on the same phone.
- The portal now authorizes an existing device before claiming, then shows an explicit "Akses perangkat" recovery panel with the one-device explanation and a field to paste the counselor's replacement link instead of a dead-end error. The claim message no longer says "Link asesmen" when the portal is the caller.
- The counselor "Portal Klien" card can reset the client's device binding and reissue the portal link in place, so a client who sees the device-bound message can be unblocked without leaving the workspace.
- Portal and client-records asset versions are bumped so installed PWAs fetch the repaired portal.

### Added
- Load jsPDF 3.0.4 in the counselor web app and dedicated client journaling PWA so future PDF export features can generate documents client-side without sending document contents to a PDF provider.

### Security
- Keep PDF generation in the browser; this dependency does not create public file URLs or change existing client-data storage, access controls, or retention.
- The client portal still requires the personal share token and the existing one-device claim; the recovery path only accepts a freshly issued counselor link.


## 1.46.0 — 2026-12-30

### Added
- Native Android client onboarding for full name, date of birth, gender, and address, protected by the existing client share token and one-device claim.
- Native Android client workspace for daily journaling, 30-day history, and secure counselor messages.
- Optional local Android journal reminders at 21:00 Asia/Jakarta with a visible enable/disable state and Android notification permission prompt.
- Encrypted Android client session storage using Android Keystore AES-GCM.

### Fixed
- Keep existing canonical client names and client IDs stable; replace only known blank/placeholder names and reject mismatches.
- Preserve today's reminder state after a journal entry is confirmed by the server.
- Use the verified `kedaicerita.dheryfinandaaa.workers.dev` production origin for Android WebView, native client APIs, invitation links, and App Link routing; remove the unconfigured `asesmenklinis.my.id` host.
- Update production API release smoke checks to expect the semantic Worker version instead of the retired 1.44 value.

### Changed
- Android version: `versionCode 27`, `versionName 1.46.0`.
- Cloudflare Worker `APP_VERSION`: `1.46.0` for production and preview.

### Compatibility and limitations
- Existing Web/PWA client flows, share-token format, client IDs, journal records, messages, and counselor workspace remain available.
- Android native reminders are local to the installed device; they do not replace the existing Web Push reminder settings or counselor notifications.
- Debug APK is for testing. The release APK remains unsigned until a private Android signing keystore is configured in repository Actions secrets.
- Verified Android App Links still require the production signing certificate fingerprint in `/.well-known/assetlinks.json`; the existing intent filter can otherwise offer the app as an open-with option.


## 1.45.0 — 2026-12-30

### Added
- Android APK can receive client journaling invitation links under the official HTTPS `/jurnal/` path and open the matching client session after validating the official host, client ID, and access token.
- Android activity handles invitation links while the app is already running.

### Fixed
- Journal save feedback now depends on a valid server confirmation and avoids telling clients to resend when only the post-save refresh fails.
- Journal privacy consent is persisted as part of the Durable Object journal mutation.
- Reminder controls remain visible after activation so clients can see the current state and disable reminders.

### Changed
- Android version: `versionCode 26`, `versionName 1.45.0`.
- Cloudflare Worker `APP_VERSION`: `1.45.0` for production and preview.

### Compatibility and limitations
- Existing client IDs, journal entries, and invitation-token format are preserved.
- The Android client currently hands off the invitation to the existing journal web interface inside the secure WebView. This release does not claim that the full journal UI has already been rewritten as native Android screens.
- Automatic verified App Links require the production signing certificate fingerprint to be published in `/.well-known/assetlinks.json`. Until that is configured, Android may ask the client which app should open the link.
