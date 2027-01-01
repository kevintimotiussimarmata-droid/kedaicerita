package id.my.asesmenklinis;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.app.DatePickerDialog;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.os.Build;
import android.os.CountDownTimer;
import android.provider.Settings;
import android.os.Bundle;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.SeekBar;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Date;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Native client workspace: profile onboarding, daily journal, history, secure messages and reminders. */
public class NativeClientWorkspaceActivity extends Activity {
    private static final int NOTIFICATION_PERMISSION_REQUEST = 4110;
    private static final int COLOR_INK = Color.rgb(35, 39, 67);
    private static final int COLOR_MUTED = Color.rgb(105, 111, 135);
    private static final int COLOR_PURPLE = Color.rgb(91, 63, 160);
    private static final int COLOR_BG = Color.rgb(246, 246, 252);
    private static final String PRIVACY_VERSION = "journal30-privacy-2026-12-v1";

    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private String clientId = "";
    private String shareToken = "";
    private String deviceId = "";
    private String fullName = "";
    private JSONObject profile = new JSONObject();
    private JSONObject journalStore = new JSONObject();
    private JSONObject journalEntries = new JSONObject();
    private int selectedDay = 1;
    private boolean profileNameLocked = false;
    private boolean requestReminderAfterPermission = false;
    private boolean messageSending = false;
    private int reminderReturnDay = -1;
    private LinearLayout screen;
    private TextView pageStatus;
    private JSONObject latestMessageResponse;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        Intent launch = getIntent();
        String inviteClient = launch == null ? "" : launch.getStringExtra("clientId");
        String inviteToken = launch == null ? "" : launch.getStringExtra("shareToken");
        if (inviteClient != null && inviteClient.matches("[A-Za-z0-9_-]{1,100}") &&
            inviteToken != null && inviteToken.matches("[A-Za-z0-9_-]{40,80}")) {
            clientId = inviteClient;
            shareToken = inviteToken;
            JSONObject previousSession = NativeClientSessionStore.load(this);
            String previousClient = previousSession == null ? "" : previousSession.optString("clientId", "");
            String previousDevice = previousSession == null ? "" : previousSession.optString("deviceId", "");
            deviceId = inviteClient.equals(previousClient) && previousDevice.matches("[A-Fa-f0-9]{64}")
                ? previousDevice : NativeClientSessionStore.newDeviceId();
            try {
                // Persist the device claim material before the first network call so
                // a process restart can resume the same one-device invitation.
                NativeClientSessionStore.save(this, clientId, shareToken, deviceId, fullName);
            } catch (Exception error) {
                showUnavailable("Sesi aman belum dapat dibuat pada perangkat ini. " + error.getMessage());
                return;
            }
        } else {
            JSONObject saved = NativeClientSessionStore.load(this);
            if (saved != null) {
                clientId = saved.optString("clientId", "");
                shareToken = saved.optString("shareToken", "");
                deviceId = saved.optString("deviceId", "");
                fullName = saved.optString("fullName", "");
            }
        }
        if (!clientId.matches("[A-Za-z0-9_-]{1,100}") ||
            !shareToken.matches("[A-Za-z0-9_-]{40,80}") ||
            !deviceId.matches("[A-Fa-f0-9]{64}")) {
            showUnavailable("Tautan pribadi belum tersedia. Buka kembali tautan undangan dari konselor.");
            return;
        }
        loadingScreen("Memverifikasi tautan dan perangkat…");
        verifyAndLoadProfile();
    }

    private JSONObject api(String path, String method, JSONObject body) throws Exception {
        return NativeClientApi.request(path, method, shareToken, deviceId, body);
    }

    private void verifyAndLoadProfile() {
        io.execute(() -> {
            try {
                JSONObject claim = new JSONObject();
                claim.put("clientId", clientId);
                claim.put("deviceId", deviceId);
                api("/api/client-access/claim", "POST", claim);
                JSONObject response = api("/api/client-profile?clientId=" +
                    URLEncoder.encode(clientId, "UTF-8"), "GET", null);
                JSONObject loaded = response.optJSONObject("profile");
                if (loaded == null) loaded = new JSONObject();
                profile = loaded;
                profileNameLocked = response.optBoolean("nameLocked", false);
                fullName = loaded.optString("fullName", fullName);
                NativeClientSessionStore.save(this, clientId, shareToken, deviceId, fullName);
                runOnUiThread(() -> {
                    boolean complete = fullName.trim().length() >= 3 &&
                        !profile.optString("birthDate", "").trim().isEmpty() &&
                        !profile.optString("gender", "").trim().isEmpty() &&
                        !profile.optString("address", "").trim().isEmpty();
                    if (complete) {
                        showDashboard();
                        promptReminderAfterOnboarding();
                    } else {
                        showProfileForm();
                    }
                });
            } catch (Exception error) {
                runOnUiThread(() -> showUnavailable(error.getMessage()));
            }
        });
    }

    private void showUnavailable(String message) {
        LinearLayout root = baseScreen("Tidak dapat membuka ruang pribadi",
            message == null ? "Periksa koneksi dan buka kembali tautan pribadi dari konselor." : message);
        addButton(root, "Coba lagi", () -> verifyAndLoadProfile());
        addButton(root, "Buka jurnal melalui halaman web", () -> {
            Intent intent = new Intent(this, MainActivity.class);
            intent.putExtra("nativeClientWeb", true);
            intent.setData(android.net.Uri.parse("https://kedaicerita.my.id/jurnal/?client=" +
                clientId + "#access=" + shareToken));
            startActivity(intent);
            finish();
        });
    }

    private void loadingScreen(String message) {
        LinearLayout root = baseScreen("KedaiCerita", message);
        TextView status = text(message, 14, COLOR_MUTED);
        root.addView(status);
    }

    private LinearLayout baseScreen(String title, String subtitle) {
        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        LinearLayout container = new LinearLayout(this);
        container.setOrientation(LinearLayout.VERTICAL);
        container.setPadding(dp(20), dp(24), dp(20), dp(34));
        container.setBackgroundColor(COLOR_BG);
        scroll.addView(container);
        setContentView(scroll);
        TextView brand = text("KedaiCerita", 13, COLOR_PURPLE);
        brand.setTypeface(null, android.graphics.Typeface.BOLD);
        container.addView(brand);
        TextView heading = text(title, 25, COLOR_INK);
        heading.setTypeface(null, android.graphics.Typeface.BOLD);
        LinearLayout.LayoutParams headingParams = params(-1, -2);
        headingParams.topMargin = dp(12);
        container.addView(heading, headingParams);
        if (subtitle != null && !subtitle.isEmpty()) {
            TextView sub = text(subtitle, 13, COLOR_MUTED);
            LinearLayout.LayoutParams subParams = params(-1, -2);
            subParams.topMargin = dp(6);
            subParams.bottomMargin = dp(18);
            container.addView(sub, subParams);
        }
        screen = container;
        pageStatus = null;
        return container;
    }

    private void showProfileForm() {
        LinearLayout root = baseScreen("Lengkapi profil pribadi",
            "Data ini digunakan untuk memastikan jurnal tersimpan pada identitas klien yang benar. Tautan undangan tetap terhubung ke ID klien yang sama.");
        EditText name = input("Nama lengkap", fullName, false);
        EditText birthDate = input("Tanggal lahir", profile.optString("birthDate", ""), true);
        birthDate.setFocusable(false);
        birthDate.setOnClickListener(v -> showDatePicker(birthDate));
        Spinner gender = new Spinner(this);
        String[] genders = new String[]{"Pilih jenis kelamin", "Laki-laki", "Perempuan", "Lainnya", "Memilih tidak menjawab"};
        gender.setAdapter(new ArrayAdapter<String>(this, android.R.layout.simple_spinner_dropdown_item, genders));
        String oldGender = profile.optString("gender", "");
        for (int i = 1; i < genders.length; i++) if (genders[i].equals(oldGender)) gender.setSelection(i);
        EditText address = input("Alamat", profile.optString("address", ""), true);
        address.setMinLines(3);
        address.setGravity(Gravity.TOP | Gravity.START);
        addField(root, "Nama lengkap", name);
        if (profileNameLocked) {
            name.setEnabled(false);
            name.setAlpha(0.72f);
            addText(root, "Nama terkunci mengikuti identitas yang telah terdaftar. Hubungi konselor bila ada kesalahan penulisan.", 11, COLOR_MUTED);
        }
        addField(root, "Tanggal lahir", birthDate);
        addField(root, "Jenis kelamin", gender);
        addField(root, "Alamat", address);
        addText(root, "ID Klien: " + clientId, 11, COLOR_MUTED);
        pageStatus = addText(root, "", 12, COLOR_MUTED);
        addButton(root, "Simpan profil dan lanjutkan", () -> {
            String chosenName = name.getText().toString().trim().replaceAll("\\s+", " ");
            String chosenDate = birthDate.getText().toString().trim();
            String chosenGender = gender.getSelectedItemPosition() > 0 ? String.valueOf(gender.getSelectedItem()) : "";
            String chosenAddress = address.getText().toString().trim();
            if (chosenName.length() < 3 || chosenDate.isEmpty() || chosenGender.isEmpty() || chosenAddress.isEmpty()) {
                Toast.makeText(this, "Lengkapi nama, tanggal lahir, jenis kelamin, dan alamat.", Toast.LENGTH_LONG).show();
                return;
            }
            saveProfile(chosenName, chosenDate, chosenGender, chosenAddress);
        });
        addButton(root, "Keluar", () -> finish());
    }

    private void showDatePicker(EditText target) {
        Calendar today = Calendar.getInstance();
        Calendar initial = Calendar.getInstance();
        String saved = target.getText().toString().trim();
        try {
            if (!saved.isEmpty()) {
                SimpleDateFormat format = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
                format.setLenient(false);
                Date date = format.parse(saved);
                if (date != null) initial.setTime(date);
            }
        } catch (Exception ignored) { }
        DatePickerDialog dialog = new DatePickerDialog(this, (view, year, month, day) ->
            target.setText(String.format(Locale.US, "%04d-%02d-%02d", year, month + 1, day)),
            initial.get(Calendar.YEAR), initial.get(Calendar.MONTH), initial.get(Calendar.DAY_OF_MONTH));
        dialog.getDatePicker().setMaxDate(today.getTimeInMillis());
        dialog.show();
    }

    private void saveProfile(String name, String birthDate, String gender, String address) {
        setStatus("Menyimpan profil ke ruang pribadi…");
        io.execute(() -> {
            try {
                JSONObject body = new JSONObject();
                body.put("clientId", clientId);
                body.put("fullName", name);
                body.put("birthDate", birthDate);
                body.put("gender", gender);
                body.put("address", address);
                JSONObject result = api("/api/client-profile", "POST", body);
                profile = result.optJSONObject("profile") == null ? body : result.optJSONObject("profile");
                fullName = profile.optString("fullName", name);
                profileNameLocked = true;
                NativeClientSessionStore.save(this, clientId, shareToken, deviceId, fullName);
                runOnUiThread(() -> {
                    showDashboard();
                    promptReminderAfterOnboarding();
                });
            } catch (Exception error) {
                runOnUiThread(() -> setStatus(error.getMessage() == null ? "Profil belum berhasil disimpan." : error.getMessage()));
            }
        });
    }

    private void promptReminderAfterOnboarding() {
        if (NativeReminderReceiver.hasPrompted(this)) return;
        NativeReminderReceiver.markPrompted(this);
        new AlertDialog.Builder(this)
            .setTitle("Pengingat jurnal harian")
            .setMessage("KedaiCerita dapat mengingatkan Anda setiap hari pukul 21.00 waktu setempat. Pengingat hanya aktif pada perangkat ini dan dapat dimatikan kapan saja.")
            .setPositiveButton("Aktifkan", (dialog, which) -> enableReminder(-1))
            .setNegativeButton("Nanti", (dialog, which) -> { })
            .show();
    }

    private void showDashboard() {
        LinearLayout root = baseScreen("Ruang pribadi",
            "Halo, " + (fullName.isEmpty() ? "Klien" : fullName) + ". Pilih aktivitas yang ingin dilakukan.");
        addCard(root, "Jurnal harian", "Catat suasana hati, tidur, pengalaman, dan refleksi hari ini.", "Buka jurnal", () -> showJournal(1));
        addCard(root, "Riwayat jurnal", "Tinjau catatan yang pernah Anda simpan selama program.", "Lihat riwayat", this::showHistory);
        addCard(root, "Pesan aman", "Kirim pesan dan baca balasan konselor melalui ruang pribadi.", "Buka pesan", this::showMessages);

    }

    private boolean hasNotificationPermission() {
        return NativeReminderReceiver.hasNotificationPermission(this);
    }

    private void openNotificationSettings() {
        try {
            Intent intent = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
            intent.putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName());
            startActivity(intent);
        } catch (Exception ignored) {
            Toast.makeText(this, "Buka Pengaturan Android > Aplikasi > KedaiCerita > Notifikasi.", Toast.LENGTH_LONG).show();
        }
    }

    private void enableReminder(int returnJournalDay) {
        if (Build.VERSION.SDK_INT >= 33 &&
            checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestReminderAfterPermission = true;
            reminderReturnDay = returnJournalDay;
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, NOTIFICATION_PERMISSION_REQUEST);
            return;
        }
        if (!hasNotificationPermission()) {
            new AlertDialog.Builder(this)
                .setTitle("Notifikasi belum diizinkan")
                .setMessage("Aktifkan notifikasi KedaiCerita melalui Pengaturan Android agar pengingat jurnal dapat berjalan.")
                .setPositiveButton("Buka Pengaturan", (dialog, which) -> openNotificationSettings())
                .setNegativeButton("Nanti", null)
                .show();
            return;
        }
        NativeReminderReceiver.schedule(this, true);
        Toast.makeText(this, "Pengingat harian aktif pukul 21.00 WIB.", Toast.LENGTH_LONG).show();
        if (returnJournalDay > 0) showJournal(returnJournalDay);
        else showDashboard();
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == NOTIFICATION_PERMISSION_REQUEST) {
            boolean granted = grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            if (requestReminderAfterPermission && granted && hasNotificationPermission()) {
                NativeReminderReceiver.schedule(this, true);
                Toast.makeText(this, "Pengingat harian aktif pukul 21.00 waktu setempat.", Toast.LENGTH_LONG).show();
            } else {
                NativeReminderReceiver.schedule(this, false);
                Toast.makeText(this, "Izin notifikasi belum diberikan. Pengingat tetap nonaktif.", Toast.LENGTH_LONG).show();
            }
            requestReminderAfterPermission = false;
            int returnDay = reminderReturnDay;
            reminderReturnDay = -1;
            if (returnDay > 0) showJournal(returnDay);
            else showDashboard();
        }
    }

    private void addReminderControl(LinearLayout root, int returnDay) {
        boolean stored = NativeReminderReceiver.isEnabled(this);
        boolean allowed = hasNotificationPermission();
        boolean active = stored && allowed;
        String detail = active
            ? "Aktif · pengingat harian pukul 21.00 WIB pada perangkat ini."
            : stored ? "Belum berjalan · izin notifikasi Android perlu diberikan kembali."
            : "Nonaktif · Anda dapat mengaktifkannya kapan saja.";
        addCard(root, "Pengingat harian", detail, active ? "Nonaktifkan" : "Aktifkan", () -> {
            if (active) {
                NativeReminderReceiver.schedule(this, false);
                showJournal(returnDay);
            } else {
                enableReminder(returnDay);
            }
        });
    }

    private void showJournal(int day) {
        loadingScreen("Memuat jurnal pribadi…");
        io.execute(() -> {
            try {
                JSONObject result = api("/api/journal/30days?clientId=" + clientId, "GET", null);
                journalStore = result;
                journalEntries = result.optJSONObject("entries") == null ? new JSONObject() : result.optJSONObject("entries");
                int targetDay = day >= 1 && day <= 30 ? day : 1;
                runOnUiThread(() -> renderJournalEditor(targetDay));
            } catch (Exception error) {
                runOnUiThread(() -> showErrorPage("Jurnal belum dapat dimuat", error.getMessage(), this::showDashboard));
            }
        });
    }

    private void renderJournalEditor(int day) {
        selectedDay = day;
        LinearLayout root = baseScreen("Jurnal harianku", "Isi sesuai kenyamanan. Anda dapat menyimpan catatan secara bertahap dan kembali mengubah hari yang dipilih.");
        addButton(root, "← Kembali ke ruang pribadi", this::showDashboard);
        Spinner days = new Spinner(this);
        List<String> labels = new ArrayList<>();
        for (int i = 1; i <= 30; i++) labels.add("Hari " + i + (journalEntries.has(String.valueOf(i)) ? " · Tersimpan" : ""));
        days.setAdapter(new ArrayAdapter<String>(this, android.R.layout.simple_spinner_dropdown_item, labels));
        days.setSelection(Math.max(0, day - 1));
        addField(root, "Pilih hari", days);
        days.setOnItemSelectedListener(new android.widget.AdapterView.OnItemSelectedListener() {
            @Override public void onItemSelected(android.widget.AdapterView<?> parent, View view, int position, long id) {
                int chosen = position + 1;
                if (chosen != selectedDay) showJournal(chosen);
            }
            @Override public void onNothingSelected(android.widget.AdapterView<?> parent) { }
        });

        JSONObject oldEntry = journalEntries.optJSONObject(String.valueOf(day));
        JSONObject oldMetrics = oldEntry == null ? new JSONObject() : oldEntry.optJSONObject("observation_metrics");
        if (oldMetrics == null) oldMetrics = new JSONObject();
        JSONObject oldReflection = oldEntry == null ? new JSONObject() : oldEntry.optJSONObject("counseling_reflection");
        if (oldReflection == null) oldReflection = new JSONObject();

        SeekBar mood = scoreBar(root, "Suasana hati", oldMetrics.optInt("distress_or_mood_scale", 5));
        SeekBar sleep = scoreBar(root, "Kualitas tidur", oldMetrics.optInt("sleep_quality_scale", 5));
        final int savedEmotionRegulationEaseScale = oldMetrics.optInt("emotion_regulation_ease_scale", 5);
        JSONObject oldEmotions = oldMetrics.optJSONObject("emotion_intensity_scores");
        if (oldEmotions == null) oldEmotions = new JSONObject();
        String[] emotionKeys = new String[]{"happiness","sadness","anger","fear","disgust","anxiety"};
        String[] emotionLabels = new String[]{"Bahagia / senang","Sedih","Marah","Takut","Jijik","Cemas"};
        List<SeekBar> emotionBars = new ArrayList<>();
        for (int i = 0; i < emotionKeys.length; i++) {
            emotionBars.add(scoreBar(root, emotionLabels[i], oldEmotions.optInt(emotionKeys[i], 5)));
        }
        EditText event = input("Peristiwa atau pemicu utama", oldMetrics.optString("main_event_or_trigger", ""), true);
        event.setMinLines(3);
        event.setGravity(Gravity.TOP | Gravity.START);
        EditText reflection = input("Refleksi diri", oldReflection.optString("reflection_text", ""), true);
        reflection.setMinLines(4);
        reflection.setGravity(Gravity.TOP | Gravity.START);
        EditText strategy = input("Strategi atau latihan yang membantu", oldReflection.optString("helpful_strategy_or_exercise", ""), true);
        strategy.setMinLines(3);
        strategy.setGravity(Gravity.TOP | Gravity.START);
        CheckBox overwhelm = new CheckBox(this);
        overwhelm.setText("Hari ini saya merasa kewalahan dan ingin memberi tanda kepada konselor.");
        overwhelm.setTextColor(COLOR_INK);
        overwhelm.setChecked(oldMetrics.optBoolean("overwhelm_flag", false));
        root.addView(overwhelm);

        JSONObject consent = journalStore.optJSONObject("privacy_consent");
        boolean consentSaved = consent != null && consent.optBoolean("accepted", false) &&
            PRIVACY_VERSION.equals(consent.optString("version", ""));
        addButton(root, "Baca panduan, privasi & batas layanan", this::showPrivacyPolicy);
        CheckBox privacyConsent = new CheckBox(this);
        privacyConsent.setText("Saya telah membaca, memahami, dan menyetujui Panduan, Privasi & Batas Layanan.");
        privacyConsent.setTextColor(COLOR_INK);
        privacyConsent.setChecked(consentSaved);
        privacyConsent.setEnabled(!consentSaved);
        if (!consentSaved) {
            addText(root, "Catatan privat konselor tidak ditampilkan kepada Anda. Aplikasi bukan layanan darurat 24 jam.", 12, COLOR_MUTED);
            root.addView(privacyConsent);
        } else {
            addText(root, "Persetujuan privasi telah tersimpan.", 12, COLOR_MUTED);
        }
        addReminderControl(root, day);

        addAiSummaryConsentControl(root, consentSaved, privacyConsent);
        
        TextView counselorReply = text("", 13, COLOR_PURPLE);
        JSONObject feedback = oldEntry == null ? null : oldEntry.optJSONObject("practitioner_feedback");
        if (feedback != null && !feedback.optString("client_reply_note", "").trim().isEmpty()) {
            counselorReply.setText("Balasan konselor:\n" + feedback.optString("client_reply_note"));
            LinearLayout.LayoutParams replyParams = params(-1, -2);
            replyParams.topMargin = dp(10);
            root.addView(counselorReply, replyParams);
        }

        TextView status = addText(root, "", 12, COLOR_MUTED);
        addButton(root, "Ruang jeda & aman", () -> showSafeActions(day, mood, sleep, emotionBars, emotionKeys, event, reflection, strategy, consentSaved, consent, privacyConsent, status));
        addButton(root, "Simpan jurnal hari " + day, () -> {
            if (!consentSaved && !privacyConsent.isChecked()) {
                status.setText("Setujui panduan privasi sebelum menyimpan jurnal.");
                return;
            }
            status.setText("Menyimpan jurnal…");
            JSONObject payload = new JSONObject();
            JSONObject observations = new JSONObject();
            JSONObject emotions = new JSONObject();
            JSONObject reflections = new JSONObject();
            try {
                for (int i = 0; i < emotionKeys.length; i++) emotions.put(emotionKeys[i], emotionBars.get(i).getProgress() + 1);
                observations.put("distressOrMoodScale", mood.getProgress() + 1);
                observations.put("sleepQualityScale", sleep.getProgress() + 1);
                observations.put("emotionRegulationEaseScale", savedEmotionRegulationEaseScale);
                observations.put("emotionIntensityScores", emotions);
                observations.put("mainEventOrTrigger", event.getText().toString().trim());
                observations.put("overwhelmFlag", overwhelm.isChecked());
                reflections.put("reflectionText", reflection.getText().toString().trim());
                reflections.put("helpfulStrategyOrExercise", strategy.getText().toString().trim());
                payload.put("clientId", clientId);
                payload.put("clientName", fullName);
                payload.put("privacyConsent", consentSaved
                    ? new JSONObject().put("accepted", true).put("version", PRIVACY_VERSION)
                        .put("acknowledgedAt", consent.optString("acknowledgedAt", new Date().toInstant().toString()))
                    : new JSONObject().put("accepted", true).put("version", PRIVACY_VERSION)
                        .put("acknowledgedAt", new Date().toInstant().toString()));
                payload.put("dayNumber", day);
                payload.put("observationMetrics", observations);
                payload.put("counselingReflection", reflections);
            } catch (Exception error) {
                status.setText("Data jurnal tidak dapat disiapkan.");
                return;
            }
            io.execute(() -> {
                try {
                    JSONObject saved = api("/api/journal/30days?clientId=" + clientId, "POST", payload);
                    if (!clientId.equals(saved.optString("client_id")) || saved.optInt("day_number") != day || saved.optJSONObject("entry") == null) {
                        throw new IllegalStateException("Server belum mengonfirmasi penyimpanan jurnal.");
                    }
                    JSONObject store = journalStore;
                    JSONObject entries = store.optJSONObject("entries");
                    if (entries == null) entries = new JSONObject();
                    entries.put(String.valueOf(day), saved.optJSONObject("entry"));
                    store.put("entries", entries);
                    JSONObject savedConsent = store.optJSONObject("privacy_consent");
                    if (savedConsent == null || !savedConsent.optBoolean("accepted", false)) {
                        store.put("privacy_consent", new JSONObject().put("accepted", true).put("version", PRIVACY_VERSION)
                            .put("acknowledgedAt", payload.getJSONObject("privacyConsent").optString("acknowledgedAt")));
                    }
                    journalEntries = entries;
                    journalStore = store;
                    NativeReminderReceiver.markJournalSaved(this);
                    runOnUiThread(() -> {
                        Toast.makeText(this, "Jurnal hari " + day + " berhasil disimpan dan dikonfirmasi server.", Toast.LENGTH_LONG).show();
                        showJournal(day);
                    });
                } catch (Exception error) {
                    runOnUiThread(() -> status.setText(error.getMessage() == null ? "Jurnal belum berhasil disimpan." : error.getMessage()));
                }
            });
        });
    }

    private void showPrivacyPolicy() {
        String policy =
            "• Isi jurnal sesuai kenyamanan. Bila lelah, cukup isi skala dan tanda kewalahan.\n\n" +
            "• Catatan privat pemeriksa tidak ditampilkan kepada klien.\n\n" +
            "• Respons pemeriksa bersifat berkala, umumnya setiap 1–2 hari kerja atau menjelang sesi. Aplikasi bukan layanan darurat 24 jam.\n\n" +
            "• Jika Anda merasa tidak aman atau memiliki dorongan menyakiti diri, hubungi orang tepercaya dan IGD/layanan darurat setempat tanpa menunggu balasan aplikasi.\n\n" +
            "Persetujuan ini diperlukan untuk menyimpan jurnal. Pilihan pemrosesan ringkasan AI terpisah dan tidak wajib.";
        new AlertDialog.Builder(this)
            .setTitle("Panduan, Privasi & Batas Layanan")
            .setMessage(policy)
            .setPositiveButton("Saya mengerti", null)
            .show();
    }

    private void addAiSummaryConsentControl(LinearLayout root, boolean privacyConsentSaved,
                                            CheckBox privacyConsent) {
        JSONObject saved = journalStore.optJSONObject("ai_summary_consent");
        boolean accepted = saved != null && saved.optBoolean("accepted", false);
        TextView heading = text("Persetujuan Opsional Ringkasan Jurnal", 14, COLOR_INK);
        heading.setTypeface(null, android.graphics.Typeface.BOLD);
        LinearLayout.LayoutParams headingParams = params(-1, -2);
        headingParams.topMargin = dp(18);
        root.addView(heading, headingParams);
        addText(root, "Jika disetujui, bagian jurnal yang diperlukan dapat diproses oleh program komputer otomatis (bukan manusia) milik penyedia layanan pihak ketiga untuk membuat ringkasan sementara yang hanya ditampilkan kepada profesional pada menu Hasil Asesmen. Ringkasan bukan diagnosis dan tidak mengubah Rekam Klien. Ringkasan disimpan maksimal 90 hari dan dihapus saat jurnal berubah atau persetujuan ditarik. Persetujuan ini opsional, terpisah dari persetujuan privasi jurnal, dan dapat ditarik kapan saja.", 12, COLOR_MUTED);
        CheckBox choice = new CheckBox(this);
        choice.setText("Saya menyetujui pemrosesan isi jurnal untuk membuat ringkasan sementara oleh program komputer otomatis.");
        choice.setTextColor(COLOR_INK);
        choice.setChecked(accepted);
        root.addView(choice);
        TextView status = addText(root, accepted
            ? "Persetujuan ringkasan AI aktif. Anda dapat menariknya kapan saja."
            : "Belum ada persetujuan ringkasan AI. Jurnal tetap dapat digunakan tanpa fitur ini.", 11, COLOR_MUTED);
        addButton(root, "Simpan pilihan ringkasan AI", () -> {
            boolean nextAccepted = choice.isChecked();
            if (!privacyConsentSaved) {
                status.setText("Simpan entri jurnal pertama setelah menyetujui Panduan, Privasi & Batas Layanan. Setelah persetujuan dasar tercatat, pilihan ringkasan AI dapat disimpan secara terpisah.");
                return;
            }
            status.setText("Menyimpan pilihan persetujuan…");
            io.execute(() -> {
                try {
                    JSONObject payload = new JSONObject()
                        .put("accepted", nextAccepted)
                        .put("version", "journal30-ai-summary-consent-2026-12-v1")
                        .put("clientName", fullName);
                    if (nextAccepted) payload.put("acknowledgedAt", new Date().toInstant().toString());
                    JSONObject response = api("/api/journal/ai-summary-consent?clientId=" + clientId, "POST", payload);
                    JSONObject consent = response.optJSONObject("ai_summary_consent");
                    if (consent == null) throw new IllegalStateException("Server belum mengonfirmasi pilihan ringkasan AI.");
                    journalStore.put("ai_summary_consent", consent);
                    runOnUiThread(() -> status.setText(nextAccepted
                        ? "Persetujuan ringkasan AI tersimpan. Ringkasan tetap berupa draf sementara untuk profesional."
                        : "Persetujuan ringkasan AI telah ditarik. Jurnal tetap dapat digunakan."));
                } catch (Exception error) {
                    runOnUiThread(() -> status.setText(error.getMessage() == null
                        ? "Pilihan persetujuan belum berhasil disimpan." : error.getMessage()));
                }
            });
        });
    }

    private void showSafeActions(int day, SeekBar mood, SeekBar sleep,
                                 List<SeekBar> emotionBars, String[] emotionKeys,
                                 EditText event, EditText reflection, EditText strategy,
                                 boolean consentSaved, JSONObject savedConsent,
                                 CheckBox privacyConsent, TextView status) {
        String[] actions = new String[]{"Jeda 90 detik", "Minta dukungan konselor", "Simpan dan keluar dengan aman"};
        new AlertDialog.Builder(this)
            .setTitle("Ruang jeda & aman")
            .setMessage("Pilih langkah kecil yang terasa paling membantu. Sinyal ini meminta konselor meninjau kebutuhan dukungan, bukan diagnosis otomatis.")
            .setItems(actions, (dialog, which) -> {
                String action = which == 0 ? "jeda_90_detik" : which == 1 ? "minta_dukungan" : "keluar_simpan_aman";
                if (!consentSaved && !privacyConsent.isChecked()) {
                    status.setText("Setujui panduan privasi sebelum mengirim sinyal aman.");
                    return;
                }
                sendSafeSignal(day, action, mood, sleep, emotionBars, emotionKeys,
                    event, reflection, strategy, consentSaved, savedConsent, status);
            }).setNegativeButton("Batal", null).show();
    }

    private void sendSafeSignal(int day, String action, SeekBar mood, SeekBar sleep,
                               List<SeekBar> emotionBars, String[] emotionKeys,
                               EditText event, EditText reflection, EditText strategy,
                               boolean consentSaved, JSONObject savedConsent, TextView status) {
        status.setText("Mengirim sinyal aman kepada konselor…");
        io.execute(() -> {
            try {
                JSONObject emotions = new JSONObject();
                for (int i = 0; i < emotionKeys.length; i++) {
                    emotions.put(emotionKeys[i], emotionBars.get(i).getProgress() + 1);
                }
                JSONObject draft = new JSONObject()
                    .put("moodScore", mood.getProgress() + 1)
                    .put("sleepScore", sleep.getProgress() + 1)
                    .put("emotionIntensityScores", emotions)
                    .put("mainEventOrTrigger", event.getText().toString().trim())
                    .put("reflectionText", reflection.getText().toString().trim())
                    .put("helpfulStrategyOrExercise", strategy.getText().toString().trim());
                String acknowledgedAt = consentSaved && savedConsent != null
                    ? savedConsent.optString("acknowledgedAt", "") : "";
                if (acknowledgedAt.isEmpty()) acknowledgedAt = new Date().toInstant().toString();
                JSONObject consent = new JSONObject()
                    .put("accepted", true).put("version", PRIVACY_VERSION).put("acknowledgedAt", acknowledgedAt);
                JSONObject body = new JSONObject()
                    .put("clientName", fullName)
                    .put("dayNumber", day)
                    .put("selectedQuickAction", action)
                    .put("partialDraft", draft)
                    .put("optionalBriefNote", "Klien meminta langkah aman melalui Ruang Jeda & Aman.")
                    .put("privacyConsent", consent);
                JSONObject response = api("/api/journal/30days/signal?clientId=" + clientId, "POST", body);
                if (!response.optBoolean("ok", false) || response.optString("signalId", "").isEmpty()) {
                    throw new IllegalStateException("Server belum mengonfirmasi penyimpanan sinyal aman.");
                }
                runOnUiThread(() -> {
                    status.setText("Sinyal aman tersimpan dan dikirim kepada konselor untuk ditinjau.");
                    if ("jeda_90_detik".equals(action)) {
                        showNinetySecondPause();
                    } else if ("keluar_simpan_aman".equals(action)) {
                        Toast.makeText(this, "Catatan parsial tersimpan dan sinyal aman terkirim.", Toast.LENGTH_LONG).show();
                        finish();
                    } else {
                        Toast.makeText(this, "Sinyal aman berhasil dikirim.", Toast.LENGTH_LONG).show();
                    }
                });
            } catch (Exception error) {
                runOnUiThread(() -> status.setText(error.getMessage() == null
                    ? "Sinyal aman belum berhasil dikirim. Catatan jurnal tetap tersimpan." : error.getMessage()));
            }
        });
    }

    private void showNinetySecondPause() {
        final AlertDialog dialog = new AlertDialog.Builder(this)
            .setTitle("Jeda 90 detik")
            .setMessage("Tarik napas perlahan. Tidak perlu terburu-buru melanjutkan.")
            .setPositiveButton("Tutup", (d, w) -> { }).create();
        dialog.show();
        new CountDownTimer(90000, 1000) {
            @Override public void onTick(long millisUntilFinished) {
                if (dialog.isShowing()) dialog.setMessage("Luangkan waktu sejenak. Sisa jeda " +
                    ((millisUntilFinished + 999) / 1000) + " detik.");
            }
            @Override public void onFinish() {
                if (dialog.isShowing()) dialog.setMessage("Jeda selesai. Tidak perlu terburu-buru melanjutkan.");
            }
        }.start();
    }

    private void showHistory() {
        loadingScreen("Memuat riwayat jurnal…");
        io.execute(() -> {
            try {
                JSONObject result = api("/api/journal/30days?clientId=" + clientId, "GET", null);
                JSONObject entries = result.optJSONObject("entries");
                if (entries == null) entries = new JSONObject();
                final JSONObject snapshot = entries;
                runOnUiThread(() -> {
                    LinearLayout root = baseScreen("Riwayat jurnal", "Semua catatan harian yang pernah tersimpan.");
                    addButton(root, "← Kembali", this::showDashboard);
                    boolean any = false;
                    for (int i = 1; i <= 30; i++) {
                        final int day = i;
                        JSONObject entry = snapshot.optJSONObject(String.valueOf(day));
                        if (entry == null) continue;
                        any = true;
                        JSONObject metrics = entry.optJSONObject("observation_metrics");
                        String summary = metrics == null ? "" : metrics.optString("main_event_or_trigger", "");
                        addCard(root, "Hari " + day, summary.isEmpty() ? "Catatan tersimpan." : summary,
                            "Buka catatan", () -> showJournal(day));
                    }
                    if (!any) addText(root, "Belum ada catatan jurnal tersimpan.", 13, COLOR_MUTED);
                });
            } catch (Exception error) {
                runOnUiThread(() -> showErrorPage("Riwayat belum dapat dimuat", error.getMessage(), this::showDashboard));
            }
        });
    }

    private void showMessages() {
        loadingScreen("Memuat pesan aman…");
        io.execute(() -> {
            try {
                JSONObject response = api("/api/client-messages?clientId=" + clientId, "GET", null);
                JSONObject journalResponse = api("/api/journal/messages?clientId=" + clientId, "GET", null);
                JSONArray messages = response.optJSONArray("messages");
                JSONArray journalMessages = journalResponse.optJSONArray("messages");
                if (messages == null) messages = new JSONArray();
                if (journalMessages == null) journalMessages = new JSONArray();
                JSONArray unreadIds = new JSONArray();
                for (int i = 0; i < journalMessages.length(); i++) {
                    JSONObject message = journalMessages.optJSONObject(i);
                    if (message != null && (message.isNull("readAt") || message.optString("readAt", "").isEmpty())) unreadIds.put(message.optString("id", ""));
                }
                if (unreadIds.length() > 0) {
                    try { api("/api/journal/messages?clientId=" + clientId, "POST", new JSONObject().put("ids", unreadIds)); }
                    catch (Exception ignored) { }
                }
                JSONArray safeMessages = messages;
                JSONArray safeJournalMessages = journalMessages;
                runOnUiThread(() -> renderMessages(safeMessages, safeJournalMessages));
            } catch (Exception error) {
                runOnUiThread(() -> showErrorPage("Pesan belum dapat dimuat", error.getMessage(), this::showDashboard));
            }
        });
    }

    private void renderMessages(JSONArray messages, JSONArray journalMessages) {
        LinearLayout root = baseScreen("Pesan aman", "Percakapan dan balasan jurnal dari konselor. Kanal ini bukan layanan darurat 24 jam.");
        addButton(root, "← Kembali", this::showDashboard);
        TextView journalHeading = text("Balasan pada jurnal", 15, COLOR_INK);
        journalHeading.setTypeface(null, android.graphics.Typeface.BOLD);
        LinearLayout.LayoutParams headingParams = params(-1, -2);
        headingParams.topMargin = dp(12);
        root.addView(journalHeading, headingParams);
        if (journalMessages.length() == 0) addText(root, "Belum ada balasan jurnal dari konselor.", 12, COLOR_MUTED);
        for (int i = 0; i < journalMessages.length(); i++) {
            JSONObject message = journalMessages.optJSONObject(i);
            if (message == null) continue;
            int dayNumber = message.optInt("dayNumber", 0);
            String title = dayNumber > 0 ? "Konselor · Jurnal hari " + dayNumber : "Balasan konselor";
            addMessageCard(root, title, message.optString("message", ""));
        }

        TextView chatHeading = text("Percakapan aman", 15, COLOR_INK);
        chatHeading.setTypeface(null, android.graphics.Typeface.BOLD);
        LinearLayout.LayoutParams chatHeadingParams = params(-1, -2);
        chatHeadingParams.topMargin = dp(18);
        root.addView(chatHeading, chatHeadingParams);
        if (messages.length() == 0) addText(root, "Belum ada percakapan. Anda dapat mengirim pesan kepada konselor.", 12, COLOR_MUTED);
        for (int i = 0; i < messages.length(); i++) {
            JSONObject message = messages.optJSONObject(i);
            if (message == null) continue;
            String author = "counselor".equals(message.optString("senderRole")) ? "Konselor" : "Anda";
            addMessageCard(root, author, message.optString("text", ""));
        }

        EditText messageInput = input("Tulis pesan (maksimal 2.000 karakter)", "", true);
        messageInput.setMinLines(3);
        messageInput.setGravity(Gravity.TOP | Gravity.START);
        addField(root, "Kirim pesan kepada konselor", messageInput);
        TextView status = addText(root, "", 12, COLOR_MUTED);
        addButton(root, "Kirim pesan", () -> {
            String value = messageInput.getText().toString().trim();
            if (value.isEmpty() || value.length() > 2000) {
                status.setText("Pesan wajib diisi dan maksimal 2.000 karakter.");
                return;
            }
            if (messageSending) return;
            messageSending = true;
            status.setText("Mengirim pesan…");
            io.execute(() -> {
                try {
                    JSONObject body = new JSONObject().put("text", value);
                    JSONObject response = api("/api/client-messages?clientId=" + clientId, "POST", body);
                    JSONObject confirmed = response.optJSONObject("message");
                    if (confirmed == null || !value.equals(confirmed.optString("text", ""))) {
                        throw new IllegalStateException("Server belum mengonfirmasi penyimpanan pesan. Jangan anggap pesan terkirim.");
                    }
                    runOnUiThread(() -> {
                        Toast.makeText(this, "Pesan berhasil dikirim dan tersimpan.", Toast.LENGTH_LONG).show();
                        showMessages();
                    });
                } catch (Exception error) {
                    runOnUiThread(() -> status.setText(error.getMessage() == null ? "Pesan belum berhasil dikirim." : error.getMessage()));
                } finally {
                    messageSending = false;
                }
            });
        });
    }

    private void addMessageCard(LinearLayout root, String author, String body) {
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(dp(14), dp(12), dp(14), dp(12));
        card.setBackgroundColor(Color.WHITE);
        LinearLayout.LayoutParams cardParams = params(-1, -2);
        cardParams.topMargin = dp(8);
        root.addView(card, cardParams);
        TextView authorView = text(author, 12, COLOR_PURPLE);
        authorView.setTypeface(null, android.graphics.Typeface.BOLD);
        card.addView(authorView);
        TextView bodyView = text(body, 13, COLOR_INK);
        LinearLayout.LayoutParams bodyParams = params(-1, -2);
        bodyParams.topMargin = dp(5);
        card.addView(bodyView, bodyParams);
    }

    private void showErrorPage(String title, String message, Runnable back) {
        LinearLayout root = baseScreen(title, message == null ? "Terjadi gangguan koneksi." : message);
        addButton(root, "Coba lagi", back);
        addButton(root, "Kembali ke ruang pribadi", this::showDashboard);
    }

    private void setStatus(String message) {
        if (pageStatus != null) pageStatus.setText(message);
        else Toast.makeText(this, message, Toast.LENGTH_LONG).show();
    }

    private TextView addText(LinearLayout root, String value, int size, int color) {
        TextView view = text(value, size, color);
        LinearLayout.LayoutParams p = params(-1, -2);
        p.topMargin = dp(8);
        root.addView(view, p);
        return view;
    }

    private void addField(LinearLayout root, String label, View input) {
        TextView title = text(label, 12, COLOR_INK);
        title.setTypeface(null, android.graphics.Typeface.BOLD);
        LinearLayout.LayoutParams labelParams = params(-1, -2);
        labelParams.topMargin = dp(12);
        root.addView(title, labelParams);
        LinearLayout.LayoutParams inputParams = params(-1, -2);
        inputParams.topMargin = dp(6);
        root.addView(input, inputParams);
    }

    private EditText input(String hint, String value, boolean multiLine) {
        EditText edit = new EditText(this);
        edit.setSingleLine(!multiLine);
        edit.setTextSize(14);
        edit.setTextColor(COLOR_INK);
        edit.setHintTextColor(COLOR_MUTED);
        edit.setHint(hint);
        edit.setText(value == null ? "" : value);
        edit.setPadding(dp(12), dp(10), dp(12), dp(10));
        edit.setBackgroundColor(Color.WHITE);
        if (multiLine) edit.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
        return edit;
    }

    private SeekBar scoreBar(LinearLayout root, String label, int value) {
        TextView title = text(label + " · " + Math.max(1, Math.min(10, value)) + "/10", 12, COLOR_INK);
        title.setTypeface(null, android.graphics.Typeface.BOLD);
        LinearLayout.LayoutParams p = params(-1, -2);
        p.topMargin = dp(12);
        root.addView(title, p);
        SeekBar bar = new SeekBar(this);
        bar.setMax(9);
        bar.setProgress(Math.max(1, Math.min(10, value)) - 1);
        bar.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            @Override public void onProgressChanged(SeekBar seekBar, int progress, boolean fromUser) {
                title.setText(label + " · " + (progress + 1) + "/10");
            }
            @Override public void onStartTrackingTouch(SeekBar seekBar) { }
            @Override public void onStopTrackingTouch(SeekBar seekBar) { }
        });
        root.addView(bar, params(-1, -2));
        return bar;
    }

    private void addCard(LinearLayout root, String title, String description, String actionLabel, Runnable action) {
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(dp(16), dp(14), dp(16), dp(14));
        card.setBackgroundColor(Color.WHITE);
        LinearLayout.LayoutParams cardParams = params(-1, -2);
        cardParams.topMargin = dp(10);
        root.addView(card, cardParams);
        TextView heading = text(title, 16, COLOR_INK);
        heading.setTypeface(null, android.graphics.Typeface.BOLD);
        card.addView(heading);
        TextView detail = text(description, 12, COLOR_MUTED);
        LinearLayout.LayoutParams detailParams = params(-1, -2);
        detailParams.topMargin = dp(5);
        card.addView(detail, detailParams);
        addButton(card, actionLabel, action);
    }

    private void addButton(LinearLayout parent, String label, Runnable action) {
        Button button = new Button(this);
        button.setText(label);
        button.setTextColor(Color.WHITE);
        button.setTextSize(13);
        button.setAllCaps(false);
        button.setBackgroundTintList(android.content.res.ColorStateList.valueOf(COLOR_PURPLE));
        LinearLayout.LayoutParams p = params(-1, -2);
        p.topMargin = dp(12);
        parent.addView(button, p);
        button.setOnClickListener(v -> action.run());
    }

    private TextView text(String value, int size, int color) {
        TextView view = new TextView(this);
        view.setText(value);
        view.setTextSize(size);
        view.setTextColor(color);
        return view;
    }

    private LinearLayout.LayoutParams params(int width, int height) {
        return new LinearLayout.LayoutParams(width, height);
    }

    private int dp(int value) {
        return (int) (value * getResources().getDisplayMetrics().density + 0.5f);
    }

    @Override
    protected void onResume() {
        super.onResume();
        // Re-arm reminders after Android restores notification permission or the device reboots.
        if (NativeReminderReceiver.isEnabled(this) && hasNotificationPermission()) {
            NativeReminderReceiver.schedule(this, true);
        }
    }

    @Override
    public void onBackPressed() {
        showDashboard();
    }

    @Override
    protected void onDestroy() {
        io.shutdownNow();
        super.onDestroy();
    }
}
