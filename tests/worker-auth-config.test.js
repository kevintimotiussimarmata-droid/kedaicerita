const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const worker=fs.readFileSync("worker.js","utf8");
test("owner login supports the legacy COUNSELOR_NAME binding when COUNSELOR_USERNAME is absent",()=>{
 assert.match(worker,/const configuredUsername = String\(env\.COUNSELOR_USERNAME \|\| env\.COUNSELOR_NAME \|\| ""\)\.trim\(\)/);
 assert.match(worker,/if \(!configuredUsername \|\| !env\.COUNSELOR_PASSWORD \|\| !env\.TOKEN_SECRET\)/);
 assert.match(worker,/const expectedUser = configuredUsername/);
});
test("owner login still requires a dedicated token signing secret",()=>{
 assert.match(worker,/!env\.TOKEN_SECRET/);
 assert.match(worker,/createToken\(\{ \.\.\.identity, exp: expiresAt \}, env\.TOKEN_SECRET\)/);
});
