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
["Emotion Regulation & Mindfulness Laboratory","Tersedia"],
["Personal Growth & Journaling Explorer","Tersedia lokal; tanpa penyimpanan"],
["Relationship & Communication Workspace","Tersedia lokal; tanpa penyimpanan"],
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
const emotionSkills={
stop:{title:"STOP · Beri jeda sebelum merespons",steps:["S — Stop: berhenti sejenak; jangan bertindak impulsif.","T — Take a step back: beri jarak yang aman dari situasi bila memungkinkan.","O — Observe: amati pikiran, emosi, sensasi tubuh, dan fakta tanpa menghakimi.","P — Proceed mindfully: pilih langkah kecil yang aman dan sesuai tujuan."],note:"STOP adalah keterampilan jeda, bukan cara menangani keadaan darurat. Utamakan keselamatan dan bantuan langsung bila ada bahaya."},
grounding:{title:"Grounding sensorik 5–4–3–2–1",steps:["Sebutkan 5 hal yang terlihat di sekitar.","Perhatikan 4 hal yang dapat dirasakan melalui sentuhan.","Dengarkan 3 suara yang ada.","Sadari 2 aroma, bila nyaman; jangan mencari atau menghirup sesuatu secara paksa.","Sadari 1 rasa atau satu sensasi netral saat ini."],note:"Sesuaikan jumlah langkah atau hentikan jika fokus sensorik terasa tidak nyaman. Kamu boleh memilih objek netral."},
breathing:{title:"Perhatian lembut pada napas alami",steps:["Ambil posisi yang nyaman dan biarkan mata terbuka jika lebih aman.","Perhatikan napas sebagaimana adanya, tanpa menarik atau menahan napas.","Jika perhatian terasa nyaman, ikuti satu tarikan dan embusan alami.","Bila muncul pusing, sesak, panik, atau ketidaknyamanan, hentikan dan bernapas seperti biasa."],note:"Tidak ada target durasi, hitungan, atau pola napas. Latihan ini bukan terapi untuk gangguan pernapasan."},
label:{title:"Mengenali dan menamai emosi",steps:["Tanyakan: emosi apa yang paling terasa saat ini?","Gunakan kata yang sederhana dan spesifik, misalnya sedih, takut, marah, lega, atau bingung.","Perhatikan intensitasnya tanpa memberi nilai baik atau buruk.","Tanyakan kebutuhan atau dukungan apa yang mungkin membantu sekarang."],note:"Emosi adalah pengalaman, bukan identitas atau diagnosis. Tidak perlu memaksa diri menemukan jawaban."},
mindful:{title:"Pengamatan sadar singkat",steps:["Pilih satu objek netral di sekitar, atau satu titik kontak tubuh yang nyaman.","Amati satu detail: bentuk, warna, tekstur, atau sensasi.","Saat pikiran mengembara, sadari lalu kembalikan perhatian dengan lembut.","Akhiri dengan melihat sekeliling dan memilih langkah berikutnya."],note:"Tidak perlu memejamkan mata atau memindai tubuh. Hentikan bila latihan memperkuat ingatan atau sensasi yang mengganggu."}
};
function renderEmotionGuide(){const key=$("ci-emotion-skill").value,skill=emotionSkills[key],root=$("ci-emotion-guide");root.replaceChildren();const h=document.createElement("h3");h.textContent=skill.title;const ol=document.createElement("ol");skill.steps.forEach(step=>{const li=document.createElement("li");li.textContent=step;ol.append(li);});const p=document.createElement("p");p.className="emotion-note";p.textContent=skill.note;root.append(h,ol,p);}
$("ci-emotion-skill").addEventListener("change",renderEmotionGuide);
$("ci-distress").addEventListener("input",()=>{$("ci-distress-value").textContent=$("ci-distress").value+" / 10";});
renderEmotionGuide();

