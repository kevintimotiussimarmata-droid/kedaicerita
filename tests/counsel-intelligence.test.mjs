import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const read = p => readFile(new URL("../"+p, import.meta.url), "utf8");
const [html,css,js,entry,index,sw] = await Promise.all(["counsel-intelligence.html","counsel-intelligence.css","counsel-intelligence.js","counsel-intelligence-entry.js","index.html","sw-v11.js"].map(read));

test("catalog includes exactly 14 Counsel Frameworks",()=>{
  assert.equal((js.match(/^\["[a-z]+","/gm)||[]).length,14);
  for(const n of ["CBT","REBT","ACT","SFBT","MI","PPT","MBSR","MBCT","Narrative Therapy","IFS","Worden's Grief","DBT Skills","Gottman Method","PCT"])assert.ok(js.includes('"'+n+'"'),n);
});
test("router is deterministic and does not send or persist user content",()=>{
  assert.ok(js.includes("const topics="));
  assert.ok(js.includes("bukan diagnosis, skor kecocokan"));
  assert.equal(js.includes("fetch("),false);
  for(const token of ["localStorage","sessionStorage","indexedDB"])assert.equal(js.includes(token),false);
});
test("nine structured reflection worksheets are present and privacy warning is visible",()=>{
  for(const id of ["cbt","rebt","act","sfbt","mi","dbt","ppt","narrative","mbsr"])assert.ok(js.includes(id+":["),id);
  assert.ok(html.includes("tidak dikirim dan tidak disimpan"));
  assert.ok(html.includes("Jangan masukkan nama, kontak, identitas"));
});
test("entry is wired to app and PWA shell",()=>{
  assert.ok(index.includes("counsel-intelligence-entry.js?v=20270102-counsel-v1"));
  assert.ok(entry.includes("counsel-intelligence.html"));
  for(const asset of ["counsel-intelligence.html","counsel-intelligence.css?v=20270102-counsel-v5","counsel-intelligence.js?v=20270102-counsel-v5"])assert.ok(sw.includes(asset),asset);
});
test("responsive and accessible layout",()=>{
  assert.ok(css.includes("@media(max-width:460px)"));
  assert.ok(css.includes(":focus-visible"));
  assert.ok(css.includes("prefers-reduced-motion:reduce"));
  assert.ok(html.includes("aria-live"));
});
test("emotion regulation and mindfulness lab exposes five guided skills",()=>{
  assert.ok(html.includes("Emotion Regulation & Mindfulness Laboratory"));
  assert.ok(html.includes('id="ci-emotion-skill"'));
  assert.ok(html.includes('id="ci-distress"'));
  for(const id of ["stop","grounding","breathing","label","mindful"])assert.ok(js.includes(id+":{title:"),id);
  assert.ok(js.includes("tanpa menarik atau menahan napas"));
  assert.ok(js.includes("Hentikan bila latihan memperkuat ingatan atau sensasi yang mengganggu"));
  assert.ok(js.includes("window.CounselEmotionTools"));
});
test("emotion exercises stay local and PWA cache is versioned",()=>{
  assert.equal(js.includes("fetch("),false);
  assert.ok(html.includes("counsel-intelligence.css?v=20270102-counsel-v5"));
  assert.ok(html.includes("counsel-intelligence.js?v=20270102-counsel-v5"));
  assert.ok(sw.includes("asesmen-klinis-shell-v96-counsel-formulation-v1-"));
  assert.ok(sw.includes("counsel-intelligence.css?v=20270102-counsel-v5"));
  assert.ok(sw.includes("counsel-intelligence.js?v=20270102-counsel-v5"));
});

test("Personal Growth Explorer provides five non-client reflection areas",()=>{
  assert.ok(html.includes("Personal Growth & Journaling Explorer"));
  assert.ok(html.includes('id="ci-growth-area"'));
  assert.ok(html.includes('id="ci-growth-reflection"'));
  assert.ok(html.includes('id="ci-growth-action"'));
  for(const area of ["values","strengths","habits","relationships","wellbeing"])assert.ok(js.includes(area+":["),area);
  assert.ok(js.includes("window.CounselGrowthTools"));
  assert.ok(js.includes("bukan asesmen, diagnosis, atau rekam klien"));
});
test("Personal Growth Explorer remains local and cached assets use v3 URLs",()=>{
  assert.equal(js.includes("fetch("),false);
  assert.equal(["localStorage","sessionStorage","indexedDB"].some(token=>js.includes(token)),false);
  assert.ok(html.includes("counsel-intelligence.css?v=20270102-counsel-v5"));
  assert.ok(html.includes("counsel-intelligence.js?v=20270102-counsel-v5"));
  assert.ok(sw.includes("counsel-intelligence.css?v=20270102-counsel-v5"));
  assert.ok(sw.includes("counsel-intelligence.js?v=20270102-counsel-v5"));
});

test("Relationship Workspace offers four safe communication focuses",()=>{
  assert.ok(html.includes("Relationship & Communication Workspace"));
  for(const id of ["ci-rel-focus","ci-rel-context","ci-rel-observation","ci-rel-feeling","ci-rel-need","ci-rel-request","ci-rel-output"])assert.ok(html.includes('id="'+id+'"'),id);
  for(const focus of ["repair","boundary","listen","appreciation"])assert.ok(js.includes(focus+':{title:'),focus);
  assert.ok(js.includes("window.CounselRelationshipTools"));
  assert.ok(html.includes("kekerasan, ancaman, kontrol koersif"));
});
test("Relationship Workspace is local-only and assets are cached at v4",()=>{
  assert.equal(js.includes("fetch("),false);
  assert.equal(["localStorage","sessionStorage","indexedDB"].some(token=>js.includes(token)),false);
  assert.ok(html.includes("counsel-intelligence.css?v=20270102-counsel-v5"));
  assert.ok(html.includes("counsel-intelligence.js?v=20270102-counsel-v5"));
  assert.ok(sw.includes("counsel-intelligence.css?v=20270102-counsel-v5"));
  assert.ok(sw.includes("counsel-intelligence.js?v=20270102-counsel-v5"));
});


test("Case Formulation Planner requires synthetic-only confirmation and covers the 5Ps plus strengths and review",()=>{
  assert.ok(html.includes("Case Formulation & Intervention Planner"));
  assert.ok(html.includes('id="ci-fm-confirm"'));
  for(const id of ["ci-fm-presenting","ci-fm-predisposing","ci-fm-precipitating","ci-fm-perpetuating","ci-fm-protective","ci-fm-strengths","ci-fm-goal","ci-fm-framework","ci-fm-indicator","ci-fm-build","ci-fm-clear","ci-fm-output"])assert.ok(html.includes('id="'+id+'"'),id);
  for(const key of ["presenting","predisposing","precipitating","perpetuating","protective","strengths","goal","indicator"])assert.ok(js.includes('"'+key+'"'),key);
  assert.ok(js.includes("window.CounselFormulationTools"));
  assert.ok(js.includes("bukan fakta atau diagnosis"));
  assert.ok(html.includes("Jangan masukkan data klien"));
});
test("Case Formulation Planner remains ephemeral, local-only, and uses versioned v5 assets",()=>{
  assert.equal(js.includes("fetch("),false);
  assert.equal(["localStorage","sessionStorage","indexedDB"].some(token=>js.includes(token)),false);
  assert.ok(html.includes("counsel-intelligence.css?v=20270102-counsel-v5"));
  assert.ok(html.includes("counsel-intelligence.js?v=20270102-counsel-v5"));
  assert.ok(sw.includes("counsel-intelligence.css?v=20270102-counsel-v5"));
  assert.ok(sw.includes("counsel-intelligence.js?v=20270102-counsel-v5"));
  assert.ok(sw.includes("asesmen-klinis-shell-v96-counsel-formulation-v1-"));
});
