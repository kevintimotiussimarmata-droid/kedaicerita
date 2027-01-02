(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.KedaiCeritaTapasLab=api;
  if(typeof document!=="undefined"){
    const boot=()=>{const host=document.querySelector("[data-tapas-lab]");if(host)api.mount(host);};
    if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
  }
})(typeof globalThis!=="undefined"?globalThis:this,function(){
  "use strict";
  const PROFILES=Object.freeze({
    stable:Object.freeze([1,1,1,1,1,0,1,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,0,1,1,1,1,1,1]),
    reversal:Object.freeze([1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]),
    volatile:Object.freeze([1,0,1,0,1,1,0,0,1,0,0,1,1,0,1,0,0,1,0,1,1,0,0,1,0,1,1,0,1,0])
  });
  const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
  function validateObservations(values){
    if(!Array.isArray(values)||values.length<1||values.length>200)throw new TypeError("Masukkan 1–200 observasi.");
    if(!values.every(x=>x===0||x===1))throw new TypeError("Setiap observasi harus bernilai 0 atau 1.");
    return values.slice();
  }
  function fitVolatilityAwareModel(values,options={}){
    const observations=validateObservations(values);
    const initialBelief=options.initialBelief===undefined?0.5:Number(options.initialBelief);
    const baseLearningRate=options.baseLearningRate===undefined?0.12:Number(options.baseLearningRate);
    const volatilitySensitivity=options.volatilitySensitivity===undefined?0.65:Number(options.volatilitySensitivity);
    if(!Number.isFinite(initialBelief)||initialBelief<=0||initialBelief>=1)throw new RangeError("initialBelief harus di antara 0 dan 1.");
    if(!Number.isFinite(baseLearningRate)||baseLearningRate<0.01||baseLearningRate>0.8)throw new RangeError("baseLearningRate harus 0.01–0.8.");
    if(!Number.isFinite(volatilitySensitivity)||volatilitySensitivity<0||volatilitySensitivity>1)throw new RangeError("volatilitySensitivity harus 0–1.");
    let belief=initialBelief,volatility=0.15,totalSurprise=0,totalSquaredError=0,totalAbsoluteError=0;
    const rows=observations.map((observation,index)=>{
      const prediction=clamp(belief,0.001,0.999);
      const probabilityObserved=observation===1?prediction:1-prediction;
      const predictionError=observation-prediction;
      const surprise=-Math.log(probabilityObserved);
      const absoluteError=Math.abs(predictionError);
      const learningRate=clamp(baseLearningRate+volatilitySensitivity*volatility*absoluteError,0.01,0.8);
      totalSurprise+=surprise;
      totalSquaredError+=predictionError**2;
      totalAbsoluteError+=absoluteError;
      const priorBelief=belief;
      belief=clamp(belief+learningRate*predictionError,0.001,0.999);
      volatility=clamp(0.85*volatility+0.15*absoluteError,0,1);
      return Object.freeze({trial:index+1,observation,prediction,priorBelief,predictionError,surprise,learningRate,posteriorBelief:belief,volatilityProxy:volatility});
    });
    return Object.freeze({
      schema:"kedaicerita.computational-psychiatry.demo.v1",
      model:"volatility-aware-belief-update-demo",
      modelStatus:"educational-surrogate-not-tapas-hgf",
      observationCount:observations.length,
      initialBelief,
      baseLearningRate,
      volatilitySensitivity,
      meanAbsolutePredictionError:totalAbsoluteError/observations.length,
      brierScore:totalSquaredError/observations.length,
      meanSurprise:totalSurprise/observations.length,
      finalBelief:belief,
      finalVolatilityProxy:volatility,
      uncertaintyNote:"Proxy edukatif; bukan posterior HGF, bukan parameter klinis, dan bukan estimasi keadaan mental individu.",
      rows:Object.freeze(rows)
    });
  }
  function compareProfiles(values){
    const observations=validateObservations(values);
    return Object.freeze({
      cautious:fitVolatilityAwareModel(observations,{baseLearningRate:0.07,volatilitySensitivity:0.25}),
      adaptive:fitVolatilityAwareModel(observations,{baseLearningRate:0.2,volatilitySensitivity:0.85})
    });
  }
  function makePath(rows,key){
    if(!rows.length)return "";
    const x=i=>24+(i/(Math.max(1,rows.length-1)))*672;
    const y=v=>202-clamp(v,0,1)*174;
    return rows.map((row,i)=>(i?"L":"M")+x(i).toFixed(1)+","+y(row[key]).toFixed(1)).join(" ");
  }
  function mount(host){
    if(!host||host.dataset.mounted==="true")return;
    host.dataset.mounted="true";
    const $=selector=>host.querySelector(selector);
    const status=$("[data-status]"),metrics=$("[data-metrics]"),tbody=$("[data-trials]"),chart=$("[data-chart]"),exportButton=$("[data-export]");
    let latest=null;
    const esc=value=>String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    const render=result=>{
      latest=result;exportButton.disabled=false;
      metrics.innerHTML=[
        ["Jumlah observasi",result.observationCount],
        ["Mean absolute prediction error",result.meanAbsolutePredictionError.toFixed(3)],
        ["Brier score",result.brierScore.toFixed(3)],
        ["Rata-rata surprise",result.meanSurprise.toFixed(3)],
        ["Keyakinan akhir (P=1)",result.finalBelief.toFixed(3)],
        ["Proxy volatilitas akhir",result.finalVolatilityProxy.toFixed(3)]
      ].map(([label,value])=>'<div class="metric"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>').join("");
      chart.innerHTML='<path d="M24 28H696M24 115H696M24 202H696" stroke="#e3e0ef" stroke-width="1" fill="none"/><path d="'+makePath(result.rows,"posteriorBelief")+'" stroke="#5b3fa0" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="'+makePath(result.rows,"volatilityProxy")+'" stroke="#d08a27" stroke-width="2" fill="none" stroke-dasharray="5 4" stroke-linecap="round"/><text x="24" y="222" fill="#66647a" font-size="11">Trial 1</text><text x="696" y="222" text-anchor="end" fill="#66647a" font-size="11">Trial '+result.observationCount+'</text>';
      tbody.innerHTML=result.rows.map(row=>'<tr><td>'+row.trial+'</td><td>'+row.observation+'</td><td>'+row.prediction.toFixed(3)+'</td><td>'+row.predictionError.toFixed(3)+'</td><td>'+row.surprise.toFixed(3)+'</td><td>'+row.volatilityProxy.toFixed(3)+'</td></tr>').join("");
      status.textContent="Simulasi selesai. Data sintetis/lokal; tidak ada data yang dikirim.";
    };
    $("[data-run]").addEventListener("click",()=>{
      try{const key=$("#scenario").value;render(fitVolatilityAwareModel(PROFILES[key]));}
      catch(error){status.textContent=error.message;}
    });
    $("[data-run-custom]").addEventListener("click",()=>{
      try{
        const raw=$("#observations").value.trim();
        const values=raw.split(/[\s,;]+/).filter(Boolean).map(Number);
        render(fitVolatilityAwareModel(values));
      }catch(error){status.textContent=error.message;}
    });
    exportButton.addEventListener("click",()=>{
      if(!latest)return;
      const payload={...latest,exportedAt:new Date().toISOString(),privacy:"Local export initiated explicitly by user; not uploaded by this module."};
      const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}));
      const link=document.createElement("a");link.href=url;link.download="kedaicerita-computational-psychiatry-demo.json";link.click();URL.revokeObjectURL(url);
    });
    $("[data-clear]").addEventListener("click",()=>{
      latest=null;metrics.innerHTML='<p class="empty">Jalankan simulasi untuk melihat hasil.</p>';
      tbody.innerHTML='<tr><td colspan="6">Belum ada data.</td></tr>';
      chart.innerHTML='<text x="16" y="28" fill="currentColor" font-size="13">Grafik akan muncul setelah simulasi.</text>';
      exportButton.disabled=true;status.textContent="Hasil di layar telah dihapus.";
    });
  }
  return Object.freeze({PROFILES,validateObservations,fitVolatilityAwareModel,compareProfiles,makePath,mount});
});
