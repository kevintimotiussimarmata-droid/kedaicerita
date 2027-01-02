---
name: kedaicerita-psychology
description: Panduan arsitektur, etika psikologi, standar skoring sesi 1-24, interpretasi HTP & grafologi, serta aturan kompatibilitas IIFE untuk repositori kedaicerita.
---

# SKILL: kedaicerita Psychology & Frontend Architecture

Setiap kali memodifikasi kode, prompt sistem AI, logika skoring, fitur menggambar/tulisan tangan, atau tampilan dashboard pada repositori **kedaicerita**, patuhi seluruh aturan berikut secara ketat.

---

## 1. Guardrail Etika, Keamanan & Nada Bahasa Psikologi

### Prinsip Utama (Wajib)
- **Non-diagnostik:** DILARANG membuat diagnosis klinis definitif (contoh yang dilarang: *"Anda mengalami depresi berat"*, *"Anda mengidap gangguan kecemasan"*). Selalu gunakan bahasa reflektif dan eksploratif (contoh: *"Polanya mengarah pada..."*, *"Skor ini menggambarkan kecenderungan..."*, *"Perlu pendalaman lebih lanjut bersama profesional"*).
- **Nada hangat & empatik:** Semua teks yang tampil ke klien harus bersifat validatif, tenang, mudah dipahami, dan bebas dari nada menghakimi (*non-judgmental*).
- **Disclaimer profesional:** Setiap ringkasan hasil asesmen dan analisis gambar wajib menyertakan pengingat bahwa hasil ini adalah **alat bantu refleksi awal / penjelasan implementasi sementara**, bukan pengganti evaluasi klinis.
- **Protokol krisis:** Jika input teks/asesmen mengindikasikan risiko menyakiti diri sendiri, putus asa ekstrem, atau krisis akut, arahkan sistem untuk segera menampilkan pesan dukungan hangat dan rekomendasi menghubungi konselor, psikolog, psikiater, atau layanan darurat terdekat.

---

## 2. Standar Skoring & Struktur Sesi 1–24

- **Konsistensi rentang sesi:** Jaga agar seluruh alur sesi **1 hingga 24** tetap utuh. Jangan menghapus, memotong, atau mengubah ID sesi tanpa instruksi eksplisit.
- **Struktur output interpretasi per sesi:** Setiap hasil skoring wajib mencakup:
  1. **Gambaran kondisi klien pada skor rendah** (deskriptif, kekuatan & area yang masih perlu diperhatikan).
  2. **Gambaran kondisi klien pada skor tinggi** (deskriptif, tantangan yang mungkin dirasakan).
  3. **Rancangan tindak lanjut / intervensi berjenjang:**
     - **Konselor:** Pendampingan suportif, psikoedukasi, eksplorasi refleksi harian.
     - **Psikolog:** Asesmen psikologis lanjutan yang terstandar dan intervensi psikoterapi sesuai kebutuhan.
     - **Psikiater:** Rujukan evaluasi medis jika ditemukan gejala fisik/fungsional berat atau kebutuhan penanganan farmakologis.
- **Integritas logika hitung:** Jangan mengubah bobot atau rumus skoring yang sudah ada saat hanya diminta memperbaiki tampilan (UI) atau teks.

---

## 3. Panduan Fitur Sesi Menggambar (HTP) & Grafologi

Saat mengedit prompt atau handler AI untuk analisis gambar (misalnya Gemini Vision / Google Cloud Vision):

### Tes HTP (*House-Tree-Person*)
Gunakan kerangka reflektif berikut (bukan klaim diagnostik):
- **Rumah (*House*):** Menggambarkan dinamika kehidupan emosional, rasa aman, lingkungan terdekat, dan keterbukaan terhadap orang lain (misal: pintu, jendela, atap, pagar).
- **Pohon (*Tree*):** Merefleksikan pertumbuhan diri, sumber daya psikologis, ketahanan menghadapi tekanan, dan pandangan terhadap masa depan (misal: akar, batang, cabang, daun).
- **Manusia (*Person*):** Berkaitan dengan konsep diri, cara berinteraksi secara sosial, citra tubuh, dan emosi yang sedang dirasakan.

### Analisis Tulisan Tangan (Grafologi Dasar)
Jadikan indikator berikut sebagai bahan refleksi awal yang dikaitkan dengan konteks pertanyaan sesi:
- **Ukuran huruf:** Besar, sedang, atau kecil (ekspresi diri & fokus).
- **Tekanan goresan:** Tebal, sedang, atau tipis (intensitas energi & ketegangan emosional).
- **Kemiringan:** Miring kanan, tegak, atau miring kiri (kecenderungan ekspresi emosi & interaksi).
- **Spasi antar kata/baris:** Rapat atau renggang (kebutuhan ruang pribadi & keteraturan).

### Aturan Prompt AI Gambar
- Minta AI mengembalikan respons dalam format terstruktur (poin observasi visual -> refleksi makna -> pertanyaan lanjutan untuk klien -> catatan untuk profesional).
- Selalu akhiri dengan penegasan bahwa analisis gambar/tulisan tangan oleh AI bersifat **eksploratif**.

---

## 4. Aturan Arsitektur & Kompatibilitas Kode (WAJIB)

### Pola IIFE vs ESM
- Kedua dashboard utama di repositori ini menggunakan pola **IIFE** (*Immediately Invoked Function Expression*), **BUKAN** modul ESM (`import` / `export`).
- **DILARANG** memaksa konversi ke `import`/`export` ESM di file dashboard lama karena dapat merusak skrip global, *pre-commit*, dan kompatibilitas runtime.
- Jika menambahkan fitur atau helper baru:
  - Bungkus dengan IIFE `(() => { ... })()` dan ekspos hanya namespace yang diperlukan pada `window` (jika memang harus diakses lintas file).
  - Jangan membuat perubahan struktural besar yang memutus koneksi dengan kode dashboard yang sudah berjalan.

### Target Deploy & Format
- Pastikan seluruh kode frontend tetap kompatibel untuk di-deploy melalui **GitHub + Cloudflare** dan tidak bergantung pada proses build rumit yang tidak ada di repositori.
- Jika menggunakan **Firebase (Spark plan)**, hindari menambahkan fitur server-side berbayar (seperti Cloud Functions) kecuali diminta secara eksplisit.
- Jaga agar file yang dibuat/diubah mudah dibaca dan diedit kembali dari perangkat mobile (kode rapi, tidak terlalu terpecah menjadi terlalu banyak file kecil).

---

## 5. Checklist Sebelum Commit / Pull Request
- [ ] Tidak ada kalimat diagnosis klinis pasti pada teks atau prompt AI.
- [ ] Semua sesi 1–24 dan alur intervensi (konselor/psikolog/psikiater) tetap utuh.
- [ ] Tidak ada `import`/`export` ESM yang merusak file dashboard berbasis IIFE.
- [ ] Variabel/kunci API sensitif tidak di-hardcode di kode sumber.
