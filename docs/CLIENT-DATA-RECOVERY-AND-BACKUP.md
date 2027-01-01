# Pemulihan Data Klien dan Backup Terenkripsi

## Perlindungan data lama

- Jangan reset namespace `ASESMEN_KV`, Durable Object `CLIENT_ACCESS_LOCKS`, atau ID klien.
- Registry klien kini menggunakan indeks Durable Object pada jalur pemuatan dashboard. Pemindaian prefix `client:`, `journal30:`, dan `submission:` berjalan bertahap melalui Cron dan menyimpan cursor setelah sinkronisasi berhasil.
- Klien yang hanya memiliki `journal30:<clientId>` dapat memperoleh rekaman dasar `client:<clientId>` secara idempoten ketika konselor membuka klien. Operasi ini hanya membuat rekaman jika belum ada; tidak menimpa rekaman yang telah tersimpan dan tidak menghapus jurnal.
- Jawaban legacy yang valid, termasuk jawaban parsial yang dapat dipertahankan, di-backfill tanpa mengganti jawaban yang lebih baru.

## Backup otomatis Cloudflare + Firebase + Supabase

Backup dinonaktifkan secara default sampai seluruh konfigurasi selesai. Setelah diaktifkan, Cron Worker memproses satu halaman KV kecil dan maksimal lima Durable Object per pemanggilan. Snapshot dilanjutkan memakai cursor dan dimulai ulang 24 jam setelah snapshot sebelumnya selesai.

Setiap payload dienkripsi di Worker menggunakan AES-256-GCM sebelum dikirim ke Firestore dan Supabase Storage. Nama key, nilai KV, metadata, dan masa berlaku berada di dalam payload terenkripsi. Dokumen Firestore dan nama objek Supabase hanya menggunakan hash key, indeks chunk, dan metadata teknis. Snapshot juga mencakup state Durable Object pada registry dan setiap ID klien yang terdaftar.

### Persiapan Firebase

1. Buat proyek Firebase dan aktifkan Cloud Firestore (Native mode).
2. Buat service account khusus backup dengan izin minimum untuk membaca/menulis dokumen Firestore (misalnya peran Datastore User).
3. Simpan Project ID, email service account, dan private key PKCS#8. Jangan memasukkan private key ke repositori atau frontend.

### Persiapan Supabase

1. Buat proyek Supabase.
2. Buat Storage bucket bernama `kedaicerita-backups`.
3. Pastikan bucket bersifat **private**, bukan public.
4. Siapkan Project URL dan service-role key. Service-role key hanya boleh menjadi Worker Secret.

### Konfigurasi Cloudflare Worker

Atur Worker Variable:

- `BACKUP_ENABLED=true`
- `FIREBASE_PROJECT_ID=<project-id>`
- `FIREBASE_CLIENT_EMAIL=<service-account-email>`
- `SUPABASE_URL=https://<project-ref>.supabase.co`
- `SUPABASE_BACKUP_BUCKET=kedaicerita-backups` (opsional; ini nilai default)

Atur Worker Secrets:

- `FIREBASE_PRIVATE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `BACKUP_ENCRYPTION_KEY`

Buat kunci enkripsi acak 32 byte, misalnya dengan `openssl rand -base64 32`, lalu simpan salinannya secara offline di pengelola rahasia yang aman. Kehilangan kunci ini berarti backup tidak dapat didekripsi. Jangan mengganti kunci tanpa strategi rotasi dan retensi untuk snapshot lama.

### Perilaku dan batasan

- Backup hanya berjalan setelah semua variabel dan secret tersedia. Jika belum lengkap, proses berhenti tanpa mengubah data klien.
- Kegagalan salah satu tujuan tidak memajukan cursor; batch akan dicoba lagi dan penulisan menggunakan ID dokumen/objek deterministik agar retry bersifat idempoten.
- Tidak ada penghapusan otomatis snapshot lama. Terapkan retensi setelah prosedur restore diuji.
- Backup Firestore ini adalah mirror aplikasi terenkripsi, bukan fitur managed export/backup Firestore.
- Pemulihan registry dan rekaman jurnal lama tetap bersumber dari KV/DO produksi; backup eksternal bukan pengganti pemulihan tersebut. PR ini belum menyediakan prosedur impor otomatis dari snapshot eksternal; uji dekripsi dan restore di lingkungan terpisah tetap diperlukan sebelum backup dipakai untuk disaster recovery.
- Uji restore ke proyek/bucket terpisah sebelum menjadikan backup sebagai prosedur disaster recovery. Jangan mengimpor langsung ke produksi sebelum rekonsiliasi ID dan checksum selesai.
