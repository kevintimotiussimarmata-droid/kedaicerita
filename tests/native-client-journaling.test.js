const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const read = (path) => fs.readFileSync(path, "utf8");
const mainActivity = read("android/app/src/main/java/id/my/asesmenklinis/MainActivity.java");
const workspace = read("android/app/src/main/java/id/my/asesmenklinis/NativeClientWorkspaceActivity.java");
const api = read("android/app/src/main/java/id/my/asesmenklinis/NativeClientApi.java");
const session = read("android/app/src/main/java/id/my/asesmenklinis/NativeClientSessionStore.java");
const reminder = read("android/app/src/main/java/id/my/asesmenklinis/NativeReminderReceiver.java");
const manifest = read("android/app/src/main/AndroidManifest.xml");
const worker = read("worker.js");

test("native invitation routing accepts only the official HTTPS journal URL and passes the invite to the client workspace", () => {
  assert.match(mainActivity, /"https"\.equalsIgnoreCase\(uri\.getScheme\(\)\)/);
  assert.ok(mainActivity.includes("APP_HOST.equals(host)"));
  assert.match(mainActivity, /path\.startsWith\("\/jurnal\/"\)/);
  assert.match(mainActivity, /token\.matches\("\[A-Za-z0-9_-\]\{40,80\}"\)/);
  assert.match(mainActivity, /NativeClientWorkspaceActivity\.class/);
  assert.match(mainActivity, /putExtra\("clientId", clientId\)/);
  assert.match(mainActivity, /putExtra\("shareToken", token\)/);
});