const growthPrompts={
values:["Hal apa yang terasa penting dan ingin lebih sering kamu hadirkan?","Kapan terakhir kali tindakanmu selaras dengan nilai tersebut?","Apa satu pilihan kecil yang bisa mendekatkanmu ke nilai itu?"],
strengths:["Keterampilan atau kualitas apa yang membantumu melewati tantangan?","Kapan kamu pernah menggunakan kekuatan itu?","Bagaimana kekuatan itu bisa digunakan dengan cara yang sehat minggu ini?"],
habits:["Kebiasaan kecil apa yang ingin kamu bangun atau sederhanakan?","Apa pemicu atau hambatan yang biasanya muncul?","Bagaimana membuat langkah awalnya cukup kecil dan realistis?"],
relationships:["Siapa atau lingkungan seperti apa yang membuatmu merasa dihargai dan aman?","Batas sehat atau komunikasi apa yang ingin kamu rawat?","Apa satu tindakan apresiasi atau komunikasi yang bisa dicoba?"],
wellbeing:["Apa yang belakangan ini membantu tubuh dan pikiranmu beristirahat?","Tanda awal bahwa kamu membutuhkan jeda biasanya apa?","Dukungan atau rutinitas sederhana apa yang bisa kamu prioritaskan?"]
};
function renderGrowthPrompts(){const root=$("ci-growth-prompts");root.replaceChildren();(growthPrompts[$("ci-growth-area").value]||[]).forEach((q,i)=>{const p=document.createElement("p");p.className="growth-prompt";p.textContent=(i+1)+". "+q;root.append(p);});}
$("ci-growth-area").addEventListener("change",renderGrowthPrompts);
$("ci-growth-build").addEventListener("click",()=>{const root=$("ci-growth-output");root.replaceChildren();const area=$("ci-growth-area"),heading=document.createElement("h3"),reflection=document.createElement("p"),action=document.createElement("p"),boundary=document.createElement("p");heading.textContent="Ringkasan refleksi pribadi";reflection.textContent="Refleksi: "+($("ci-growth-reflection").value.trim()||"(belum diisi)");action.textContent="Langkah kecil: "+($("ci-growth-action").value.trim()||"(belum ditentukan)");boundary.className="growth-boundary";boundary.textContent="Catatan edukatif pribadi; bukan asesmen, diagnosis, atau rekam klien.";root.className="growth-output";root.append(heading,reflection,action,boundary);});
$("ci-growth-clear").addEventListener("click",()=>{$("ci-growth-reflection").value="";$("ci-growth-action").value="";$("ci-growth-output").replaceChildren();});
renderGrowthPrompts();
window.CounselGrowthTools=Object.freeze({areas:Object.freeze(Object.keys(growthPrompts)),getPrompts:key=>growthPrompts[key]?[...growthPrompts[key]]:[]});


const relationshipGuides={
repair:{title:"Pembuka percakapan untuk memperbaiki hubungan",lead:"Saya ingin kita memahami situasi ini bersama, bukan saling menyalahkan."},
boundary:{title:"Pembuka untuk menyampaikan batas",lead:"Ada hal yang penting bagi saya dan ingin saya sampaikan dengan tenang."},
listen:{title:"Pembuka untuk mendengarkan",lead:"Saya ingin memahami sudut pandangmu. Boleh ceritakan apa yang paling penting bagimu?"},
appreciation:{title:"Pembuka apresiasi",lead:"Saya ingin menyampaikan sesuatu yang saya hargai dari hubungan/percakapan kita."}
};
function relValue(id){return $(id).value.trim();}
$("ci-rel-build").addEventListener("click",()=>{const root=$("ci-rel-output");root.replaceChildren();const guide=relationshipGuides[$("ci-rel-focus").value],h=document.createElement("h3"),lead=document.createElement("p"),message=document.createElement("p"),context=document.createElement("p"),boundary=document.createElement("p");h.textContent=guide.title;lead.textContent=guide.lead;const parts=[];if(relValue("ci-rel-observation"))parts.push("Yang saya amati: "+relValue("ci-rel-observation"));if(relValue("ci-rel-feeling"))parts.push("Saya merasa: "+relValue("ci-rel-feeling"));if(relValue("ci-rel-need"))parts.push("Yang penting bagi saya: "+relValue("ci-rel-need"));if(relValue("ci-rel-request"))parts.push("Permintaan saya: "+relValue("ci-rel-request"));message.textContent=parts.join("\n\n")||"Lengkapi satu atau lebih bagian di atas untuk menyusun pesan.";context.textContent="Situasi umum: "+(relValue("ci-rel-context")||"(belum diisi)");boundary.className="growth-boundary";boundary.textContent="Gunakan kalimat ini hanya jika percakapan terasa aman dan sukarela. Beri ruang untuk jeda dan respons pihak lain.";root.className="growth-output";root.append(h,lead,context,message,boundary);});
$("ci-rel-clear").addEventListener("click",()=>{["ci-rel-context","ci-rel-observation","ci-rel-feeling","ci-rel-need","ci-rel-request"].forEach(id=>$(id).value="");$("ci-rel-output").replaceChildren();});
window.CounselRelationshipTools=Object.freeze({focuses:Object.freeze(Object.keys(relationshipGuides)),getOpening:key=>relationshipGuides[key]?.lead||null});

window.CounselEmotionTools=Object.freeze({skills:Object.freeze(Object.keys(emotionSkills)),getGuide:key=>{const item=emotionSkills[key];return item?{title:item.title,steps:[...item.steps],note:item.note}:null;}});
render();worksheet();window.CounselIntelligence=Object.freeze({frameworks:F.map(f=>({id:f[0],name:f[1],founder:f[2],focus:f[3],bestFor:f[4],limitations:f[6]}))});
})();