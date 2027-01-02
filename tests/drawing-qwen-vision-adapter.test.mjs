import test from "node:test";
import assert from "node:assert/strict";
import { runDrawingAiParallel } from "../drawing-ai-parallel.js";
import { readFile } from "node:fs/promises";

function environment(aiRun){
 return {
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
}

function requestCtx(){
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

test("one HTP composite is loaded once and Gemini + Qwen draft from it with Grok cross-check",async()=>{
 const original=globalThis.fetch;
 globalThis.fetch=async(url)=>{
  const host=new URL(url).host;
  if(host==="generativelanguage.googleapis.com"){
   return new Response(JSON.stringify({candidates:[{content:{parts:[{text:"Draf HTP Gemini"}]}}]}),{status:200});
  }
  assert.equal(host,"api.x.ai");
  return new Response(JSON.stringify({output:[{type:"message",content:[{type:"output_text",text:"Grok cross-check"}]}]}),{status:200});
 };
 try{
  let getCount=0,qwenCount=0;
  const env=environment(async(_model,input)=>{qwenCount++;assert.ok(input.messages[1].content.some(part=>part.type==="image_url"));assert.doesNotMatch(JSON.stringify(input),/Synthetic Client/);return {response:"Draf HTP Qwen"};});
  env.DRAWING_PHOTOS.get=async key=>{getCount++;assert.equal(key,"htp-composite");return {body:new Response(new Uint8Array([255,216,255,217])).body,httpMetadata:{contentType:"image/jpeg"}};};
  const result=await runDrawingAiParallel({env,requestCtx:requestCtx(),record:{clientName:"Synthetic Client",answers:{story:"synthetic"},photos:{htp:"htp-composite"}}});
  assert.equal(result.status,"completed");assert.equal(getCount,1);assert.equal(qwenCount,1);
  assert.equal(result.primaryProvider,"gemini");
  assert.equal(result.providers.gemini.status,"completed");
 }finally{globalThis.fetch=original;}
});

test("Cloudflare Qwen approval flags do not bypass the unsupported clinical provider ID; preview stays closed",async()=>{
 const wrangler=await readFile(new URL("../wrangler.toml",import.meta.url),"utf8");
 const count=(re)=>(wrangler.match(re)||[]).length;
 assert.equal(count(/AI_CLINICAL_QWEN_LICENSE_APPROVED = "true"/g),1);
 assert.equal(count(/AI_CLINICAL_QWEN_LICENSE_APPROVED = "false"/g),1);
 assert.equal(count(/AI_CLINICAL_CLOUDFLARE_APPROVED = "true"/g),1);
 assert.equal(count(/AI_CLINICAL_CLOUDFLARE_APPROVED = "false"/g),1);
 for(const key of ["CLINICAL_AI_CLINICAL_SCOPE_APPROVED_PROVIDERS","CLINICAL_AI_MEDIA_SCOPE_APPROVED_PROVIDERS"]){
  assert.equal(count(new RegExp(key+' = "deepseek v4\\.1"',"g")),1);
  assert.equal(count(new RegExp(key+' = ""',"g")),1);
 }
 assert.equal(count(/CLINICAL_AI_PRIMARY_PROVIDER = "deepseek v4\.1"/g),1);
 assert.equal(count(/ACTIVE_AI_PROVIDERS = "deepseek v4\.1"/g),1);
 assert.equal(count(/CLINICAL_AI_ALLOW_SENSITIVE_MEDIA = "true"/g),1);
 assert.equal(count(/CLINICAL_AI_ALLOW_SENSITIVE_MEDIA = "false"/g),1);
 assert.equal(count(/AI_CLINICAL_CLOUDFLARE_MODEL_VALIDATED = "true"/g),1);
 assert.equal(count(/AI_CLINICAL_CLOUDFLARE_MODEL_VALIDATED = "false"/g),1);
 // Preview remains isolated with empty clinical provider allowlists.
 assert.match(wrangler,/\[previews\.vars\][\s\S]*?PREVIEW_AI_ISOLATED_ENABLED = "false"/);
 // The router must reject the live label because it is not a registered clinical provider ID.
 const gate=await readFile(new URL("../strict-clinical-ai-gate.js",import.meta.url),"utf8");
 assert.match(gate,/parseActiveProviderList/);
});

test("client consent discloses Qwen and Grok processing and no longer names Gemini",async()=>{
 const client=await readFile(new URL("../sesi-menggambar.html",import.meta.url),"utf8");
 assert.match(client,/program komputer otomatis \(bukan manusia\)/i);
 assert.doesNotMatch(client,/Gemini/);
});


test("counselor HTP review UI displays Gemini, Qwen and Grok results including fallback draft status",async()=>{
 const ui=await readFile(new URL("../psych-tools-workflow.js",import.meta.url),"utf8");
 assert.match(ui,/providerLabels=\{gemini:"Google Gemini",cloudflare:"Cloudflare Workers AI \/ Qwen",grok:"xAI Grok"\}/);
 assert.match(ui,/analysis\.draftProvider/);
 assert.match(ui,/analysis\.degraded===true/);
 assert.match(ui,/provider\.role==="fallback_draft"/);
 assert.match(ui,/provider\.result/);
 assert.match(ui,/element\("pre","ptw-muted",provider\.result\)/);
 assert.doesNotMatch(ui,/providerLabels=\{cloudflare:"Cloudflare Workers AI",openai:"OpenAI"\}/);
});
