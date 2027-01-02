(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(window.location.search);
  const clientId = String(params.get("client") || "").trim();
  const instrument = String(params.get("instrument") || "").trim();
  const code = String(params.get("code") || "").trim();
  const researchCode = String(params.get("research") || "").trim();
  const researchConsent = params.get("researchConsent") === "1";
  const researchConsentAt = String(params.get("researchConsentAt") || "");
  const K1_CONSENT_VERSION="hiv-psychosocial-consent-2026-12-k1-v3";
  const K2_CONSENT_VERSION="hiv-psychosocial-consent-2027-01-k2-integrated-v1";
  const K3_CONSENT_VERSION="hiv-psychosocial-consent-2026-12-k3-v1";
  const definition = window.HivPsychosocial && window.HivPsychosocial.DEFINITIONS[instrument];
  let accessToken = "";
  let deviceId = "";
  let answers = {};
  let consent = null;
  let step = 0;
  let saveChain = Promise.resolve();
  let pendingSaves = 0;

  function showPanel(id) {
    ["consent-panel","quiz-panel","done-panel"].forEach(name => $(name).hidden = name !== id);
  }
  function setStatus(id,message,type) {
    const node=$(id); if(!node)return;
    node.textContent=message||"";
    node.className="status"+(type?" "+type:"");
  }
  function showError(message) {
    $("page-title").textContent="Tautan belum dapat dibuka";
    $("page-subtitle").textContent=message;
    $("notice").hidden=false;
    $("notice").textContent=message;
  }
  function safeToken() {
    const hash=new URLSearchParams(window.location.hash.replace(/^#/,""));
    const fromUrl=hash.get("access")||"";
    const storageKey="hiv-psychosocial-access:"+code;
    try {
      accessToken=fromUrl||sessionStorage.getItem(storageKey)||"";
      if(fromUrl)sessionStorage.setItem(storageKey,fromUrl);
      if(fromUrl)history.replaceState(null,document.title,window.location.pathname+window.location.search);
      if(!accessToken)throw new Error("Token akses tidak ditemukan pada tautan.");
    } catch(error) { throw new Error(error.message||"Penyimpanan sesi perangkat tidak tersedia."); }
  }
  function getDeviceId() {
    const key="hiv-psychosocial-device:"+clientId+":"+instrument;
    let existing="";
    try { existing=localStorage.getItem(key)||""; } catch(_) { throw new Error("Penyimpanan aman perangkat tidak tersedia pada browser ini."); }
    if(/^[a-f0-9]{64}$/i.test(existing))return existing;
    const bytes=new Uint8Array(32);
    crypto.getRandomValues(bytes);
    const value=Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
    try { localStorage.setItem(key,value); } catch(_) { throw new Error("Browser tidak mengizinkan penyimpanan identitas perangkat."); }
    return value;
  }
  function headers(json) {
    const value={
      "X-HIV-Assessment-Token":accessToken,
      "X-Client-Device-ID":deviceId,
      "Accept":"application/json"
    };
    if(json)value["Content-Type"]="application/json";
    return value;
  }
  async function api(path,options) {
    const response=await fetch(path,Object.assign({cache:"no-store"},options||{}));
    const data=await response.json().catch(()=>({}));
    if(!response.ok||data.ok!==true)throw new Error(data.message||("Permintaan gagal (HTTP "+response.status+")."));
    return data;
  }
  function questionCount() { return definition.questions.length; }
  function isAnswered(value) { return window.HivPsychosocial.hasValue(value); }
  function escapeText(value) { return String(value==null?"":value); }
  function createOption(inputType,name,value,label,checked,onChange) {
    const row=document.createElement("label");row.className="option";
    const input=document.createElement("input");input.type=inputType;input.name=name;input.value=String(value);input.checked=Boolean(checked);
    input.addEventListener("change",()=>onChange(input));
    const text=document.createElement("span");text.textContent=label;
    row.append(input,text);return row;
  }
  function updateAnswer(question,value) {
    if(!isAnswered(value)){delete answers[question.id];return;}
    answers[question.id]=value;
    if(instrument==="K1"&&question.id==="q08"){
      if(value==="tidak_aktif")answers.q09="tidak_berlaku";
      else if(answers.q09==="tidak_berlaku")delete answers.q09;
    }
    if((instrument==="K3"||instrument==="K2")&&question.id==="k3_02"){
      ["k3_03","k3_04","k3_05","k3_06"].forEach(key=>{
        if(value==="Tidak")answers[key]="Tidak berlaku";
        else if(answers[key]==="Tidak berlaku")delete answers[key];
      });
    }
  }
  function renderCurrentQuestion() {
    const question=definition.questions[step];
    const total=questionCount();
    const current=step+1;
    const percent=Math.round(current/total*100);
    $("progress-label").textContent="Pertanyaan "+current+" dari "+total;
    $("progress-percent").textContent=percent+"%";
    $("progress-fill").style.width=percent+"%";
    $("question-section").textContent=question.section||"Pertanyaan";
    $("question-title").textContent=question.text;
    const host=$("question-content");host.replaceChildren();
    const existing=answers[question.id];
    if(question.type==="multi"){
      const selected=new Set(Array.isArray(existing)?existing:[]);
      question.options.forEach(([value,label])=>{
        host.appendChild(createOption("checkbox",question.id,value,label,selected.has(value),input=>{
          const next=new Set(Array.isArray(answers[question.id])?answers[question.id]:[]);
          if(input.checked){
            if(value==="tidak_ada")next.clear();
            else next.delete("tidak_ada");
            next.add(value);
          }else next.delete(value);
          updateAnswer(question,Array.from(next));
          if(value==="tidak_ada"&&input.checked){
            host.querySelectorAll('input[type="checkbox"]').forEach(other=>{if(other!==input)other.checked=false;});
          }else if(input.checked){
            const noneOption=host.querySelector('input[type="checkbox"][value="tidak_ada"]');
            if(noneOption)noneOption.checked=false;
          }
        }));
      });
    } else if(question.type==="frequency-grid"){
      const currentValues=existing&&typeof existing==="object"?existing:{};
      let safetyNotice=null;
      question.rows.forEach(([key,label])=>{
        const row=document.createElement("div");row.className="grid-row";
        const prompt=document.createElement("p");prompt.textContent=key.toUpperCase()+". "+label;row.appendChild(prompt);
        const options=document.createElement("div");options.className="grid-options";
        question.options.forEach(([value,optionLabel])=>{
          const labelNode=document.createElement("label");
          const input=document.createElement("input");input.type="radio";input.name=key;input.value=value;input.checked=Number(currentValues[key])===Number(value);
          input.addEventListener("change",()=>{
            const next=Object.assign({},answers.q19||{});
            next[key]=Number(value);
            if(Object.keys(next).length)answers.q19=next;
            if(key==="q19e"&&safetyNotice)safetyNotice.hidden=Number(value)<1;
          });
          const text=document.createElement("span");text.textContent=optionLabel;
          labelNode.append(input,text);options.appendChild(labelNode);
        });
        row.appendChild(options);host.appendChild(row);
      });
      if(instrument==="K1"){
        safetyNotice=document.createElement("div");
        safetyNotice.className="notice warning";
        safetyNotice.setAttribute("role","alert");
        safetyNotice.setAttribute("aria-live","assertive");
        safetyNotice.textContent="Respons ini memerlukan tindak lanjut langsung. Kuesioner tidak dapat menilai keselamatan saat ini. Jangan menunggu sampai pengisian selesai: hubungi konselor atau tenaga profesional sekarang. Bila Anda merasa berada dalam bahaya atau akan menyakiti diri, segera minta bantuan orang tepercaya dan layanan darurat terdekat.";
        safetyNotice.hidden=!(Number.isInteger(currentValues.q19e)&&currentValues.q19e>=1);
        host.appendChild(safetyNotice);
      }
    } else {
      const numeric=question.type==="likert"||question.type==="frequency";
      const options=question.id==="q09"
        ?question.options.filter(([value])=>answers.q08==="tidak_aktif"?value==="tidak_berlaku":value!=="tidak_berlaku")
        :question.options;
      options.forEach(([value,label])=>{
        const checked=existing!==undefined&&String(existing)===String(value);
        host.appendChild(createOption("radio",question.id,value,label,checked,input=>{
          updateAnswer(question,numeric?Number(input.value):input.value);
        }));
      });
    }
    $("next-btn").hidden=step===total-1;
    $("finish-btn").hidden=step!==total-1;
    $("skip-btn").textContent="Lewati butir";
    setStatus("quiz-status","");
  }
  function saveDraft(completed,stepToPersist) {
    // Serialize every save, including a final submission queued behind an
    // in-flight draft. Never resolve a navigation request with an empty result.
    const operation=saveChain.catch(()=>undefined).then(async()=>{
      pendingSaves++;
      ["next-btn","skip-btn","finish-btn"].forEach(id=>$(id).disabled=true);
      setStatus("quiz-status",completed?"Mengirim jawaban…":"Menyimpan draf…");
      try {
        const payload={
          clientId,instrument,code,
          answers:JSON.parse(JSON.stringify(answers)),
          consent:consent?Object.assign({},consent):null,
          completed:Boolean(completed),
          currentStep:Number.isInteger(stepToPersist)?stepToPersist:step
        };
        const data=await api("/api/hiv-psychosocial",{
          method:"POST",headers:headers(true),body:JSON.stringify(payload)
        });
        setStatus("quiz-status",completed?"Jawaban berhasil dikirim.":"Draf berhasil disimpan.","success");
        return data;
      } finally {
        pendingSaves=Math.max(0,pendingSaves-1);
        if(pendingSaves===0){
          ["next-btn","skip-btn","finish-btn"].forEach(id=>$(id).disabled=false);
        }
      }
    });
    saveChain=operation;
    return operation;
  }
  async function begin() {
    if(!$("accept-consent").checked){setStatus("consent-status","Persetujuan perlu dicentang sebelum melanjutkan.","error");return;}
    const acceptedAt=new Date().toISOString();
    if(researchCode){
      if(!$("research-adult-confirm")||!$("research-adult-confirm").checked){setStatus("consent-status","Konfirmasi bahwa Anda berusia 18 tahun atau lebih diperlukan untuk penelitian ini.","error");return;}
      const button=$("begin-btn");button.disabled=true;button.textContent="Menyiapkan ID Klien…";
      setStatus("consent-status","Menyimpan persetujuan dan menyiapkan sesi K2 yang aman…");
      try{
        const response=await api("/api/k2-research/participant",{method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify({campaignCode:researchCode,consentAccepted:true,consentVersion:"k2-research-consent-2027-01-v1",consentAcceptedAt:acceptedAt,adultConfirmed:true,ageRange:$("research-age-range")?$("research-age-range").value:""})});
        const target=new URL(response.assessmentUrl,window.location.href);
        target.searchParams.set("researchConsent","1");
        target.searchParams.set("researchConsentAt",response.consentAcceptedAt||acceptedAt);
        window.location.replace(target.toString());
      }catch(error){button.disabled=false;button.textContent="Mulai mengisi";setStatus("consent-status",error.message||"ID Klien belum berhasil dibuat. Coba kembali.","error");}
      return;
    }
    consent={accepted:true,version:instrument==="K1"?K1_CONSENT_VERSION:instrument==="K3"?K3_CONSENT_VERSION:K2_CONSENT_VERSION,acceptedAt};
    showPanel("quiz-panel");renderCurrentQuestion();
  }
  async function next() {
    try { const nextStep=Math.min(step+1,questionCount()-1);await saveDraft(false,nextStep);step=nextStep;renderCurrentQuestion(); }
    catch(error){setStatus("quiz-status",error.message||"Draf belum tersimpan. Coba kembali.","error");}
  }
  async function skip() {
    const question=definition.questions[step];
    if(question.type==="frequency-grid"){
      delete answers.q19;
    }else delete answers[question.id];
    if(step===questionCount()-1){await finish();return;}
    try{const nextStep=Math.min(step+1,questionCount()-1);await saveDraft(false,nextStep);step=nextStep;renderCurrentQuestion();}
    catch(error){setStatus("quiz-status",error.message||"Draf belum tersimpan.","error");}
  }
  async function finish() {
    const isComplete = definition.questions.every(question => {
      if(question.type==="frequency-grid" && Array.isArray(question.rows)){
        const group=answers[question.id]&&typeof answers[question.id]==="object"?answers[question.id]:{};
        return question.rows.every(([key])=>Number.isInteger(group[key])&&group[key]>=0&&group[key]<=3);
      }
      return window.HivPsychosocial.hasValue(answers[question.id]);
    });
    if(!isComplete){
      const firstMissing=definition.questions.findIndex(question=>{
        if(question.type==="frequency-grid" && Array.isArray(question.rows)){
          const group=answers[question.id]&&typeof answers[question.id]==="object"?answers[question.id]:{};
          return !question.rows.every(([key])=>Number.isInteger(group[key])&&group[key]>=0&&group[key]<=3);
        }
        return !window.HivPsychosocial.hasValue(answers[question.id]);
      });
      step=Math.max(0,firstMissing);
      renderCurrentQuestion();
      setStatus("quiz-status","Jawaban belum lengkap. Lengkapi setiap butir sebelum mengirim; butir yang dilewati hanya dapat disimpan sebagai draf.", "error");
      return;
    }
    if(!window.confirm("Kirim seluruh jawaban? Setelah diterima, jawaban akan dikunci dan ditinjau pemeriksa."))return;
    try{
      const result=await saveDraft(true);
      $("page-title").textContent="Pengisian selesai";
      $("page-subtitle").textContent=definition.title;
      $("done-copy").textContent="Jawaban diterima. Jumlah pertanyaan terisi: "+result.answeredCount+" dari "+result.totalItems+". Hasil akan ditinjau pemeriksa.";
      $("safety-guidance").hidden=!(result.safetyPriority===true);
      showPanel("done-panel");
      const educationRoot=$("hiv-psychoeducation-root");
      if(educationRoot)educationRoot.hidden=instrument!=="K1"&&instrument!=="K2";
      if(window.HivPsychoeducation)window.HivPsychoeducation.show(instrument);
    }catch(error){setStatus("quiz-status",error.message||"Jawaban belum berhasil dikirim.","error");}
  }
  function setInstrumentHeading() {
    document.title=definition.title+" — Asesmen Klinis";
    $("page-title").textContent=definition.title;
    $("page-subtitle").textContent=definition.description;
    $("instrument-pill").textContent="Asesmen • "+(instrument==="K1"?"21 item":instrument==="K2"?"42 butir":"18 butir");
    $("consent-description").textContent=researchCode?"Anda akan berpartisipasi dalam penelitian "+definition.title+". Setelah persetujuan ini, sistem membuat ID Klien acak yang tidak memuat nama atau identitas pribadi. Jawaban bersifat pseudonim (bukan anonim sepenuhnya) dan dapat ditinjau oleh pengelola penelitian yang berwenang. Partisipasi sukarela; Anda dapat berhenti sebelum mengirim jawaban. K2 memuat pertanyaan sensitif terkait pengetahuan HIV/ARV/ODHIV/LGBTQ+, kesehatan seksual, pencegahan HIV/IMS, dan kebutuhan dukungan. Kuesioner internal ini belum tervalidasi sebagai alat diagnosis atau norma populasi; skor bukan diagnosis. Jangan masukkan nama, nomor telepon, atau informasi pengenal.":"Anda akan mengisi "+definition.title+". Jawaban tidak anonim: seluruh jawaban akan disimpan bersama ID Klien pada tautan ini dan dapat ditinjau konselor yang berwenang. Kuesioner ini merupakan alat pengumpulan informasi internal yang belum tervalidasi sebagai alat diagnosis atau norma populasi; skor bukan diagnosis dan harus ditinjau manusia. "+(instrument==="K1"?"K1 memuat informasi sensitif tentang status/kondisi HIV, perawatan, pengalaman seksual, emosi, dan pikiran menyakiti diri. Respons q19e positif memerlukan tindak lanjut langsung oleh petugas; notifikasi aplikasi bukan pengganti pertolongan manusia. Jika Anda tidak nyaman menjawab, hentikan dan hubungi konselor.":"K2 memuat pengetahuan dan sikap HIV/ARV/ODHIV/LGBTQ+ serta data sensitif kesehatan seksual, pencegahan HIV/IMS, dan kebutuhan dukungan. Jawaban terhubung dengan ID Klien, bukan anonim; Anda dapat memilih Tidak ingin menjawab.")+" Jawaban tersimpan sebagai draf saat Anda melanjutkan ke pertanyaan berikutnya. Seluruh butir perlu lengkap sebelum jawaban dapat dikirim.";
    if(researchCode){
      const privacyNotice=$("consent-privacy-notice");
      if(privacyNotice)privacyNotice.textContent="Privasi dan penggunaan data. QR ini tidak memuat ID Klien. Setelah Anda menyetujui penelitian, sistem membuat ID Klien acak dan Session ID K2 yang terpisah. Jawaban terhubung ke ID tersebut, sehingga bersifat rahasia/pseudonim dan bukan anonim sepenuhnya. Sesi K2 menggunakan tautan akses khusus yang terikat pada perangkat pertama.";
    }
    if($("research-profile"))$("research-profile").hidden=!researchCode;
    if($("research-adult-check"))$("research-adult-check").hidden=!researchCode;
  }
  async function init() {
    if(researchCode){
      if(instrument!=="K2"||!definition||!/^[A-Za-z0-9_-]{40,80}$/.test(researchCode)){showError("QR penelitian K2 tidak valid atau tidak lengkap.");return;}
      setInstrumentHeading();
      try{
        const disclosure=await api("/api/k2-research/campaign?code="+encodeURIComponent(researchCode),{headers:{Accept:"application/json"}});
        const c=disclosure.campaign||{};
        const details=$("research-study-details");
        if(details){
          details.textContent="Penelitian: "+String(c.name||"KedaiCerita K2")+". Tujuan: "+String(c.purpose||"").trim()+" Penanggung jawab: "+String(c.researcherName||"").trim()+". Kontak: "+String(c.contact||"").trim()+". Rencana retensi data yang ditetapkan penanggung jawab: "+String(c.retentionDays||365)+" hari. Penghapusan mengikuti protokol penelitian dan kebijakan institusi.";
          details.hidden=false;
        }
        $("consent-description").textContent+=" Proyek ini dikelola oleh "+String(c.researcherName||"penanggung jawab penelitian")+". Untuk pertanyaan atau permintaan terkait data, hubungi "+String(c.contact||"penanggung jawab penelitian")+".";
        showPanel("consent-panel");
      }catch(error){showError(error.message||"Informasi persetujuan penelitian tidak dapat dimuat.");}
      return;
    }
    if(!definition||!clientId||!/^[A-Za-z0-9_-]{1,100}$/.test(clientId)||!/^[A-Za-z0-9_-]{40,80}$/.test(code)){
      showError("Parameter tautan tidak lengkap atau tidak valid. Hubungi konselor untuk meminta tautan baru.");return;
    }
    setInstrumentHeading();
    try {
      safeToken();deviceId=getDeviceId();
      const claim=await api("/api/hiv-psychosocial/claim",{
        method:"POST",headers:headers(true),
        body:JSON.stringify({clientId,instrument,code,deviceId})
      });
      if(!claim.claimed)throw new Error("Perangkat belum berhasil diverifikasi.");
      const data=await api("/api/hiv-psychosocial?clientId="+encodeURIComponent(clientId)+"&instrument="+instrument+"&code="+encodeURIComponent(code),{headers:headers(false)});
      if(researchConsent){consent={accepted:true,version:K2_CONSENT_VERSION,acceptedAt:researchConsentAt||new Date().toISOString()};}
      $("page-subtitle").textContent=definition.description+" • ID Klien: "+clientId;
      if(data.status==="completed"){
        $("page-title").textContent="Pengisian selesai";
        $("page-subtitle").textContent=definition.title;
        $("done-copy").textContent="Jawaban sebelumnya telah diterima pada "+(data.submittedAt?new Date(data.submittedAt).toLocaleString("id-ID"):"waktu yang tercatat")+". Tautan ini tidak dapat digunakan untuk mengirim ulang.";
        $("safety-guidance").hidden=!(data.safetyPriority===true);
        showPanel("done-panel");
        const educationRoot=$("hiv-psychoeducation-root");
        if(educationRoot)educationRoot.hidden=instrument!=="K1"&&instrument!=="K2";
        if(window.HivPsychoeducation)window.HivPsychoeducation.show(instrument);
        return;
      }
      if(data.draft){
        answers=data.draft.answers||{};
        consent=data.draft.consent||null;
        step=Number.isInteger(data.draft.currentStep)?Math.max(0,Math.min(data.draft.currentStep,questionCount()-1)):0;
      }
      if(consent&&consent.accepted===true){showPanel("quiz-panel");renderCurrentQuestion();}
      else showPanel("consent-panel");
    }catch(error){showError(error.message||"Tautan belum dapat diverifikasi. Periksa koneksi atau hubungi konselor.");}
  }

  $("begin-btn").addEventListener("click",begin);
  $("next-btn").addEventListener("click",next);
  $("skip-btn").addEventListener("click",skip);
  $("finish-btn").addEventListener("click",finish);
  init();
})();