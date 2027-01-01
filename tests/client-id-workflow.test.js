const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const app = fs.readFileSync("app.js", "utf8");
const workflow = fs.readFileSync("psych-tools-workflow.js", "utf8");
const workflowV3 = fs.readFileSync("psych-tools-workflow-htp-v3.js", "utf8");
const hivDashboard = fs.readFileSync("hiv-psychosocial-dashboard.js", "utf8");
const journal = fs.readFileSync("client-journaling.js", "utf8");
const worker = fs.readFileSync("worker.js", "utf8");
const index = fs.readFileSync("index.html", "utf8");
const dashboard = fs.readFileSync("dashboard-ui.js", "utf8");
const sw = fs.readFileSync("sw-v11.js", "utf8");
const activeSw = fs.readFileSync("sw.js", "utf8");

test("new workflow and updated browser modules parse as JavaScript", () => {
  assert.doesNotThrow(() => new Function(app));
  assert.doesNotThrow(() => new Function(workflow));
  assert.doesNotThrow(() => new Function(journal));
});

test("Alat Tes Psikologi has five principal cards including standalone Menu 5 in the approved order", () => {
  const ids = [
    "psych-tools-id-card",
    "psych-tools-select-client-card",
    "psych-tools-questionnaire-card",
    "psych-tools-hiv-card",
    "psych-tools-personality-card"
  ];
  ids.forEach(id => assert.ok(workflow.includes('"' + id + '"')));
  const positions = ids.map(id => workflow.indexOf('"' + id + '"'));
  assert.ok(positions.every((position, index) => position >= 0 && (index === 0 || position > positions[index - 1])));
  assert.match(workflow, /getPsychToolsSessionCatalog/);
  assert.match(workflow, /MBTI berbasis dikotomi — 40 butir/);
  assert.match(workflow, /module:"personality-mbti40"/);
  assert.match(workflow, /createAndCopyQuestionnaireLink\(item\.module, true\)/);
  for (const module of ["personality-big5","personality-hexaco","personality-via","personality-attachment","personality-love-language","personality-disc"]) assert.ok(workflow.includes('module:"' + module + '"'));
  assert.match(workflow, /api\/personality-submission/);
  assert.match(workflow, /personality-mbti40/);
  assert.match(workflow, /item\.detail/);
  assert.match(workflow, /psych-tools-created-client-id/);
  assert.match(workflow, /legacyClientStatus\) idCard\.append\(legacyClientStatus\)/);
  assert.match(workflow, /Katalog memuat 25 sesi kuesioner; Sesi 1–24 dapat dibagikan melalui tautan khusus klien; Sesi 25 dikeluarkan dari pengisian klien\./);
  assert.match(workflow, /Buat & Salin Tautan/);
  assert.match(workflow, /createAndCopyQuestionnaireLink\(item\.key, true\)/);
  assert.match(app, /window\.createAndCopyQuestionnaireLink = createAndCopyQuestionnaireLink/);
  assert.doesNotMatch(workflow, /legacyPaused|Sesi 1–4: DIJEDA|Sesi 5–12: PERSIAPAN/);
});