test("native invite and device credentials are encrypted with Android Keystore AES-GCM", () => {
  assert.match(session, /AndroidKeyStore/);
  assert.match(session, /AES\/GCM\/NoPadding/);
  assert.match(session, /KeyGenParameterSpec/);
  assert.match(session, /ENCRYPTED_SESSION/);
  assert.match(session, /Base64\.encodeToString\(packed, Base64\.NO_WRAP\)/);
  assert.doesNotMatch(session, /putString\("shareToken"/);
  assert.match(manifest, /android:allowBackup="false"/);
  assert.match(manifest, /android:fullBackupContent="false"/);
});

test("native API sends client credentials only to the fixed HTTPS origin without redirects or caching", () => {
  assert.ok(api.includes("https://kedaicerita.my.id"));
  assert.ok(mainActivity.includes("APP_HOST = \"kedaicerita.my.id\""));
  assert.ok(manifest.includes("android:host=\"kedaicerita.my.id\""));
  assert.ok(!(mainActivity + api + manifest + workspace).includes("asesmenklinis.my.id"));
  assert.match(api, /setInstanceFollowRedirects\(false\)/);
  assert.match(api, /setUseCaches\(false\)/);
  assert.match(api, /X-Client-Share-Token/);
  assert.match(api, /X-Client-Device-ID/);
  assert.match(api, /startsWith\("\/api\/"\)/);
});

test("native onboarding reads and saves the complete client profile behind the claimed device", () => {
  assert.match(workspace, /\/api\/client-access\/claim/);
  assert.match(workspace, /\/api\/client-profile\?clientId=/);
  assert.match(workspace, /\/api\/client-profile/);
  assert.match(workspace, /Tanggal lahir/);
  assert.match(workspace, /Jenis kelamin/);
  assert.match(workspace, /Alamat/);
  assert.match(worker, /async function handleClientSelfProfile/);
  assert.match(worker, /authorizeClientRequest\(request,clientId,env,true\)/);
  assert.match(worker, /type:"client_portal_profile_update"/);
  assert.match(worker, /deviceHash:await sha256Hex\(device\)/);
});

test("native journal saves require privacy evidence and a server-confirmed matching entry", () => {
  assert.match(workspace, /journal30-privacy-2026-12-v1/);
  assert.match(workspace, /privacyConsent/);
  assert.match(workspace, /\/api\/journal\/30days\?clientId=/);
  assert.match(workspace, /saved\.optString\("client_id"\)/);
  assert.match(workspace, /saved\.optInt\("day_number"\)/);
  assert.match(workspace, /saved\.optJSONObject\("entry"\)/);
  assert.match(workspace, /markJournalSaved\(this\)/);
});

test("native safe-step sends a partial draft to the existing client safety signal endpoint", () => {
  assert.match(workspace, /private void showSafeActions/);
  assert.match(workspace, /jeda_90_detik/);
  assert.match(workspace, /minta_dukungan/);
  assert.match(workspace, /keluar_simpan_aman/);
  assert.match(workspace, /\/api\/journal\/30days\/signal\?clientId=/);
  assert.match(workspace, /partialDraft/);
  assert.match(workspace, /signalId/);
  assert.match(workspace, /"keluar_simpan_aman"\.equals\(action\)/);
  assert.match(workspace, /Catatan parsial tersimpan dan sinyal aman terkirim/);
  assert.match(workspace, /finish\(\)/);
  assert.match(workspace, /tanda kewalahan\.\\n\\n/);
});

test("native secure messages use the client-messages Worker endpoint", () => {
  assert.match(workspace, /\/api\/client-messages\?clientId=/);
  assert.match(worker, /async function handleClientMessages/);
  assert.match(worker, /client_message_mutate/);
  assert.match(worker, /rate_limited/);
});

test("native reminders request Android permission, schedule at 21:00 Jakarta time and stop after a saved journal", () => {
  assert.match(manifest, /android\.permission\.POST_NOTIFICATIONS/);
  assert.match(manifest, /android\.permission\.RECEIVE_BOOT_COMPLETED/);
  assert.match(manifest, /\.NativeReminderReceiver/);
  assert.match(workspace, /POST_NOTIFICATIONS/);
  assert.match(workspace, /addReminderControl\(root, day\)/);
  assert.match(reminder, /TimeZone\.getTimeZone\("Asia\/Jakarta"\)/);
  assert.match(reminder, /Calendar\.HOUR_OF_DAY, 21/);
  assert.match(reminder, /last_journal_date/);
  assert.match(reminder, /markJournalSaved/);
});

test("native dashboard contains only client work tools while reminder settings stay inside the journal flow", () => {
  const start = workspace.indexOf("private void showDashboard()");
  const end = workspace.indexOf("private boolean hasNotificationPermission()", start);
  assert.ok(start >= 0 && end > start);
  const dashboard = workspace.slice(start, end);
  assert.match(dashboard, /Jurnal harian/);
  assert.match(dashboard, /Riwayat jurnal/);
  assert.match(dashboard, /Pesan aman/);
  assert.doesNotMatch(dashboard, /Pengingat harian|Perbarui data profil|Panduan|Pengaturan|Admin/);
});

test("journal identity normalization removes Unicode format characters and collapses whitespace", () => {
  assert.ok(worker.includes('replace(/[\\u200B-\\u200D\\u2060\\uFEFF]/g,"")'));
  assert.ok(worker.includes('replace(/\\p{Cf}/gu,"")'));
  assert.ok(worker.includes('replace(/\\s+/gu," ")'));
  assert.ok(!worker.includes('replace(/[\\\\u200B'));
});
test("Android release and Cloudflare version metadata remain synchronized", () => {
  const gradle = read("android/app/build.gradle");
  assert.match(gradle, /versionCode 29/);
  assert.match(gradle, /versionName '1\.47\.0'/);
  assert.equal((read("wrangler.toml").match(/ANDROID_VERSION_CODE = "28"/g) || []).length, 2);
});

test("Android reminder schedules once daily at 21:00 Jakarta instead of hourly repeats", () => {
  const start = reminder.indexOf("private static void scheduleNext(Context context)");
  const end = reminder.indexOf("private static void cancelAlarm", start);
  assert.ok(start >= 0 && end > start);
  const scheduler = reminder.slice(start, end);
  assert.match(scheduler, /TimeZone\.getTimeZone\("Asia\/Jakarta"\)/);
  assert.match(scheduler, /Calendar\.HOUR_OF_DAY, 21/);
  assert.match(scheduler, /hour >= 21/);
  assert.doesNotMatch(scheduler, /hour \+ 1/);
});
