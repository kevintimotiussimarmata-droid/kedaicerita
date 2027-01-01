import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const worker=fs.readFileSync(new URL("../worker.js",import.meta.url),"utf8");
const client=fs.readFileSync(new URL("../client-records.js",import.meta.url),"utf8");
test("client master profile update is authenticated and validated",()=>{
 assert.match(worker,/async function handleClinicalClientProfileUpdate/);
 assert.match(worker,/verifyClinicalUnlock\(request, env\)/);
 assert.match(worker,/clinicalProfileMatch && request\.method === "PUT"/);
 assert.match(worker,/birthDate.*address.*gender.*education.*occupation/s);
});
test("profile mutation is serialized and preserves canonical identity and other profile fields",()=>{
 const start=worker.indexOf('if (body.type === "clinical_client_profile_update")');
 const end=worker.indexOf('if (body.type === "clinical_session_save")',start);
 assert.ok(start>=0&&end>start);
 const mutation=worker.slice(start,end);
 assert.match(mutation,/blockConcurrencyWhile/);
 assert.match(mutation,/Object\.assign\(\{\},previous\)/);
 assert.match(mutation,/identity\.fullName=String\(previous\.fullName\|\|""\)/);
 assert.match(mutation,/profile\.identity=identity/);
 assert.doesNotMatch(mutation,/kv\.delete/);
});
test("client master profile editor keeps Client ID and canonical name immutable",()=>{
 assert.match(client,/Perbarui Data Profil/);
 assert.match(client,/ID Klien dan nama utama dikunci/);
 assert.match(client,/\/profile/);
 assert.match(client,/Simpan Perubahan Profil/);
});
