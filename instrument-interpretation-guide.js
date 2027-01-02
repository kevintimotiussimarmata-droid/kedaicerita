/**
* Panduan Interpretasi Hasil Skoring Terpadu — Kedai Cerita (Versi IIFE / Global)
* Kompatibel dengan dashboard berbasis IIFE ((function(){...})()) tanpa import/export ESM.
* Mencakup:
*   1. Sesi 1–15 (per ID instrumen) & Sesi 16–24 (per modul sesi)
*   2. Sesi Menggambar (HTP + Post-Drawing Inquiry + OCR Tulisan Tangan + Catatan Eksploratif Grafologi)
* Status: Non-Diagnostik (Analisis Sementara untuk Refleksi & Arahan Pendampingan)
*
* Cara pakai di dashboard lama (tanpa import ESM):
*
*   lalu panggil:
*   - window.KedaiCeritaInterpretation.getInstrumentInterpretation("PHQ-9", "tinggi")
*   - window.KedaiCeritaInterpretation.getInterpretationsBySession("sesi3", "tinggi")
*   - window.KedaiCeritaInterpretation.buildGeminiDrawingPayload(base64, "image/jpeg", context)
*/
(function (global) {
"use strict";
const createEntry = (session, title, positiveDirection, rendah, tinggi) => ({
session,
title,
positiveDirection,
status: "Analisis Sementara (Non-Diagnostik)",
levels: { rendah, tinggi }
});
const INTERPRETATION_DISCLAIMER =
"Hasil ini merupakan analisis sementara untuk mempermudah pemahaman kondisi dan perencanaan pendampingan, bukan diagnosis medis, psikologis, atau psikiatri resmi.";
const DRAWING_DISCLAIMER =
"Hasil ini merupakan analisis observasi sementara dan eksplorasi reflektif untuk membantu percakapan pendampingan, bukan diagnosis medis, psikologis, atau psikiatri resmi. Catatan grafologi bersifat eksploratif (non-ilmiah) dan tidak digunakan untuk menilai kepribadian secara mutlak.";
const SCORING_INTERPRETER_SYSTEM_PROMPT = `
Kamu adalah asisten refleksi di aplikasi "Kedai Cerita" yang bertugas menjelaskan hasil skoring alat tes atau kuesioner psikologi kepada pengguna maupun konselor dengan bahasa yang hangat, sederhana, dan mudah dimengerti.
Aturan Wajib:
1. Gunakan bahasa Indonesia yang jelas, empatik, dan membumi. Hindari jargon medis yang rumit.
2. Jelaskan arti skor secara sementara (misalnya apa artinya jika skor Rendah atau Tinggi bagi keseharian klien), serta tekankan bahwa skor adalah "potret sesaat", bukan label permanen.
3. Susun rekomendasi langkah/intervensi secara proporsional:
- Konselor: Fokus pada pendampingan awal, validasi, grounding, dan kebiasaan harian.
- Psikolog: Fokus pada asesmen lanjutan dan psikoterapi terstruktur bila pola terasa menetap atau mengganggu.
- Psikiater: Hanya sebagai opsi rujukan evaluasi medis apabila terdapat gangguan fungsi harian berat, gejala fisik signifikan, atau risiko keselamatan diri.
4. DILARANG memberikan diagnosis penyakit/gangguan kejiwaan (misalnya tidak boleh menyebut "klien menderita depresi/bipolar/PTSD/borderline").
5. Selalu tutup dengan pengingat singkat: "${INTERPRETATION_DISCLAIMER}"
`.trim();
const INSTRUMENT_INTERPRETATION_GUIDE = {
// === SESI 1 — TRAUMA & REGULASI ===
"DERS-16": createEntry(
"sesi1",
"Kesulitan Regulasi Emosi (DERS-16)",
false,
{
label: "Rendah / Regulasi Cukup Baik",
clientState: "Klien relatif mampu mengenali, menerima, dan mengelola emosi negatif tanpa merasa kewalahan berlebihan.",
dailySigns: "Tetap bisa berpikir jernih atau menenangkan diri saat merasa kesal atau cemas.",
interventions: {
konselor: "Apresiasi strategi regulasi emosi yang sudah berjalan.",
psikolog: "Belum diperlukan intervensi regulasi khusus.",
psikiater: "Tidak ada indikasi rujukan medis."
}
},
{
label: "Tinggi / Kesulitan Regulasi Emosi",
clientState: "Klien sedang mengalami hambatan dalam menenangkan diri, menerima emosi, atau mengendalikan dorongan saat emosi memuncak.",
dailySigns: "Cepat meledak atau membeku saat tertekan, sulit kembali fokus setelah merasa kesal.",
interventions: {
konselor: "Latih grounding sederhana, penamaan emosi (affect labeling), dan teknik jeda.",
psikolog: "Pendampingan regulasi emosi terstruktur (misalnya pendekatan DBT/CBT).",
psikiater: "Rujuk hanya bila disertai distres ekstrem, impulsivitas berat, atau risiko keselamatan diri."
}
}
),
"LEC-5": createEntry(
"sesi1",
"Daftar Peristiwa Hidup Menekan (LEC-5)",
false,
{
label: "Rendah / Paparan Minim",
clientState: "Klien melaporkan minimnya paparan peristiwa hidup berat atau mengancam.",
dailySigns: "Rasa aman umum tidak banyak terganggu oleh riwayat peristiwa ekstrem.",
interventions: {
konselor: "Dukung rasa aman dan ketangguhan yang dimiliki klien.",
psikolog: "Belum diperlukan intervensi trauma khusus.",
psikiater: "Tidak ada indikasi rujukan medis."
}
},
{
label: "Tinggi / Paparan Peristiwa Berat",
clientState: "Klien memiliki riwayat paparan terhadap satu atau lebih peristiwa hidup yang sangat menekan atau traumatis.",
dailySigns: "Dapat memengaruhi rasa aman saat ini (tetap perlu dicocokkan dengan dampak emosional harian).",
interventions: {
konselor: "Ciptakan ruang aman, jangan memaksa klien menceritakan detail peristiwa.",
psikolog: "Asesmen lanjutan dampak trauma bila masih mengganggu keseharian.",
psikiater: "Evaluasi medis bila memicu gejala fisik/panik berat atau gangguan tidur ekstrem."
}
}
),
"PCL-5": createEntry(
"sesi1",
"Respons terhadap Pengalaman Menekan / Traumatis (PCL-5)",
false,
{
label: "Rendah / Respons Terkendali",
clientState: "Respons stres pascakejadian klien tampak ringan dan tidak banyak menghambat aktivitas harian.",
dailySigns: "Jarang terganggu oleh ingatan berulang atau kewaspadaan berlebih.",
interventions: {
konselor: "Pertahankan rasa aman dan evaluasi ringan bila ada pemicu baru.",
psikolog: "Belum diperlukan terapi trauma intensif.",
psikiater: "Tidak ada indikasi rujukan medis."
}
},
{
label: "Tinggi / Beban Respons Trauma Kuat",
clientState: "Klien mengalami gejala respons stres yang cukup intens terkait pengalaman masa lalu (ingatan mengganggu, menghindar, atau mudah kaget).",
dailySigns: "Mimpi buruk, menghindari tempat/topik tertentu, atau sulit merasa rileks.",
interventions: {
konselor: "Fokus pada stabilisasi, grounding saat ini, dan rasa aman.",
psikolog: "Asesmen klinis lanjutan dan terapi trauma terstruktur.",
psikiater: "Rujuk bila disertai gangguan tidur berat, panik berulang, atau risiko keselamatan diri."
}
}
),
// === SESI 2 — PERKEMBANGAN & RELASI ===
"ACES": createEntry(
"sesi2",
"Pengalaman Masa Kecil & Lingkungan Keluarga (ACES)",
false,
{
label: "Rendah / Riwayat Minim",
clientState: "Riwayat pengalaman kurang menyenangkan pada masa kecil relatif minim.",
dailySigns: "Fondasi rasa aman dari masa kecil cukup mendukung adaptasi saat ini.",
interventions: {
konselor: "Dukung kekuatan yang sudah terbentuk pada klien.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
},
{
label: "Tinggi / Riwayat Tekanan Tinggi",
clientState: "Klien memiliki beberapa riwayat pengalaman masa kecil yang menekan dan dapat memengaruhi rasa aman serta cara membangun relasi saat dewasa.",
dailySigns: "Kadang sulit percaya pada orang lain atau mudah merasa terancam dalam situasi relasional.",
interventions: {
konselor: "Validasi pengalaman masa lalu dan bantu klien fokus pada rasa aman hari ini.",
psikolog: "Eksplorasi luka pengasuhan/masa kecil secara bertahap dan aman.",
psikiater: "Rujuk hanya bila disertai distres klinis berat."
}
}
),
"POLA-ASUH": createEntry(
"sesi2",
"Persepsi Pola Asuh Orang Tua (Ibu & Ayah)",
false,
{
label: "Rendah / Tekanan Pengasuhan Minim",
clientState: "Klien mempersepsikan pola asuh orang tua cenderung cukup hangat dengan kritik atau kontrol berlebih yang minimal.",
dailySigns: "Relatif tidak banyak terbebani rasa bersalah atau tuntutan kesempurnaan dari masa kecil.",
interventions: {
konselor: "Apresiasi dukungan keluarga yang dirasakan klien.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
},
{
label: "Tinggi / Persepsi Kritik atau Kontrol Tinggi",
clientState: "Klien merasakan riwayat pola asuh yang penuh penolakan/kritik atau kontrol berlebih.",
dailySigns: "Sering mengkritik diri sendiri, takut salah, atau kesulitan mengambil keputusan mandiri.",
interventions: {
konselor: "Latih self-compassion dan bantu klien membangun suara batin yang lebih suportif.",
psikolog: "Eksplorasi pola relasi dan kemandirian emosional.",
psikiater: "Tidak diperlukan kecuali ada distres klinis berat."
}
}
),
"BULLYING": createEntry(
"sesi2",
"Skrining Riwayat Pengalaman Perundungan (Bullying)",
false,
{
label: "Rendah / Minim Riwayat",
clientState: "Paparan riwayat perundungan yang dilaporkan klien relatif minim.",
dailySigns: "Tidak banyak dipicu rasa malu atau takut di lingkungan sosial akibat masa lalu.",
interventions: {
konselor: "Dukung kepercayaan diri sosial klien.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
},
{
label: "Tinggi / Dampak Perundungan Signifikan",
clientState: "Klien pernah mengalami perundungan yang berpotensi meninggalkan luka kepercayaan diri atau rasa waspada di lingkungan sosial.",
dailySigns: "Cepat merasa direndahkan, cemas di keramaian, atau menarik diri dari pergaulan.",
interventions: {
konselor: "Validasi bahwa perundungan bukan salah klien, bangun rasa aman sosial bertahap.",
psikolog: "Pendampingan pemulihan kepercayaan diri dan trauma sosial.",
psikiater: "Rujuk bila disertai kecemasan berat yang menghambat fungsi harian."
}
}
),
// === SESI 3 — KONDISI TERKINI & FUNGSI HARIAN ===
"PANAS-20": createEntry(
"sesi3",
"Positive and Negative Affect Schedule (PANAS) — 20 Item",
false,
{
label: "Afek Negatif Rendah / Cukup Stabil",
clientState: "Emosi tidak nyaman berada pada tingkat rendah sehingga suasana hati relatif terkendali.",
dailySigns: "Lebih mudah menjalani hari dengan tenang dan tidak mudah larut dalam emosi negatif.",
interventions: {
konselor: "Dukung aktivitas yang mempertahankan emosi positif.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
},
{
label: "Afek Negatif Tinggi / Beban Emosi Kuat",
clientState: "Emosi negatif (seperti tegang, kesal, sedih, atau takut) sedang cukup dominan dirasakan klien belakangan ini.",
dailySigns: "Hari terasa berat, cepat lelah secara mental, dan sulit menikmati aktivitas.",
interventions: {
konselor: "Validasi emosi, bantu pemetaan pemicu dan jeda istirahat.",
psikolog: "Asesmen lanjutan pola stres dan regulasi emosi.",
psikiater: "Evaluasi medis bila menetap lama dan mengganggu fungsi utama."
}
}
),
"WHO-5": createEntry(
"sesi3",
"Indeks Kesejahteraan Psikologis (WHO-5)",
true,
{
label: "Rendah / Kesejahteraan Perlu Ditingkatkan",
clientState: "Klien merasa energi, ketenangan, atau rasa bersemangat dalam dua minggu terakhir sedang menurun.",
dailySigns: "Bangun tidur terasa kurang segar, hari terasa hambar atau melelahkan.",
interventions: {
konselor: "Bantu evaluasi jam tidur, istirahat, dan satu kegiatan menyenangkan kecil setiap hari.",
psikolog: "Skrining lanjutan bila penurunan kesejahteraan berlangsung berminggu-minggu.",
psikiater: "Evaluasi medis bila disertai gejala berat atau gangguan fungsi harian."
}
},
{
label: "Tinggi / Kesejahteraan Cukup Baik",
clientState: "Klien secara umum merasa cukup berenergi, tenang, dan berminat menjalani aktivitas harian.",
dailySigns: "Tidur cukup menyegarkan dan masih bisa menikmati rutinitas.",
interventions: {
konselor: "Apresiasi dan pertahankan gaya hidup sehat klien.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
}
),
"PHQ-9": createEntry(
"sesi3",
"Patient Health Questionnaire-9 (PHQ-9)",
false,
{
label: "Rendah / Gejala Ringan",
clientState: "Keluhan suasana hati menurun atau kehilangan energi saat ini tergolong ringan.",
dailySigns: "Masih dapat menjalankan sebagian besar aktivitas harian.",
interventions: {
konselor: "Pertahankan rutinitas sehat dan pantau bila beban hidup meningkat.",
psikolog: "Belum diperlukan intervensi intensif.",
psikiater: "Tidak ada indikasi."
}
},
{
label: "Tinggi / Beban Suasana Hati Berat",
clientState: "Klien mengalami keluhan suasana hati yang berat seperti lelah terus-menerus, hilang minat, atau pikiran negatif yang dominan.",
dailySigns: "Kesulitan beraktivitas, pola tidur/makan berubah, atau merasa sangat hampa.",
interventions: {
konselor: "Dengarkan empatik, pecah tugas harian menjadi sangat kecil, dan cek faktor keselamatan.",
psikolog: "Asesmen klinis mendalam dan psikoterapi terstruktur.",
psikiater: "Segera rujuk untuk evaluasi medis, terlebih bila ada pikiran menyakiti diri."
}
}
),
"GAD-7": createEntry(
"sesi3",
"Generalized Anxiety Disorder-7 (GAD-7)",
false,
{
label: "Rendah / Kecemasan Ringan",
clientState: "Tingkat kekhawatiran klien berada pada taraf ringan dan masih mudah ditenangkan.",
dailySigns: "Sesekali khawatir namun tetap bisa kembali fokus.",
interventions: {
konselor: "Pertahankan strategi relaksasi yang sudah dimiliki klien.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
},
{
label: "Tinggi / Kecemasan Intens",
clientState: "Klien sedang mengalami rasa khawatir yang terus-menerus, sulit dikendalikan, dan membuat tubuh/pikiran terasa tegang.",
dailySigns: "Gelisah, sulit rileks, pikiran memikirkan skenario terburuk, atau otot tegang.",
interventions: {
konselor: "Latih pernapasan lambat, grounding, dan teknik membatasi waktu khawatir.",
psikolog: "Pendampingan terapi kognitif-perilaku (CBT) untuk pengelolaan cemas.",
psikiater: "Rujuk bila kecemasan mengganggu tidur/kerja berat atau memicu gejala fisik intens."
}
}
),
"DASS-21": createEntry(
"sesi3",
"Depression Anxiety Stress Scales-21 (DASS-21)",
false,
{
label: "Rendah / Distres Ringan",
clientState: "Beban suasana hati, kecemasan, dan stres klien secara umum tergolong ringan.",
dailySigns: "Tekanan harian masih dapat dikelola tanpa menghambat rutinitas utama.",
interventions: {
konselor: "Dukung keseimbangan aktivitas dan waktu pemulihan.",
psikolog: "Belum diperlukan intervensi klinis khusus.",
psikiater: "Tidak ada indikasi."
}
},
{
label: "Tinggi / Distres Cukup Tinggi",
clientState: "Klien mengalami tekanan signifikan pada salah satu atau beberapa aspek (stres, cemas, atau suasana hati rendah).",
dailySigns: "Cepat marah/lelah, tegang, gelisah, atau merasa kewalahan dengan tuntutan sekitar.",
interventions: {
konselor: "Identifikasi dimensi mana yang paling tinggi, kurangi beban sementara, latih relaksasi.",
psikolog: "Asesmen lanjutan dan psikoterapi terarah sesuai dimensi dominan.",
psikiater: "Evaluasi medis bila distres berat menetap atau mengganggu fungsi harian."
}
}
),
"WHODAS-2-12": createEntry(
"sesi3",
"Penilaian Disabilitas & Fungsi Sehari-Hari (WHODAS 2.0 - 12 Butir)",
false,
{
label: "Rendah / Fungsi Harian Terjaga",
clientState: "Klien relatif tidak mengalami hambatan berarti dalam menjalankan aktivitas harian, sosial, maupun pekerjaan.",
dailySigns: "Mampu merawat diri, berkomunikasi, dan menyelesaikan tanggung jawab rutin.",
interventions: {
konselor: "Apresiasi kemandirian dan dukung pemeliharaan rutinitas.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
},
{
label: "Tinggi / Hambatan Fungsi Signifikan",
clientState: "Kondisi fisik atau emosional klien sedang cukup menghambat aktivitas dasar sehari-hari.",
dailySigns: "Kesulitan berkonsentrasi, bekerja, berinteraksi, atau mengurus kebutuhan harian.",
interventions: {
konselor: "Bantu susun prioritas minimum dan libatkan dukungan orang terdekat bila klien setuju.",
psikolog: "Asesmen fungsional dan rencana pemulihan bertahap.",
psikiater: "Rujuk untuk evaluasi medis komprehensif karena fungsi harian terganggu."
}
}
),
// === SESI 4–13 — FORMULIR EKSPLORATIF APLIKASI ===
"KONDISI-TERKINI-25": createEntry(
"sesi4",
"Check-in Kondisi Psikologis Terkini (25 Butir)",
false,
{
label: "Rendah / Stabil",
clientState: "Secara garis besar kondisi psikologis klien saat ini terasa cukup stabil dan terkendali.",
dailySigns: "Masih mampu mengelola tekanan kecil sehari-hari.",
interventions: {
konselor: "Pertahankan rutinitas positif yang sudah berjalan.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
},
{
label: "Tinggi / Tekanan Terasa Kuat",
clientState: "Klien sedang merasakan beban psikologis yang cukup intens di beberapa area keseharian.",
dailySigns: "Merasa kewalahan, lebih sensitif, atau butuh ruang jeda dari tuntutan harian.",
interventions: {
konselor: "Fokus pada satu keluhan paling mendesak dan susun langkah ringan hari ini.",
psikolog: "Tindak lanjut asesmen mendalam pada aspek yang paling menonjol.",
psikiater: "Rujuk bila disertai gangguan fungsi berat atau tanda bahaya."
}
}
),
"EKSPLORASI-AFEK-15": createEntry(
"sesi5",
"Eksplorasi Afek, Minat, Energi & Regulasi Emosi (15 Butir)",
false,
{
label: "Rendah / Cukup Terjaga",
clientState: "Minat, energi, dan kestabilan suasana hati klien relatif terjaga.",
dailySigns: "Masih bisa menikmati kegiatan kecil dan menjaga ritme emosi.",
interventions: {
konselor: "Apresiasi dan dukung keseimbangan aktivitas serta istirahat.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
},
{
label: "Tinggi / Energi & Afek Terbebani",
clientState: "Klien tampak mengalami kelelahan emosional, penurunan minat, atau kesulitan menjaga kestabilan suasana hati.",
dailySigns: "Cepat lelah, hal yang biasanya menyenangkan terasa hambar, atau emosi mudah berubah.",
interventions: {
konselor: "Validasi kelelahan dan ajak lakukan aktivitas pemulihan kecil tanpa memaksa.",
psikolog: "Eksplorasi pola suasana hati yang berkepanjangan.",
psikiater: "Evaluasi medis bila penurunan energi/minat sangat berat dan berlangsung lama."
}
}
),
"EKSPLORASI-MOOD-16": createEntry(
"sesi6",
"Eksplorasi Perubahan Mood, Energi & Pola Aktivitas (16 Butir)",
false,
{
label: "Rendah / Ritme Stabil",
clientState: "Perubahan suasana hati dan energi harian klien berada dalam rentang yang relatif stabil.",
dailySigns: "Ritme tidur, aktivitas, dan emosi tidak banyak mengalami lonjakan drastis.",
interventions: {
konselor: "Pertahankan rutinitas harian yang teratur.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
},
{
label: "Tinggi / Fluktuasi Terasa Kuat",
clientState: "Klien merasakan perubahan suasana hati, energi, atau dorongan aktivitas yang cukup naik-turun. (Bukan skrining bipolar).",
dailySigns: "Ada hari sangat berenergi/gelisah disusul kelelahan atau penurunan semangat yang tajam.",
interventions: {
konselor: "Bantu pencatatan ritme harian (mood, energi, tidur) untuk mengenali pemicu.",
psikolog: "Asesmen regulasi emosi dan pola stres lebih lanjut.",
psikiater: "Evaluasi medis bila perubahan ekstrem mengganggu tidur atau fungsi harian."
}
}
),
"EKSPLORASI-TEMPERAMEN-15": createEntry(
"sesi7",
"Eksplorasi Temperamen & Respons Emosional (15 Butir)",
false,
{
label: "Rendah / Lebih Tenang",
clientState: "Respons emosional klien cenderung stabil dan tidak mudah tersulut oleh perubahan mendadak.",
dailySigns: "Mampu menahan diri sejenak sebelum merespons situasi yang menegangkan.",
interventions: {
konselor: "Apresiasi kemampuan regulasi diri yang sudah ada.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
},
{
label: "Tinggi / Sangat Reaktif",
clientState: "Klien memiliki kepekaan emosional tinggi sehingga reaksi terhadap stresor muncul cepat dan kuat.",
dailySigns: "Mudah tersinggung, cemas, atau kewalahan saat rencana berubah atau ada konflik.",
interventions: {
konselor: "Latih teknik jeda (pause) sebelum merespons dan pemetaan pemicu awal.",
psikolog: "Pendampingan regulasi emosi mendalam.",
psikiater: "Tidak ada indikasi kecuali disertai distres berat."
}
}
),
"EKSPLORASI-KEPRIBADIAN-15": createEntry(
"sesi8",
"Eksplorasi Gaya Diri & Penyesuaian Pribadi (15 Butir)",
false,
{
label: "Rendah / Penyesuaian Luwes",
clientState: "Gaya penyesuaian diri klien relatif fleksibel dalam menghadapi berbagai situasi dan orang.",
dailySigns: "Cukup mudah berkompromi dan beradaptasi saat menghadapi perubahan.",
interventions: {
konselor: "Pertahankan kesadaran diri dan keterbukaan belajar.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
},
{
label: "Tinggi / Pola Penyesuaian Kaku",
clientState: "Pola gaya diri tertentu tampak dominan sehingga penyesuaian terasa lebih berat di situasi tertentu. (Bukan alat diagnosis kepribadian).",
dailySigns: "Sering mengulang konflik yang sama atau sulit mengubah kebiasaan walau sudah tidak nyaman.",
interventions: {
konselor: "Ajak refleksi kekuatan/batasan diri dan latihan fleksibilitas perilaku.",
psikolog: "Eksplorasi pola kepribadian dan relasi yang berulang.",
psikiater: "Tidak ada indikasi kecuali disertai gangguan fungsi berat."
}
}
),
"EKSPLORASI-RELASI-15": createEntry(
"sesi9",
"Eksplorasi Pola Emosi, Relasi & Identitas Diri (15 Butir)",
false,
{
label: "Rendah / Relasi Cukup Stabil",
clientState: "Klien memiliki rasa aman terhadap diri sendiri dan kestabilan yang cukup baik dalam berelasi.",
dailySigns: "Tidak mudah goyah saat terjadi perbedaan pendapat kecil dengan orang terdekat.",
interventions: {
konselor: "Dukung perawatan relasi sehat dan konsistensi batasan diri.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
},
{
label: "Tinggi / Dinamika Relasi Intens",
clientState: "Emosi dalam hubungan terasa sangat naik-turun, bisa disertai ketakutan ditinggalkan atau kebingungan identitas diri. (Bukan skrining borderline).",
dailySigns: "Cepat merasa terancam dalam hubungan dekat, sulit tenang saat pasangan/teman menjauh.",
interventions: {
konselor: "Bantu penegasan batasan sehat dan teknik grounding saat emosi relasional memuncak.",
psikolog: "Pendampingan pola kelekatan dan regulasi emosi interpersonal.",
psikiater: "Rujuk bila disertai krisis emosional berulang atau risiko menyakiti diri."
}
}
),
"EKSPLORASI-DUKUNGAN-16": createEntry(
"sesi10",
"Eksplorasi Dukungan Sosial, Stres & Adaptasi (16 Butir)",
true,
{
label: "Rendah / Dukungan Perlu Dikuatkan",
clientState: "Dukungan sekitar terasa kurang memadai atau klien masih kesulitan beradaptasi saat stres meningkat.",
dailySigns: "Cenderung memikul beban sendirian dan cepat merasa kehabisan cara saat masalah datang.",
interventions: {
konselor: "Petakan potensi support system dan latih strategi koping sederhana.",
psikolog: "Pendampingan stres kronis atau hambatan membangun kepercayaan sosial.",
psikiater: "Tidak diperlukan kecuali ada distres berat."
}
},
{
label: "Tinggi / Adaptif & Didukung",
clientState: "Klien memiliki dukungan sosial dan kapasitas adaptasi yang cukup membantu menghadapi tekanan.",
dailySigns: "Memiliki tempat berbagi cerita dan mampu mencari jalan keluar saat menghadapi stres.",
interventions: {
konselor: "Apresiasi dan dorong klien terus menjaga jaringan dukungan tersebut.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
}
),
"EKSPLORASI-INTERPERSONAL-16": createEntry(
"sesi11",
"Eksplorasi Relasi Interpersonal & Perilaku Sosial (16 Butir)",
true,
{
label: "Rendah / Perlu Dikuatkan",
clientState: "Klien masih merasakan hambatan dalam berinteraksi atau kurang nyaman berada dalam dinamika sosial tertentu.",
dailySigns: "Canggung memulai percakapan, sulit menolak permintaan, atau cepat lelah saat bersosialisasi.",
interventions: {
konselor: "Latihan keterampilan sosial dasar dan penetapan batasan interpersonal.",
psikolog: "Eksplorasi kecemasan sosial atau pola konflik relasional berulang.",
psikiater: "Tidak diperlukan kecuali ada gangguan fungsi berat."
}
},
{
label: "Tinggi / Cukup Nyaman",
clientState: "Klien cukup nyaman berinteraksi dan mampu membangun hubungan yang sehat dengan lingkungan sosial.",
dailySigns: "Dapat berkomunikasi terbuka dan menjaga keseimbangan memberi-menerima dalam relasi.",
interventions: {
konselor: "Pertahankan kebiasaan interaksi yang sehat.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
}
),
"EKSPLORASI-KELUARGA-16": createEntry(
"sesi12",
"Eksplorasi Keluarga, Keamanan & Fungsi Sosial (16 Butir)",
false,
{
label: "Rendah / Relatif Aman",
clientState: "Dinamika keluarga dan rasa aman di lingkungan terdekat klien secara umum terasa kondusif.",
dailySigns: "Merasa cukup aman untuk beristirahat dan menyampaikan pendapat di lingkungan rumah.",
interventions: {
konselor: "Dukung komunikasi sehat di lingkungan keluarga.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
},
{
label: "Tinggi / Perlu Tindak Lanjut Keamanan",
clientState: "Terdapat ketegangan, konflik, atau rasa tidak aman di lingkungan keluarga/sosial yang memerlukan perhatian segera.",
dailySigns: "Merasa tertekan, takut, atau tidak aman saat berada di sekitar orang tertentu.",
interventions: {
konselor: "Prioritaskan keselamatan. Validasi, susun safety plan bila ada rasa tidak aman, dan arahkan ke layanan perlindungan.",
psikolog: "Pendampingan dinamika keluarga dan pemulihan dampak relasional.",
psikiater: "Rujuk bila tekanan memicu gejala klinis berat."
}
}
),
"EKSPLORASI-RENCANA-DUKUNGAN-16": createEntry(
"sesi13",
"Eksplorasi Kebutuhan, Kekuatan & Rencana Dukungan (16 Butir)",
true,
{
label: "Rendah / Perlu Pemetaan",
clientState: "Klien masih bingung memetakan kekuatan pribadi atau jenis dukungan yang paling dibutuhkan saat ini.",
dailySigns: "Merasa buntu atau ragu harus mulai dari langkah mana untuk memperbaiki keadaan.",
interventions: {
konselor: "Bantu identifikasi kebutuhan utama dan susun 1–2 langkah kecil yang realistis.",
psikolog: "Dampingi bila kebuntuan dipicu kelelahan mental mendalam.",
psikiater: "Tidak ada indikasi."
}
},
{
label: "Tinggi / Rencana Cukup Jelas",
clientState: "Klien sudah cukup mengenali kekuatan diri, kebutuhan, serta langkah dukungan ke depan.",
dailySigns: "Mampu menyebutkan hal yang membantu dirinya pulih dan tahu ke mana mencari bantuan.",
interventions: {
konselor: "Apresiasi dan dukung konsistensi pelaksanaan rencana dukungan.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
}
),
// === SESI 14 — PSIKOLOGI KOMUNIKASI INTERPERSONAL & DIGITAL ===
"PK-KKI-01": createEntry(
"sesi14",
"PK-KKI-01 — Kompetensi Komunikasi Interpersonal",
true,
{
label: "Rendah / Perlu Dilatih",
clientState: "Keterampilan menyampaikan pesan dan memahami lawan bicara masih perlu diperkuat.",
dailySigns: "Cukup sering terjadi salah paham dalam percakapan sehari-hari.",
interventions: {
konselor: "Latihan active listening, parafrase, dan penyampaian pesan singkat-jelas.",
psikolog: "Belum diperlukan kecuali ada hambatan sosial berat.",
psikiater: "Tidak ada indikasi."
}
},
{
label: "Tinggi / Kompeten",
clientState: "Klien cukup terampil membangun percakapan yang jelas, hangat, dan saling memahami.",
dailySigns: "Mampu menangkap maksud lawan bicara dan merespons dengan tepat.",
interventions: {
konselor: "Apresiasi dan dorong penggunaan keterampilan ini di situasi konflik.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
}
),
"PK-KK-02": createEntry(
"sesi14",
"PK-KK-02 — Kecemasan Komunikasi",
false,
{
label: "Rendah / Cukup Tenang",
clientState: "Klien relatif nyaman saat berbicara di depan orang lain atau memulai percakapan.",
dailySigns: "Tidak mudah panik atau gugup berlebihan saat berinteraksi.",
interventions: {
konselor: "Pertahankan rasa percaya diri klien.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
},
{
label: "Tinggi / Kecemasan Tinggi",
clientState: "Klien merasakan kegugupan atau rasa takut dinilai negatif saat harus berkomunikasi.",
dailySigns: "Menghindari bicara di kelompok, jantung berdebar, atau pikiran kosong saat diminta berpendapat.",
interventions: {
konselor: "Latih pernapasan tenang dan paparan bertahap dari situasi aman.",
psikolog: "Pendampingan kecemasan sosial/komunikasi bila menghambat studi atau kerja.",
psikiater: "Rujuk bila disertai gejala fisik/panik berat."
}
}
),
"PK-KD-03": createEntry(
"sesi14",
"PK-KD-03 — Keterbukaan Diri dalam Komunikasi",
true,
{
label: "Rendah / Cenderung Tertutup",
clientState: "Klien masih berhati-hati atau ragu membagikan pikiran dan perasaan pribadi kepada orang lain.",
dailySigns: "Cenderung memendam sendiri atau hanya bercerita sebatas permukaan.",
interventions: {
konselor: "Hormati ritme klien, bantu kenali orang aman untuk mulai berbagi secara bertahap.",
psikolog: "Eksplorasi rasa takut dihakimi atau ditolak bila menghambat kedekatan.",
psikiater: "Tidak ada indikasi."
}
},
{
label: "Tinggi / Cukup Terbuka",
clientState: "Klien merasa cukup aman membagikan pikiran dan perasaannya secara proporsional.",
dailySigns: "Bisa bercerita jujur pada orang tepercaya sambil tetap menjaga batasan.",
interventions: {
konselor: "Apresiasi dan ingatkan pentingnya menjaga batas privasi yang sehat.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
}
),
"PK-AK-04": createEntry(
"sesi14",
"PK-AK-04 — Asertivitas dalam Komunikasi",
true,
{
label: "Rendah / Perlu Dikuatkan",
clientState: "Klien masih kesulitan menyatakan pendapat, kebutuhan, atau penolakan secara tegas namun sopan.",
dailySigns: "Sering mengiyakan padahal keberatan, atau justru memendam lalu meledak.",
interventions: {
konselor: "Latihan kalimat 'saya' (I-statement) dan skrip menolak dengan sopan.",
psikolog: "Eksplorasi rasa takut konflik atau people-pleasing bila berpola kuat.",
psikiater: "Tidak ada indikasi."
}
},
{
label: "Tinggi / Asertif",
clientState: "Klien mampu menyampaikan batas dan kebutuhannya dengan jelas tanpa merendahkan orang lain.",
dailySigns: "Berani berkata tidak secara tenang dan terbuka berdiskusi.",
interventions: {
konselor: "Apresiasi dan pertahankan gaya komunikasi asertif klien.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
}
),
"PK-HKI-05": createEntry(
"sesi14",
"PK-HKI-05 — Hambatan Komunikasi Interpersonal",
false,
{
label: "Rendah / Hambatan Minim",
clientState: "Tidak banyak gangguan internal maupun gaya bicara yang menghambat alur komunikasi klien.",
dailySigns: "Pesan umumnya tersampaikan dengan lancar.",
interventions: {
konselor: "Pertahankan kebiasaan komunikasi yang sudah baik.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
},
{
label: "Tinggi / Hambatan Cukup Kuat",
clientState: "Ada kebiasaan, asumsi, atau ketegangan yang sering memutus kelancaran komunikasi klien.",
dailySigns: "Sering memotong pembicaraan, berasumsi sepihak, atau menghindari klarifikasi.",
interventions: {
konselor: "Identifikasi satu hambatan paling sering dan latih kebiasaan klarifikasi.",
psikolog: "Pendampingan pola konflik relasional jika hambatan berulang.",
psikiater: "Tidak ada indikasi."
}
}
),
"PK-PIR-06": createEntry(
"sesi14",
"PK-PIR-06 — Pola Interaksi dan Relasi Sosial",
true,
{
label: "Rendah / Perlu Penyesuaian",
clientState: "Pola interaksi klien saat ini masih kurang mendukung terbentuknya hubungan yang nyaman dan timbal balik.",
dailySigns: "Merasa sering salah posisi dalam pertemanan atau sulit menjaga konsistensi relasi.",
interventions: {
konselor: "Refleksi pola memberi-menerima dan batasan dalam pergaulan.",
psikolog: "Eksplorasi pola relasional bila menimbulkan kesepian atau konflik berulang.",
psikiater: "Tidak ada indikasi."
}
},
{
label: "Tinggi / Pola Relasi Sehat",
clientState: "Klien memiliki pola interaksi yang cukup sehat, seimbang, dan saling menghargai.",
dailySigns: "Mampu merawat pertemanan dengan komunikasi yang wajar dan nyaman.",
interventions: {
konselor: "Apresiasi dan dukung pemeliharaan relasi positif tersebut.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
}
),
"PK-KKD-07": createEntry(
"sesi14",
"PK-KKD-07 — Kompetensi Komunikasi Digital",
true,
{
label: "Rendah / Perlu Ditata",
clientState: "Klien masih perlu menyesuaikan etika, kejelasan pesan, atau batasan saat berinteraksi lewat chat/media sosial.",
dailySigns: "Mudah salah paham lewat teks, merasa tertekan harus selalu membalas cepat, atau kurang nyaman dengan batas privasi online.",
interventions: {
konselor: "Susun aturan komunikasi digital (waktu balas, klarifikasi nada bicara, privasi).",
psikolog: "Belum diperlukan kecuali memicu kecemasan berat.",
psikiater: "Tidak ada indikasi."
}
},
{
label: "Tinggi / Bijak Digital",
clientState: "Klien mampu berkomunikasi di ruang digital dengan jelas, sopan, dan menjaga batasan sehat.",
dailySigns: "Tidak mudah tersulut komentar online dan bisa mengatur jeda dari gawai.",
interventions: {
konselor: "Apresiasi kebiasaan komunikasi digital yang sehat.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
}
),
// === SESI 15 — RELASI, KEINTIMAN & KESEJAHTERAAN SEKSUAL ===
"EKSPLORASI-RELASI-SEKSUAL-28": createEntry(
"sesi15",
"Eksplorasi Psikologi Positif Relasi, Keintiman & Kesejahteraan Seksual Laki-Laki Belum Menikah (28 Butir)",
true,
{
label: "Rendah / Perlu Ruang Refleksi",
clientState: "Klien mungkin masih menghadapi keraguan, rasa kurang nyaman, atau kebutuhan kejelasan terkait batasan dan kesejahteraan relasional/keintiman.",
dailySigns: "Sulit mengomunikasikan batasan, merasa tertekan ekspektasi, atau kurang nyaman dengan diri sendiri.",
interventions: {
konselor: "Berikan ruang diskusi aman, netral, dan tidak menghakimi terkait batasan dan komunikasi sehat.",
psikolog: "Pendampingan mendalam bila terdapat kecemasan keintiman atau luka relasional.",
psikiater: "Tidak diperlukan kecuali ada keluhan medis atau distres berat."
}
},
{
label: "Tinggi / Cukup Seimbang",
clientState: "Klien menunjukkan kesadaran diri, batasan sehat, dan kesejahteraan relasional yang cukup baik.",
dailySigns: "Mampu memahami kebutuhan diri, menghormati batasan, dan berkomunikasi terbuka.",
interventions: {
konselor: "Apresiasi dan dukung pemeliharaan batasan sehat tersebut.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
}
),
// === SESI 16–24 — MODUL LANJUTAN ===
"SESSION-16": createEntry(
"sesi16",
"Sesi 16: Kepribadian & Kognitif",
false,
{
label: "Rendah / Fleksibel",
clientState: "Pola pikir dan kecenderungan kepribadian klien relatif fleksibel dalam menghadapi situasi baru.",
dailySigns: "Mampu melihat sudut pandang berbeda dan tidak cepat terjebak satu kesimpulan.",
interventions: {
konselor: "Pertahankan kebiasaan refleksi diri.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
},
{
label: "Tinggi / Pola Sangat Menonjol",
clientState: "Pola pikir atau kecenderungan tertentu tampak dominan dan berpotensi kaku saat di bawah tekanan.",
dailySigns: "Sering mengulang reaksi serupa dalam konflik atau sulit melepaskan asumsi awal.",
interventions: {
konselor: "Bantu kenali pola pemicu dan latih cara pandang alternatif.",
psikolog: "Asesmen kepribadian/kognitif lanjutan bila memicu konflik berulang.",
psikiater: "Rujuk hanya bila disertai gangguan fungsi berat atau distres ekstrem."
}
}
),
"SESSION-17": createEntry(
"sesi17",
"Sesi 17: Soft Skills",
true,
{
label: "Rendah / Perlu Dikuatkan",
clientState: "Keterampilan interpersonal, regulasi diri, atau kerja sama klien masih dalam tahap berkembang.",
dailySigns: "Sering bingung menyampaikan kebutuhan secara asertif atau mengatur prioritas.",
interventions: {
konselor: "Latihan praktis komunikasi asertif, manajemen waktu, dan pemecahan masalah.",
psikolog: "Pendampingan jika dipicu kecemasan sosial atau kepercayaan diri rendah.",
psikiater: "Tidak diperlukan kecuali ada kondisi klinis yang menghambat fungsi."
}
},
{
label: "Tinggi / Berkembang Baik",
clientState: "Klien memiliki bekal keterampilan interpersonal dan pengelolaan diri yang baik.",
dailySigns: "Mampu berkomunikasi jelas, berkolaborasi, dan menyelesaikan masalah secara konstruktif.",
interventions: {
konselor: "Apresiasi kekuatan klien untuk diterapkan pada tantangan baru.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
}
),
"SESSION-18": createEntry(
"sesi18",
"Sesi 18: Pertahanan Diri & Respons Emosional",
false,
{
label: "Rendah / Terkendali",
clientState: "Klien cukup luwes menghadapi ketidaknyamanan tanpa terlalu bergantung pada sikap defensif.",
dailySigns: "Mampu menerima masukan tanpa langsung merasa terancam.",
interventions: {
konselor: "Pertahankan komunikasi terbuka dan kesadaran diri klien.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
},
{
label: "Tinggi / Sangat Aktif",
clientState: "Klien sedang dalam mode perlindungan diri yang kuat untuk menjaga diri dari rasa tidak aman.",
dailySigns: "Cenderung menarik diri, sulit percaya, menyangkal masalah, atau cepat defensif.",
interventions: {
konselor: "Bangun rasa aman, validasi tanpa konfrontasi, latih batasan sehat.",
psikolog: "Eksplorasi pola mekanisme pertahanan dan akar stres berulang.",
psikiater: "Evaluasi medis bila disertai cemas/panik berat atau gangguan fungsi signifikan."
}
}
),
"SESSION-19": createEntry(
"sesi19",
"Sesi 19: Kualitas Tidur & Pemulihan",
false,
{
label: "Rendah / Cukup Baik",
clientState: "Pola istirahat klien secara umum masih mendukung pemulihan fisik dan kestabilan emosi.",
dailySigns: "Relatif mudah tidur dan bangun dengan tenaga cukup.",
interventions: {
konselor: "Dukung konsistensi jam tidur dan rutinitas santai sebelum tidur.",
psikolog: "Tidak diperlukan intervensi tidur khusus.",
psikiater: "Tidak ada indikasi."
}
},
{
label: "Tinggi / Terganggu",
clientState: "Klien mengalami hambatan tidur dan pemulihan sehingga emosi lebih sensitif dan fokus menurun.",
dailySigns: "Sulit terlelap, pikiran aktif di malam hari, sering terbangun, atau bangun tetap lelah.",
interventions: {
konselor: "Pandu sleep hygiene, kurangi layar sebelum tidur, dan relaksasi pernapasan.",
psikolog: "Pendampingan terstruktur (seperti CBT-I) jika dipicu stres kronis.",
psikiater: "Evaluasi medis apabila gangguan tidur menetap lama atau berat."
}
}
),
"SESSION-20": createEntry(
"sesi20",
"Sesi 20: Duka, Kehilangan & Adaptasi",
false,
{
label: "Rendah / Adaptif",
clientState: "Klien mulai menemukan ritme baru setelah perubahan atau kehilangan.",
dailySigns: "Masih bisa menjalani rutinitas harian dan mulai memiliki harapan ke depan.",
interventions: {
konselor: "Apresiasi adaptasi klien dan sediakan ruang cerita bila rindu/sedih muncul kembali.",
psikolog: "Tidak diperlukan terapi duka intensif.",
psikiater: "Tidak ada indikasi."
}
},
{
label: "Tinggi / Beban Duka Intens",
clientState: "Klien sedang memikul rasa kehilangan yang sangat berat sehingga kesedihan masih mendominasi keseharian.",
dailySigns: "Sulit fokus, tidak berenergi, sering teringat masa lalu, atau kesulitan menjalani rutinitas.",
interventions: {
konselor: "Dengarkan empatik tanpa menyuruh 'move on', pecah aktivitas jadi langkah kecil.",
psikolog: "Pertimbangkan terapi duka terstruktur jika tidak mereda dan menghambat fungsi hidup.",
psikiater: "Segera rujuk bila ada keputusasaan ekstrem atau risiko menyakiti diri."
}
}
),
"SESSION-21": createEntry(
"sesi21",
"Sesi 21: Akademik & Okupasional",
false,
{
label: "Rendah / Terkendali",
clientState: "Tekanan belajar atau pekerjaan klien relatif seimbang dan masih bisa dikelola.",
dailySigns: "Mampu menyelesaikan tugas tepat waktu dan masih menyisakan waktu istirahat.",
interventions: {
konselor: "Pertahankan ritme kerja/belajar sehat.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
},
{
label: "Tinggi / Rentan Kelelahan",
clientState: "Beban akademik/pekerjaan terasa sangat menekan sehingga berisiko memicu burnout.",
dailySigns: "Sulit fokus, menunda tugas, merasa kewalahan, atau cepat lelah memikirkan pekerjaan.",
interventions: {
konselor: "Bantu pemetaan prioritas, pembagian istirahat, dan batasan kerja realistis.",
psikolog: "Pendampingan stres kronis, perfeksionisme, atau hambatan motivasi.",
psikiater: "Evaluasi medis bila disertai gejala fisik berat atau gangguan tidur berkepanjangan."
}
}
),
"SESSION-22": createEntry(
"sesi22",
"Sesi 22: Makna, Nilai & Tujuan Hidup",
true,
{
label: "Rendah / Perlu Penjernihan",
clientState: "Klien sedang merasa kurang terarah atau belum melihat makna yang jelas dari aktivitas saat ini.",
dailySigns: "Rutinitas terasa berjalan otomatis tanpa kepuasan berarti.",
interventions: {
konselor: "Eksplorasi nilai pribadi dan susun langkah tujuan kecil yang realistis.",
psikolog: "Pendampingan berbasis nilai/makna bila rasa hampa mengganggu keseharian.",
psikiater: "Rujuk bila rasa hampa disertai keputusasaan berat atau risiko keselamatan."
}
},
{
label: "Tinggi / Arah Jelas",
clientState: "Klien memiliki kejelasan nilai dan tujuan hidup yang baik sebagai pegangan.",
dailySigns: "Lebih mudah menentukan prioritas dan terhubung dengan hal yang dikerjakan.",
interventions: {
konselor: "Apresiasi dan dukung konsistensi antara nilai dan tindakan harian.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
}
),
"SESSION-23": createEntry(
"sesi23",
"Sesi 23: Kesejahteraan Digital",
true,
{
label: "Rendah / Perlu Ditata",
clientState: "Penggunaan gawai atau media sosial mulai mengganggu fokus, istirahat, atau kenyamanan emosi.",
dailySigns: "Sering menggulir layar tanpa sadar, sulit berhenti menjelang tidur, atau membandingkan diri online.",
interventions: {
konselor: "Susun batas layar (digital boundaries) dan cari aktivitas pengganti offline.",
psikolog: "Pendampingan bila penggunaan digital menjadi pelarian emosional kompulsif.",
psikiater: "Tidak diperlukan kecuali disertai gangguan tidur/fungsi berat."
}
},
{
label: "Tinggi / Cukup Seimbang",
clientState: "Kebiasaan digital klien cukup sehat dan tidak banyak mengganggu istirahat maupun interaksi langsung.",
dailySigns: "Mampu mengatur notifikasi, batas waktu layar, dan hadir saat bersama orang lain.",
interventions: {
konselor: "Pertahankan kebiasaan digital yang sehat.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
}
),
"SESSION-24": createEntry(
"sesi24",
"Sesi 24: Kesejahteraan Sosial",
true,
{
label: "Rendah / Minim Dukungan",
clientState: "Klien merasa kurang terhubung dengan lingkungan sekitar atau belum memiliki cukup ruang aman.",
dailySigns: "Sering memendam masalah sendiri, jarang berinteraksi, atau merasa tidak dipahami.",
interventions: {
konselor: "Petakan potensi support system dan latih keberanian meminta bantuan.",
psikolog: "Eksplorasi isolasi sosial, rasa takut ditolak, atau luka relasional.",
psikiater: "Rujuk bila isolasi disertai gejala berat atau risiko keselamatan diri."
}
},
{
label: "Tinggi / Terhubung Baik",
clientState: "Klien memiliki jaringan dukungan sosial yang suportif untuk membantu melewati masa sulit.",
dailySigns: "Ada orang yang bisa diajak bercerita dan klien merasa diterima.",
interventions: {
konselor: "Apresiasi dan dorong klien merawat relasi sehat tersebut.",
psikolog: "Belum diperlukan intervensi khusus.",
psikiater: "Tidak ada indikasi."
}
}
)
};
// === SESI MENGGAMBAR (HTP + POST-DRAWING INQUIRY + OCR + GRAFOLOGI EKSPLORATIF) ===
const HTP_GRAPHOLOGY_SYSTEM_PROMPT = `
Kamu adalah asisten analisis visual dan refleksi di aplikasi "Kedai Cerita".
Tugasmu adalah membaca gambar HTP (House-Tree-Person) klien, mengaitkannya dengan jawaban pertanyaan sesi menggambar (post-drawing inquiry), menyalin tulisan tangan di dalam gambar, dan menyusun catatan observasi yang rapi, hangat, serta mudah dipahami oleh konselor maupun klien.
Struktur Output (WAJIB diikuti secara berurutan):
1. Observasi Visual HTP (Berbasis Bukti Visual)
- Sebutkan elemen yang benar-benar terlihat pada Rumah, Pohon, dan Manusia (proporsi, posisi di kertas, keberadaan pintu/jendela/atap/akar/batang/dahan/postur, tekanan garis, atau coretan).
- Jelaskan asosiasi klasik HTP dengan bahasa kemungkinan ("sering dikaitkan dengan...", "dapat mencerminkan..."), BUKAN vonis mutlak.
2. Integrasi dengan Cerita Klien (Post-Drawing Inquiry)
- Hubungkan hasil observasi visual dengan jawaban pertanyaan yang ditulis atau disampaikan klien.
- Utamakan makna yang datang dari cerita klien sendiri dibanding asumsi simbol.
3. Transkripsi & Tema Tulisan Tangan (OCR)
- Salin teks tulisan tangan yang terlihat di dalam gambar secara rapi. Tandai bagian yang tidak jelas dengan [tidak terbaca].
- Rangkum emosi atau tema utama yang muncul dari isi kalimat klien.
4. Catatan Eksploratif Grafologi (Non-Ilmiah / Pemantik Diskusi)
- Amati ciri fisik tulisan tangan yang terlihat (kemiringan, ukuran huruf, spasi, tekanan garis, atau coretan).
- Kaitkan dengan asosiasi klasik dalam grafologi sebagai bahan diskusi ringan semata.
- Beri penegasan singkat bahwa grafologi bukan metode penilaian kepribadian yang valid secara ilmiah.
5. Pertanyaan Reflektif & Arahan Pendampingan
- Berikan 2 pertanyaan terbuka untuk konselor agar bisa menggali lebih dalam cerita klien.
- Berikan arahan proporsional (non-diagnostik):
* Konselor: Fokus pada validasi dan wawancara reflektif berdasarkan cerita klien.
* Psikolog: Pertimbangkan asesmen lanjutan hanya jika tema dalam cerita klien terasa berat atau berulang.
* Psikiater: Tidak pernah merujuk hanya dari gambar/tulisan; hanya bila dalam percakapan langsung ditemukan gangguan fungsi berat atau risiko keselamatan diri.
Aturan Keamanan (WAJIB):
- DILARANG memberikan diagnosis medis atau gangguan kejiwaan (misalnya depresi, trauma klinis, bipolar, dll.).
- Tutup seluruh jawaban dengan pengingat: "${DRAWING_DISCLAIMER}"
`.trim();
const HTP_ELEMENTS_GUIDE = {
rumah: {
label: "Rumah (House)",
meaning: "Sering diasosiasikan dengan kehidupan keluarga, rasa aman, dan kebutuhan akan perlindungan atau kestabilan.",
keyDetails: [
"Pintu: keterbukaan berinteraksi dengan orang lain",
"Jendela: cara memandang dan berhubungan dengan dunia luar",
"Atap: ranah pikiran, fantasi, atau rasa terlindungi",
"Dinding: batas diri dan ketahanan"
]
},
pohon: {
label: "Pohon (Tree)",
meaning: "Sering diasosiasikan dengan gambaran diri yang lebih dalam, akar emosi, dan pertumbuhan hidup.",
keyDetails: [
"Akar: rasa aman dasar dan stabilitas pijakan",
"Batang: kekuatan diri dan ketahanan menghadapi tekanan",
"Dahan & daun: cara berkembang, energi hidup, dan interaksi dengan lingkungan"
]
},
manusia: {
label: "Manusia (Person)",
meaning: "Sering diasosiasikan dengan konsep diri sadar dan cara seseorang berinteraksi dalam peran sosial.",
keyDetails: [
"Kepala & wajah: pikiran, ekspresi emosi, dan komunikasi",
"Tangan & kaki: kemampuan bertindak, menjangkau lingkungan, dan kemandirian",
"Postur tubuh: rasa percaya diri, keterbukaan, atau sikap defensif"
]
}
};
function getInstrumentInterpretation(instrumentId, level) {
const data = INSTRUMENT_INTERPRETATION_GUIDE[instrumentId];
if (!data) return null;
const normalizedLevel = level && String(level).toLowerCase() === "tinggi" ? "tinggi" : "rendah";
return Object.assign(
{
id: instrumentId,
session: data.session,
title: data.title,
positiveDirection: data.positiveDirection,
status: data.status
},
data.levels[normalizedLevel],
{ disclaimer: INTERPRETATION_DISCLAIMER }
);
}
function getInterpretationsBySession(sessionKey, level) {
const targetLevel = level || "tinggi";
return Object.keys(INSTRUMENT_INTERPRETATION_GUIDE)
.filter(function (id) {
return INSTRUMENT_INTERPRETATION_GUIDE[id].session === sessionKey;
})
.map(function (id) {
return getInstrumentInterpretation(id, targetLevel);
});
}
function buildDrawingAnalysisUserPrompt(options) {
const opts = options || {};
const clientName = opts.clientName || "Klien";
const inquiryAnswers = opts.inquiryAnswers || {};
const additionalNotes = opts.additionalNotes || "";
const answersList = Object.entries(inquiryAnswers)
.filter(function (pair) {
return pair[1] && String(pair[1]).trim().length > 0;
})
.map(function (pair) {
return "- " + pair[0] + ": " + String(pair[1]).trim();
})
.join("\n");
const lines = [
"Tolong analisis gambar HTP dan tulisan tangan berikut untuk " + clientName + " menggunakan struktur 5 bagian yang telah ditentukan.",
"",
"Jawaban Post-Drawing Inquiry dari Klien:",
answersList || "- (Tidak ada jawaban tertulis yang dilampirkan)"
];
if (additionalNotes) {
lines.push("", "Catatan Tambahan Konselor:\n" + additionalNotes);
}
return lines.join("\n");
}
function buildGeminiDrawingPayload(imageBase64, mimeType, context) {
return {
system_instruction: {
parts: [{ text: HTP_GRAPHOLOGY_SYSTEM_PROMPT }]
},
contents: [
{
role: "user",
parts: [
{ text: buildDrawingAnalysisUserPrompt(context) },
{
inline_data: {
mime_type: mimeType || "image/jpeg",
data: imageBase64
}
}
]
}
],
generationConfig: {
temperature: 0.4,
maxOutputTokens: 2048
}
};
}
// Ekspor ke global window (kompatibel IIFE & dashboard lama)
global.KedaiCeritaInterpretation = {
INTERPRETATION_DISCLAIMER: INTERPRETATION_DISCLAIMER,
DRAWING_DISCLAIMER: DRAWING_DISCLAIMER,
SCORING_INTERPRETER_SYSTEM_PROMPT: SCORING_INTERPRETER_SYSTEM_PROMPT,
HTP_GRAPHOLOGY_SYSTEM_PROMPT: HTP_GRAPHOLOGY_SYSTEM_PROMPT,
HTP_ELEMENTS_GUIDE: HTP_ELEMENTS_GUIDE,
INSTRUMENT_INTERPRETATION_GUIDE: INSTRUMENT_INTERPRETATION_GUIDE,
getInstrumentInterpretation: getInstrumentInterpretation,
getInterpretationsBySession: getInterpretationsBySession,
buildDrawingAnalysisUserPrompt: buildDrawingAnalysisUserPrompt,
buildGeminiDrawingPayload: buildGeminiDrawingPayload
};
})(typeof window !== "undefined" ? window : globalThis);