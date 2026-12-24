package app.yedraken.wellness;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStatsManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import android.telecom.TelecomManager;
import android.text.format.DateFormat;
import android.util.Log;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Date;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Deep focus on the phone. Once a second, while a focus block is running, it looks at which app is on screen.
 * If that app isn't approved, it brings Wellness back to the front.
 *
 * It's given the whole timetable at the start, so a Pomodoro set opens up for breaks and closes again without
 * the web app having to be awake. Android won't let an app start this from the background, but it can keep going.
 *
 * It never locks anyone in: calls, the home screen, the clock and Settings always work, the notification has a
 * Stop button, and it ends by itself. Nothing about which apps were used is stored or sent.
 */
public class FocusGuardService extends Service {

    private static final String TAG = "FocusGuard";
    private static final String PREFS = "focus_guard";
    private static final String STOP = "app.yedraken.wellness.FOCUS_STOP";
    private static final String CH_ON = "focus_on";
    private static final String CH_NUDGE = "focus_nudge";
    private static final int ID_ON = 5;
    private static final int ID_NUDGE = 6;
    private static final Set<String> ALWAYS = new HashSet<>(
        Arrays.asList(
            "android", "com.android.systemui", "com.android.settings", "com.android.phone", "com.android.server.telecom", "com.android.incallui", "com.samsung.android.incallui",
            "com.android.dialer", "com.google.android.dialer", "com.samsung.android.dialer", "com.android.emergency", "com.google.android.apps.safetyhub",
            "com.android.permissioncontroller", "com.google.android.permissioncontroller", "com.android.deskclock", "com.google.android.deskclock", "com.sec.android.app.clockpackage"
        )
    );

    private static FocusGuardService live;
    private static volatile long onScreenAt;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable tick = this::check;
    private final Map<String, Long> passes = new HashMap<>();
    private List<Long> windows = new ArrayList<>();
    private Set<String> allowed = new HashSet<>();
    private Set<String> system = new HashSet<>();
    private String title = "";
    private boolean quiet;
    private String current = "";
    /** When the newest app the log has told us about came to the front. */
    private long seenAt;
    private long pulledAt;
    private int pulls;
    private boolean wasHolding;

    // ── Called by the plugin

