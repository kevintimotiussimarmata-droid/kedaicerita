const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const workflow = fs.readFileSync(".github/workflows/main.yml", "utf8");
const deployWorkflow = fs.readFileSync(".github/workflows/deploy-cloudflare.yml", "utf8");


test("psychiatry hub is verified as its own page instead of being required in the main app shell", () => {
  assert.match(workflow, /page_assets=\('psych-tools-workflow-htp-v3\.js\?v=20270102-psychiatry-hub-v1'/);
  assert.doesNotMatch(workflow.match(/page_assets=\([^\n]+\)/)?.[0] || "", /psychiatry-laboratory\.html|psychiatry-laboratory\.css/);
  assert.match(workflow, /curl --fail --silent --show-error --location --retry 5 --retry-all-errors --retry-delay 2 "\$base\/psychiatry-laboratory\.html"/);
  assert.match(workflow, /curl --fail --silent --show-error --location --retry 5 --retry-all-errors --retry-delay 2 "\$base\/psychiatry-laboratory\.css\?v=20270102-psychiatry-hub-v1"/);
});

test("production smoke test waits for the new Worker API release on both custom domains", () => {
  assert.match(workflow, /wait_for_api_release\(\)/);
  assert.match(workflow, /wait_for_page_content\(\)/);
  assert.doesNotMatch(workflow, /expected_build_id/);
  assert.match(workflow, /for attempt in \$\(seq 1 90\)/);
  assert.match(workflow, /sleep 2/);
  assert.match(workflow, /wait_for_api_release "\$base" "1\.50.0" "apex domain"/);
  assert.match(workflow, /wait_for_api_release "https:\/\/kedaicerita\.kevintimotiussimarmata\.workers\.dev" "1\.50.0" "www domain"/);
  assert.match(workflow, /wait_for_page_assets\(\)/);
  assert.match(workflow, /wait_for_page_assets "\$base\/" 'apex HTML with the current release assets'/);
  assert.match(workflow, /wait_for_page_content "\$base\/sw-v11\.js" '\/clinical-workspace-clean\.css\?v=20261216-clean-shell-v1'/);
  assert.match(workflow, /wait_for_page_assets "https:\/\/kedaicerita\.kevintimotiussimarmata\.workers\.dev\/" 'www HTML with the current release assets'/);
  assert.match(workflow, /did not expose API release/);
  assert.doesNotMatch(workflow, /d\.get\("version"\) == "1\.22"/);
});


test("psychiatry page and stylesheet are checked as standalone routes, not required in the main shell HTML", () => {
  const assetsLine = workflow.split("\\n").find(line => line.includes("page_assets=("));
  assert.ok(assetsLine, "production smoke must define the main-shell asset list");
  assert.doesNotMatch(assetsLine, /psychiatry-laboratory\\.html|psychiatry-laboratory\\.css/,
    "standalone psychiatry route assets must not be required as literal references in index.html");
  assert.match(workflow, /curl --fail --silent --show-error --location --retry 5 --retry-all-errors --retry-delay 2 "\\$base\\/psychiatry-laboratory\\.html"/,
    "production smoke must fetch the psychiatry page directly");
  assert.match(workflow, /curl --fail --silent --show-error --location --retry 5 --retry-all-errors --retry-delay 2 "\\$base\\/psychiatry-laboratory\\.css\\?v=20270102-psychiatry-hub-v1"/,
    "production smoke must fetch the psychiatry stylesheet directly");
});

test("production smoke verifies K1/K2 education, counselor contact and WhatsApp-ready asset routing", () => {
  assert.match(workflow, /id="hiv-psychoeducation-root"/);
  assert.match(workflow, /hiv-psychosocial-education\.js\?v=20270102-k2-education-v1/);
  assert.match(workflow, /hiv-psychosocial-client\.js\?v=20270102-k2-education-v2/);
  assert.match(workflow, /hiv-psychosocial-dashboard\.js\?v=20270102-k2-education-v2/);
  assert.match(workflow, /counselor_contact_status/);
  assert.match(workflow, /hiv-psychosocial\/contact/);
  assert.doesNotMatch(workflow, /id="k3-psychoeducation"/);
  assert.match(workflow, /node --check hiv-psychosocial-education\.js/);
  assert.match(workflow, /hiv-psychosocial-client\.js\?v=20270102-k2-education-v2/);
  assert.match(workflow, /hiv-psychosocial-dashboard\.js\?v=20270102-k2-education-v2/);
  assert.match(workflow, /hiv-psychosocial-core\.js\?v=20270102-k2-education-v2/);
  assert.match(workflow, /hiv-psychosocial-education\.js\?v=20270102-k2-education-v1/);
});

test("production smoke verifies KedaiCerita split-screen login, clean workspace, and removal of the clear button", () => {
  assert.ok(workflow.includes("grid-template-columns:minmax(0,1fr) minmax(0,1fr)"));
  assert.ok(workflow.includes("clinical-workspace-clean.css?v=20261216-clean-shell-v1"));
  assert.ok(workflow.includes('<button id="btn-cancel-pin"'));
  assert.ok(workflow.includes("asesmen-klinis-shell-v93-psychiatry-hub-v1-"));
  assert.ok(workflow.includes("visual-stimulus-lab.js?v=20270102-visual-experiment-designer-v1"));
  assert.ok(workflow.includes("counselor-login-glass.css?v=20261227-kedaicerita-v1"));
  assert.ok(workflow.includes("Ruang tenang untuk bercerita dan menjaga dirimu."));
  assert.ok(workflow.includes('"$base/cognitive-lab.html"'));
  assert.ok(workflow.includes('cognitive-lab.js?v=20270102-cognitive-lab-v1'));
  assert.ok(workflow.includes('cognitive-lab.css?v=20270102-cognitive-lab-v1'));
  assert.ok(workflow.includes('data-cognitive-lab-entry'));
});

test("production smoke verifies optional HIV archive and integrated PDF assets", () => {
  assert.match(workflow, /client-records-v20261210\.js/);
  assert.match(workflow, /integrated_report_js=.*integrated-assessment-report-v20261210\.js/);
  assert.match(workflow, /integrated_report_js=.*integrated-assessment-report-v20261210\.js/);
  assert.match(workflow, /Muat arsip HIV/);
  assert.match(workflow, /consent\.accepted===true/);
});

 
test("production smoke reports the exact failing command instead of an opaque exit code", () => {
  assert.match(workflow, /trap .*Production smoke verification failed.*BASH_COMMAND.* ERR/);
  assert.match(workflow, /set -x/);
});

const html = fs.readFileSync("index.html", "utf8");
const serviceWorker = fs.readFileSync("sw-v11.js", "utf8");

test("Menu 6 personality client asset is synchronized across HTML, PWA, and production smoke", () => {
  const personalityHtml = fs.readFileSync("personality-assessment.html", "utf8");
  assert.ok(personalityHtml.includes("personality-assessment-client.js?v=menu6-assessments-v3"));
  assert.ok(serviceWorker.includes("/personality-assessment-client.js?v=menu6-assessments-v3"));
  assert.ok(workflow.includes("personality-assessment-client.js?v=menu6-assessments-v3"));
  assert.ok(workflow.includes("personality-client.js?v=menu6-mbti40-v4"), "Production smoke must verify the current standalone MBTI client URL");
  assert.ok(workflow.includes("signatureDrawn=true"), "Production smoke must verify the deployed signature stroke guard");
  assert.ok(workflow.includes("/personality-client.js?v=menu6-mbti40-v4"), "Production smoke must verify the current PWA MBTI asset URL");
});


test("KedaiCerita dashboard assets and release are wired into the PWA shell", () => {
  const index = fs.readFileSync("index.html", "utf8");
  const shell = fs.readFileSync("sw-v11.js", "utf8");
  const dashboard = fs.readFileSync("dashboard-ui.js", "utf8");
  const drawer = fs.readFileSync("dashboard-drawer-navigation.js", "utf8");
  assert.ok(index.includes("kedaicerita-dashboard.css?v=20261227-responsive-layout-v5"));
  assert.ok(index.includes("kedaicerita-dashboard.js?v=20261227-kc-dashboard-v2"));
  assert.ok(shell.includes("/kedaicerita-dashboard.css?v=20261227-responsive-layout-v5"));
  assert.ok(shell.includes("/kedaicerita-dashboard.js?v=20261227-kc-dashboard-v2"));
  assert.match(drawer, /window\.innerWidth < 900/);
  assert.ok(dashboard.includes('displayLabel:"Dashboard"'));
  assert.ok(dashboard.includes('displayLabel:"Alat Test Psikologi"'));
  assert.ok(dashboard.includes('label:"Jurnaling Klien"'));
  assert.ok(dashboard.includes('displayLabel:"Telehealth Session"'));
  assert.ok(dashboard.includes('data-section="billing"'));
  assert.ok(dashboard.includes('aria-current","page"'));
});

test("production smoke accepts only a valid configured VAPID key or an explicit optional-disabled response", () => {
  assert.match(workflow, /journal_push_status=.*api\/journal\/push-public-key/);
  assert.match(workflow, /200\)/);
  assert.match(workflow, /len\(k\)>=60/);
  assert.match(workflow, /503\)/);
  assert.match(workflow, /VAPID keys are not configured/);
  assert.match(workflow, /Unexpected journal push public-key status/);
});
