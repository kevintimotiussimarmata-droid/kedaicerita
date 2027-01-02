(() => {
  "use strict";

  const modules = [
    {
      id: "assessment",
      number: "01",
      title: "Psychiatry Assessment Engine",
      audience: "Asesmen terstruktur",
      summary: "Katalog dan alur asesmen psikiatri yang memisahkan skrining, pengukuran gejala, observasi, dan penilaian profesional.",
      items: [
        "Katalog instrumen dengan sumber, versi, tujuan, populasi, bahasa, dan status validasi.",
        "Pencatatan hasil skrining secara deskriptif; skor tidak otomatis menjadi diagnosis.",
        "Peringatan untuk instrumen yang belum tervalidasi pada populasi atau bahasa terkait."
      ],
      link: { href: "assessment.html", label: "Buka area asesmen yang tersedia" },
      status: "Terhubung ke area asesmen yang sudah ada; katalog psikiatri tervalidasi masih perlu kurasi."
    },
    {
      id: "diagnostic",
      number: "02",
      title: "Diagnostic Support Engine",
      audience: "Referensi klasifikasi",
      summary: "Ruang bantu penelusuran ICD dan dokumentasi pertimbangan klinis, bukan mesin penetap diagnosis.",
      items: [
        "Rencana integrasi WHO ICD-10 dan ICD-11 melalui API resmi dengan autentikasi server-side.",
        "Simpan metadata release, linearization, bahasa, tanggal akses, dan provenance untuk setiap hasil.",
        "DSM-5-TR hanya melalui akses berlisensi atau izin tertulis; jangan menyalin kriteria ke aplikasi atau prompt."
      ],
      link: { href: "https://icd.who.int/icdapi", label: "Buka WHO ICD API" },
      status: "Referensi resmi tersedia; koneksi API dan kredensial belum diaktifkan."
    },
    {
      id: "medication",
      number: "03",
      title: "Psychopharmacology Engine",
      audience: "Literasi dan keselamatan obat",
      summary: "Pusat informasi obat psikiatri dan pemeriksaan keselamatan berbasis sumber resmi.",
      items: [
        "Informasi zat aktif, indikasi berlabel, kontraindikasi, peringatan, dan efek samping dari sumber resmi.",
        "Pemeriksaan interaksi hanya setelah data obat, sumber, dan cakupan klinis tervalidasi.",
        "Tidak memberi resep, dosis personal, atau instruksi memulai, menghentikan, maupun mengubah obat."
      ],
      link: { href: "https://dailymed.nlm.nih.gov/dailymed/", label: "Buka DailyMed (label obat resmi AS)" },
      status: "Kerangka modul dan sumber rujukan; database obat serta interaction checker belum aktif."
    },
    {
      id: "knowledge",
      number: "04",
      title: "Clinical Knowledge Base",
      audience: "Literatur dan pedoman",
      summary: "Perpustakaan pengetahuan klinis dengan sumber, versi, tanggal, yurisdiksi, dan keterbatasan yang dapat ditelusuri.",
      items: [
        "Koleksi pedoman, artikel, monograf, dan tautan penerbit yang hak penggunaannya jelas.",
        "Metadata provenance, tanggal tinjauan, tingkat bukti, populasi, serta konflik kepentingan bila tersedia.",
        "Pencarian semantik baru boleh memakai materi yang lisensinya mengizinkan pengindeksan."
      ],
      link: { href: "https://www.who.int/publications", label: "Buka publikasi WHO" },
      status: "Struktur pengetahuan direncanakan; indeks sumber terkurasi belum dipublikasikan."
    },
    {
      id: "patient-management",
      number: "05",
      title: "Clinical Patient Management",
      audience: "Alur kerja profesional",
      summary: "Ruang dokumentasi dan tindak lanjut yang terhubung dengan kontrol akses serta tata kelola data klinis Kedaicerita.",
      items: [
        "Pisahkan identitas, laporan klien, observasi, hasil instrumen, hipotesis, dan keputusan profesional.",
        "Terapkan persetujuan, akses berbasis peran, audit integritas, retensi, penghapusan, dan isolasi preview.",
        "Jangan membuat rekam pasien psikiatri baru sebelum skema, otorisasi, dan kebijakan retensi ditinjau."
      ],
      link: { href: "index.html", label: "Buka dashboard profesional" },
      status: "Dashboard dan rekam klien yang ada tetap menjadi jalur kerja; ruang rekam psikiatri khusus belum dibuat."
    },
    {
      id: "ai-assistant",
      number: "06",
      title: "AI Psychiatry Assistant",
      audience: "Asisten berbasis bukti",
      summary: "Asisten untuk merangkum informasi dan menata pertanyaan klinis dengan sumber yang bisa diperiksa manusia.",
      items: [
        "Jawaban harus menyebut sumber, versi, tanggal, batas bukti, dan ketidakpastian.",
        "Gunakan consent, sanitasi PII, provider allowlist, strict clinical gate, audit, dan human review yang sudah ada.",
        "AI tidak boleh menetapkan diagnosis atau kode final, meresepkan, atau mengubah keputusan klinis."
      ],
      link: { href: "index.html", label: "Buka dashboard dan asisten yang tersedia" },
      status: "Governance dan provider gate yang ada dipertahankan; skill pengembangan bukan runtime klinis."
    }
  ];

  function render() {
    const root = document.querySelector("[data-psychiatry-engines]");
    if (!root || root.dataset.ready === "true") return;
    root.dataset.ready = "true";
    const grid = document.createElement("div");
    grid.className = "engine-grid";
    modules.forEach((module) => {
      const card = document.createElement("article");
      card.className = "engine-card";
      card.id = "engine-" + module.id;
      const header = document.createElement("div");
      header.className = "engine-card-header";
      const number = document.createElement("span");
      number.className = "engine-number";
      number.textContent = module.number;
      const audience = document.createElement("span");
      audience.className = "engine-audience";
      audience.textContent = module.audience;
      header.append(number, audience);
      const title = document.createElement("h3");
      title.textContent = module.title;
      const summary = document.createElement("p");
      summary.textContent = module.summary;
      const details = document.createElement("details");
      details.className = "engine-details";
      const summaryToggle = document.createElement("summary");
      summaryToggle.textContent = "Lihat cakupan dan batas implementasi";
      const list = document.createElement("ul");
      module.items.forEach((item) => {
        const li = document.createElement("li");
        li.textContent = item;
        list.append(li);
      });
      const status = document.createElement("p");
      status.className = "engine-status";
      status.textContent = "Status: " + module.status;
      const link = document.createElement("a");
      link.className = "engine-link";
      link.href = module.link.href;
      link.textContent = module.link.label;
      if (/^https:\/\//.test(module.link.href)) {
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      }
      details.append(summaryToggle, list, status, link);
      card.append(header, title, summary, details);
      grid.append(card);
    });
    root.append(grid);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", render, { once: true });
  } else {
    render();
  }
  if (typeof window !== "undefined") {
    window.KedaiCeritaPsychiatryEngines = Object.freeze({
      version: "2027.01.02",
      moduleIds: Object.freeze(modules.map((module) => module.id))
    });
  }
})();
