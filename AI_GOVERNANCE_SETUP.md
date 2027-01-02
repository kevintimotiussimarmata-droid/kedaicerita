# Tata kelola AI — KedaiCerita v1.50.0

**Status sinkronisasi runtime: 2 Januari 2027.** Dokumen ini menggantikan catatan konfigurasi lama v1.44. Sumber konfigurasi deklaratif adalah `wrangler.toml`; nilai secret hanya berada pada Cloudflare Worker Secrets dan tidak disimpan di Git.

## Provider AI Assistant umum

Worker produksi mengonfigurasi urutan `deepseek,glm,relink,cloudflare,openai`:
- DeepSeek: secret `DEEPSEEK_API_KEY`, model `deepseek-flash`.
- GLM: secret `GLM_API_KEY`, model `glm-5.3`.
- RelinkGateway: secret `RELINKGATEWAY_API_KEY`, model `deepseek-v4.1`.
- Cloudflare Workers AI: binding `AI`, model `@cf/openai/gpt-oss-20b`.
- OpenAI: secret `OPENAI_API_KEY`, model `gpt-4.1-mini`.

Jalur ini hanya untuk pertanyaan umum tanpa data klien. Jangan memasukkan identitas, jawaban asesmen, jurnal, foto, catatan konseling, rekam klinis, atau informasi kesehatan.

## Provider klinis dan status runtime

Router klinis yang diimplementasikan mengenali ID `gemini`, `grok`, `qwen`, `openrouter`, `xai`, dan `compat`. Konfigurasi runtime Cloudflare yang diselaraskan pada 2 Januari 2027 saat ini menetapkan:
- `ACTIVE_AI_PROVIDERS=deepseek v4.1`
- `CLINICAL_AI_PRIMARY_PROVIDER=deepseek v4.1`
- `CLINICAL_AI_CLINICAL_SCOPE_APPROVED_PROVIDERS=deepseek v4.1`
- `CLINICAL_AI_MEDIA_SCOPE_APPROVED_PROVIDERS=deepseek v4.1`

**Penting:** `deepseek v4.1` bukan provider ID yang dikenali router klinis. Model `deepseek-v4.1` hanya terdaftar sebagai model RelinkGateway untuk AI Assistant umum; itu tidak menyediakan adapter klinis DeepSeek. Karena mismatch ini, permintaan klinis ditolak secara fail-closed dan tidak boleh dianggap sebagai inferensi klinis yang aktif. Flag persetujuan/model Qwen yang ada tidak mengubah provider utama yang dikonfigurasi.

Jangan membuka gerbang klinis atau mengubah allowlist untuk menyamarkan mismatch tersebut. Aktivasi membutuhkan adapter provider yang benar-benar tersedia, ID yang didukung, validasi teknis/model, consent digital spesifik provider dari klien, autentikasi klinisi, sanitasi PII backend, HMAC audit, dan checkpoint sesi. Tidak ada fallback lintas provider tanpa consent.

## Worker secrets — nama saja

Nama secret yang terdeteksi pada Worker produksi:
- `COUNSELOR_NAME`
- `COUNSELOR_PASSWORD`
- `TOKEN_SECRET`
- `DEEPSEEK_API_KEY`
- `GLM_API_KEY`
- `RELINKGATEWAY_API_KEY`
- `OPENAI_API_KEY`

Nilai secret tidak dapat dibaca kembali melalui API Cloudflare. Jangan memasukkannya ke source code, README, workflow, issue, log, atau percakapan. Login menerima `COUNSELOR_NAME` sebagai nama binding legacy; jangan mengasumsikan `COUNSELOR_USERNAME` telah dikonfigurasi.

## Preview dan binding

Worker produksi saat audit melaporkan `PREVIEW_AI_ISOLATED_ENABLED=true`; blok `[previews.vars]` secara eksplisit menetapkan `APP_ENV=preview`, `IS_PREVIEW=true`, dan `PREVIEW_AI_ISOLATED_ENABLED=false`, dengan KV namespace dan Durable Object namespace preview terpisah. Jangan menambahkan secret produksi atau data klien ke preview. Production Worker memakai binding KV `ASESMEN_KV`, assets `ASSETS`, Durable Object `CLIENT_ACCESS_LOCKS`, R2 `DRAWING_PHOTOS`, Workers AI `AI`, dan version metadata `CF_VERSION_METADATA`.

## Verifikasi

```sh
node --check strict-clinical-ai-gate.js
node --check multi-provider-tri-ai.js
node --check worker.js
node --test tests/*.test.js tests/*.test.mjs
```

Jangan menyatakan inferensi klinis aktif hanya karena konfigurasi/secret tersedia. Semua hasil AI klinis yang kelak diizinkan tetap merupakan draf untuk ditinjau profesional, bukan diagnosis otomatis.
