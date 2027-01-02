export function createK2ResearchApi(deps) {
  const { jsonResponse, readJson, authenticateCounselor, defaultClientRecord, callClientAccessLock, sha256Hex, clinicalAssessmentOpaqueToken } = deps;
  const CAMPAIGN_PREFIX = "k2-research-campaign:";
  const CONSENT_VERSION = "k2-research-consent-2027-01-v1";
  const campaignKey = hash => CAMPAIGN_PREFIX + hash;
  const idPattern = /^CLI-[A-F0-9]{24}$/;
  function noStore(response) {
    response.headers.set("Cache-Control", "no-store, private");
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  }
  async function createCampaign(request, env) {
    const actor = await authenticateCounselor(request, env);
    if (!actor) return jsonResponse({ok:false,message:"Autentikasi konselor diperlukan."},401);
    const parsed = await readJson(request,4096);
    if (parsed.error) return jsonResponse({ok:false,message:parsed.error},400);
    const name = String(parsed.body?.name || "").trim();
    const researcherName = String(parsed.body?.researcherName || "").trim();
    const contact = String(parsed.body?.contact || "").trim();
    const purpose = String(parsed.body?.purpose || "").trim();
    const retentionDays = Math.max(30,Math.min(3650,Number(parsed.body?.retentionDays)||365));
    if (!name || name.length > 120) return jsonResponse({ok:false,message:"Nama proyek penelitian wajib diisi (maksimal 120 karakter)."},400);
    if (!researcherName || researcherName.length>120 || !contact || contact.length>180 || !purpose || purpose.length<20 || purpose.length>1000)
      return jsonResponse({ok:false,message:"Nama penanggung jawab, kontak, dan tujuan penelitian (20–1.000 karakter) wajib diisi untuk lembar persetujuan."},400);
    const code = clinicalAssessmentOpaqueToken();
    const hash = await sha256Hex(code);
    const now = Date.now();
    if (parsed.body?.ethicsApprovalConfirmed !== true) return jsonResponse({ok:false,code:"K2_RESEARCH_ETHICS_CONFIRMATION_REQUIRED",message:"Konfirmasi bahwa protokol penelitian dan lembar persetujuan telah ditinjau sesuai ketentuan etik wajib diberikan."},422);
    const ttlDays = Math.max(1,Math.min(90,Number(parsed.body?.ttlDays)||30));
    const campaign = {
      type:"k2_research_campaign", name, researcherName, contact, purpose, retentionDays, createdAt:new Date(now).toISOString(), retentionExpiresAt:now+retentionDays*86400000,
      createdBy:String(actor.user||"counselor").slice(0,120), expiresAt:now+ttlDays*86400000,
      consentVersion:CONSENT_VERSION, participantCount:0, status:"active"
    };
    try { await env.ASESMEN_KV.put(campaignKey(hash),JSON.stringify(campaign),{expirationTtl:retentionDays*86400}); }
    catch (_) { return jsonResponse({ok:false,message:"QR penelitian belum dapat dibuat. Coba kembali."},503); }
    const base = new URL("/hiv-assessment.html",request.url);
    base.searchParams.set("instrument","K2");
    base.searchParams.set("research",code);
    return noStore(jsonResponse({ok:true,name,code,campaignId:hash,url:base.toString(),expiresAt:new Date(campaign.expiresAt).toISOString(),consentVersion:CONSENT_VERSION},201));
  }
  async function getCampaign(request,url,env) {
    const code=String(url.searchParams.get("code")||"").trim();
    if(!/^[A-Za-z0-9_-]{40,80}$/.test(code))return jsonResponse({ok:false,message:"QR penelitian tidak valid."},400);
    let campaign;
    try{campaign=JSON.parse(await env.ASESMEN_KV.get(campaignKey(await sha256Hex(code)))||"null");}
    catch(_){return jsonResponse({ok:false,message:"Informasi penelitian tidak dapat dibaca."},503);}
    if(!campaign||campaign.type!=="k2_research_campaign"||campaign.status!=="active"||!Number.isFinite(campaign.expiresAt)||Date.now()>campaign.expiresAt)
      return jsonResponse({ok:false,message:"QR penelitian tidak aktif atau sudah kedaluwarsa."},410);
    return noStore(jsonResponse({ok:true,campaign:{name:campaign.name,researcherName:campaign.researcherName,contact:campaign.contact,purpose:campaign.purpose,retentionDays:campaign.retentionDays,expiresAt:new Date(campaign.expiresAt).toISOString()}}));
  }
  async function createParticipant(request, env) {
    const parsed = await readJson(request,8192);
    if (parsed.error) return jsonResponse({ok:false,message:parsed.error},400);
    const body = parsed.body || {};
    const code = String(body.campaignCode||"").trim();
    if (!/^[A-Za-z0-9_-]{40,80}$/.test(code)) return jsonResponse({ok:false,message:"QR penelitian tidak valid."},400);
    if (body.adultConfirmed !== true || String(body.ageRange||"") === "under18") return jsonResponse({ok:false,code:"K2_RESEARCH_ADULTS_ONLY",message:"QR penelitian ini hanya untuk peserta berusia 18 tahun atau lebih."},422);
    if (body.consentAccepted !== true || body.consentVersion !== CONSENT_VERSION) {
      return jsonResponse({ok:false,code:"K2_RESEARCH_CONSENT_REQUIRED",message:"Persetujuan penelitian belum diberikan atau versinya tidak sesuai."},422);
    }
    const campaignHash = await sha256Hex(code);
    let campaign;
    try { campaign = JSON.parse(await env.ASESMEN_KV.get(campaignKey(campaignHash))||"null"); }
    catch (_) { return jsonResponse({ok:false,message:"Informasi penelitian tidak dapat dibaca."},503); }
    if (!campaign || campaign.type!=="k2_research_campaign" || campaign.status!=="active" || !Number.isFinite(campaign.expiresAt) || Date.now()>campaign.expiresAt) {
      return jsonResponse({ok:false,message:"QR penelitian tidak aktif atau sudah kedaluwarsa."},410);
    }
    const ageRange = String(body.ageRange||"").trim();
    const allowedAge = ["under18","18-24","25-34","35-44","45-54","55plus","prefer_not"];
    if (ageRange && !allowedAge.includes(ageRange)) return jsonResponse({ok:false,message:"Rentang usia tidak valid."},400);
    for (let attempt=0;attempt<6;attempt++) {
      const bytes=crypto.getRandomValues(new Uint8Array(12));
      const clientId="CLI-"+Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("").toUpperCase();
      const now=new Date().toISOString();
      const record=Object.assign(defaultClientRecord(clientId),{
        createdAt:now,updatedAt:now,createdByResearch:true,
        registrationSource:"k2_research",registrationStatus:"research_participant",
        research:{campaignHash,projectName:campaign.name,retentionExpiresAt:campaign.retentionExpiresAt,consent:{accepted:true,version:CONSENT_VERSION,acceptedAt:now,campaignCodeHash:campaignHash},demographics:{ageRange:ageRange||null}}
      });
      let created;
      try { created=await callClientAccessLock(clientId,env,{type:"client_record_registration_create",clientId,record}); }
      catch (_) { return jsonResponse({ok:false,message:"Pembuatan ID Klien belum tersedia. Tidak ada jawaban yang dikirim; silakan coba kembali."},503); }
      if (!created || created.ok!==true) {
        if (created && ["client_exists","client_deleted"].includes(created.reason)) continue;
        return jsonResponse({ok:false,message:"ID Klien belum dapat dibuat dengan aman. Silakan coba kembali."},503);
      }
      try {
        const assessmentId=clinicalAssessmentOpaqueToken().slice(0,32);
        const linkCode=clinicalAssessmentOpaqueToken();
        const accessToken=clinicalAssessmentOpaqueToken();
        const codeHash=await sha256Hex(linkCode);
        const accessTokenHash=await sha256Hex(accessToken);
        const expiresAt=Date.now()+7*86400000;
        const invitation={clientId,instrument:"K2",assessmentId,accessTokenHash,issuedBy:"k2-research:"+campaignHash,createdAt:new Date().toISOString(),expiresAt,researchCampaignHash:campaignHash,sessionId:assessmentId};
        const lock=await callClientAccessLock("hiv-psychosocial:"+clientId+":K2:"+assessmentId,env,{type:"issue",tokenHash:accessTokenHash,expiresAt});
        if (!lock || lock.ok!==true) throw new Error("ASSESSMENT_LOCK_FAILED");
        await env.ASESMEN_KV.put("hiv-psychosocial-link:"+codeHash,JSON.stringify(invitation),{expirationTtl:7*86400});
        const indexed=await callClientAccessLock(clientId,env,{type:"client_record_hiv_assessment_link_add",clientId,assessmentId,instrument:"K2",now:Date.now()});
        if (!indexed || indexed.ok!==true) throw new Error("ASSESSMENT_INDEX_FAILED");
        await env.ASESMEN_KV.put("k2-research-participant:"+campaignHash+":"+clientId,JSON.stringify({clientId,sessionId:assessmentId,createdAt:now,status:"invited",ageRange:ageRange||null,retentionExpiresAt:campaign.retentionExpiresAt}),{expirationTtl:Math.max(1,Math.ceil((campaign.retentionExpiresAt-Date.now())/1000))});
        const link=new URL("/hiv-assessment.html",request.url);
        link.searchParams.set("client",clientId);link.searchParams.set("instrument","K2");link.searchParams.set("code",linkCode);link.searchParams.set("researchConsent","1");
        link.hash=new URLSearchParams({access:accessToken}).toString();
        campaign.participantCount=Number(campaign.participantCount||0)+1;
        campaign.lastParticipantAt=new Date().toISOString();
        await env.ASESMEN_KV.put(campaignKey(campaignHash),JSON.stringify(campaign),{expirationTtl:Math.max(1,Math.ceil((campaign.retentionExpiresAt-Date.now())/1000))});
        return noStore(jsonResponse({ok:true,clientId,sessionId:assessmentId,assessmentUrl:link.toString(),consentVersion:CONSENT_VERSION,consentAcceptedAt:record.research.consent.acceptedAt},201));
      } catch (_) {
        return jsonResponse({ok:false,message:"ID Klien telah dibuat, tetapi sesi K2 belum berhasil disiapkan. Hubungi pengelola penelitian dengan ID "+clientId+"; jangan mengirim formulir berulang kali."},503);
      }
    }
    return jsonResponse({ok:false,message:"Sistem belum berhasil menghasilkan ID Klien unik. Silakan coba kembali."},503);
  }
  async function listCampaigns(request,env) {
    const actor=await authenticateCounselor(request,env);
    if(!actor)return jsonResponse({ok:false,message:"Autentikasi konselor diperlukan."},401);
    let page;
    try{page=await env.ASESMEN_KV.list({prefix:CAMPAIGN_PREFIX,limit:100});}
    catch(_){return jsonResponse({ok:false,message:"Daftar proyek penelitian belum dapat dimuat."},503);}
    const campaigns=[];
    for(const item of page.keys||[]){
      try{
        const raw=await env.ASESMEN_KV.get(item.name),c=JSON.parse(raw||"null");
        if(c&&c.type==="k2_research_campaign")campaigns.push({campaignId:item.name.slice(CAMPAIGN_PREFIX.length),name:c.name,researcherName:c.researcherName,createdAt:c.createdAt,expiresAt:new Date(c.expiresAt).toISOString(),retentionExpiresAt:new Date(c.retentionExpiresAt).toISOString(),participantCount:Number(c.participantCount)||0,status:c.status});
      }catch(_){}
    }
    campaigns.sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));
    return noStore(jsonResponse({ok:true,campaigns}));
  }
  async function listParticipants(request,url,env) {
    const actor=await authenticateCounselor(request,env);
    if(!actor)return jsonResponse({ok:false,message:"Autentikasi konselor diperlukan."},401);
    const campaignId=String(url.searchParams.get("campaignId")||"");
    if(!/^[a-f0-9]{64}$/i.test(campaignId))return jsonResponse({ok:false,message:"ID proyek penelitian tidak valid."},400);
    let campaign;
    try{campaign=JSON.parse(await env.ASESMEN_KV.get(campaignKey(campaignId))||"null");}
    catch(_){return jsonResponse({ok:false,message:"Proyek penelitian tidak dapat dibaca."},503);}
    if(!campaign||campaign.type!=="k2_research_campaign")return jsonResponse({ok:false,message:"Proyek penelitian tidak ditemukan."},404);
    let page;
    try{page=await env.ASESMEN_KV.list({prefix:"k2-research-participant:"+campaignId+":",limit:1000});}
    catch(_){return jsonResponse({ok:false,message:"Daftar responden belum dapat dimuat."},503);}
    const participants=[];
    for(const item of page.keys||[]){
      try{const record=JSON.parse(await env.ASESMEN_KV.get(item.name)||"null");if(record&&record.clientId)participants.push(record);}catch(_){}
    }
    participants.sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));
    return noStore(jsonResponse({ok:true,campaign:{name:campaign.name,participantCount:Number(campaign.participantCount)||participants.length},participants,hasMore:page.list_complete===false}));
  }
  return {createCampaign,getCampaign,createParticipant,listCampaigns,listParticipants,consentVersion:CONSENT_VERSION};
}
