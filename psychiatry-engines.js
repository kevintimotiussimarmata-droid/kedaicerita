(() => {
  "use strict";

  const assessmentCatalog = [
    {
        "id": "DERS-16",
        "title": "Kesulitan Regulasi Emosi (DERS-16)",
        "category": "Regulasi emosi",
        "purpose": "Eksplorasi kesulitan mengenali dan mengelola emosi."
    },
    {
        "id": "LEC-5",
        "title": "Daftar Peristiwa Hidup Menekan (LEC-5)",
        "category": "Paparan peristiwa",
        "purpose": "Pemetaan paparan terhadap peristiwa hidup yang berpotensi traumatis."
    },
    {
        "id": "PCL-5",
        "title": "Respons terhadap Pengalaman Menekan / Traumatis (PCL-5)",
        "category": "Gejala terkait trauma",
        "purpose": "Skrining gejala terkait trauma; bukan penetapan PTSD."
    },
    {
        "id": "ACES",
        "title": "Pengalaman Masa Kecil & Lingkungan Keluarga (ACES)",
        "category": "Riwayat perkembangan",
        "purpose": "Eksplorasi pengalaman masa kecil dan lingkungan keluarga."
    },
    {
        "id": "PANAS-20",
        "title": "Positive and Negative Affect Schedule (PANAS) — 20 Item",
        "category": "Afek",
        "purpose": "Gambaran afek positif dan negatif yang dilaporkan."
    },
    {
        "id": "WHO-5",
        "title": "Indeks Kesejahteraan Psikologis (WHO-5)",
        "category": "Kesejahteraan",
        "purpose": "Skrining ringkas kesejahteraan subjektif."
    },
    {
        "id": "PHQ-9",
        "title": "Skrining Keparahan Depresi (PHQ-9)",
        "category": "Gejala depresi",
        "purpose": "Skrining gejala depresi; hasil bukan diagnosis."
    },
    {
        "id": "GAD-7",
        "title": "Skrining Kecemasan Umum (GAD-7)",
        "category": "Gejala kecemasan",
        "purpose": "Skrining gejala kecemasan; hasil bukan diagnosis."
    },
    {
        "id": "DASS-21",
        "title": "Kondisi Emosional Satu Minggu Terakhir (DASS-21)",
        "category": "Gejala emosional",
        "purpose": "Pengukuran laporan diri untuk depresi, kecemasan, dan stres."
    },
    {
        "id": "WHODAS-2-12",
        "title": "Penilaian Disabilitas & Fungsi Sehari-Hari (WHODAS 2.0 — 12 Butir)",
        "category": "Fungsi sehari-hari",
        "purpose": "Gambaran fungsi dan keterbatasan aktivitas yang dilaporkan."
    }
];

  const knowledgeCatalog = [
    {
      id: "who-mental-health",
      title: "Mental health",
      publisher: "World Health Organization",
      category: "Psikoedukasi & kebijakan",
      description: "Ikhtisar kesehatan mental, faktor pelindung dan risiko, beban kondisi, serta respons WHO.",
      update: "Halaman topik WHO; periksa tanggal revisi pada sumber.",
      url: "https://www.who.int/health-topics/mental-health"
    },
    {
      id: "who-mhgap-2023",
      title: "mhGAP guideline — third edition",
      publisher: "World Health Organization",
      category: "Pedoman",
      description: "Pedoman WHO untuk kondisi mental, neurologis, dan penggunaan zat; edisi ketiga diterbitkan pada 2023.",
      update: "20 November 2023",
      url: "https://www.who.int/publications/i/item/9789240084278"
    },
    {
      id: "who-icd-api-v2",
      title: "ICD-API documentation — version 2",
      publisher: "World Health Organization",
      category: "Klasifikasi",
      description: "Dokumentasi API ICD. Workflow kode ICD-11 perlu mencatat release dan linearization; WHO merekomendasikan MMS untuk kebutuhan kode.",
      update: "Dokumentasi API resmi; periksa release notes terkini.",
      url: "https://icd.who.int/docs/icd-api/APIDoc-Version2/"
    },
    {
      id: "who-icd-supported",
      title: "Supported classifications, versions, and languages",
      publisher: "World Health Organization",
      category: "Klasifikasi",
      description: "Daftar release klasifikasi dan bahasa yang tersedia. Jangan mengasumsikan terjemahan Bahasa Indonesia tersedia sebelum memeriksa daftar resmi.",
      update: "Release list mencakup 2026-01.",
      url: "https://icd.who.int/docs/icd-api/SupportedClassifications/"
    },
    {
      id: "pubmed",
      title: "PubMed",
      publisher: "National Library of Medicine",
      category: "Literatur ilmiah",
      description: "Pencarian sitasi dan abstrak biomedis. Tautan full text tersedia hanya jika disediakan oleh penerbit atau repositori.",
      update: "Basis data aktif; periksa tanggal publikasi tiap artikel.",
      url: "https://pubmed.ncbi.nlm.nih.gov/"
    },
    {
      id: "dailymed",
      title: "DailyMed",
      publisher: "National Library of Medicine",
      category: "Label obat",
      description: "Pencarian label obat yang diserahkan oleh perusahaan dan tersedia untuk penggunaan di Amerika Serikat; bukan panduan dosis personal.",
      update: "Label dapat berubah; periksa tanggal revisi label.",
      url: "https://dailymed.nlm.nih.gov/dailymed/"
    },
    {
      id: "openfda-label",
      title: "openFDA — drug labeling API",
      publisher: "U.S. Food and Drug Administration",
      category: "Label obat",
      description: "Data label obat terstruktur dari pengajuan SPL. FDA menyatakan konten label yang dikonversi belum diverifikasi dan tidak boleh menjadi dasar tunggal keputusan perawatan.",
      update: "Data API diperbarui berkala; periksa metadata rekaman.",
      url: "https://open.fda.gov/apis/drug/label/"
    }
  ];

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
      link: { href: "index.html", label: "Buka dashboard asesmen profesional" },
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
      status: "Perpustakaan awal sumber resmi dapat dicari; belum mengindeks teks penuh atau menggantikan telaah profesional."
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
      if (module.id === "knowledge") {
        const catalog = document.createElement("section");
        catalog.className = "knowledge-catalog";
        catalog.dataset.psychiatryKnowledgeCatalog = "true";
        const heading = document.createElement("h4");
        heading.textContent = "Perpustakaan sumber klinis resmi";
        const note = document.createElement("p");
        note.textContent = "Pencarian metadata dan tautan sumber primer. Periksa tanggal, yurisdiksi, versi, dan cakupan sebelum menggunakan suatu sumber. Ini bukan rekomendasi klinis.";
        const label = document.createElement("label");
        label.textContent = "Cari judul, penerbit, atau topik";
        const search = document.createElement("input");
        search.type = "search";
        search.className = "knowledge-catalog-search";
        search.placeholder = "Contoh: WHO, ICD, obat, PubMed";
        search.setAttribute("aria-label", "Cari sumber pengetahuan klinis");
        const results = document.createElement("div");
        results.className = "knowledge-catalog-results";
        results.setAttribute("aria-live", "polite");
        const renderKnowledge = (query) => {
          const normalized = String(query || "").trim().toLocaleLowerCase("id-ID");
          const matches = knowledgeCatalog.filter((entry) =>
            [entry.id, entry.title, entry.publisher, entry.category, entry.description].some((value) => value.toLocaleLowerCase("id-ID").includes(normalized))
          );
          results.replaceChildren();
          if (!matches.length) {
            const empty = document.createElement("p");
            empty.className = "knowledge-catalog-empty";
            empty.textContent = "Tidak ada sumber yang cocok dengan pencarian.";
            results.append(empty);
            return;
          }
          matches.forEach((entry) => {
            const item = document.createElement("article");
            item.className = "knowledge-source";
            const title = document.createElement("h5");
            title.textContent = entry.title;
            const meta = document.createElement("p");
            meta.textContent = entry.publisher + " · " + entry.category;
            const description = document.createElement("p");
            description.textContent = entry.description;
            const update = document.createElement("small");
            update.textContent = entry.update;
            const link = document.createElement("a");
            link.href = entry.url;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = "Buka sumber resmi";
            item.append(title, meta, description, update, link);
            results.append(item);
          });
        };
        search.addEventListener("input", () => renderKnowledge(search.value));
        renderKnowledge("");
        label.append(search);
        catalog.append(heading, note, label, results);
        details.append(catalog);
      }
      if (module.id === "assessment") {
        const catalog = document.createElement("section");
        catalog.className = "assessment-catalog";
        catalog.dataset.psychiatryAssessmentCatalog = "true";
        const heading = document.createElement("h4");
        heading.textContent = "Katalog instrumen yang terdaftar";
        const note = document.createElement("p");
        note.textContent = "Katalog metadata untuk penelusuran. Ketersediaan instrumen tidak membuktikan validasi Bahasa Indonesia atau kesesuaian klinis. Skor tidak menetapkan diagnosis.";
        const label = document.createElement("label");
        label.className = "assessment-catalog-search-label";
        label.textContent = "Cari nama, ID, atau area asesmen";
        const search = document.createElement("input");
        search.type = "search";
        search.className = "assessment-catalog-search";
        search.placeholder = "Contoh: PHQ-9 atau kecemasan";
        search.setAttribute("aria-label", "Cari instrumen asesmen psikiatri");
        const results = document.createElement("div");
        results.className = "assessment-catalog-results";
        results.setAttribute("aria-live", "polite");
        const renderCatalog = (query) => {
          const normalized = String(query || "").trim().toLocaleLowerCase("id-ID");
          const matches = assessmentCatalog.filter((entry) =>
            [entry.id, entry.title, entry.category, entry.purpose].some((value) => value.toLocaleLowerCase("id-ID").includes(normalized))
          );
          results.replaceChildren();
          if (!matches.length) {
            const empty = document.createElement("p");
            empty.className = "assessment-catalog-empty";
            empty.textContent = "Tidak ada instrumen yang cocok dengan pencarian.";
            results.append(empty);
            return;
          }
          matches.forEach((entry) => {
            const item = document.createElement("article");
            item.className = "assessment-catalog-item";
            const name = document.createElement("h5");
            name.textContent = entry.title;
            const meta = document.createElement("p");
            meta.textContent = entry.id + " · " + entry.category;
            const purpose = document.createElement("p");
            purpose.textContent = entry.purpose;
            const limitation = document.createElement("small");
            limitation.textContent = "Metadata katalog; status validasi, lisensi, bahasa, populasi, dan kelayakan penggunaan harus diperiksa sebelum interpretasi klinis.";
            item.append(name, meta, purpose, limitation);
            results.append(item);
          });
        };
        search.addEventListener("input", () => renderCatalog(search.value));
        renderCatalog("");
        label.append(search);
        catalog.append(heading, note, label, results);
        details.append(catalog);
      }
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
