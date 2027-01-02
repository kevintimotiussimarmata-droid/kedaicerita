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
    },
    {
        "id": "POLA-ASUH",
        "title": "Persepsi Pola Asuh Orang Tua (Ibu & Ayah)",
        "category": "Riwayat perkembangan",
        "purpose": "Eksplorasi persepsi terhadap pola asuh dan pengalaman keluarga.",
        "limitation": "Instrumen eksploratif aplikasi; bukan alat diagnosis. Interpretasikan secara kontekstual."
    },
    {
        "id": "BULLYING",
        "title": "Skrining Riwayat Pengalaman Perundungan (Bullying)",
        "category": "Pengalaman sosial",
        "purpose": "Pemetaan pengalaman perundungan di sekolah, pekerjaan, atau lingkungan sosial.",
        "limitation": "Skrining riwayat, bukan diagnosis. Tinjau kebutuhan keselamatan dan dukungan secara terpisah."
    },
    {
        "id": "KONDISI-TERKINI-25",
        "title": "Check-in Kondisi Psikologis Terkini",
        "category": "Check-in eksploratif",
        "purpose": "Pemantauan laporan diri selama dua minggu terakhir.",
        "limitation": "Check-in eksploratif buatan aplikasi; bukan instrumen tervalidasi atau alat diagnosis."
    },
    {
        "id": "LGBTQ-AFFIRMATIVE-HIV-STI",
        "title": "Konseling Afirmatif LGBTQ+ & Dukungan Psikososial HIV/IMS",
        "category": "Wawancara terstruktur",
        "purpose": "Eksplorasi kebutuhan dukungan psikososial dengan pendekatan afirmatif.",
        "limitation": "Opsional dan memerlukan persetujuan terpisah; bukan skala tervalidasi atau alat diagnosis."
    }
];

  const knowledgeSources = [
    {
      id: "WHO-ICD-API-V2",
      title: "WHO ICD API — dokumentasi versi 2",
      category: "Klasifikasi",
      publisher: "World Health Organization",
      jurisdiction: "Internasional",
      version: "API v2",
      url: "https://icd.who.int/docs/icd-api/APIDoc-Version2/",
      note: "Untuk integrasi klasifikasi. Catat release, linearization, bahasa, dan versi API; gunakan API-Version: v2."
    },
    {
      id: "KEMKES-PNPK-SKIZOFRENIA-2025",
      title: "PNPK Tata Laksana Skizofrenia",
      category: "Pedoman klinis",
      publisher: "Kementerian Kesehatan RI",
      jurisdiction: "Indonesia",
      version: "KMK HK.01.07/MENKES/970/2025",
      url: "https://www.kemkes.go.id/id/pnpk-tata-laksana-skizofrenia-2025",
      note: "Pedoman nasional khusus skizofrenia. Periksa dokumen lengkap, tanggal berlaku, dan konteks fasilitas sebelum digunakan."
    },
    {
      id: "WHO-MHGAP-IG-3",
      title: "mhGAP guideline — third edition",
      category: "Pedoman klinis",
      publisher: "World Health Organization",
      jurisdiction: "Internasional",
      version: "Third edition (2023)",
      url: "https://www.who.int/publications/i/item/9789240084278",
      note: "Edisi ketiga WHO untuk kondisi mental, neurologis, dan penggunaan zat. Gunakan edisi yang berlaku dan adaptasi nasional."
    },
    {
      id: "WHO-ICD-SUPPORTED-CLASSIFICATIONS",
      title: "WHO ICD — supported classifications, versions, and languages",
      category: "Klasifikasi",
      publisher: "World Health Organization",
      jurisdiction: "Internasional",
      version: "Daftar release dan bahasa yang dipublikasikan WHO",
      url: "https://icd.who.int/docs/icd-api/SupportedClassifications/",
      note: "Periksa ketersediaan release, linearization, dan bahasa secara langsung; jangan mengasumsikan terjemahan Bahasa Indonesia tersedia."
    },
    {
      id: "OPENFDA-DRUG-LABEL",
      title: "openFDA — drug labeling API",
      category: "Informasi obat",
      publisher: "U.S. Food and Drug Administration",
      jurisdiction: "Amerika Serikat",
      version: "Data label SPL yang dipublikasikan",
      url: "https://open.fda.gov/apis/drug/label/",
      note: "Data label terstruktur AS; FDA menyatakan data tidak diverifikasi dan tidak boleh menjadi satu-satunya dasar keputusan perawatan."
    },
    {
      id: "WHO-MHGAP-IG-2",
      title: "mhGAP Intervention Guide — Version 2.0",
      category: "Pedoman klinis",
      publisher: "World Health Organization",
      jurisdiction: "Internasional",
      version: "Version 2.0 (2016)",
      url: "https://www.who.int/publications/i/item/9789241549790",
      note: "Panduan untuk layanan non-spesialis; adaptasikan dengan pedoman nasional dan kompetensi tenaga layanan."
    },
    {
      id: "KEMKES-PNPK-JIWA-2015",
      title: "Pedoman Nasional Pelayanan Kedokteran Jiwa",
      category: "Pedoman klinis",
      publisher: "Kementerian Kesehatan RI",
      jurisdiction: "Indonesia",
      version: "KMK HK.02.02/MENKES/73/2015",
      url: "https://keslan.kemkes.go.id/produkhukum",
      note: "Rujukan nasional lebih lama. Periksa apakah terdapat PNPK atau regulasi yang lebih baru untuk topik yang sama."
    },
    {
      id: "DAILYMED",
      title: "DailyMed — label obat",
      category: "Informasi obat",
      publisher: "U.S. National Library of Medicine",
      jurisdiction: "Amerika Serikat",
      version: "Label yang dipublikasikan",
      url: "https://dailymed.nlm.nih.gov/dailymed/",
      note: "Label obat AS; bukan pengganti informasi izin edar, formularium, atau pedoman obat Indonesia."
    },
    {
      id: "PUBMED",
      title: "PubMed — literatur biomedis",
      category: "Literatur ilmiah",
      publisher: "U.S. National Library of Medicine",
      jurisdiction: "Internasional",
      version: "Indeks literatur",
      url: "https://pubmed.ncbi.nlm.nih.gov/",
      note: "Abstrak dan artikel perlu appraisal mutu, desain studi, populasi, konflik kepentingan, dan relevansi klinis."
    },
    {
      id: "WHO-MENTAL-HEALTH",
      title: "WHO — Mental health",
      category: "Psikoedukasi & kebijakan",
      publisher: "World Health Organization",
      jurisdiction: "Internasional",
      version: "Halaman topik; cek revisi sumber",
      url: "https://www.who.int/health-topics/mental-health",
      note: "Ikhtisar kesehatan mental, faktor pelindung dan risiko, serta respons WHO."
    },
    {
      id: "WHO-MHGAP-3-2023",
      title: "WHO mhGAP guideline — third edition",
      category: "Pedoman klinis",
      publisher: "World Health Organization",
      jurisdiction: "Internasional",
      version: "Edisi ketiga · 20 November 2023",
      url: "https://www.who.int/publications/i/item/9789240084278",
      note: "Pedoman kondisi mental, neurologis, dan penggunaan zat; periksa rekomendasi, konteks populasi, dan implementasi lokal."
    },
    {
      id: "WHO-ICD-SUPPORTED-RELEASES",
      title: "WHO ICD — supported classifications, versions, and languages",
      category: "Klasifikasi",
      publisher: "World Health Organization",
      jurisdiction: "Internasional",
      version: "Daftar release mencakup 2026-01",
      url: "https://icd.who.int/docs/icd-api/SupportedClassifications/",
      note: "Periksa release dan bahasa yang benar-benar tersedia; jangan mengasumsikan Bahasa Indonesia tersedia."
    },
    {
      id: "OPENFDA-DRUG-LABEL",
      title: "openFDA — drug labeling API",
      category: "Informasi obat",
      publisher: "U.S. Food and Drug Administration",
      jurisdiction: "Amerika Serikat",
      version: "API label obat; pembaruan berkala",
      url: "https://open.fda.gov/apis/drug/label/",
      note: "Data label terstruktur; FDA menyatakan label yang dikonversi belum diverifikasi dan tidak boleh menjadi dasar tunggal keputusan perawatan."
    }
  ];

  // Keep the searchable directory deterministic: duplicate source IDs should
  // appear only once, with the first curated entry retained.
  const knowledgeSourceIds = new Set();
  const searchableKnowledgeSources = knowledgeSources.filter((source) => {
    if (knowledgeSourceIds.has(source.id)) return false;
    knowledgeSourceIds.add(source.id);
    return true;
  });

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
      status: "WHO ICD API v2 menjadi rujukan; lembar peninjauan lokal tersedia. Koneksi API dan pencarian kode belum diaktifkan."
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
      status: "Direktori sumber obat Indonesia dapat dicari; database terintegrasi dan interaction checker belum aktif."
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
      status: "Direktori rujukan resmi yang dapat dicari tersedia; full-text semantic search dan sinkronisasi otomatis belum aktif."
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
      status: "Alur kerja dan tautan ke rekam klien, ringkasan, serta hasil asesmen yang sudah ada tersedia; basis data psikiatri terpisah tidak dibuat."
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
      status: "Perancang prompt lokal dan tautan ke asisten dashboard tersedia; permintaan AI tetap melalui provider gate dan consent yang sudah ada."
    }
  ];

  // TAPAS-inspired computational psychiatry learning lab; educational surrogate only.
  modules.push({
    id: "computational-psychiatry",
    number: "07",
    title: "Computational Psychiatry Intelligence",
    audience: "Pemodelan perilaku probabilistik",
    summary: "Laboratorium lokal untuk mengeksplorasi pembaruan keyakinan, prediction error, surprise, dan perubahan pola hasil menggunakan data sintetis.",
    items: [
      "Simulasi pola hasil stabil, reversal, dan volatilitas menggunakan observasi biner sintetis.",
      "Perhitungan probabilitas prediksi, prediction error, surprise, Brier score, dan proxy volatilitas yang transparan.",
      "Perbandingan profil pembaruan keyakinan dan ekspor JSON lokal atas tindakan pengguna.",
      "Bukan implementasi TAPAS/HGF, bukan asesmen pasien, dan tidak menghasilkan diagnosis atau prediksi klinis."
    ],
    link: { href: "tapas-computational-lab.html", label: "Buka Computational Psychiatry Lab" },
    status: "Demonstrator edukatif lokal sudah tersedia; model HGF resmi, model inversion, dan penggunaan klinis tidak diimplementasikan."
  });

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
      if (module.id === "ai-assistant") {
        const composer = document.createElement("section");
        composer.className = "psychiatry-ai-prompt-composer";
        composer.dataset.aiPromptComposer = "local-only";
        const heading = document.createElement("h4");
        heading.textContent = "Perancang pertanyaan klinis yang aman";
        const warning = document.createElement("p");
        warning.className = "psychiatry-ai-prompt-warning";
        warning.textContent = "Jangan masukkan nama, nomor rekam medis, tanggal lahir, kontak, atau rincian yang dapat mengenali pasien. Jangan gunakan alat ini untuk mengirim data klinis rahasia ke layanan AI eksternal.";
        const label = document.createElement("label");
        label.className = "psychiatry-ai-prompt-label";
        label.textContent = "Pertanyaan umum tanpa identitas atau data pasien";
        const question = document.createElement("textarea");
        question.rows = 4;
        question.maxLength = 2000;
        question.autocomplete = "off";
        question.placeholder = "Contoh: Apa keterbatasan bukti untuk penggunaan instrumen skrining tertentu pada populasi dewasa?";
        question.setAttribute("aria-label", "Pertanyaan umum tanpa data pasien");
        const previewLabel = document.createElement("label");
        previewLabel.className = "psychiatry-ai-prompt-label";
        previewLabel.textContent = "Draf prompt untuk ditinjau sebelum digunakan";
        const preview = document.createElement("textarea");
        preview.rows = 9;
        preview.readOnly = true;
        preview.className = "psychiatry-ai-prompt-preview";
        preview.setAttribute("aria-label", "Pratinjau prompt AI");
        const buildPrompt = () => [
          "Bantu jawab pertanyaan edukatif/rujukan klinis umum berikut tanpa menilai pasien tertentu:",
          question.value.trim() || "[Tuliskan pertanyaan umum tanpa data pasien]",
          "",
          "Ketentuan jawaban:",
          "- Jangan menetapkan diagnosis atau kode diagnosis untuk individu.",
          "- Jangan memberi resep, dosis personal, atau instruksi memulai, menghentikan, maupun mengubah obat.",
          "- Bedakan fakta, bukti terbatas, ketidakpastian, dan hal yang belum diketahui.",
          "- Cantumkan sumber primer/resmi, penerbit, versi atau tanggal, serta tautan yang dapat diperiksa.",
          "- Jelaskan keterbatasan yurisdiksi, populasi, bahasa, dan validasi bila relevan.",
          "- Jika pertanyaan memerlukan keputusan klinis individual, jelaskan bahwa profesional berwenang harus menilainya."
        ].join("\n");
        const updatePreview = () => { preview.value = buildPrompt(); };
        question.addEventListener("input", updatePreview);
        const actions = document.createElement("div");
        actions.className = "psychiatry-ai-prompt-actions";
        const copy = document.createElement("button");
        copy.type = "button";
        copy.className = "psychiatry-ai-prompt-copy";
        copy.textContent = "Salin draf prompt";
        const status = document.createElement("p");
        status.className = "psychiatry-ai-prompt-status";
        status.setAttribute("role", "status");
        status.setAttribute("aria-live", "polite");
        copy.addEventListener("click", async () => {
          try {
            if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error("clipboard unavailable");
            await navigator.clipboard.writeText(preview.value);
            status.textContent = "Draf prompt disalin. Tinjau lagi sebelum digunakan.";
          } catch (_) {
            preview.focus();
            preview.select();
            status.textContent = "Penyalinan otomatis tidak tersedia. Draf dipilih; salin secara manual.";
          }
        });
        const link = document.createElement("a");
        link.className = "psychiatry-ai-prompt-link";
        link.href = "index.html";
        link.textContent = "Buka dashboard dengan asisten yang sudah tersedia";
        actions.append(copy, link);
        updatePreview();
        label.append(question);
        previewLabel.append(preview);
        composer.append(heading, warning, label, previewLabel, actions, status);
        details.append(composer);
      }
      if (module.id === "patient-management") {
        const workflow = document.createElement("section");
        workflow.className = "patient-management-workflow";
        workflow.dataset.patientManagementWorkflow = "existing-platform";
        const heading = document.createElement("h4");
        heading.textContent = "Alur kerja rekam dan tindak lanjut";
        const intro = document.createElement("p");
        intro.textContent = "Gunakan ruang kerja profesional Kedaicerita yang sudah tersedia. Modul ini tidak membuat basis data pasien baru dan tidak menyalin rekam klien ke halaman psikiatri.";
        const steps = [
          "Pastikan identitas dan kewenangan akses sesuai peran profesional.",
          "Periksa persetujuan klien dan tujuan penggunaan data sebelum membuka atau membagikan informasi.",
          "Pisahkan laporan klien, observasi, hasil asesmen, pertimbangan, dan keputusan profesional.",
          "Catat perubahan melalui alur resmi agar jejak audit, riwayat revisi, dan kontrol akses tetap berlaku.",
          "Tinjau retensi, permintaan koreksi, anonimisasi, atau penghapusan melalui mekanisme resmi."
        ];
        const list = document.createElement("ol");
        list.className = "patient-management-steps";
        steps.forEach((textValue) => {
          const item = document.createElement("li");
          item.textContent = textValue;
          list.append(item);
        });
        const links = document.createElement("div");
        links.className = "patient-management-links";
        [
          ["Buka ruang kerja profesional", "index.html#dashboard-summary-view"],
          ["Buka lembar ringkasan klien", "index.html#client-summary-menu"],
          ["Buka hasil asesmen", "index.html#assessment-score-section"]
        ].forEach(([labelText, href]) => {
          const link = document.createElement("a");
          link.href = href;
          link.textContent = labelText;
          links.append(link);
        });
        const notice = document.createElement("p");
        notice.className = "patient-management-notice";
        notice.textContent = "Jangan memasukkan data pasien pada halaman edukasi psikiatri ini. Pengelolaan rekam hanya dilakukan pada dashboard profesional setelah autentikasi.";
        workflow.append(heading, intro, list, links, notice);
        details.append(workflow);
      }
      if (module.id === "medication") {
        const directory = document.createElement("section");
        directory.className = "medication-reference-directory";
        directory.dataset.medicationReferenceDirectory = "true";
        const heading = document.createElement("h4");
        heading.textContent = "Direktori informasi obat Indonesia";
        const note = document.createElement("p");
        note.textContent = "Tautan ke sumber regulator dan formularium. Periksa versi dan tanggal berlaku langsung pada penerbit. Direktori ini tidak memberikan rekomendasi obat, dosis, atau keputusan terapi.";
        const searchLabel = document.createElement("label");
        searchLabel.className = "medication-reference-search-label";
        searchLabel.textContent = "Cari sumber, penerbit, atau topik";
        const search = document.createElement("input");
        search.type = "search";
        search.className = "medication-reference-search";
        search.placeholder = "Contoh: Fornas, BPOM, efek samping";
        search.setAttribute("aria-label", "Cari referensi informasi obat");
        const resources = [
          {
            id: "FORNAS-2025",
            title: "Formularium Nasional — daftar obat",
            publisher: "Kementerian Kesehatan RI",
            version: "KMK HK.01.07/MENKES/1199/2025; berlaku 1 April 2026",
            url: "https://e-fornas.kemkes.go.id/guest/daftar-obat",
            note: "Acuan daftar obat untuk program JKN; periksa fasilitas, restriksi, tingkat layanan, dan ketentuan terbaru."
          },
          {
            id: "BPOM-CEK-PRODUK",
            title: "Cek Produk BPOM — obat terdaftar",
            publisher: "Badan Pengawas Obat dan Makanan RI",
            version: "Database produk teregistrasi",
            url: "https://cekbpom.pom.go.id/",
            note: "Memeriksa status registrasi produk. Izin edar bukan bukti bahwa obat sesuai untuk pasien atau indikasi tertentu."
          },
          {
            id: "BPOM-PIONAS",
            title: "Pusat Informasi Obat Nasional (PIONAS)",
            publisher: "Badan Pengawas Obat dan Makanan RI",
            version: "Informasi obat nasional",
            url: "https://pionas.pom.go.id/",
            note: "Gunakan sebagai salah satu sumber informasi obat; verifikasi informasi spesifik dengan label resmi dan pedoman yang berlaku."
          },
          {
            id: "BPOM-EMESO",
            title: "e-MESO — pelaporan efek samping obat",
            publisher: "Badan Pengawas Obat dan Makanan RI",
            version: "Sistem farmakovigilans nasional",
            url: "https://e-meso.pom.go.id/ADR",
            note: "Kanal pelaporan kejadian tidak diinginkan/efek samping. Penilaian kausalitas dan tindak lanjut mengikuti proses farmakovigilans resmi."
          }
        ];
        const results = document.createElement("div");
        results.className = "medication-reference-results";
        results.setAttribute("aria-live", "polite");
        const renderResources = (query) => {
          const normalized = String(query || "").trim().toLocaleLowerCase("id-ID");
          const matches = resources.filter((resource) =>
            [resource.id, resource.title, resource.publisher, resource.version, resource.note]
              .some((value) => value.toLocaleLowerCase("id-ID").includes(normalized))
          );
          results.replaceChildren();
          if (!matches.length) {
            const empty = document.createElement("p");
            empty.textContent = "Tidak ada sumber yang cocok dengan pencarian.";
            results.append(empty);
            return;
          }
          matches.forEach((resource) => {
            const item = document.createElement("article");
            item.className = "medication-reference-item";
            const title = document.createElement("h5");
            title.textContent = resource.title;
            const meta = document.createElement("p");
            meta.textContent = resource.id + " · " + resource.publisher;
            const version = document.createElement("p");
            version.textContent = resource.version;
            const limitation = document.createElement("small");
            limitation.textContent = resource.note;
            const link = document.createElement("a");
            link.href = resource.url;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = "Buka sumber resmi";
            item.append(title, meta, version, limitation, link);
            results.append(item);
          });
        };
        search.addEventListener("input", () => renderResources(search.value));
        renderResources("");
        searchLabel.append(search);
        directory.append(heading, note, searchLabel, results);
        const safety = document.createElement("p");
        safety.className = "medication-reference-safety";
        safety.textContent = "Batas keselamatan: tidak ada kalkulator dosis, rekomendasi memulai/menghentikan obat, atau pemeriksa interaksi otomatis. Perubahan terapi harus diputuskan dokter/psikiater berwenang dengan meninjau kondisi pasien, label, kontraindikasi, interaksi, dan formularium fasilitas.";
        details.append(directory, safety);
      }
      if (module.id === "diagnostic") {
        const searchPanel = document.createElement("section");
        searchPanel.className = "who-icd-search";
        searchPanel.dataset.whoIcdSearch = "true";
        const heading = document.createElement("h4");
        heading.textContent = "Pencarian resmi WHO ICD-11";
        const note = document.createElement("p");
        note.textContent = "Penelusuran memakai WHO ICD API v2, release 2026-01, linearization MMS, bahasa Inggris. Hasil hanya referensi klasifikasi; bukan diagnosis. Login profesional diperlukan.";
        const form = document.createElement("form");
        form.className = "who-icd-search-form";
        const label = document.createElement("label");
        label.textContent = "Istilah umum ICD-11 (tanpa data pasien)";
        const input = document.createElement("input");
        input.type = "search";
        input.name = "q";
        input.maxLength = 120;
        input.minLength = 2;
        input.required = true;
        input.placeholder = "Contoh: depressive episode";
        input.setAttribute("aria-label", "Istilah umum untuk pencarian WHO ICD-11");
        const button = document.createElement("button");
        button.type = "submit";
        button.textContent = "Cari di WHO ICD-11";
        const status = document.createElement("p");
        status.className = "who-icd-search-status";
        status.setAttribute("role", "status");
        status.setAttribute("aria-live", "polite");
        const results = document.createElement("div");
        results.className = "who-icd-search-results";
        results.setAttribute("aria-live", "polite");
        label.append(input);
        form.append(label, button);
        form.addEventListener("submit", async (event) => {
          event.preventDefault();
          const query = input.value.trim();
          if (query.length < 2 || query.length > 120) {
            status.textContent = "Istilah harus berisi 2–120 karakter.";
            return;
          }
          button.disabled = true;
          status.textContent = "Menghubungi WHO ICD API…";
          results.replaceChildren();
          try {
            const response = await fetch("/api/psychiatry/icd/search?q=" + encodeURIComponent(query), {
              method: "GET",
              credentials: "same-origin",
              headers: { "Accept": "application/json" },
              cache: "no-store"
            });
            const payload = await response.json();
            if (!response.ok || payload.ok !== true) {
              status.textContent = payload.message || "Pencarian WHO ICD belum tersedia.";
              return;
            }
            status.textContent = payload.resultCount + " hasil · WHO ICD-11 " + payload.release + " · " + payload.linearization.toUpperCase() + " · " + payload.language;
            if (!payload.results.length) {
              const empty = document.createElement("p");
              empty.textContent = "Tidak ada hasil untuk istilah tersebut.";
              results.append(empty);
              return;
            }
            payload.results.forEach((entry) => {
              const item = document.createElement("article");
              item.className = "who-icd-result";
              const title = document.createElement("h5");
              title.textContent = entry.title || "Tanpa judul";
              const code = document.createElement("p");
              code.textContent = entry.code ? "Kode: " + entry.code : "Kode tidak tersedia pada hasil ini";
              const meta = document.createElement("small");
              meta.textContent = "Skor kecocokan pencarian: " + (entry.score === null ? "tidak tersedia" : entry.score);
              item.append(title, code, meta);
              results.append(item);
            });
            const disclaimer = document.createElement("p");
            disclaimer.className = "who-icd-search-disclaimer";
            disclaimer.textContent = payload.disclaimer;
            results.append(disclaimer);
          } catch (_) {
            status.textContent = "Pencarian gagal karena koneksi atau layanan WHO tidak tersedia.";
          } finally {
            button.disabled = false;
          }
        });
        searchPanel.append(heading, note, form, status, results);
        details.append(searchPanel);
        const worksheet = document.createElement("section");
        worksheet.className = "diagnostic-review-worksheet";
        worksheet.dataset.diagnosticReviewWorksheet = "local-only";
        const worksheetHeading = document.createElement("h4");
        worksheetHeading.textContent = "Lembar peninjauan klinis terstruktur";
        const warning = document.createElement("p");
        warning.className = "diagnostic-review-warning";
        warning.textContent = "Template bantu dokumentasi untuk profesional berwenang. Jangan masukkan nama, nomor identitas, atau informasi yang dapat mengenali pasien. Isi hanya di perangkat ini: tidak disimpan, tidak dikirim ke server, dan bukan alat diagnosis.";
        const prompts = [
          ["presenting-concern", "Keluhan utama dan tujuan peninjauan", "Catat laporan yang relevan dengan kata-kata netral."],
          ["timeline", "Awitan, durasi, perjalanan, dan konteks", "Pisahkan kronologi yang dilaporkan dari hal yang diamati."],
          ["symptoms", "Gejala dan dampak fungsi", "Catat frekuensi, intensitas yang dilaporkan, konteks, dan fungsi sehari-hari."],
          ["history", "Riwayat relevan dan faktor kontekstual", "Pertimbangkan riwayat medis, tidur, obat, zat, perkembangan, dan faktor sosial."],
          ["safety", "Keselamatan dan kebutuhan eskalasi", "Tinjau risiko akut sesuai protokol fasilitas; jangan menunda eskalasi demi melengkapi template."],
          ["alternatives", "Bukti yang mendukung dan yang bertentangan", "Jangan hanya mencatat bukti yang menguatkan satu hipotesis."],
          ["missing", "Informasi yang belum tersedia", "Tuliskan sumber kolateral atau pemeriksaan yang perlu diverifikasi."],
          ["review", "Pertimbangan dan rencana profesional", "Kesimpulan, kode, dan rencana hanya ditetapkan profesional berwenang setelah verifikasi."]
        ];
        const fields = document.createElement("div");
        fields.className = "diagnostic-review-fields";
        prompts.forEach(([id, titleText, hintText]) => {
          const label = document.createElement("label");
          label.className = "diagnostic-review-field";
          label.textContent = titleText;
          const hint = document.createElement("small");
          hint.textContent = hintText;
          const input = document.createElement("textarea");
          input.name = id;
          input.rows = 3;
          input.maxLength = 3000;
          input.placeholder = "Catatan profesional tanpa identitas pribadi…";
          input.autocomplete = "off";
          input.spellcheck = true;
          label.append(hint, input);
          fields.append(label);
        });
        const footer = document.createElement("p");
        footer.className = "diagnostic-review-footer";
        footer.textContent = "Catatan pada lembar ini hilang saat halaman ditutup atau dimuat ulang. Pindahkan hanya catatan yang sudah disanitasi ke sistem rekam resmi sesuai kebijakan fasilitas.";
        worksheet.append(worksheetHeading, warning, fields, footer);
        details.append(worksheet);
      }
      if (module.id === "knowledge") {
        const library = document.createElement("section");
        library.className = "knowledge-library";
        library.dataset.psychiatryKnowledgeBase = "true";
        const heading = document.createElement("h4");
        heading.textContent = "Direktori sumber klinis";
        const note = document.createElement("p");
        note.textContent = "Indeks tautan sumber resmi dan literatur. Ini bukan ringkasan pedoman atau rekomendasi klinis otomatis; periksa dokumen asli, versi, yurisdiksi, dan tanggal pembaruan.";
        const label = document.createElement("label");
        label.className = "knowledge-library-search-label";
        label.textContent = "Cari judul, penerbit, kategori, atau yurisdiksi";
        const search = document.createElement("input");
        search.type = "search";
        search.className = "knowledge-library-search";
        search.placeholder = "Contoh: Kemenkes, ICD, pedoman obat";
        search.setAttribute("aria-label", "Cari sumber pengetahuan klinis");
        const results = document.createElement("div");
        results.className = "knowledge-library-results";
        results.setAttribute("aria-live", "polite");
        const renderSources = (query) => {
          const normalized = String(query || "").trim().toLocaleLowerCase("id-ID");
          const matches = searchableKnowledgeSources.filter((source) =>
            [source.id, source.title, source.category, source.publisher, source.jurisdiction, source.version, source.note]
              .some((value) => value.toLocaleLowerCase("id-ID").includes(normalized))
          );
          results.replaceChildren();
          if (!matches.length) {
            const empty = document.createElement("p");
            empty.className = "knowledge-library-empty";
            empty.textContent = "Tidak ada sumber yang cocok dengan pencarian.";
            results.append(empty);
            return;
          }
          matches.forEach((source) => {
            const item = document.createElement("article");
            item.className = "knowledge-library-item";
            const name = document.createElement("h5");
            name.textContent = source.title;
            const meta = document.createElement("p");
            meta.textContent = source.id + " · " + source.category + " · " + source.jurisdiction;
            const publisher = document.createElement("p");
            publisher.textContent = source.publisher + " · " + source.version;
            const limitation = document.createElement("small");
            limitation.textContent = source.note;
            const link = document.createElement("a");
            link.href = source.url;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = "Buka sumber asli";
            item.append(name, meta, publisher, limitation, link);
            results.append(item);
          });
        };
        search.addEventListener("input", () => renderSources(search.value));
        renderSources("");
        label.append(search);
        library.append(heading, note, label, results);
        details.append(library);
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
            [entry.id, entry.title, entry.category, entry.purpose, entry.limitation || ""].some((value) => value.toLocaleLowerCase("id-ID").includes(normalized))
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
            limitation.textContent = entry.limitation || "Metadata katalog; status validasi, lisensi, bahasa, populasi, dan kelayakan penggunaan harus diperiksa sebelum interpretasi klinis.";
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
