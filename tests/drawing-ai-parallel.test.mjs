import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runDrawingAiParallel } from "../drawing-ai-parallel.js";

test("HTP uses bounded deadlines and keeps non-diagnostic graphology framing with Gemini 3.5 Flash-Lite",()=>{
 const source=readFileSync(new URL("../drawing-ai-gemini.js",import.meta.url),"utf8");
 // One bounded deadline per visual provider: Gemini, Qwen, and OpenAI-compatible.
 assert.equal((source.match(/timer=setTimeout\(\(\)=>controller\.abort\(\),180000\)/g)||[]).length,3);
 assert.match(source,/generativelanguage\.googleapis\.com/);
 assert.match(source,/gemini-3\.5-flash-lite/);
 assert.match(source,/catat ciri yang teramati untuk grafologi/);
 assert.match(source,/Analisa grafologi tulisan tangan/);
 assert.match(source,/dukungan ilmiah grafologi lemah/);
});

function readyEnv(aiRun) {
  const requests=[];
  const env={
    AI_ENABLED:"true",CLINICAL_GATE_ENABLED:"true",ACTIVE_AI_PROVIDERS:"gemini,grok,qwen,openrouter,xai",
    CLINICAL_AI_CLINICAL_SCOPE_APPROVED_PROVIDERS:"gemini,qwen,grok",CLINICAL_AI_MEDIA_SCOPE_APPROVED_PROVIDERS:"gemini,qwen,grok",CLINICAL_AI_ALLOW_SENSITIVE_MEDIA:"true",
    CLINICAL_AUDIT_HMAC_KEY_V1:"synthetic-drawing-hmac-key-32-bytes-minimum",
    AI_CLINICAL_GEMINI_APPROVED:"true",AI_CLINICAL_GEMINI_MODEL_VALIDATED:"true",
    AI_CLINICAL_CLOUDFLARE_APPROVED:"true",AI_CLINICAL_CLOUDFLARE_MODEL_VALIDATED:"true",
    AI_CLINICAL_CLOUDFLARE_LICENSE_APPROVED:"true",AI_CLINICAL_QWEN_LICENSE_APPROVED:"true",
    AI_CLINICAL_GROK_APPROVED:"true",AI_CLINICAL_GROK_MODEL_VALIDATED:"true",
    GEMINI_API_KEY:"synthetic-gemini-key",XAI_API_KEY:"synthetic-xai-key",
    AI:{run:aiRun},
    DRAWING_PHOTOS:{get:async()=>({body:new Response(new Uint8Array([255,216,255,217])).body,httpMetadata:{contentType:"image/jpeg"}})}
  };
  return {env,requests};
}

function validRequestCtx() {
 return {
  clinicalRoleVerified:true,consentVerified:true,piiSanitizedBackend:true,hmacValid:true,checkpointValid:true,
  isClinicalData:true,containsSensitiveMedia:true,
  providerApprovalMap:{
   gemini:{dpaApproved:true,providerValidated:true,clinicalScopeAllowed:true,sensitiveMediaScopeAllowed:true},
   cloudflare:{dpaApproved:true,providerValidated:true,clinicalScopeAllowed:true,sensitiveMediaScopeAllowed:true},
   grok:{dpaApproved:true,providerValidated:true,clinicalScopeAllowed:true,sensitiveMediaScopeAllowed:true}
  }
 };
}

