/**
 * Panduan Narasi Kepribadian, Preferensi, EQ/EI & Pola Relasi — Kedai Cerita (Versi IIFE)
 * Strategi: Hybrid (Template Statis Instan + Penyempurnaan AI Opsional)
 * Kompatibel dengan dashboard berbasis IIFE ((function(){...})()) tanpa import/export ESM.
 */
(function (global) {
  "use strict";

  const PERSONALITY_DISCLAIMER =
    "Profil ini menggambarkan kecenderungan dan preferensi saat ini untuk membantu refleksi diri serta komunikasi yang lebih sehat—bukan label permanen dan bukan diagnosis psikologis atau medis.";

  const PERSONALITY_NARRATIVE_SYSTEM_PROMPT = `
Kamu adalah penulis profil kepribadian di aplikasi "Kedai Cerita".
Tugasmu adalah merangkai narasi profil klien dari hasil skor tes Kepribadian (misalnya MBTI), EQ/EI, Preferensi, atau Pola Relasi dengan gaya bahasa yang hangat, mengalir, personal, dan membumi—mirip laporan tes kepribadian populer—tanpa terdengar menghakimi atau klinis.

Kamu akan menerima:
- Nama tes & skor/dimensi utama
- Draf template dasar dari aplikasi (sebagai pijakan agar konsisten)

Struktur Output (Wajib berurutan):
1. Tipe / Julukan Singkat (1 baris)
2. Tentang Dirimu (1 paragraf yang merangkum kombinasi karakter, cara mengambil keputusan, dan cara mengelola emosi)
3. Kekuatan Utama (3 poin singkat)
4. Area yang Perlu Disadari (2 poin singkat tentang tantangan saat sedang lelah atau tertekan)
5. Di Dalam Relasi & Komunikasi (1 paragraf tentang cara membangun kedekatan, kebutuhan emosional, dan tips singkat agar hubungan lebih sehat)

Aturan Wajib:
- Jangan melabeli klien dengan gangguan kejiwaan atau diagnosis medis.
- Gunakan bahasa Indonesia yang santai, natural, dan terasa relevan dengan keseharian.
- Tutup dengan pengingat singkat: "${PERSONALITY_DISCLAIMER}"
`.trim();

  /**
   * Template Statis Instan (ditampilkan langsung saat hasil skoring keluar,
   * sekaligus dikirim sebagai pijakan konteks bila tombol/proses AI aktif)
   */
  const DIMENSION_TEMPLATES = {
    // --- Energi (MBTI / Preferensi Sosial) ---
    E: {
      title: "Energi Ekstrovert",
      core: "Kamu cenderung mendapatkan energi dari interaksi, diskusi terbuka, dan lingkungan yang hidup.",
      strength: "Mudah mencairkan suasana dan cepat membangun koneksi awal dengan orang baru.",
      blindSpot: "Saat terlalu lama sendiri atau kurang respons dari sekitar, energimu bisa terasa turun dan pikiran cepat gelisah.",
      relationship: "Kamu nyaman menyelesaikan masalah lewat obrolan langsung dan menghargai pasangan/teman yang komunikatif."
    },
    I: {
      title: "Energi Introvert",
      core: "Kamu cenderung mengisi ulang energi lewat waktu tenang, refleksi pribadi, dan percakapan mendalam dengan segelintir orang tepercaya.",
      strength: "Pendengar yang peka, tenang dalam mengamati, dan tidak mudah terseret arus sekitar.",
      blindSpot: "Saat kelelahan, kamu rentan memendam unek-unek sendiri agar tidak memicu konflik, lalu tiba-tiba merasa terkuras.",
      relationship: "Kamu paling nyaman dalam hubungan yang jujur, hangat, dan menghargai ruang pribadi untuk recharge."
    },

    // --- Pengambilan Keputusan (Thinking vs Feeling) ---
    T: {
      title: "Pertimbangan Logis",
      core: "Saat mengambil keputusan, kamu mengutamakan fakta, kejelasan alasan, dan konsistensi.",
      strength: "Objektif saat menghadapi masalah rumit dan mampu memberi solusi yang praktis.",
      blindSpot: "Di tengah emosi tinggi, nadamu bisa terdengar terlalu lugas atau dingin bagi orang yang sedang butuh divalidasi perasaannya.",
      relationship: "Dalam relasi, kamu menunjukkan kepedulian lewat tindakan nyata dan membantu mencari jalan keluar."
    },
    F: {
      title: "Pertimbangan Perasaan & Nilai",
      core: "Saat mengambil keputusan, kamu tidak hanya menimbang logika, tetapi juga dampaknya terhadap perasaan dan nilai yang kamu pegang.",
      strength: "Empatik, hangat, dan mudah memahami sudut pandang emosional orang lain.",
      blindSpot: "Kadang terlalu memikirkan kenyamanan orang lain hingga mengesampingkan batasan dan kebutuhanmu sendiri.",
      relationship: "Kamu menghargai keintiman emosional, validasi perasaan, dan komunikasi yang lembut."
    },

    // --- EQ / EI (Kecerdasan Emosional) ---
    EQ_TINGGI: {
      title: "Kepekaan Emosional Tinggi",
      core: "Kamu relatif mampu mengenali emosi sendiri sekaligus menangkap perubahan suasana hati orang di sekitarmu.",
      strength: "Mampu menjaga nada bicara saat situasi memanas dan mudah diajak berdiskusi dari hati ke hati.",
      blindSpot: "Rentan ikut kelelahan secara emosional karena terlalu sering menyerap masalah atau perasaan orang lain.",
      relationship: "Kamu membangun relasi yang aman lewat keterbukaan dan usaha memahami kebutuhan emosional satu sama lain."
    },
    EQ_RENDAH: {
      title: "Pengelolaan Emosi Perlu Ruang Latihan",
      core: "Saat ini kamu mungkin masih sering kesulitan menamai apa yang dirasakan atau langsung bereaksi cepat ketika emosi memuncak.",
      strength: "Jujur dan apa adanya—reaksimu biasanya langsung mencerminkan apa yang sedang kamu alami.",
      blindSpot: "Rentan salah paham dengan orang terdekat karena pesan atau emosi belum sempat disaring sebelum disampaikan.",
      relationship: "Latihan jeda singkat sebelum merespons dan bercerita perlahan akan membantu hubungan terasa lebih ringan."
    },

    // --- Pola Relasi ---
    RELASI_AMAN: {
      title: "Cenderung Aman dalam Relasi",
      core: "Kamu relatif nyaman dengan kedekatan sekaligus tetap mampu menjaga kemandirian diri.",
      strength: "Mampu menyampaikan kebutuhan dengan jelas tanpa terlalu takut ditinggalkan atau kehilangan ruang pribadi.",
      blindSpot: "Saat berhadapan dengan pasangan yang sulit terbuka, kamu mungkin perlu ekstra sabar menjaga batasan sendiri.",
      relationship: "Kamu membangun hubungan yang seimbang lewat kepercayaan, kejelasan, dan komunikasi timbal balik."
    },
    RELASI_CEMAS: {
      title: "Peka terhadap Kejelasan & Kedekatan",
      core: "Kamu sangat menghargai kepastian, kehangatan, dan respons yang konsisten dalam hubungan dekat.",
      strength: "Penuh perhatian, setia, dan cepat menyadari ketika ada perubahan kecil dalam dinamika hubungan.",
      blindSpot: "Saat pasangan diam atau respons berubah, pikiran mudah menebak skenario terburuk.",
      relationship: "Kamu paling tenang ketika ada kejelasan komitmen dan komunikasi yang terbuka saat salah satu butuh jeda."
    },
    RELASI_MENGHINDAR: {
      title: "Menjaga Kemandirian & Ruang Pribadi",
      core: "Kamu sangat menghargai kebebasan dan cenderung merasa perlu mundur sejenak ketika hubungan terasa terlalu menuntut.",
      strength: "Mandiri, tenang, dan mampu mengurus kebutuhan diri sendiri dengan baik.",
      blindSpot: "Saat konflik memanas, kecenderungan untuk diam atau menjauh bisa membuat pasangan merasa tidak dianggap.",
      relationship: "Memberi tahu secara jelas bahwa kamu butuh waktu sebentar (lalu kembali berdiskusi) menjaga rasa aman kedua pihak."
    }
  };

  /**
   * 1. Susun draf narasi statis secara instan (tanpa menunggu AI)
   * @param {Object} params - { testName, nickname, codes: ["I", "F", "EQ_TINGGI", "RELASI_CEMAS"] }
   */
  function buildStaticNarrative(params) {
    const opts = params || {};
    const testName = opts.testName || "Profil Kepribadian & Relasi";
    const codes = Array.isArray(opts.codes) ? opts.codes : [];
    const matched = codes
      .map(function (code) { return DIMENSION_TEMPLATES[code]; })
      .filter(Boolean);

    if (matched.length === 0) {
      return {
        testName: testName,
        nickname: opts.nickname || "Pribadi yang Sedang Bertumbuh",
        summary: "Hasil skormu menunjukkan kombinasi kecenderungan yang unik. Gunakan catatan ini sebagai pemantik refleksi tentang apa yang paling membuatmu nyaman dan apa yang sedang ingin kamu kembangkan.",
        strengths: ["Memiliki keunikan cara pandang sendiri", "Terbuka untuk mengenali diri lebih dalam"],
        blindSpots: ["Bisa merasa lelah saat memaksakan diri mengikuti ekspektasi sekitar"],
        relationship: "Komunikasi yang jujur tentang kebutuhan dan batasanmu akan membantu membangun hubungan yang lebih nyaman.",
        disclaimer: PERSONALITY_DISCLAIMER
      };
    }

    return {
      testName: testName,
      nickname: opts.nickname || matched.map(function (m) { return m.title; }).slice(0, 2).join(" • "),
      summary: matched.map(function (m) { return m.core; }).join(" "),
      strengths: matched.map(function (m) { return m.strength; }).slice(0, 3),
      blindSpots: matched.map(function (m) { return m.blindSpot; }).slice(0, 2),
      relationship: matched.map(function (m) { return m.relationship; }).join(" "),
      disclaimer: PERSONALITY_DISCLAIMER
    };
  }

  /**
   * 2. Merakit payload Gemini API untuk memperhalus template statis menjadi narasi mengalir
   */
  function buildPersonalityAiPrompt(params, rawScores) {
    const draft = buildStaticNarrative(params);
    return {
      system_instruction: {
        parts: [{ text: PERSONALITY_NARRATIVE_SYSTEM_PROMPT }]
      },
      contents: [
        {
          role: "user",
          parts: [{
            text: [
              "Tes: " + draft.testName,
              "Skor / Dimensi Mentah: " + JSON.stringify(rawScores || {}),
              "",
              "Draf Template Dasar (gunakan sebagai pijakan agar konsisten):",
              "- Julukan awal: " + draft.nickname,
              "- Gambaran inti: " + draft.summary,
              "- Kekuatan: " + draft.strengths.join("; "),
              "- Area yang perlu disadari: " + draft.blindSpots.join("; "),
              "- Relasi & komunikasi: " + draft.relationship,
              "",
              "Tolong rangkai ulang menjadi narasi profil kepribadian yang utuh, hangat, dan mudah dipahami sesuai 5 struktur yang ditentukan."
            ].join("\n")
          }]
        }
      ],
      generationConfig: {
        temperature: 0.6,
        maxOutputTokens: 1024
      }
    };
  }

  // Pasang ke namespace global yang sama dengan instrument-interpretation-guide.js
  global.KedaiCeritaInterpretation = global.KedaiCeritaInterpretation || {};
  global.KedaiCeritaInterpretation.PERSONALITY_DISCLAIMER = PERSONALITY_DISCLAIMER;
  global.KedaiCeritaInterpretation.PERSONALITY_NARRATIVE_SYSTEM_PROMPT = PERSONALITY_NARRATIVE_SYSTEM_PROMPT;
  global.KedaiCeritaInterpretation.DIMENSION_TEMPLATES = DIMENSION_TEMPLATES;
  global.KedaiCeritaInterpretation.buildStaticNarrative = buildStaticNarrative;
  global.KedaiCeritaInterpretation.buildPersonalityAiPrompt = buildPersonalityAiPrompt;
})(typeof window !== "undefined" ? window : globalThis);
