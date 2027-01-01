/* Tambahan jurnaling: grafik 30 hari, rencana aman, pertanyaan mingguan, suasana emoji */
(function(){
"use strict";
const PROMPTS=["🌱 Hal kecil apa yang membuatmu bertahan minggu ini?","💛 Kapan kamu merasa paling tenang belakangan ini?","🤝 Siapa yang membuatmu merasa didengar?","🌈 Apa satu hal yang ingin kamu syukuri hari ini?","🧭 Apa yang sedang paling butuh perhatianmu?","💪 Tantangan apa yang berhasil kamu lewati?"];
const FIELDS=[["warning","⚠️ Tanda aku mulai kewalahan"],["calm","🫧 Cara menenangkan diri"],["contacts","📞 Orang yang bisa kuhubungi"],["help","🏥 Bantuan profesional"]];
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const css=document.createElement("style");
css.textContent=`.jx{border-radius:20px;padding:16px;margin:12px 0;background:linear-gradient(145deg,#fff,#f4efff);border:1px solid #e3d9fb;box-shadow:0 8px 24px rgba(76,49,140,.10);color:#241645;font:14px/1.6 system-ui;overflow-wrap:break-word}
.jx h3{margin:0 0 8px;font-size:16px;font-weight:800}.jx svg{width:100%;height:auto}.jx textarea,.jx select{width:100%;box-sizing:border-box;border:1.5px solid #d9d0ee;border-radius:12px;padding:10px;margin:4px 0 10px;background:#fff;color:#241645;font:inherit}
.jx button{border:0;border-radius:14px;padding:11px 16px;background:linear-gradient(135deg,#5b3fa0,#8b6ad6);color:#fff;font-weight:800;width:100%}
#client-journal-root{background:linear-gradient(180deg,#f3edff,#fff4f8 55%,#eefaff)}
#client-journal-root .hero{background-size:200% 200%!important;animation:jxhue 9s ease infinite;border-radius:28px!important}
@keyframes jxhue{50%{background-position:100% 50%}}
#client-journal-root .mood{border-radius:22px!important;min-height:64px;box-shadow:0 6px 16px rgba(91,63,160,.14)}
#client-journal-root :is(textarea,input[type=text]){border-radius:16px!important}
#client-journal-root :is(textarea,input):focus{outline:3px solid rgba(139,106,214,.35)}
.jx-streak{display:flex;gap:10px;align-items:center;font-size:18px;font-weight:800}.jx-bar{height:10px;border-radius:9px;background:#e7defa;overflow:hidden;margin-top:8px}.jx-bar i{display:block;height:100%;background:linear-gradient(90deg,#f59e0b,#ec4899,#8b6ad6)}
#client-journal-root button{transition:transform .15s}#client-journal-root button:active{transform:scale(.93)}
.jx-pop{position:fixed;z-index:10001;pointer-events:none;font-size:26px;animation:jxfloat 1.1s ease-out forwards}
@keyframes jxfloat{to{transform:translateY(-130px) scale(1.5) rotate(18deg);opacity:0}}
@media (prefers-reduced-motion:reduce){.jx-pop{display:none}}`;
document.head.append(css);
function burst(x,y,set,n){for(let i=0;i<n;i++){const e=document.createElement("span");e.className="jx-pop";e.textContent=set[Math.floor(Math.random()*set.length)];e.style.left=(x+(Math.random()*120-60))+"px";e.style.top=(y+(Math.random()*30-15))+"px";e.style.animationDelay=(i*40)+"ms";document.body.append(e);setTimeout(()=>e.remove(),1800);}}
function chart(entries){
 const list=Object.entries(entries||{}).map(([day,e])=>{const o=e.observation_metrics||{};return {d:Number(day),m:Number((o.emotion_intensity_scores||e.emotionIntensityScores||{}).happiness),s:Number(o.sleep_quality_scale||e.sleepScore)};}).filter(e=>e.d>=1&&e.d<=30&&(e.m>=1||e.s>=1)).sort((a,b)=>a.d-b.d);
 if(!list.length)return "<p>📭 Belum ada catatan. Grafik muncul setelah jurnal pertama disimpan.</p>";
 const x=d=>24+(d-1)*(306/29),y=v=>110-(v*10);
 const series=(k,color)=>{const p=list.filter(e=>e[k]>=1&&e[k]<=10);return '<polyline fill="none" stroke="'+color+'" stroke-width="2.5" points="'+p.map(e=>x(e.d)+","+y(e[k])).join(" ")+'"/>'+p.map(e=>'<circle cx="'+x(e.d)+'" cy="'+y(e[k])+'" r="3.5" fill="'+color+'"><title>Hari '+e.d+": "+e[k]+"/10</title></circle>").join("");};
 return '<svg viewBox="0 0 340 130" role="img" aria-label="Grafik bahagia dan tidur 30 hari"><text x="2" y="14" font-size="11">10</text><text x="6" y="104" font-size="11">1</text><path d="M24 10V110H334" stroke="#cfc4ea" fill="none"/>'+series("m","#f59e0b")+series("s","#5b3fa0")+'<text x="24" y="126" font-size="10">Hari 1</text><text x="300" y="126" font-size="10">Hari 30</text></svg><div>🟠 Rasa bahagia &nbsp; 🟣 Kualitas tidur</div>';
}
const planHtml=plan=>FIELDS.map(([k,l])=>"<p><b>"+l+"</b><br>"+(plan&&plan[k]?esc(plan[k]).replace(/\n/g,"<br>"):"<i>Belum diisi. Susun bersama konselormu.</i>")+"</p>").join("")+"<p>🆘 Jika kamu dalam bahaya sekarang, hubungi <a href='tel:119'>119 ext 8</a> (Healing119) atau <a href='https://www.healing119.id'>healing119.id</a>, dan minta orang terdekat menemanimu.</p>";
async function call(path,opt){const r=await fetch(path,opt);if(!r.ok)throw new Error("HTTP "+r.status);return r.json();}
function card(html){const c=document.createElement("section");c.className="jx";c.innerHTML=html;return c;}
async function client(root){
 const h=new Date().getHours(),hi=h<11?"🌤️ Selamat pagi":h<15?"☀️ Selamat siang":h<18?"🌇 Selamat sore":"🌙 Selamat malam";
 const hello=card("<h3>"+hi+", teman cerita!</h3><p>Lempar reaksi dulu, yuk. Ini hanya untuk seru-seruan dan tidak disimpan.</p><div style='display:flex;gap:8px'>"+["🥳","😊","🥺","😤","🤗"].map(e=>"<button type='button' data-react='"+e+"' aria-label='Reaksi "+e+"' style='font-size:24px;padding:8px 0'>"+e+"</button>").join("")+"</div>");
 const guide=[...root.querySelectorAll("h2,h3,h4,strong,b")].find(x=>/Panduan, Privasi/.test(x.textContent));
 if(guide)guide.parentElement.before(hello);else root.append(hello);
 const auth=window.__journalAuth,q="?clientId="+encodeURIComponent(auth.clientId),box=document.createElement("div");root.append(box);
 let plan={};
 async function load(){
  try{const [j,x]=await Promise.all([call("/api/journal/30days"+q,{headers:auth.headers}),call("/api/journal/extras"+q,{headers:auth.headers})]);plan=x.plan||{};
   const week=Math.floor(Date.now()/6048e5);
   const days=Object.keys(j.entries||{}).length;
   box.replaceChildren(card("<div class='jx-streak'>🌻 "+days+" dari 30 hari terisi</div><div class='jx-bar'><i style='width:"+Math.min(100,days/30*100)+"%'></i></div><p>"+(days?"Setiap catatan berarti. Lanjutkan sebisamu, ya.":"Mulai dari satu catatan kecil hari ini.")+"</p>"),card("<h3>💌 Pertanyaan minggu ini</h3><p>"+esc(x.prompt||PROMPTS[week%PROMPTS.length])+"</p>"),card("<h3>📈 Perjalanan 30 harimu</h3>"+chart(j.entries)),card("<h3>🛟 Rencana aman pribadiku</h3>"+planHtml(plan)));
  }catch(_){box.replaceChildren(card("<p>😕 Grafik dan rencana aman belum dapat dimuat. Muat ulang halaman.</p>"));}
 }
 document.addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b||!root.contains(b))return;
  if(b.id==="j30-safe-open"){const o=card("<h3>🫂 Kamu tidak sendirian</h3>"+planHtml(plan)+"<button type='button'>Tutup</button>");o.style.cssText="position:fixed;inset:12px;z-index:10002;overflow:auto";o.querySelector("button").onclick=()=>o.remove();document.body.append(o);return;}
  if(b.dataset.react){burst(e.clientX,e.clientY,[b.dataset.react,"✨"],10);return;}
  if(b.closest("#j30-sleep"))burst(e.clientX,e.clientY,["😴","🌙","⭐"],5);
  else if(b.matches(".mood,[data-emotion]"))burst(e.clientX,e.clientY,["💜","✨","🌸"],5);
 });
 const status=document.getElementById("j30-status");
 if(status)new MutationObserver(()=>{if(/berhasil disimpan/i.test(status.textContent)){burst(innerWidth/2,innerHeight*.7,["🎉","🥳","💖","🌟","👏"],18);load();}}).observe(status,{childList:true,subtree:true,characterData:true});
 load();
 tidy(root,auth);
}
/* Sembunyikan pengingat, panduan, dan persetujuan setelah selesai; tetap bisa dibuka lagi. */
function tidy(root,auth){
 const key="jx-done:"+auth.clientId,get=()=>{try{return JSON.parse(localStorage.getItem(key))||{};}catch(_){return {};}},set=(k,v)=>{const d=get();d[k]=v;try{localStorage.setItem(key,JSON.stringify(d));}catch(_){}};
 const $=id=>document.getElementById(id);let show=false;
 const link=document.createElement("button");link.type="button";link.textContent="⚙️ Pengingat, panduan & persetujuan";link.style.cssText="background:none;border:0;color:#5b3fa0;text-decoration:underline;padding:10px;width:100%;font:600 13px system-ui";
 link.onclick=()=>{show=!show;apply();};root.append(link);
 /* Server baru bisa mencatat pilihan ini setelah catatan pertama tersimpan; pilihan klien dikirim ulang saat itu. */
 let pending=false;
 root.addEventListener("click",e=>{if(e.target.closest("#j30-ai-summary-consent-save"))setTimeout(()=>{const box=$("j30-ai-summary-consent"),t=($("j30-ai-summary-consent-status")||{}).textContent||"";
  if(/terlebih dahulu|tidak cocok|tidak ditemukan/i.test(t)&&box&&box.checked){pending=true;$("j30-ai-summary-consent-status").textContent="Pilihanmu akan disimpan bersama catatan pertama.";}
  else if(!/belum dapat|gagal|tidak /i.test(t)||/tidak (memberikan|disetujui|ada persetujuan)|ditarik/i.test(t)){pending=false;set("summary",true);}
  apply();},2500);});
 const status=$("j30-status");
 if(status)new MutationObserver(()=>{if(pending&&/berhasil disimpan/i.test(status.textContent)){pending=false;setTimeout(()=>{const b=$("j30-ai-summary-consent-save");if(b)b.click();},1500);}}).observe(status,{childList:true,subtree:true,characterData:true});
 root.addEventListener("change",e=>{if(e.target.id==="j30-consent"){set("privacy",e.target.checked);apply();}});
 function apply(){
  const done=get(),box=$("j30-consent");
  if(box&&done.privacy&&!box.checked){box.checked=true;box.dispatchEvent(new Event("change",{bubbles:true}));return;}
  const button=$("j30-notification-enable"),active=!!button&&button.getAttribute("aria-pressed")==="true";
  [[$("j30-consent-panel"),done.privacy],[$("j30-ai-summary-consent-panel"),done.summary||pending],[button&&button.parentElement,active]].forEach(([el,ok])=>{if(el)el.style.setProperty("display",ok&&!show?"none":el===(button&&button.parentElement)?"flex":"block","important");});
 }
 setInterval(apply,1000);apply();
}
function counselor(select){
 const box=card("<h3>🧰 Grafik, rencana aman & pertanyaan mingguan</h3><div data-c></div>"+FIELDS.map(([k,l])=>"<label>"+l+"<textarea rows='2' maxlength='600' data-k='"+k+"'></textarea></label>").join("")+"<label>💌 Pertanyaan minggu ini<select data-p><option value=''>Otomatis bergantian</option>"+PROMPTS.map(p=>"<option>"+p+"</option>").join("")+"</select></label><button type='button'>Simpan untuk klien ini</button><p role='status' data-s></p>");
 select.closest("#client-journaling-panel,section,div").append(box);
 const $=s=>box.querySelector(s),btn=$("button");let seq=0;
 async function load(){
  const id=select.value,n=++seq;btn.disabled=true;$("[data-s]").textContent="";$("[data-c]").textContent="";box.querySelectorAll("[data-k],[data-p]").forEach(e=>e.value="");
  if(!id)return;
  try{const q="?clientId="+encodeURIComponent(id),[j,x]=await Promise.all([call("/api/journal/30days"+q),call("/api/journal/extras"+q)]);if(n!==seq)return;
   $("[data-c]").innerHTML=chart(j.entries);box.querySelectorAll("[data-k]").forEach(e=>e.value=(x.plan||{})[e.dataset.k]||"");$("[data-p]").value=x.prompt||"";btn.disabled=false;
  }catch(e){if(n===seq)$("[data-s]").textContent="Data belum dapat dimuat ("+e.message+").";}
 }
 btn.onclick=async()=>{const id=select.value,plan={};box.querySelectorAll("[data-k]").forEach(e=>plan[e.dataset.k]=e.value);btn.disabled=true;
  try{await call("/api/journal/extras?clientId="+encodeURIComponent(id),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({plan,prompt:$("[data-p]").value})});$("[data-s]").textContent="✅ Tersimpan.";}
  catch(e){$("[data-s]").textContent="Gagal menyimpan ("+e.message+").";}btn.disabled=false;};
 select.addEventListener("change",load);let last="";setInterval(()=>{if(select.value!==last){last=select.value;load();}},1500);
}
let tries=0;const timer=setInterval(()=>{const root=document.getElementById("client-journal-root"),select=document.getElementById("j30-client-select");
 if(root){if(window.__journalAuth&&document.getElementById("j30-status")){clearInterval(timer);client(root);}}
 else if(select){clearInterval(timer);counselor(select);}
 if(++tries>600)clearInterval(timer);},500);
})();
