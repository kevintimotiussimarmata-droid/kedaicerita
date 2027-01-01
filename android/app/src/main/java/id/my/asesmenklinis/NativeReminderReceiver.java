package id.my.asesmenklinis;

import android.Manifest;
import android.app.AlarmManager;
import android.content.BroadcastReceiver;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;

/** Opt-in local reminders for the native client journal. */
final class NativeReminderReceiver extends BroadcastReceiver {
    static final String ACTION_REMINDER = "id.my.asesmenklinis.JOURNAL_REMINDER";
    private static final String CHANNEL_ID = "kedaicerita_journal_reminder";
    private static final int NOTIFICATION_ID = 7120;
    private static final int PENDING_ID = 7121;
    private static final String PREFS = "kedaicerita_native_reminders";

    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent == null ? "" : String.valueOf(intent.getAction());
        if (Intent.ACTION_BOOT_COMPLETED.equals(action) ||
            Intent.ACTION_TIME_CHANGED.equals(action) ||
            Intent.ACTION_TIMEZONE_CHANGED.equals(action)) {
            if (isEnabled(context)) schedule(context, true);
            return;
        }
        if (!ACTION_REMINDER.equals(action) || !isEnabled(context)) return;
        if (!hasNotificationPermission(context)) {
            // Keep the preference visible as enabled but do not keep firing alarms
            // while Android notification permission is unavailable.
            cancelAlarm(context);
            return;
        }
        String savedDate = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getString("last_journal_date", "");
        String today = dateInJakarta(new Date());
        int hour = hourInJakarta(new Date());
        boolean savedForReminderWindow = today.equals(savedDate);
        if (hour == 0) {
            savedForReminderWindow = savedForReminderWindow || previousDate(today).equals(savedDate);
        }
        if (!savedForReminderWindow) showNotification(context);
        scheduleNext(context);
    }

    static boolean isEnabled(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getBoolean("daily_enabled", false);
    }

    static boolean hasPrompted(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getBoolean("prompt_seen", false);
    }

    static void markPrompted(Context context) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit().putBoolean("prompt_seen", true).apply();
    }

    static void markJournalSaved(Context context) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit().putString("last_journal_date", dateInJakarta(new Date())).apply();
        NotificationManager notifications =
            (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (notifications != null) notifications.cancel(NOTIFICATION_ID);
        if (isEnabled(context)) scheduleNext(context);
        else cancelAlarm(context);
    }

    static void schedule(Context context, boolean enabled) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit().putBoolean("daily_enabled", enabled).putBoolean("prompt_seen", true).apply();
        if (!enabled) {
            cancelAlarm(context);
            NotificationManager notifications =
                (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (notifications != null) notifications.cancel(NOTIFICATION_ID);
            return;
        }
        scheduleNext(context);
    }

    private static void scheduleNext(Context context) {
        if (!isEnabled(context)) {
            cancelAlarm(context);
            return;
        }
        AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (manager == null) return;
        TimeZone jakarta = TimeZone.getTimeZone("Asia/Jakarta");
        Calendar next = Calendar.getInstance(jakarta);
        String today = dateInJakarta(next.getTime());
        String savedDate = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getString("last_journal_date", "");
        int hour = next.get(Calendar.HOUR_OF_DAY);
        if (today.equals(savedDate) || hour >= 21) {
            next.add(Calendar.DAY_OF_YEAR, 1);
        }
        next.set(Calendar.HOUR_OF_DAY, 21);
        next.set(Calendar.MINUTE, 0);
        next.set(Calendar.SECOND, 0);
        next.set(Calendar.MILLISECOND, 0);
        PendingIntent pending = pendingIntent(context);
        if (Build.VERSION.SDK_INT >= 23) {
            manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.getTimeInMillis(), pending);
        } else {
            manager.set(AlarmManager.RTC_WAKEUP, next.getTimeInMillis(), pending);
        }
    }

    private static void cancelAlarm(Context context) {
        AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (manager != null) manager.cancel(pendingIntent(context));
    }

    private static PendingIntent pendingIntent(Context context) {
        Intent intent = new Intent(context, NativeReminderReceiver.class);
        intent.setAction(ACTION_REMINDER);
        return PendingIntent.getBroadcast(context, PENDING_ID, intent,
            PendingIntent.FLAG_UPDATE_CURRENT |
                (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));
    }

    static boolean hasNotificationPermission(Context context) {
        if (Build.VERSION.SDK_INT >= 33 &&
            context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            return false;
        }
        NotificationManager manager =
            (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null || !manager.areNotificationsEnabled()) return false;
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel = manager.getNotificationChannel(CHANNEL_ID);
            if (channel != null && channel.getImportance() == NotificationManager.IMPORTANCE_NONE) return false;
        }
        return true;
    }

    private static int hourInJakarta(Date date) {
        Calendar value = Calendar.getInstance(TimeZone.getTimeZone("Asia/Jakarta"));
        value.setTime(date);
        return value.get(Calendar.HOUR_OF_DAY);
    }

    private static String dateInJakarta(Date date) {
        SimpleDateFormat format = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
        format.setTimeZone(TimeZone.getTimeZone("Asia/Jakarta"));
        return format.format(date);
    }

    private static String previousDate(String dateText) {
        try {
            SimpleDateFormat format = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
            format.setLenient(false);
            format.setTimeZone(TimeZone.getTimeZone("Asia/Jakarta"));
            Date date = format.parse(dateText);
            Calendar calendar = Calendar.getInstance(TimeZone.getTimeZone("Asia/Jakarta"));
            calendar.setTime(date);
            calendar.add(Calendar.DAY_OF_YEAR, -1);
            return format.format(calendar.getTime());
        } catch (Exception ignored) {
            return "";
        }
    }

    private static void showNotification(Context context) {
        NotificationManager manager =
            (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null) return;
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel = new NotificationChannel(CHANNEL_ID,
                "Pengingat Jurnal Harian", NotificationManager.IMPORTANCE_DEFAULT);
            channel.setDescription("Pengingat pribadi untuk mengisi jurnal harian KedaiCerita.");
            manager.createNotificationChannel(channel);
        }
        Intent open = new Intent(context, NativeClientWorkspaceActivity.class);
        open.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent content = PendingIntent.getActivity(context, PENDING_ID, open,
            PendingIntent.FLAG_UPDATE_CURRENT |
                (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));
        Notification.Builder builder = Build.VERSION.SDK_INT >= 26
            ? new Notification.Builder(context, CHANNEL_ID)
            : new Notification.Builder(context);
        Notification notification = builder
            .setSmallIcon(R.drawable.ic_launcher)
            .setContentTitle("Waktunya menulis jurnal")
            .setContentText("Luangkan beberapa menit untuk mencatat perasaan dan pengalaman hari ini.")
            .setContentIntent(content)
            .setAutoCancel(true)
            .setCategory(Notification.CATEGORY_REMINDER)
            .build();
        manager.notify(NOTIFICATION_ID, notification);
    }
}
