(function(){
"use strict";
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const clientId=(params.get("client")||params.get("clientId")||"").trim();
const token=new URLSearchParams(location.hash.replace(/^#/,"")).get("access")||"";
const deviceKey="asesmen_device_"+clientId;
let deviceId="";
function status(message,error){$("portal-status").textContent=message;$("portal-status").style.color=error?"#b42318":"#6b7280";}
function isDeviceId(value){return /^[a-f0-9]{64}$/i.test(value);}
function labelSesi(sessionKey){
 const kunci=String(sessionKey||"").trim();
 const angka=kunci.match(/^sesi\s*(\d+)$/i);
 return angka?"Sesi "+angka[1]:kunci;
}
function readStored(store){try{return store.getItem(deviceKey)||"";}catch(_){return "";}}
function getDeviceId(){
 let value=readStored(localStorage);
 if(!isDeviceId(value))value=readStored(sessionStorage);
 if(!isDeviceId(value)){
  const bytes=new Uint8Array(32);crypto.getRandomValues(bytes);
  value=Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
 }
 let stored=false;
 try{localStorage.setItem(deviceKey,value);stored=true;}catch(_){}
 try{sessionStorage.setItem(deviceKey,value);stored=true;}catch(_){}
 // Tanpa penyimpanan yang bertahan, klaim hilang pada muat ulang berikutnya dan
 // perangkat yang sama akan ditolak server sebagai "perangkat lain".
 return stored?value:"";
}
async function request(path,options){
 const opts=options||{};
 const headers=Object.assign({"X-Client-Share-Token":token,"X-Client-Device-ID":deviceId,"Accept":"application/json"},opts.headers||{});
 const response=await fetch(path,Object.assign({cache:"no-store"},opts,{headers}));
 const data=await response.json().catch(()=>({}));
 if(!response.ok||!data.ok){
  const error=new Error(data.message||"Permintaan tidak dapat diproses.");
  error.status=response.status;
  error.code=data.code||"";
  throw error;
 }
 return data;
}
function addRow(host,label,value){const row=document.createElement("div");row.className="row";const a=document.createElement("span"),b=document.createElement("span");a.textContent=label;b.textContent=value||"Belum diisi";row.append(a,b);host.append(row);}
function renderMessages(messages){
 const host=$("message-list");host.replaceChildren();
 if(!Array.isArray(messages)||!messages.length){const empty=document.createElement("p");empty.className="muted";empty.textContent="Belum ada pesan. Anda dapat mengirim pesan kepada konselor melalui ruang ini.";host.append(empty);return;}
 messages.forEach(item=>{
  const article=document.createElement("article");article.className="message";
  const meta=document.createElement("p");meta.className="message-meta";
  const date=item.createdAt?new Date(item.createdAt):null;
  meta.textContent=(item.senderRole==="counselor"?"Konselor":"Anda")+" · "+(date&&!Number.isNaN(date.getTime())?date.toLocaleString("id-ID"):"");
  const body=document.createElement("p");body.className="message-body";body.textContent=String(item.text||"");
  article.append(meta,body);host.append(article);
 });
}
async function loadMessages(){
 const button=$("message-reload");button.disabled=true;
 try{const result=await request("/api/client-messages?clientId="+encodeURIComponent(clientId));renderMessages(result.messages);}
 catch(error){$("message-list").textContent=error.message||"Pesan belum dapat dimuat.";}
 finally{button.disabled=false;}
}
function render(portal){
 $("welcome").textContent="Halo, "+portal.displayName;
 $("client-id").textContent="ID Klien: "+portal.clientId;
 const fields=$("profile-fields");fields.replaceChildren();
 addRow(fields,"Jenis kelamin",portal.profile.gender);
 addRow(fields,"Pendidikan",portal.profile.education);
 addRow(fields,"Pekerjaan",portal.profile.occupation);
 const list=$("assessment-list");list.replaceChildren();
 const sessions=[];
 if(portal.allowedSession&&portal.allowedSession!=="none")sessions.push({key:portal.allowedSession,label:"Asesmen "+labelSesi(portal.allowedSession)});
 if(portal.allowedQuestionnaires.lgbtqHivAwareness)sessions.push({key:"affirmative",label:"Kuesioner LGBTQ+ & HIV"});
 if(portal.allowedQuestionnaires.hivResearch)sessions.push({key:"research",label:"Kuesioner Penelitian HIV & IMS"});
 if(!sessions.length){const p=document.createElement("p");p.className="muted";p.textContent="Belum ada asesmen aktif. Hubungi konselor untuk mendapatkan akses.";list.append(p);}
 sessions.forEach(item=>{
  const line=document.createElement("div");line.className="row";
  const label=document.createElement("span");label.textContent=item.label;
  const state=document.createElement("span");state.textContent=portal.completedSessions.includes(item.key)?"Selesai":"Tersedia";
  line.append(label,state);list.append(line);
 });
 if(sessions.some(item=>!portal.completedSessions.includes(item.key))){
  const note=document.createElement("p");note.className="muted";note.textContent="Tautan pengisian tiap sesi dikirim terpisah oleh konselor. Buka tautan itu di peramban ini agar tetap terhubung dengan perangkat Anda.";list.append(note);
 }
 $("portal-content").hidden=false;
}
function showRecovery(message){
 const host=$("portal-recovery");
 if(!host)return;
 $("portal-recovery-message").textContent=message;
 host.hidden=false;
}
function hideRecovery(){const host=$("portal-recovery");if(host)host.hidden=true;}
function isInAppBrowser(){return /(FBAN|FBAV|FB_IAB|Instagram|Line\/|Telegram|WhatsApp|TikTok|Snapchat|; wv\)|GSA\/)/i.test(navigator.userAgent||"");}
function showInAppNotice(){
 const notice=$("inapp-notice");
 if(notice&&isInAppBrowser())notice.hidden=false;
}
function recoveryLinkTarget(raw){
 const invite=new URL(String(raw||"").trim(),location.origin);
 const inviteClient=(invite.searchParams.get("client")||"").trim();
 const inviteToken=new URLSearchParams(invite.hash.slice(1)).get("access")||"";
 if(!/^[A-Za-z0-9_-]{1,100}$/.test(inviteClient)||!/^[A-Za-z0-9_-]{40,80}$/.test(inviteToken))
  throw new Error("Tautan belum lengkap atau formatnya tidak valid. Salin ulang tautan terbaru dari konselor.");
 return "/client-portal.html?client="+encodeURIComponent(inviteClient)+"#access="+encodeURIComponent(inviteToken);
}
async function load(){
 hideRecovery();
 if(!/^[A-Za-z0-9_-]{1,100}$/.test(clientId)||!/^[A-Za-z0-9_-]{40,80}$/.test(token)){
  status("Tautan portal tidak lengkap atau tidak valid. Buka kembali tautan pribadi dari konselor.",true);
  showRecovery("Tautan yang dibuka tidak lengkap. Minta konselor mengirim ulang tautan Portal Klien, lalu buka tautan itu di perangkat ini.");
  return;
 }
 deviceId=getDeviceId();
 if(!deviceId){
  status("Peramban ini memblokir penyimpanan data, sehingga perangkat tidak dapat diverifikasi.",true);
  showRecovery("Portal memerlukan penyimpanan peramban untuk mengingat perangkat ini. Izinkan penyimpanan situs (jangan gunakan mode privat), muat ulang halaman, atau minta konselor mengirim tautan baru.");
  return;
 }
 try{
  let result;
  try{result=await request("/api/client-portal?clientId="+encodeURIComponent(clientId));}
  catch(error){
   if(error.status!==401)throw error;
   await request("/api/client-access/claim",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({clientId,deviceId})});
   result=await request("/api/client-portal?clientId="+encodeURIComponent(clientId));
  }
  render(result.portal);await loadMessages();status("Portal pribadi berhasil diverifikasi.");
 }catch(error){
  status(error.message||"Portal belum dapat dibuka.",true);
  if(error.status===409)showRecovery("Tautan portal ini sudah terikat pada perangkat atau peramban lain. Satu tautan hanya dapat dipakai pada satu perangkat. Minta konselor menekan “Reset akses perangkat”, lalu buka tautan baru yang dikirim.");
  else if(error.status===401)showRecovery("Tautan portal ini tidak lagi berlaku. Minta konselor menerbitkan tautan Portal Klien yang baru, lalu buka tautannya di perangkat ini.");
  else showRecovery("Portal belum dapat dibuka karena gangguan sementara. Muat ulang halaman beberapa saat lagi.");
 }
}
$("reload").addEventListener("click",load);
$("message-reload").addEventListener("click",loadMessages);
const recoveryConnect=$("portal-recovery-connect");
if(recoveryConnect)recoveryConnect.addEventListener("click",()=>{
 try{location.replace(recoveryLinkTarget($("portal-recovery-link").value));}
 catch(error){$("portal-recovery-status").textContent=error.message||"Tautan tidak dapat dibaca.";}
});
$("message-form").addEventListener("submit",async event=>{
 event.preventDefault();
 const input=$("message-text"),button=$("message-send"),text=input.value.trim();
 if(!text){$("message-status").textContent="Tulis pesan terlebih dahulu sebelum mengirim.";return;}
 if(text.length>2000){$("message-status").textContent="Pesan melebihi 2.000 karakter. Pendekkan pesan Anda.";return;}
 button.disabled=true;$("message-status").textContent="Mengirim pesan…";
 try{
  await request("/api/client-messages?clientId="+encodeURIComponent(clientId),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text})});
  input.value="";await loadMessages();$("message-status").textContent="Pesan berhasil dikirim.";
 }catch(error){$("message-status").textContent=error.message||"Pesan gagal dikirim.";}
 finally{button.disabled=false;}
});
showInAppNotice();
load();
})();