test("Gemini and Qwen draft from original HTP image and PDI, Grok cross-checks text only",async()=>{
 const original=globalThis.fetch, hosts=[];
 globalThis.fetch=async(url,options)=>{
  const host=new URL(url).host,payload=JSON.parse(options.body);hosts.push(host);
  if(host==="generativelanguage.googleapis.com"){
   assert.equal(payload.contents[0].parts.some(p=>p.inlineData),true);
   assert.match(payload.systemInstruction.parts[0].text,/14 bagian/);
   assert.match(JSON.stringify(payload),/Saya merasa tenang/);
   assert.doesNotMatch(JSON.stringify(payload),/Nama Klien/);
   return new Response(JSON.stringify({candidates:[{content:{parts:[{text:"GEMINI: draf HTP 14 bagian."}]}}]}),{status:200});
  }
  assert.equal(host,"api.x.ai");
  assert.equal(payload.store,false);
  assert.equal(payload.max_output_tokens,1200);
  assert.doesNotMatch(JSON.stringify(payload),/inlineData|data:image|base64/);
  assert.match(payload.input[1].content,/DRAF UTAMA GEMINI/);
  assert.match(payload.input[1].content,/DRAF PEMBANDING QWEN/);
  assert.match(payload.input[1].content,/JAWABAN PDI/);
  return new Response(JSON.stringify({output:[{type:"message",content:[{type:"output_text",text:"Pemeriksaan silang Grok selesai."}]}]}),{status:200});
 };
 try{
  const {env}=readyEnv(async(model,input)=>{
   assert.equal(model,"@cf/qwen/qwen3.8-27b");
   assert.equal(input.messages[1].content.some(p=>p.type==="image_url"),true);
   assert.match(input.messages[0].content,/14 bagian/);
   assert.equal(input.max_tokens,6000);
   assert.match(JSON.stringify(input),/Saya merasa tenang/);
   assert.doesNotMatch(JSON.stringify(input),/Nama Klien/);
   return {response:"QWEN: draf HTP 14 bagian."};
  });
  const result=await runDrawingAiParallel({env,requestCtx:validRequestCtx(),record:{clientName:"Nama Klien",answers:{story:"Saya merasa tenang."},photos:{htp:"synthetic"}}});
  assert.equal(result.status,"completed");
  assert.equal(result.primaryProvider,"gemini");
  assert.equal(result.draftProvider,"gemini");
  assert.equal(result.providers.gemini.status,"completed");
  assert.equal(result.providers.grok.role,"cross_check");
  assert.deepEqual(hosts.sort(),["api.x.ai","generativelanguage.googleapis.com"]);
 }finally{globalThis.fetch=original;}
});

test("Qwen draft stays available when optional Grok and Gemini are not configured",async()=>{
 const original=globalThis.fetch;
 globalThis.fetch=async()=>{throw new Error("no external provider may be called");};
 try{
  const {env}=readyEnv(async()=>({response:"Draf Qwen sintetis."}));
  env.XAI_API_KEY="";
  env.GEMINI_API_KEY="";
  const result=await runDrawingAiParallel({env,requestCtx:validRequestCtx(),record:{answers:{story:"PDI sintetis."},photos:{htp:"synthetic"}}});
  assert.equal(result.status,"partial");
  assert.equal(result.draftProvider,"cloudflare");
  assert.equal(result.providers.gemini.status,"blocked_setup");
  assert.equal(result.providers.grok.status,"blocked_setup");
 }finally{globalThis.fetch=original;}
});

test("Qwen quota failure still allows Gemini + Grok to complete, and fails if both visual providers fail",async()=>{
 const original=globalThis.fetch;
 globalThis.fetch=async()=>{throw new Error("Gemini network unavailable");};
 try{
  const {env}=readyEnv(async()=>{throw Object.assign(new Error("Qwen daily quota exhausted (3036)"),{code:3036});});
  const result=await runDrawingAiParallel({env,requestCtx:validRequestCtx(),record:{answers:{story:"PDI sintetis."},photos:{htp:"synthetic"}}});
  assert.equal(result.status,"failed");
  assert.equal(result.draftProvider,null);
  assert.match(result.providers.cloudflare.error,/alokasi harian gratis habis/);
  assert.equal(result.providers.gemini.status,"failed");
  assert.equal(result.providers.grok.status,"blocked_dependency");
 }finally{globalThis.fetch=original;}
});

test("Grok empty Responses output reports sanitized status and output type for diagnosis",async()=>{
 const original=globalThis.fetch;
 globalThis.fetch=async(url,options)=>{
  const host=String(url);
  if(host.includes("api.x.ai")){
   const payload=JSON.parse(options.body);
   assert.equal(payload.store,false);
   assert.doesNotMatch(JSON.stringify(payload),/inlineData|data:image|base64/);
   return new Response(JSON.stringify({status:"incomplete",incomplete_details:{reason:"max_output_tokens"},output:[{type:"reasoning"}]}),{status:200});
  }
  throw new Error("Unexpected provider host "+host);
 };
 try{
  const {env}=readyEnv(async()=>({response:"Qwen synthetic visual facts"}));
  const result=await runDrawingAiParallel({env,requestCtx:validRequestCtx(),record:{clientName:"Klien Sintetis",answers:{story:"PDI sintetis."},photos:{htp:"synthetic"}}});
  assert.equal(result.status,"partial");
  assert.equal(result.providers.grok.status,"failed");
  assert.match(result.providers.grok.error,/Grok empty output/);
  assert.match(result.providers.grok.error,/status incomplete/);
  assert.match(result.providers.grok.error,/output types reasoning/);
  assert.match(result.providers.grok.error,/max_output_tokens/);
 }finally{globalThis.fetch=original;}
});
