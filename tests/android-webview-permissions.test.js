const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const java = fs.readFileSync("android/app/src/main/java/id/my/asesmenklinis/MainActivity.java", "utf8");
const manifest = fs.readFileSync("android/app/src/main/AndroidManifest.xml", "utf8");

test("Android WebView grants camera and microphone only to Jitsi after Android runtime consent", () => {
  assert.ok(manifest.includes("android.permission.CAMERA"));
  assert.ok(manifest.includes("android.permission.RECORD_AUDIO"));
  assert.ok(java.includes("private boolean isAllowedMediaOrigin(Uri origin)"));
  assert.ok(java.includes('"meet.jit.si"'));
  assert.ok(java.includes("request.grant(approved.toArray(new String[0]))"));
  assert.ok(java.includes("requestPermissions(permissions.toArray(new String[0]), MEDIA_PERMISSION_REQUEST)"));
  assert.ok(java.includes("pending.deny()"));
  assert.ok(java.includes("checkSelfPermission(android.Manifest.permission.CAMERA)"));
  assert.ok(java.includes("checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)"));
});

test("Android WebView retains safe browsing and trusted-origin navigation", () => {
  assert.match(java, /setSafeBrowsingEnabled\(true\)/);
  assert.match(java, /MIXED_CONTENT_NEVER_ALLOW/);
  assert.ok(java.includes("APP_HOST.equals(host)"));
  assert.match(java, /onReceivedSslError/);
});

const worker = fs.readFileSync("worker.js", "utf8");

test("all Worker responses deny camera and microphone access", () => {
  assert.match(worker, /headers\.set\("Permissions-Policy", "geolocation=\(\)"\)/);
  assert.match(worker, /"Permissions-Policy": "geolocation=\(\)"/);
  assert.doesNotMatch(worker, /Permissions-Policy[^\n]*(?:camera|microphone)/i);
});

const nativeActivity = fs.readFileSync("android/app/src/main/java/id/my/asesmenklinis/NativeClientWorkspaceActivity.java", "utf8");
const nativeStore = fs.readFileSync("android/app/src/main/java/id/my/asesmenklinis/NativeClientSessionStore.java", "utf8");
const nativeApi = fs.readFileSync("android/app/src/main/java/id/my/asesmenklinis/NativeClientApi.java", "utf8");
const reminder = fs.readFileSync("android/app/src/main/java/id/my/asesmenklinis/NativeReminderReceiver.java", "utf8");

test("Android invitation links enter the native client workspace and old counselor web entry remains available", () => {
  assert.match(java, /launchNativeClientIfNeeded\(getIntent\(\)\)/);
  assert.match(java, /new Intent\(this, NativeClientWorkspaceActivity\.class\)/);
  assert.match(java, /putExtra\("clientId", clientId\)/);
  assert.match(java, /putExtra\("shareToken", token\)/);
  assert.match(manifest, /android:name="\.NativeClientWorkspaceActivity"/);
  assert.match(manifest, /android:name="\.MainActivity"/);
  assert.ok(java.includes("APP_URL = \"https://kedaicerita.my.id/\""));
});

test("Android client session encrypts invitation credentials with Android Keystore AES-GCM", () => {
  assert.match(nativeStore, /AndroidKeyStore/);
  assert.match(nativeStore, /AES\/GCM\/NoPadding/);
  assert.match(nativeStore, /SharedPreferences/);
  assert.match(nativeStore, /ENCRYPTED_SESSION/);
  assert.match(nativeStore, /setRandomizedEncryptionRequired\(true\)/);
  assert.doesNotMatch(nativeStore, /putString\("shareToken"/);
});

test("native Android client workspace implements profile, journal, history and secure messages", () => {
  assert.match(nativeActivity, /Lengkapi profil pribadi/);
  assert.match(nativeActivity, /Tanggal lahir/);
  assert.match(nativeActivity, /Jenis kelamin/);
  assert.match(nativeActivity, /Alamat/);
  assert.match(nativeActivity, /Jurnal harianku/);
  assert.match(nativeActivity, /Riwayat jurnal/);
  assert.match(nativeActivity, /Pesan aman/);
  assert.match(nativeActivity, /PRIVACY_VERSION = "journal30-privacy-2026-12-v1"/);
  assert.match(nativeActivity, /\/api\/client-profile/);
  assert.match(nativeActivity, /\/api\/journal\/30days/);
  assert.match(nativeActivity, /\/api\/client-messages/);
  assert.match(nativeActivity, /setClientScreenProtection|FLAG_SECURE/);
});

test("native reminder is opt-in, Jakarta-timezone-aware, and permission-gated", () => {
  assert.match(manifest, /android\.permission\.POST_NOTIFICATIONS/);
  assert.match(manifest, /android\.permission\.RECEIVE_BOOT_COMPLETED/);
  assert.match(manifest, /NativeReminderReceiver/);
  assert.ok(reminder.includes('TimeZone.getTimeZone("Asia/Jakarta")'));
  assert.ok(reminder.includes("setAndAllowWhileIdle"));
  assert.ok(reminder.includes("last_journal_date"));
  assert.ok(reminder.includes("markJournalSaved"));
  assert.ok(reminder.includes("notifications.cancel(NOTIFICATION_ID)"));
  assert.ok(reminder.includes("hour >= 21"));
  assert.ok(!reminder.includes("hour < 23"));
  assert.ok(reminder.includes("dateInJakarta"));
  assert.ok(reminder.includes("hourInJakarta"));
  assert.ok(reminder.includes("previousDate(today)"));
  assert.ok(reminder.includes("scheduleNext(context)"));
  assert.ok(nativeActivity.includes("NativeReminderReceiver.hasNotificationPermission(this)"));
  assert.ok(nativeActivity.includes("Settings.ACTION_APP_NOTIFICATION_SETTINGS"));
  assert.ok(nativeActivity.includes("new Date().toInstant().toString()"));
  assert.ok(nativeActivity.includes("Baca panduan, privasi & batas layanan"));
  assert.ok(nativeActivity.includes("Persetujuan Opsional Ringkasan Jurnal"));
  assert.ok(nativeActivity.includes("Ruang jeda & aman"));
  assert.ok(nativeActivity.includes("jeda_90_detik"));
});
