(() => {"use strict";
const F=[
["cbt","CBT","Aaron Beck","Pikiran otomatis, emosi, dan perilaku","Kekhawatiran dan pikiran berulang","Catatan pikiran; pemetaan situasi-pikiran-emosi-perilaku; eksperimen perilaku aman","Latihan edukatif; keputusan intervensi oleh profesional."],
["rebt","REBT","Albert Ellis","Keyakinan, tuntutan kaku, dan disputasi","Perfeksionisme dan tuntutan diri","ABCDE; identifikasi tuntutan; keyakinan alternatif fleksibel","Validasi pengalaman sebelum mengevaluasi keyakinan."],
["act","ACT","Steven C. Hayes","Fleksibilitas psikologis, penerimaan, defusi, nilai","Penghindaran dan konflik nilai","Defusi; klarifikasi nilai; tindakan kecil","Penerimaan bukan menyetujui kekerasan atau bahaya."],
["sfbt","SFBT","de Shazer & Berg","Tujuan, pengecualian masalah, dan kekuatan","Tujuan praktis dan solusi","Scaling; miracle question; pengecualian","Jangan memaksakan solusi cepat atau mengabaikan faktor struktural."],
["mi","MI","Miller & Rollnick","Motivasi intrinsik dan ambivalensi","Keraguan untuk berubah","Pertanyaan terbuka; refleksi; alasan perubahan","Bukan persuasi; hormati otonomi."],
["ppt","PPT","Martin Seligman","Kesejahteraan, kekuatan, relasi, makna","Pengembangan kekuatan","PERMA; identifikasi kekuatan; aktivitas bermakna","Tidak menggantikan penanganan kebutuhan klinis."],
["mbsr","MBSR","Jon Kabat-Zinn","Kesadaran saat ini dan respons stres","Stres dan ketegangan","Napas sadar; body scan; pengamatan","Hentikan bila latihan meningkatkan distres."],
["mbct","MBCT","Segal, Williams & Teasdale","Mindfulness dan decentering","Ruminasi","Decentering; pemantauan suasana hati; ruang napas","Program klinis memerlukan pelatihan dan protokol."],
["narrative","Narrative Therapy","White & Epston","Eksternalisasi masalah dan cerita alternatif","Identitas dan stigma","Menamai masalah; memetakan pengaruh; cerita alternatif","Jangan menyimpulkan trauma atau makna tersembunyi."],
["ifs","IFS","Richard Schwartz","Eksplorasi bagian diri dan Self-leadership","Konflik batin dan kritik diri","Mengenali bagian; kebutuhan; dialog reflektif","Bukan bukti kepribadian terpisah; jangan memaksakan memori."],
["worden","Worden's Grief","J. William Worden","Tugas adaptasi dalam proses berduka","Kehilangan dan duka","Mengakui kehilangan; memberi ruang duka; adaptasi","Duka tidak linear dan tidak memiliki tenggat universal."],
["dbt","DBT Skills","Marsha Linehan","Mindfulness, toleransi distres, regulasi emosi, interpersonal","Emosi intens dan impuls","STOP; grounding; identifikasi emosi","Bukan DBT komprehensif atau coaching krisis."],
["gottman","Gottman Method","John & Julie Gottman","Komunikasi, konflik, dan perbaikan relasi","Pola hubungan","Four Horsemen; peta kebutuhan; repair attempts","Bukan terapi pasangan; skrining kekerasan lebih dahulu."],
["pct","PCT","Carl Rogers","Empati, kongruensi, penghargaan positif","Ruang refleksi empatik","Mendengar reflektif; klarifikasi; validasi","Relasi terapeutik tidak dapat direplikasi alat digital."]
];
const topics={anxiety:["cbt","mbct","act"],mood:["cbt","ppt","sfbt"],motivation:["mi","sfbt","act"],emotion:["dbt","mbsr","ifs"],relationship:["gottman","pct","mi"],grief:["pct","worden","narrative"],identity:["ifs","act","narrative"],stress:["mbsr","mbct","act"],meaning:["act","ppt","narrative"],adjustment:["sfbt","cbt","mi"]};
const goals={understand:["pct","narrative","ifs"],regulate:["dbt","mbsr","mbct"],change:["mi","act","cbt"],relationship:["gottman","mi","pct"],meaning:["act","ppt","narrative"]};
const prompts={
cbt:["Situasi yang diamati?","Pikiran otomatis?","Emosi, respons tubuh, dan perilaku?","Fakta yang mendukung dan tidak mendukung?","Respons alternatif yang lebih seimbang?"],
rebt:["A — Peristiwa pemicu?","B — Keyakinan yang muncul?","C — Konsekuensi emosi/perilaku?","D — Evaluasi keyakinan secara adil?","E — Keyakinan alternatif fleksibel?"],
act:["Nilai apa yang ingin dijalani?","Pengalaman sulit apa yang hadir?","Bisakah pikiran diamati tanpa harus dituruti?","Langkah kecil sesuai nilai?"],
sfbt:["Apa tanda kecil bahwa keadaan membaik?","Skala 0–10; mengapa bukan lebih rendah?","Kapan masalah sedikit lebih ringan?","Langkah realistis berikutnya?"],
mi:["Alasan pribadi untuk berubah?","Manfaat berubah dan tidak berubah?","Keraguan apa yang muncul?","Pentingnya perubahan (0–10), mengapa?","Langkah sukarela yang dipilih?"],
dbt:["Berhenti sejenak: apa yang terjadi?","Fakta yang dapat diamati?","Keterampilan aman untuk melewati momen?","Dukungan manusia yang dapat dihubungi?"],
ppt:["Momen positif/bermakna hari ini?","Aktivitas yang membuat terlibat?","Relasi/dukungan yang membantu?","Makna atau pencapaian kecil?"],
narrative:["Apa nama masalah (bukan identitas diri)?","Bagaimana masalah memengaruhi hidup?","Kapan pengaruhnya lebih kecil?","Apa yang ditunjukkan momen itu tentang nilai diri?"],
mbsr:["Perhatikan posisi tubuh dan titik kontak.","Amati napas alami tanpa memaksakan.","Sebutkan tiga sensasi saat ini.","Jika tidak nyaman, buka mata dan hentikan."]
};
const roadmap=[
["Katalog 14 framework + router edukatif","Tersedia pada MVP"],
["Lembar refleksi CBT, REBT, ACT, SFBT, MI, DBT, PPT, Narrative, MBSR","Tersedia lokal; tanpa penyimpanan"],
["Emotion Regulation & Mindfulness Laboratory","Rencana"],
["Journaling dan Personal Growth Explorer","Integrasi dengan Jurnaling Klien; rencana"],
["Relationship Workspace & Grief Support","Rencana"],
["Case Formulation & Intervention Planner","Rencana; wajib tinjauan profesional"],
["Progress Tracker & Documentation Generator","Integrasi modul yang ada; rencana"],
["Crisis workflow, session continuity, evidence library, therapist review","Rencana; selaras pengaman aplikasi"]
];
const $=id=>document.getElementById(id), by=id=>F.find(x=>x[0]===id);
function detail(f){const d=$("ci-detail");d.replaceChildren();[f[1]+" · "+f[2],"Fokus: "+f[3],"Konteks: "+f[4],"Teknik: "+f[5],"Batas: "+f[6]].forEach(t=>{const p=document.createElement("p");p.textContent=t;d.append(p);});}
function render(){F.forEach(f=>{const b=document.createElement("button");b.type="button";b.className="framework";b.dataset.id=f[0];b.setAttribute("aria-pressed","false");const n=document.createElement("strong");n.textContent=f[1];const p=document.createElement("span");p.textContent=f[3];b.append(n,p);$("ci-frameworks").append(b);});$("ci-frameworks").addEventListener("click",e=>{const b=e.target.closest("[data-id]");if(!b)return;$("ci-frameworks").querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));detail(by(b.dataset.id));});}
function worksheet(){const root=$("ci-prompts");root.replaceChildren();(prompts[$("ci-worksheet").value]||[]).forEach((p,i)=>{const box=document.createElement("div");box.className="prompt";const label=document.createElement("label");label.textContent=(i+1)+". "+p;const input=document.createElement("textarea");input.maxLength=1200;input.dataset.prompt=p;box.append(label,input);root.append(box);});}
$("ci-router").addEventListener("submit",e=>{e.preventDefault();const topic=$("ci-topic").value;if(!topic)return;const ids=[...new Set([...(topics[topic]||[]),...(goals[$("ci-goal").value]||[])])].slice(0,4),root=$("ci-recommendations");root.replaceChildren();const intro=document.createElement("p");intro.textContent="Titik awal diskusi edukatif; bukan diagnosis, skor kecocokan, atau instruksi terapi.";root.append(intro);ids.forEach(id=>{const f=by(id),a=document.createElement("article"),h=document.createElement("strong"),p=document.createElement("p"),b=document.createElement("button");h.textContent=f[1];p.textContent=f[3]+" · Batas: "+f[6];b.type="button";b.textContent="Lihat kerangka";b.addEventListener("click",()=>{const target=$("ci-frameworks").querySelector('[data-id="'+id+'"]');target.click();target.scrollIntoView({block:"center"});});a.append(h,p,b);root.append(a);});});
$("ci-worksheet").addEventListener("change",worksheet);
$("ci-summary").addEventListener("click",()=>{const root=$("ci-output");root.replaceChildren();const h=document.createElement("h3");h.textContent="Ringkasan refleksi — "+by($("ci-worksheet").value)[1];root.append(h);$("ci-prompts").querySelectorAll("textarea").forEach((x,i)=>{const p=document.createElement("p");p.textContent=(i+1)+". "+x.dataset.prompt+" "+(x.value.trim()||"(belum diisi)");root.append(p);});const note=document.createElement("p");note.textContent="Catatan: "+($("ci-note").value.trim()||"(kosong)");root.append(note);});
$("ci-clear").addEventListener("click",()=>{$("ci-note").value="";$("ci-output").replaceChildren();worksheet();});
$("ci-print").addEventListener("click",()=>window.print());
roadmap.forEach(([name,status])=>{const a=document.createElement("article"),h=document.createElement("strong"),s=document.createElement("small");h.textContent=name;s.textContent=status;a.append(h,s);$("ci-roadmap").append(a);});
render();worksheet();window.CounselIntelligence=Object.freeze({frameworks:F.map(f=>({id:f[0],name:f[1],founder:f[2],focus:f[3],bestFor:f[4],limitations:f[6]}))});
})();