    static void start(Context c, ArrayList<Long> windows, Set<String> allowed, String title, boolean quiet) {
        StringBuilder w = new StringBuilder();
        for (Long t : windows) w.append(t).append(',');
        prefs(c).edit().putString("windows", w.toString()).putStringSet("allowed", new HashSet<>(allowed)).putString("title", title).putBoolean("quiet", quiet).apply();
        if (live != null) {
            live.read();
            live.check();
            return;
        }
        Intent i = new Intent(c, FocusGuardService.class);
        if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i);
        else c.startService(i);
    }

    static void stop(Context c) {
        prefs(c).edit().remove("windows").apply();
        if (live != null) live.finish();
        else tidy(c);
    }

    /** Called when the app itself comes to the front, so we never have to guess that from the log. */
    static void onScreen() {
        onScreenAt = System.currentTimeMillis();
    }

    static void allow(String id, int minutes) {
        if (live != null) live.passes.put(id, System.currentTimeMillis() + minutes * 60_000L);
    }

    /** If the phone restarted or closed us mid-block, put Do Not Disturb back how it was. */
    static void tidy(Context c) {
        if (live == null) silence(c, false);
    }

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    // ── The service

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        live = this;
        channels();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        read();
        if (Build.VERSION.SDK_INT >= 34) startForeground(ID_ON, notice(), ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        else startForeground(ID_ON, notice());
        if (intent != null && STOP.equals(intent.getAction())) {
            prefs(this).edit().remove("windows").apply();
            FocusGuardPlugin.stopped();
            finish();
            return START_NOT_STICKY;
        }
        system = systemApps();
        current = getPackageName();
        seenAt = System.currentTimeMillis();
        check();
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        handler.removeCallbacks(tick);
        silence(this, false);
        if (live == this) live = null;
        super.onDestroy();
    }

    private void read() {
        SharedPreferences p = prefs(this);
        List<Long> w = new ArrayList<>();
        for (String s : p.getString("windows", "").split(",")) if (!s.isEmpty()) w.add(Long.parseLong(s));
        windows = w;
        allowed = new HashSet<>(p.getStringSet("allowed", new HashSet<>()));
        title = p.getString("title", "");
        quiet = p.getBoolean("quiet", true);
    }

    private void finish() {
        handler.removeCallbacks(tick);
        silence(this, false);
        ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).cancel(ID_NUDGE);
        stopForeground(true);
        stopSelf();
    }

    private boolean holding(long now) {
        for (int i = 0; i + 1 < windows.size(); i += 2) if (now >= windows.get(i) - 1000 && now < windows.get(i + 1)) return true;
        return false;
    }

    private void check() {
        handler.removeCallbacks(tick);
        long now = System.currentTimeMillis();
        if (windows.isEmpty() || now >= windows.get(windows.size() - 1)) {
            finish();
            return;
        }
        boolean on = holding(now);
        if (on != wasHolding) {
            wasHolding = on;
            silence(this, on && quiet);
            ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(ID_ON, notice());
        }
        look(now);
        PowerManager power = (PowerManager) getSystemService(POWER_SERVICE);
        if (on && power.isInteractive() && !approved(current, now)) pull(current);
        else pulls = 0;
        // Land exactly on the end of a block, so notifications are back on before the end-of-block ring a second later.
        long wait = 1000;
        for (Long t : windows) if (t > now) wait = Math.min(wait, t - now + 10);
        handler.postDelayed(tick, wait);
    }

    /** Which app came to the front most recently. */
    private void look(long now) {
        if (!FocusGuardPlugin.canSeeUsage(this)) return;
        UsageStatsManager usage = (UsageStatsManager) getSystemService(USAGE_STATS_SERVICE);
        // From the last thing it told us, not from our last look: entries can turn up many seconds after they happened,
        // and one that arrived behind our back would leave a blocked app open for good.
        UsageEvents events = usage.queryEvents(Math.max(seenAt, now - 120_000), now);
        UsageEvents.Event e = new UsageEvents.Event();
        while (events != null && events.hasNextEvent()) {
            events.getNextEvent(e);
            // 1 is "came to the front" on every version (it has had two names).
            if (e.getEventType() == 1 && e.getTimeStamp() >= seenAt) {
                seenAt = e.getTimeStamp();
                current = e.getPackageName();
            }
        }
        // The log can run seconds behind on a busy phone. If we've been on screen since the last app it knows
        // about, that app has already been left, and pulling again could drag someone out of Settings.
        if (onScreenAt >= seenAt) current = getPackageName();
    }

    private boolean approved(String id, long now) {
        Long pass = passes.get(id);
        return id == null || id.isEmpty() || id.equals(getPackageName()) || allowed.contains(id) || system.contains(id) || (pass != null && pass > now);
    }

    private void pull(String id) {
        long t = SystemClock.elapsedRealtime();
        if (t - pulledAt < 2500) return;
        pulledAt = t;
        pulls++;
        Intent back = home().putExtra(FocusGuardPlugin.EXTRA_ID, id).putExtra(FocusGuardPlugin.EXTRA_LABEL, label(id));
        try {
            startActivity(back);
        } catch (Exception e) {
            Log.w(TAG, "could not come to the front", e);
        }
        // If the phone won't let us through, say so instead.
        if (pulls > 1) nudge(id, back);
    }

    private Intent home() {
        return new Intent(this, MainActivity.class).setAction(Intent.ACTION_MAIN).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
    }

    private String label(String id) {
        PackageManager pm = getPackageManager();
        try {
            return String.valueOf(pm.getApplicationLabel(pm.getApplicationInfo(id, 0)));
        } catch (PackageManager.NameNotFoundException e) {
            return "That app";
        }
    }

    private Set<String> systemApps() {
        Set<String> s = new HashSet<>(ALWAYS);
        for (ResolveInfo r : getPackageManager().queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME), 0)) s.add(r.activityInfo.packageName);
        TelecomManager calls = (TelecomManager) getSystemService(TELECOM_SERVICE);
        if (calls != null && calls.getDefaultDialerPackage() != null) s.add(calls.getDefaultDialerPackage());
        return s;
    }

    // ── Do Not Disturb. Only touched if it was off to begin with, and always put back.

    private static void silence(Context c, boolean on) {
        NotificationManager nm = (NotificationManager) c.getSystemService(NOTIFICATION_SERVICE);
        if (!nm.isNotificationPolicyAccessGranted()) return;
        SharedPreferences p = prefs(c);
        int now = nm.getCurrentInterruptionFilter();
        if (on) {
            if (now != NotificationManager.INTERRUPTION_FILTER_ALL) return;
            p.edit().putBoolean("silenced", true).apply();
            nm.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_PRIORITY);
        } else if (p.getBoolean("silenced", false)) {
            p.edit().remove("silenced").apply();
            if (now == NotificationManager.INTERRUPTION_FILTER_PRIORITY) nm.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_ALL);
        }
    }

    // ── Notifications

    private void channels() {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        NotificationChannel on = new NotificationChannel(CH_ON, "Deep focus", NotificationManager.IMPORTANCE_LOW);
        on.setDescription("Shown while deep focus is running, with a Stop button");
        nm.createNotificationChannel(on);
        NotificationChannel nudge = new NotificationChannel(CH_NUDGE, "Deep focus nudges", NotificationManager.IMPORTANCE_HIGH);
        nudge.setDescription("If you open something that isn't on your list");
        nudge.setBypassDnd(true);
        nm.createNotificationChannel(nudge);
    }

    private Notification.Builder builder(String channel) {
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, channel) : new Notification.Builder(this);
        return b.setSmallIcon(R.drawable.ic_stat_wellness).setColor(0xFF1F55C4);
    }

    private Notification notice() {
        long now = System.currentTimeMillis();
        String text = "Everything's open for your break";
        for (int i = 0; i + 1 < windows.size(); i += 2) if (now >= windows.get(i) - 1000 && now < windows.get(i + 1)) text = "Until " + DateFormat.getTimeFormat(this).format(new Date(windows.get(i + 1)));
        PendingIntent open = PendingIntent.getActivity(this, 0, home(), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        PendingIntent stop = PendingIntent.getService(this, 1, new Intent(this, FocusGuardService.class).setAction(STOP), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        return builder(CH_ON)
            .setContentTitle(title.isEmpty() ? "Deep focus" : "Deep focus: " + title)
            .setContentText(text)
            .setContentIntent(open)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .addAction(new Notification.Action.Builder(null, "Stop deep focus", stop).build())
            .build();
    }

    private void nudge(String id, Intent back) {
        PendingIntent open = PendingIntent.getActivity(this, 2, back, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification n = builder(CH_NUDGE).setContentTitle(label(id) + " can wait").setContentText(title.isEmpty() ? "Back to studying?" : "Back to: " + title).setContentIntent(open).setAutoCancel(true).build();
        ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(ID_NUDGE, n);
    }
}
