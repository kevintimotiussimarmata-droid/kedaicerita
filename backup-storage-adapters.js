const BACKUP_STATE_KEY = "system:backup:state";
const BACKUP_COLLECTION = "kedaiceritaBackupSnapshots";
const BACKUP_BUCKET_DEFAULT = "kedaicerita-backups";
const BACKUP_PAGE_SIZE = 10;
const BACKUP_CHUNK_BYTES = 128 * 1024;
const BACKUP_INTERVAL_MS = 24 * 60 * 60 * 1000;

function bytesToBase64(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, Math.min(i + 0x8000, bytes.length)));
  }
  return btoa(binary);
}
function base64ToBytes(value) {
  const binary = atob(String(value || ""));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
function base64Url(value) {
  return bytesToBase64(new TextEncoder().encode(value)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function bytesToBase64Url(value) {
  return bytesToBase64(value).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function sha256Hex(value) {
  const bytes = value instanceof Uint8Array ? value : new TextEncoder().encode(String(value));
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return Array.from(digest, byte => byte.toString(16).padStart(2, "0")).join("");
}
async function firebaseAccessToken(env, nowSeconds) {
  const email = String(env.FIREBASE_CLIENT_EMAIL || "").trim();
  const projectId = String(env.FIREBASE_PROJECT_ID || "").trim();
  const privateKeyPem = String(env.FIREBASE_PRIVATE_KEY || "").replace(/\\n/g, "\n").trim();
  if (!email || !projectId || !privateKeyPem) throw new Error("FIREBASE_BACKUP_CREDENTIALS_MISSING");
  const pem = privateKeyPem.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g, "");
  const key = await crypto.subtle.importKey("pkcs8", base64ToBytes(pem), {
    name: "RSASSA-PKCS1-v1_5", hash: "SHA-256"
  }, false, ["sign"]);
  const issuedAt = Math.floor(nowSeconds || Date.now() / 1000);
  const header = base64Url(JSON.stringify({alg:"RS256",typ:"JWT"}));
  const claims = base64Url(JSON.stringify({
    iss:email, scope:"https://www.googleapis.com/auth/datastore",
    aud:"https://oauth2.googleapis.com/token", iat:issuedAt, exp:issuedAt+3600
  }));
  const unsigned = header + "." + claims;
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned));
  const assertion = unsigned + "." + bytesToBase64Url(new Uint8Array(signature));
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method:"POST", headers:{"Content-Type":"application/x-www-form-urlencoded"},
    body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion})
  });
  if (!response.ok) throw new Error("FIREBASE_OAUTH_FAILED_" + response.status);
  const tokenBody = await response.json();
  if (!tokenBody || typeof tokenBody.access_token !== "string") throw new Error("FIREBASE_OAUTH_RESPONSE_INVALID");
  return {token:tokenBody.access_token,projectId};
}
async function encryptBackupChunk(key, snapshotId, keyHash, index, bytes) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const aad = new TextEncoder().encode(snapshotId + ":" + keyHash + ":" + index);
  const ciphertext = await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:aad},key,bytes);
  return {iv:bytesToBase64(iv),ciphertext:bytesToBase64(new Uint8Array(ciphertext))};
}
async function writeFirestoreBackupChunk(firebase, snapshotId, keyHash, index, count, checksum, encrypted, createdAt) {
  const docId = keyHash + "_" + String(index).padStart(5,"0");
  const path = "https://firestore.googleapis.com/v1/projects/" + encodeURIComponent(firebase.projectId) +
    "/databases/(default)/documents/" + BACKUP_COLLECTION + "/" + snapshotId + "/records/" + docId;
  const response = await fetch(path,{method:"PATCH",headers:{
    "Authorization":"Bearer " + firebase.token,"Content-Type":"application/json"
  },body:JSON.stringify({fields:{
    snapshotId:{stringValue:snapshotId},keyHash:{stringValue:keyHash},
    chunkIndex:{integerValue:String(index)},chunkCount:{integerValue:String(count)},
    payloadChecksum:{stringValue:checksum},iv:{stringValue:encrypted.iv},
    ciphertext:{stringValue:encrypted.ciphertext},createdAt:{timestampValue:createdAt}
  }})});
  if (!response.ok) throw new Error("FIRESTORE_BACKUP_WRITE_FAILED_" + response.status);
}
async function writeSupabaseBackupChunk(env, snapshotId, keyHash, index, envelope) {
  const base = new URL(String(env.SUPABASE_URL || ""));
  if (base.protocol !== "https:" || base.username || base.password) throw new Error("SUPABASE_BACKUP_URL_INVALID");
  const bucket = String(env.SUPABASE_BACKUP_BUCKET || BACKUP_BUCKET_DEFAULT).replace(/[^A-Za-z0-9_-]/g,"");
  const objectPath = snapshotId + "/" + keyHash + "/" + String(index).padStart(5,"0") + ".json";
  const url = base.origin + "/storage/v1/object/" + encodeURIComponent(bucket) + "/" +
    objectPath.split("/").map(encodeURIComponent).join("/");
  const key = String(env.SUPABASE_SERVICE_ROLE_KEY || "");
  if (!key) throw new Error("SUPABASE_BACKUP_CREDENTIAL_MISSING");
  const response = await fetch(url,{method:"POST",headers:{
    "apikey":key,"Authorization":"Bearer " + key,"Content-Type":"application/json","x-upsert":"true"
  },body:JSON.stringify(envelope)});
  if (!response.ok) throw new Error("SUPABASE_BACKUP_WRITE_FAILED_" + response.status);
}
async function storeEncryptedBackupPayload(env, firebase, encryptionKey, snapshotId, keyName, value, metadata, expiration, now) {
  const payload=new TextEncoder().encode(JSON.stringify({keyName,value,metadata:metadata||null,expiration:expiration||null}));
  const checksum=await sha256Hex(payload),keyHash=await sha256Hex(keyName);
  const chunkCount=Math.max(1,Math.ceil(payload.length/BACKUP_CHUNK_BYTES));
  for(let index=0;index<chunkCount;index++){
    const part=payload.subarray(index*BACKUP_CHUNK_BYTES,Math.min(payload.length,(index+1)*BACKUP_CHUNK_BYTES));
    const encrypted=await encryptBackupChunk(encryptionKey,snapshotId,keyHash,index,part);
    const createdAt=new Date(now).toISOString();
    const envelope={snapshotId,keyHash,chunkIndex:index,chunkCount,payloadChecksum:checksum,iv:encrypted.iv,ciphertext:encrypted.ciphertext,createdAt};
    await writeFirestoreBackupChunk(firebase,snapshotId,keyHash,index,chunkCount,checksum,encrypted,createdAt);
    await writeSupabaseBackupChunk(env,snapshotId,keyHash,index,envelope);
  }
}
async function listClientDurableObjectIds(env) {
  if(!env.CLIENT_ACCESS_LOCKS)throw new Error("CLIENT_ACCESS_LOCKS_UNAVAILABLE");
  const registryMigrationRaw=await env.ASESMEN_KV.get("system:migration:client-registry-v2");
  let registryMigration;
  try { registryMigration=JSON.parse(registryMigrationRaw||"null"); } catch (_) {}
  if(!registryMigration||registryMigration.complete!==true)throw new Error("CLIENT_REGISTRY_RECONCILIATION_INCOMPLETE");
  const stub=env.CLIENT_ACCESS_LOCKS.get(env.CLIENT_ACCESS_LOCKS.idFromName("system:client-registry"));
  const response=await stub.fetch("https://client-access-lock/backup-registry",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type:"client_registry_list"})});
  if(!response||!response.ok)throw new Error("CLIENT_REGISTRY_BACKUP_FAILED");
  const result=await response.json();
  if(!result||result.ok!==true||!Array.isArray(result.clientIds))throw new Error("CLIENT_REGISTRY_BACKUP_INVALID");
  return ["system:client-registry",...result.clientIds.filter(id=>/^[A-Za-z0-9_-]{1,100}$/.test(String(id||"")))];
}
async function exportClientDurableObjectState(env, objectName) {
  const stub=env.CLIENT_ACCESS_LOCKS.get(env.CLIENT_ACCESS_LOCKS.idFromName(objectName));
  const response=await stub.fetch("https://client-access-lock/backup-export",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type:"client_backup_export"})});
  if(!response||!response.ok)throw new Error("DURABLE_OBJECT_BACKUP_EXPORT_FAILED");
  const result=await response.json();
  if(!result||result.ok!==true||!Array.isArray(result.entries))throw new Error("DURABLE_OBJECT_BACKUP_EXPORT_INVALID");
  return result.entries;
}
async function writeBackupManifest(env, firebase, state) {
  const createdAt = new Date().toISOString();
  const fields = {
    snapshotId:{stringValue:state.snapshotId},status:{stringValue:state.complete?"complete":"running"},
    startedAt:{timestampValue:state.startedAt},updatedAt:{timestampValue:createdAt},
    processedKeys:{integerValue:String(state.processedKeys||0)},
    missingKeys:{integerValue:String(state.missingKeys||0)}
  };
  const path="https://firestore.googleapis.com/v1/projects/"+encodeURIComponent(firebase.projectId)+
    "/databases/(default)/documents/"+BACKUP_COLLECTION+"/"+state.snapshotId;
  const response=await fetch(path,{method:"PATCH",headers:{
    "Authorization":"Bearer "+firebase.token,"Content-Type":"application/json"
  },body:JSON.stringify({fields})});
  if(!response.ok)throw new Error("FIRESTORE_BACKUP_MANIFEST_FAILED_"+response.status);
  const base=new URL(String(env.SUPABASE_URL));
  const bucket=String(env.SUPABASE_BACKUP_BUCKET||BACKUP_BUCKET_DEFAULT).replace(/[^A-Za-z0-9_-]/g,"");
  const url=base.origin+"/storage/v1/object/"+encodeURIComponent(bucket)+"/"+state.snapshotId+"/manifest.json";
  const serviceKey=String(env.SUPABASE_SERVICE_ROLE_KEY||"");
  const supa=await fetch(url,{method:"POST",headers:{
    "apikey":serviceKey,"Authorization":"Bearer "+serviceKey,"Content-Type":"application/json","x-upsert":"true"
  },body:JSON.stringify({snapshotId:state.snapshotId,status:state.complete?"complete":"running",
    startedAt:state.startedAt,updatedAt:createdAt,processedKeys:state.processedKeys||0,missingKeys:state.missingKeys||0})});
  if(!supa.ok)throw new Error("SUPABASE_BACKUP_MANIFEST_FAILED_"+supa.status);
}

