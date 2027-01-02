/* Generic signed-link client for the non-MBTI Menu 6 exploratory modules. */
(function(){
  "use strict";
  const $=id=>document.getElementById(id);
  const params=new URLSearchParams(window.location.search);
  const clientId=String(params.get("client")||"").trim();
  const code=String(params.get("q")||"").trim();
  const instrumentId=String(params.get("instrument")||"").trim();
  const moduleId="personality-"+instrumentId;
  const declaredModule=String(params.get("module")||"");
  const catalog=window.PERSONALITY_ASSESSMENTS||{};
  const instrument=catalog[instrumentId];
  const form=$("personality-form");
  const status=$("link-status");
  const canvas=$("signature-pad");
  const ctx=canvas.getContext("2d");
  let signed=false,drawing=false,last=null,completionData=null;
  function say(node,message,tone){node.textContent=message;node.dataset.tone=tone||"";}
  function create(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
  function renderQuestions(){
    $("assessment-title").textContent=instrument.title;
    $("assessment-description").textContent=instrument.description+" · "+instrument.itemCount+" butir.";
    const host=$("questions");
    instrument.items.forEach(function(item,index){
      const fieldset=create("fieldset","panel question");
      const legend=create("legend","",String(index+1)+". "+item.text);
      fieldset.append(legend);
      const options=create("div","options");
      instrument.scale.forEach(function(option){
        const label=create("label","option");
        const input=document.createElement("input");
        input.type="radio";input.name="q"+(index+1);input.value=String(option.value);input.required=true;
        input.addEventListener("change",updateProgress);
        label.append(input,create("span","",option.label));
        options.append(label);
      });
      fieldset.append(options);host.append(fieldset);
    });
  }
  function updateProgress(){
    const answered=instrument.items.reduce((n,_,i)=>n+(form.querySelector('input[name="q'+(i+1)+'"]:checked')?1:0),0);
    $("progress").textContent=answered+" dari "+instrument.itemCount+" butir dijawab";
    $("submit-button").disabled=answered!==instrument.itemCount||!signed||!$("consent").checked;
  }
  function point(event){
    const rect=canvas.getBoundingClientRect();
    return {x:(event.clientX-rect.left)*canvas.width/rect.width,y:(event.clientY-rect.top)*canvas.height/rect.height};
  }
  canvas.addEventListener("pointerdown",function(event){drawing=true;last=point(event);canvas.setPointerCapture(event.pointerId);ctx.beginPath();ctx.moveTo(last.x,last.y);});
  canvas.addEventListener("pointermove",function(event){if(!drawing)return;const p=point(event);ctx.lineWidth=5;ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle="#53275F";ctx.lineTo(p.x,p.y);ctx.stroke();signed=true;last=p;say($("signature-status"),"Tanda tangan telah dibubuhkan.","success");updateProgress();});
  function stopDrawing(){drawing=false;last=null;}
  canvas.addEventListener("pointerup",stopDrawing);canvas.addEventListener("pointercancel",stopDrawing);canvas.addEventListener("pointerleave",stopDrawing);
  $("clear-signature").addEventListener("click",function(){ctx.clearRect(0,0,canvas.width,canvas.height);signed=false;say($("signature-status"),"Tanda tangan belum dibubuhkan.");updateProgress();});
  $("consent").addEventListener("change",updateProgress);
  function showCompletion(){
    const data=completionData;
    const result=data&&data.result&&typeof data.result==="object"?data.result:{};
    const interpretation=window.KedaiCeritaInterpretation;
    if(interpretation&&typeof interpretation.buildStaticNarrative==="function"){
      const top=Array.isArray(result.topDimensions)&&result.topDimensions.length?result.topDimensions[0]:null;
      const codes=[];
      if(instrumentId==="attachment"&&top){
        if(top.id==="secure")codes.push("RELASI_AMAN");
        else if(top.id==="anxious")codes.push("RELASI_CEMAS");
        else if(top.id==="avoidant")codes.push("RELASI_MENGHINDAR");
      }
      const narrative=interpretation.buildStaticNarrative({
        testName:result.title||instrument.title||"Asesmen Kepribadian & Relasi",
        nickname:top?top.label:undefined,
        codes:codes
      });
      const section=create("section","panel");
      section.id="personality-narrative-result";
      section.append(create("h2","","Draf Narasi Kepribadian & Relasi"));
      section.append(create("p","",narrative.nickname+" — "+narrative.summary));
      [["Kekuatan utama",narrative.strengths],["Area yang perlu disadari",narrative.blindSpots]].forEach(function(group){
        section.append(create("strong","",group[0]));
        const list=create("ul","");
        group[1].forEach(function(item){list.append(create("li","",item));});
        section.append(list);
      });
      section.append(create("p","", "Di dalam relasi & komunikasi: "+narrative.relationship));
      section.append(create("p","muted",narrative.disclaimer));
      const existing=$("personality-narrative-result");
      if(existing)existing.remove();
      $("result").append(section);
      if(typeof interpretation.buildPersonalityAiPrompt==="function"){
        // Siapkan prompt opsional tanpa menjalankan provider AI atau mengirim data secara otomatis.
        window.KedaiCeritaPendingPersonalityAiPrompt=interpretation.buildPersonalityAiPrompt({
          testName:narrative.testName,nickname:narrative.nickname,codes:codes
        },result.scores||[]);
      }
    }
    $("result").classList.remove("hidden");
    form.classList.add("hidden");
  }
  async function start(){
    if(!instrument){say(status,"Instrumen tidak dikenal atau belum tersedia.","error");return;}
    if(!clientId||!code){say(status,"Tautan tidak lengkap. Minta tautan baru kepada konselor.","error");return;}
    try{
      const response=await fetch("/api/questionnaire-link?code="+encodeURIComponent(code),{cache:"no-store",headers:{Accept:"application/json"}});
      const data=await response.json().catch(function(){return {};});
      if(!response.ok||!data.ok||data.clientId!==clientId||data.module!==moduleId||data.type!==moduleId||declaredModule!==moduleId)throw new Error(data.message||"Tautan tidak sah atau tidak sesuai dengan instrumen yang dipilih.");
      renderQuestions();form.classList.remove("hidden");say(status,"Tautan terverifikasi. Jawaban akan disimpan terpisah dari Sesi Kuesioner 1–25.","success");updateProgress();
    }catch(error){say(status,error.message||"Tautan tidak dapat diverifikasi.","error");}
  }
  form.addEventListener("submit",async function(event){
    event.preventDefault();
    if(!instrument||!signed||!$("consent").checked)return;
    const participantName=String($("participant-name").value||"").normalize("NFKC").trim().replace(/\s+/g," ");
    if(participantName.length<3){say($("submit-status"),"Masukkan nama lengkap terlebih dahulu.","error");return;}
    const answers=instrument.items.map(function(_,i){const input=form.querySelector('input[name="q'+(i+1)+'"]:checked');return input?Number(input.value):0;});
    if(answers.some(v=>v<1||v>5)){say($("submit-status"),"Semua butir wajib dijawab.","error");return;}
    $("submit-button").disabled=true;$("submit-button").textContent="Mengirim…";say($("submit-status"),"Menyimpan jawaban…");
    try{
      const response=await fetch("/api/personality-submission",{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({clientId:clientId,code:code,instrumentId:instrumentId,participantName:participantName,consent:{accepted:true,version:"personality-reflection-consent-v1",participantName:participantName,signatureMethod:"touchscreen-or-pointer",signatureDataUrl:canvas.toDataURL("image/png")},answers:answers})});
      const data=await response.json().catch(function(){return {};});
      if(!response.ok||!data.ok)throw new Error(data.message||"Jawaban belum berhasil disimpan.");
      say($("submit-status"),"Jawaban berhasil disimpan.","success");
      completionData=data;
      showCompletion();
    }catch(error){say($("submit-status"),error.message||"Pengiriman gagal. Coba kembali.");$("submit-button").disabled=false;$("submit-button").textContent="Kirim Jawaban";}
  });
  start();
})();