test("new client IDs are generated on the authenticated server and durably stored without overwriting existing records", () => {
  const start = worker.indexOf("async function handleRegisterClient");
  const end = worker.indexOf("\nasync function handleCreateClientShare", start);
  assert.ok(start >= 0 && end > start);
  const handler = worker.slice(start, end);
  assert.match(handler, /authenticateCounselor\(request, env\)/);
  assert.match(handler, /crypto\.getRandomValues\(new Uint8Array\(12\)\)/);
  assert.doesNotMatch(handler, /ASESMEN_KV\.get\(key\)/);
  assert.match(handler, /createdByCounselor: true/);
  assert.match(handler, /callClientAccessLock\(clientId,env,\{/);
  assert.match(handler, /type:"client_record_registration_create"/);
  assert.doesNotMatch(handler, /ASESMEN_KV\.put\(key, JSON\.stringify\(record\)\)/);
  assert.match(handler, /auditRecorded/);
  assert.match(worker, /url\.pathname === "\/api\/client-register" && request\.method === "POST"/);
  assert.match(app, /fetch\("\/api\/client-register"/);
  assert.match(app, /retryStoragePropagation:true/);
  assert.match(app, /berhasil dibuat dan disimpan\. Data sedang disinkronkan/);
});

test("the counselor registry uses the strongly consistent index and scheduled legacy reconciliation", () => {
  assert.match(worker, /client_registry_register/);
  assert.match(worker, /client_registry_sync/);
  assert.match(worker, /client_registry_list/);
  assert.match(worker, /async function reconcileLegacyClientRegistry/);
  assert.match(worker, /prefix:"client:"/);
  assert.match(worker, /prefix:"journal30:"/);
  assert.match(worker, /prefix:"submission:"/);
  assert.match(worker, /client_registry_remove/);
  assert.ok(worker.includes('const clientId=validClientId(String(record.clientId||""))?String(record.clientId):keyClientId'));
  assert.match(worker, /recordStatus/);
  assert.match(worker, /journalStatus/);
  assert.match(worker, /recordStatus="unreadable"/);
  assert.ok(worker.includes('recordStatus=recordStatus==="unavailable"?"unavailable":"pending"'));
  assert.ok(worker.includes("const clientIds=new Set();"));
  assert.ok(worker.includes("clientIds.add(String(id))"));
  const listStart=worker.indexOf("async function handleListSubmittedClients");
  const listEnd=worker.indexOf("\nasync function deleteClientPhoneIndexes",listStart);
  assert.ok(listStart>=0&&listEnd>listStart);
  assert.doesNotMatch(worker.slice(listStart,listEnd),/ASESMEN_KV\.list\(/);
  assert.ok(app.includes('localStorage.getItem("asesmen_client_id")'));
  assert.ok(app.includes('localStorage.setItem("asesmen_client_id", value)'));
  assert.ok(app.includes("window.selectCounselorClient = selectCounselorClient"));
  assert.ok(workflow.includes('fetch("/api/clients"'));
  assert.ok(workflow.includes('Authorization:"Bearer " + s.counselorToken'));
  assert.match(workflowV3, /sedang disinkronkan/);
  assert.match(workflowV3, /perlu pemeriksaan data/);
  assert.match(workflowV3, /needsAttention/);
});
test("Jurnaling Klien workspace exposes the examiner review panel and follows active client selection", () => {
  assert.match(dashboard, /id:"client-journaling",label:"Jurnaling Klien"[\s\S]*?nodes:\[journalPanel\]/);
  assert.match(journal, /id="j30-client-select"/);
  assert.match(journal, /id="j30-link-create"/);
  assert.match(journal, /selectExaminerClient = async function \(clientId\)/);
  assert.match(journal, /clinical:client-selected/);
  assert.match(journal, /window\.ClientJournaling\.selectExaminerClient\(clientId\)/);
});

test("the Jurnaling Klien workspace requires a selected client before issuing a link bound to that exact ID", () => {
  assert.match(journal, /const clientId=id\(\)/);
  assert.match(journal, /Pilih klien aktif yang memiliki ID valid terlebih dahulu/);
  assert.match(journal, /el\("j30-link-create"\)\.onclick=async/);
  assert.match(journal, /searchParams\.set\("client",clientId\)/);
  assert.ok(journal.includes('api("/api/client-share"'));
  assert.match(journal, /navigator\.clipboard\.writeText\(value\)/);
  assert.match(journal, /document\.execCommand\("copy"\)/);
  assert.match(journal, /el\("j30-link-copy"\)\.onclick=/);
  assert.doesNotMatch(workflow, /psych-tools-share-journal|psych-tools-open-journal-review/);
});

test("client tools stay locked until the selected Client ID is verified by the server", () => {
  assert.match(workflow,/const clientState = getState\(\)/);
  assert.match(workflow,/id && isCounselorReady\(\) && clientState && clientState\.clientAccessReady === true/);
  assert.match(workflow,/ID Klien aktif telah dimuat dan diverifikasi dari server/);
});

test("questionnaire links are issued independently for all twenty-five implemented sessions", () => {
  assert.match(worker, /const QUESTIONNAIRE_SESSION_KEYS = Object\.freeze\(\[[^\]]*"sesi25"\]\)/);
  assert.match(worker, /const sessionKeys = QUESTIONNAIRE_SESSION_KEYS/);
  assert.doesNotMatch(worker, /record\.allowedSession = type/);
  assert.match(worker, /sessionKey:\s*type/);
  assert.match(worker, /A signed invitation carries its own immutable sessionKey/);
  assert.match(worker, /sessionKey:\s*type/);
  assert.match(worker, /questionnaireLink\.sessionKey !== sessionKey/);
  assert.match(worker, /Kode tautan khusus wajib disertakan/);
  assert.doesNotMatch(worker, /Pengiriman kuisioner klien sedang dinonaktifkan/);
  assert.doesNotMatch(worker, /Penerimaan jawaban kuesioner dinonaktifkan sementara/);
  assert.match(app, /SESSION_KEYS\.indexOf\(signedLink\.sessionKey\) !== -1/);
  assert.match(app, /Siap dibagikan/);
  assert.match(workflow, /Katalog memuat 25 sesi kuesioner; Sesi 1–24 dapat dibagikan melalui tautan khusus klien; Sesi 25 dikeluarkan dari pengisian klien\./);
  assert.match(workflow, /createAndCopyQuestionnaireLink\(item\.key, true\)/);
  assert.match(workflow, /\^sesi\(\?:\[1-9\]\|1\[0-9\]\|2\[0-5\]\)\$\/\.test\(item\.key\)/);
  assert.match(hivDashboard, /SESI AKTIF/);
  assert.match(hivDashboard, /querySelector\("#psych-tools-hiv-tools"\)/);
});
test("existing four-card roots re-emit the HIV module mount event after dashboard recovery", () => {
  const existingMount=workflow.slice(workflow.indexOf('if (existing && existing.isConnected)'),workflow.indexOf('addStyles();',workflow.indexOf('if (existing && existing.isConnected)')));
  assert.match(existingMount,/renderClientState\(existing\)/);
  assert.match(existingMount,/dispatchEvent\(new CustomEvent\("psych-tools:mounted"\)\)/);
  assert.match(hivDashboard,/addEventListener\("psych-tools:mounted"/);
});

test("PWA loads and precaches the new workflow while retaining journal offline availability", () => {
  assert.ok(index.includes("psych-tools-workflow-htp-v3.js"));
  assert.match(index, /client-journaling-v20261210\.js/);
  assert.ok(sw.includes("psych-tools-workflow-htp-v3.js"));
  assert.ok(activeSw.includes("psych-tools-workflow-htp-v3.js"));
  assert.match(sw, /personality.html/);
  assert.match(sw, /personality-client.js/);
  assert.match(sw, /personality-assessment.html/);
  assert.ok(sw.includes("/personality-assessments.js?v=menu6-assessments-v1"));
  assert.ok(sw.includes("/personality-assessment-client.js?v=menu6-assessments-v3"));
  assert.match(sw, /\/jurnal\.html/);
});

test("newly registered client IDs remain successful even if immediate session hydration is delayed", () => {
  const start = app.indexOf('fetch("/api/client-register"');
  const end = app.indexOf('if (el("btn-copy-client-link"))', start);
  assert.ok(start >= 0 && end > start);
  const handler = app.slice(start, end);
  assert.match(handler, /saveClientIdToStorage\(data\.client\.clientId\)/);
  assert.match(handler, /retryStoragePropagation:true/);
  assert.match(handler, /selectionError/);
  assert.match(handler, /berhasil dibuat dan disimpan/);
  assert.match(handler, /refreshPsychToolsClientList/);
});


test("client registry refreshes after counselor login and preserves actionable load errors", () => {
  assert.match(workflowV3, /counselor:dashboard-ready/);
  assert.match(workflowV3, /Login konselor diperlukan untuk memuat daftar klien/);
  assert.match(workflowV3, /delete status\.dataset\.manualStatus/);
  assert.match(workflowV3, /status\.dataset\.manualStatus = "true"/);
  const refreshStart = workflowV3.indexOf("async function refreshClients()");
  const refreshEnd = workflowV3.indexOf("window.refreshPsychToolsClientList", refreshStart);
  const refresh = workflowV3.slice(refreshStart, refreshEnd);
  assert.ok(refreshStart >= 0 && refreshEnd > refreshStart);
  assert.match(refresh, /daftar klien tersimpan dari server/);
  assert.match(refresh, /catch \(error\)/);
  assert.match(refresh, /manualStatus/);
});


test("client list refreshes requested during an in-flight load are serialized and not dropped", () => {
  const start = dashboard.indexOf("async function performLoadSubmittedClients()");
  const wrapperStart = dashboard.indexOf("async function loadSubmittedClients()", start);
  const wrapperEnd = dashboard.indexOf("async function showClientResult(client)", wrapperStart);
  assert.ok(start >= 0 && wrapperStart > start && wrapperEnd > wrapperStart);
  const loader = dashboard.slice(start, wrapperEnd);
  assert.match(loader, /if \(clientsLoadPromise\)/);
  assert.match(loader, /clientsReloadRequested = true/);
  assert.match(loader, /do \{/);
  assert.match(loader, /while \(clientsReloadRequested\)/);
  assert.match(loader, /await performLoadSubmittedClients\(\)/);
  assert.match(loader, /clientsLoadPromise = null/);
});


test("client listing uses the strong registry and reconciles legacy KV prefixes in bounded scheduled pages",()=>{
  const listStart=worker.indexOf("async function handleListSubmittedClients");
  const listEnd=worker.indexOf("\nasync function deleteClientPhoneIndexes",listStart);
  assert.ok(listStart>=0&&listEnd>listStart);
  const listHandler=worker.slice(listStart,listEnd);
  assert.doesNotMatch(listHandler,/ASESMEN_KV\.list\(/);
  assert.match(listHandler,/client_registry_list/);
  assert.match(listHandler,/registryComplete/);
  const reconcileStart=worker.indexOf("async function reconcileLegacyClientRegistry");
  const reconcileEnd=worker.indexOf("async function handleListSubmittedClients",reconcileStart);
  const reconcile=worker.slice(reconcileStart,reconcileEnd);
  for(const prefix of ["client:","journal30:","submission:"])assert.ok(reconcile.includes('prefix:"'+prefix+'"'));
  assert.match(reconcile,/CLIENT_REGISTRY_CURSOR_INVALID/);
  assert.match(worker,/reconcileLegacyClientRegistry\(env\)/);
});

test("journal-only legacy clients can be restored without replacing an existing client record",()=>{
  assert.match(worker,/client_record_journal_backfill/);
  assert.match(worker,/client_registry_source_check/);
  assert.match(worker,/client:record-created/);
  assert.match(worker,/client-registry-deleted:/);
  const opStart=worker.indexOf('if (body.type === "client_record_journal_backfill")');
  const opEnd=worker.indexOf('if (body.type === "client_record_submission_backfill")',opStart);
  assert.ok(opStart>=0&&opEnd>opStart);
  const op=worker.slice(opStart,opEnd);
  assert.match(op,/existing!==null&&existing!==undefined/);
  assert.match(op,/journal30:/);
  assert.match(op,/kv\.put\(key,JSON\.stringify\(record\)\)/);
  assert.doesNotMatch(op,/kv\.delete/);
  assert.match(worker,/allowIncomplete:true,\s*createIfMissing:legacyRecordCreationAllowed/);
  assert.match(worker,/legacyRecordCreationAllowed=true/);
  assert.match(worker,/legacySubmissionMigrationKey="system:migration:legacy-submissions-v1:"\+clientId/);
});