export async function runKedaiceritaAutomaticBackup(env) {
  if (String(env && env.BACKUP_ENABLED || "").toLowerCase() !== "true") return {ok:true,skipped:true,reason:"disabled"};
  if (!env || !env.ASESMEN_KV || !env.BACKUP_ENCRYPTION_KEY ||
      !env.FIREBASE_PROJECT_ID || !env.FIREBASE_CLIENT_EMAIL || !env.FIREBASE_PRIVATE_KEY ||
      !env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    console.warn("Automatic backup is enabled but one or more backup bindings/secrets are missing");
    return {ok:false,reason:"backup_configuration_incomplete"};
  }
  try {
    const now=Date.now();
    let state;
    const stateRaw=await env.ASESMEN_KV.get(BACKUP_STATE_KEY);
    if(stateRaw){try{state=JSON.parse(stateRaw);}catch(_){throw new Error("BACKUP_STATE_UNREADABLE");}}
    if(!state||state.complete&&now-Date.parse(state.completedAt||0)>=BACKUP_INTERVAL_MS){
      state={version:2,snapshotId:new Date(now).toISOString().replace(/[-:.]/g,"")+"-"+crypto.randomUUID().replace(/-/g,"").slice(0,12),
        startedAt:new Date(now).toISOString(),phase:"kv",cursor:null,doIds:null,doIndex:0,complete:false,processedKeys:0,missingKeys:0};
    }
    if(state.complete)return {ok:true,complete:true,snapshotId:state.snapshotId,processedKeys:state.processedKeys};
    const keyBytes=base64ToBytes(env.BACKUP_ENCRYPTION_KEY);
    if(keyBytes.length!==32)throw new Error("BACKUP_ENCRYPTION_KEY_MUST_BE_32_BYTES_BASE64");
    const encryptionKey=await crypto.subtle.importKey("raw",keyBytes,{name:"AES-GCM"},false,["encrypt"]);
    const firebase=await firebaseAccessToken(env,Math.floor(now/1000));
    if(state.phase!=="durable_objects"){
      const page=await env.ASESMEN_KV.list({limit:BACKUP_PAGE_SIZE,cursor:state.cursor||undefined});
      if(!page||!Array.isArray(page.keys))throw new Error("BACKUP_KV_LIST_INVALID");
      for(const item of page.keys){
        const keyName=String(item&&item.name||"");
        if(!keyName||keyName===BACKUP_STATE_KEY)continue;
        const value=await env.ASESMEN_KV.get(keyName);
        if(value===null||value===undefined){state.missingKeys=(state.missingKeys||0)+1;continue;}
        await storeEncryptedBackupPayload(env,firebase,encryptionKey,state.snapshotId,keyName,value,item.metadata||null,item.expiration||null,now);
        state.processedKeys=(state.processedKeys||0)+1;
      }
      if(page.list_complete===true){
        state.phase="durable_objects";state.cursor=null;state.doIds=null;state.doIndex=0;
      } else {
        if(typeof page.cursor!=="string"||!page.cursor||page.cursor===state.cursor)throw new Error("BACKUP_KV_CURSOR_INVALID");
        state.cursor=page.cursor;
      }
    }
    if(state.phase==="durable_objects"){
      if(!Array.isArray(state.doIds)){
        // Persist the completed KV cursor before waiting for legacy registry reconciliation.
        await env.ASESMEN_KV.put(BACKUP_STATE_KEY,JSON.stringify(state));
        state.doIds=await listClientDurableObjectIds(env);
      }
      const batchEnd=Math.min(state.doIds.length,Number(state.doIndex||0)+5);
      for(let index=Number(state.doIndex||0);index<batchEnd;index++){
        const objectName=String(state.doIds[index]);
        const entries=await exportClientDurableObjectState(env,objectName);
        await storeEncryptedBackupPayload(env,firebase,encryptionKey,state.snapshotId,"durable-object:"+objectName,
          JSON.stringify(entries),{kind:"durable-object"},null,now);
        state.processedKeys=(state.processedKeys||0)+1;
      }
      state.doIndex=batchEnd;
      if(state.doIndex>=state.doIds.length){state.complete=true;state.completedAt=new Date(now).toISOString();}
    }
    await writeBackupManifest(env,firebase,state);
    await env.ASESMEN_KV.put(BACKUP_STATE_KEY,JSON.stringify(state));
    return {ok:true,complete:state.complete,snapshotId:state.snapshotId,processedKeys:state.processedKeys,missingKeys:state.missingKeys||0};
  } catch(error) {
    // Error messages contain operation/status codes only; never log record values or credentials.
    console.warn("Automatic encrypted backup deferred",String(error&&error.message||"BACKUP_FAILED"));
    return {ok:false,reason:String(error&&error.message||"BACKUP_FAILED")};
  }
}
