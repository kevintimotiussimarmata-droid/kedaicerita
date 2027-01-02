const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");

function harness(){
  const source=fs.readFileSync("k2-research-worker.js","utf8").replace(/^export\s+/gm,"");
  let token=0,byte=0;
  const context={
    URL,URLSearchParams,Response,Date,Math,Number,String,Array,Object,JSON,Set,
    crypto:{getRandomValues(array){for(let i=0;i<array.length;i++)array[i]=(byte++%250)+1;return array;}}
  };
  vm.runInNewContext(source+"\nglobalThis.createK2ResearchApi=createK2ResearchApi;",context);
  const storage=new Map(),putOptions=new Map(),locks=new Map();
  const env={ASESMEN_KV:{
    async get(key){return storage.has(key)?storage.get(key):null;},
    async put(key,value,options){storage.set(key,String(value));putOptions.set(key,options||null);},
    async delete(key){storage.delete(key);}
  }};
  const api=context.createK2ResearchApi({
    jsonResponse:(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json"}}),
    readJson:async req=>{try{return {body:await req.json()};}catch(_){return {error:"bad json"};}},
    authenticateCounselor:async req=>req.headers.get("Authorization")==="Bearer counselor"?{user:"researcher"}:null,
    defaultClientRecord:id=>({clientId:id,clientName:"",hivPsychosocialAssessmentIds:[]}),
    callClientAccessLock:async(name,_env,body)=>{
      if(body.type==="client_record_registration_create"){
        if(locks.has(body.clientId))return {ok:false,reason:"client_exists"};
        locks.set(body.clientId,body.record);await env.ASESMEN_KV.put("client:"+body.clientId,JSON.stringify(body.record));return {ok:true};
      }
      if(body.type==="client_registry_register")return {ok:true};
      if(body.type==="issue")return {ok:true};
      if(body.type==="client_record_hiv_assessment_link_add")return {ok:true};
      return {ok:true};
    },
    sha256Hex:async value=>{let n=0;for(const ch of String(value))n=(n+ch.charCodeAt(0))%65535;return n.toString(16).padStart(4,"0").repeat(16);},
    clinicalAssessmentOpaqueToken:()=>("T"+String(++token).padStart(4,"0")+"X".repeat(43))
  });
  const req=(url,body,auth)=>new Request(url,{method:"POST",headers:{"Content-Type":"application/json",...(auth?{Authorization:"Bearer counselor"}:{})},body:JSON.stringify(body)});
  return {api,env,storage,putOptions,req};
}

test("K2 research campaign creates one reusable QR URL and requires ethics confirmation",async()=>{
  const h=harness();
  const denied=await h.api.createCampaign(h.req("https://k2.test/api/k2-research/campaign",{name:"Studi Komunitas",researcherName:"Peneliti",contact:"peneliti@example.org",purpose:"Meneliti pengalaman dan kebutuhan dukungan responden dewasa.",ethicsApprovalConfirmed:false},true),h.env);
  assert.equal(denied.status,422);
  const created=await h.api.createCampaign(h.req("https://k2.test/api/k2-research/campaign",{name:"Studi Komunitas",researcherName:"Peneliti",contact:"peneliti@example.org",purpose:"Meneliti pengalaman dan kebutuhan dukungan responden dewasa.",ethicsApprovalConfirmed:true,ttlDays:30},true),h.env);
  assert.equal(created.status,201);
  const body=await created.json();
  assert.equal(body.ok,true);
  assert.match(body.url,/hiv-assessment\.html\?instrument=K2&research=/);
  assert.ok(body.code);
  const campaignRecord=JSON.parse(h.storage.get("k2-research-campaign:"+body.campaignId));
  assert.ok(campaignRecord.retentionExpiresAt>campaignRecord.expiresAt,"campaign metadata must outlive the shareable QR");
  assert.equal(h.putOptions.get("k2-research-campaign:"+body.campaignId).expirationTtl,365*86400);
});

test("public K2 QR disclosure exposes the approved research purpose, responsible contact, and retention plan",async()=>{
  const h=harness();
  const created=await h.api.createCampaign(h.req("https://k2.test/api/k2-research/campaign",{name:"Studi Komunitas",researcherName:"Peneliti",contact:"peneliti@example.org",purpose:"Meneliti pengalaman dan kebutuhan dukungan responden dewasa.",retentionDays:730,ethicsApprovalConfirmed:true},true),h.env);
  const {code}=await created.json();
  const response=await h.api.getCampaign(new Request("https://k2.test/api/k2-research/campaign?code="+encodeURIComponent(code)),new URL("https://k2.test/api/k2-research/campaign?code="+encodeURIComponent(code)),h.env);
  assert.equal(response.status,200);
  const data=await response.json();
  assert.equal(data.campaign.name,"Studi Komunitas");
  assert.equal(data.campaign.researcherName,"Peneliti");
  assert.equal(data.campaign.contact,"peneliti@example.org");
  assert.equal(data.campaign.retentionDays,730);
});

test("one K2 research QR provisions distinct pseudonymous client and session IDs per consenting adult",async()=>{
  const h=harness();
  const campaign=await h.api.createCampaign(h.req("https://k2.test/api/k2-research/campaign",{name:"Studi",researcherName:"Peneliti",contact:"peneliti@example.org",purpose:"Meneliti pengalaman dan kebutuhan dukungan responden dewasa.",ethicsApprovalConfirmed:true},true),h.env);
  const {code}=await campaign.json();
  const payload={campaignCode:code,consentAccepted:true,consentVersion:"k2-research-consent-2027-01-v1",consentAcceptedAt:"2027-01-02T00:00:00.000Z",adultConfirmed:true,ageRange:"25-34"};
  const first=await h.api.createParticipant(h.req("https://k2.test/api/k2-research/participant",payload),h.env);
  const second=await h.api.createParticipant(h.req("https://k2.test/api/k2-research/participant",payload),h.env);
  assert.equal(first.status,201);assert.equal(second.status,201);
  const a=await first.json(),b=await second.json();
  assert.notEqual(a.clientId,b.clientId);
  assert.notEqual(a.sessionId,b.sessionId);
  assert.notEqual(a.consentAcceptedAt,payload.consentAcceptedAt,"server receipt timestamp must not trust the browser clock");
  assert.ok(Number.isFinite(Date.parse(a.consentAcceptedAt)));
  const participantRecord=JSON.parse(h.storage.get("client:"+a.clientId));
  assert.ok(Number.isFinite(participantRecord.research.retentionExpiresAt));
  const participantKey="k2-research-participant:"+participantRecord.research.campaignHash+":"+a.clientId;
  assert.ok(h.putOptions.get(participantKey).expirationTtl>0,"participant index must expire at the research retention deadline");
  assert.match(a.assessmentUrl,/researchConsent=1/);
  assert.equal(participantRecord.research.consent.accepted,true);
  assert.equal(JSON.parse(h.storage.get("client:"+b.clientId)).research.consent.version,"k2-research-consent-2027-01-v1");
});

test("Worker enforces K2 research retention TTL on participant and assessment records",()=>{
  const worker=fs.readFileSync("worker.js","utf8");
  assert.match(worker,/record\.createdByResearch===true/);
  assert.match(worker,/research\.retentionExpiresAt/);
  assert.match(worker,/await kv\.put\(key,JSON\.stringify\(record\),retentionOptions\)/);
  assert.match(worker,/client_record_hiv_assessment_record_save/);
});

test("K2 research participant creation fails closed without consent or adult confirmation",async()=>{
  const h=harness();
  const campaign=await h.api.createCampaign(h.req("https://k2.test/api/k2-research/campaign",{name:"Studi",researcherName:"Peneliti",contact:"peneliti@example.org",purpose:"Meneliti pengalaman dan kebutuhan dukungan responden dewasa.",ethicsApprovalConfirmed:true},true),h.env);
  const {code}=await campaign.json();
  const base={campaignCode:code,consentVersion:"k2-research-consent-2027-01-v1",adultConfirmed:true};
  const noConsent=await h.api.createParticipant(h.req("https://k2.test/api/k2-research/participant",base),h.env);
  assert.equal(noConsent.status,422);
  const minor=await h.api.createParticipant(h.req("https://k2.test/api/k2-research/participant",{...base,consentAccepted:true,ageRange:"under18"}),h.env);
  assert.equal(minor.status,422);
});
