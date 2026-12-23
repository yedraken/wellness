package app.yedraken.wellness;

import android.app.AppOpsManager;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.os.Process;
import android.provider.Settings;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;

/** The web app's side of deep focus: permissions, the list of apps, and starting and stopping the watcher. */
@CapacitorPlugin(name = "FocusGuard")
public class FocusGuardPlugin extends Plugin {

    static final String EXTRA_ID = "focusguard.id";
    static final String EXTRA_LABEL = "focusguard.label";
    private static FocusGuardPlugin live;

    @Override
    public void load() {
        live = this;
        FocusGuardService.tidy(getContext());
        strayed(getActivity().getIntent());
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        strayed(intent);
    }

    @Override
    protected void handleOnDestroy() {
        if (live == this) live = null;
        super.handleOnDestroy();
    }

    /** The watcher opened Wellness because of an app that isn't approved: tell the study screen which one. */
    private void strayed(Intent intent) {
        if (intent == null || !intent.hasExtra(EXTRA_ID)) return;
        JSObject data = new JSObject();
        data.put("id", intent.getStringExtra(EXTRA_ID));
        data.put("label", intent.getStringExtra(EXTRA_LABEL));
        intent.removeExtra(EXTRA_ID);
        notifyListeners("strayed", data, true);
    }

    static void stopped() {
        if (live != null) live.notifyListeners("stopped", new JSObject(), true);
    }

    static boolean canSeeUsage(Context c) {
        AppOpsManager ops = (AppOpsManager) c.getSystemService(Context.APP_OPS_SERVICE);
        int mode = ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), c.getPackageName());
        return mode == AppOpsManager.MODE_ALLOWED;
    }

    @PluginMethod
    public void status(PluginCall call) {
        Context c = getContext();
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        JSObject r = new JSObject();
        r.put("usage", canSeeUsage(c));
        r.put("overlay", Settings.canDrawOverlays(c));
        r.put("dnd", nm.isNotificationPolicyAccessGranted());
        call.resolve(r);
    }

    @PluginMethod
    public void open(PluginCall call) {
        String which = call.getString("which", "app");
        Uri self = Uri.parse("package:" + getContext().getPackageName());
        Intent intent;
        if ("usage".equals(which)) intent = new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS);
        else if ("overlay".equals(which)) intent = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, self);
        else if ("dnd".equals(which)) intent = new Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS);
        else intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, self);
        try {
            getActivity().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("That settings page isn't available on this phone");
        }
    }

    /** Every app with an icon on the home screen, except this one. */
    @PluginMethod
    public void apps(PluginCall call) {
        PackageManager pm = getContext().getPackageManager();
        List<ResolveInfo> found = pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0);
        Set<String> seen = new HashSet<>();
        seen.add(getContext().getPackageName());
        JSArray list = new JSArray();
        for (ResolveInfo r : found) {
            String id = r.activityInfo.packageName;
            if (!seen.add(id)) continue;
            JSObject app = new JSObject();
            app.put("id", id);
            app.put("label", String.valueOf(r.loadLabel(pm)));
            list.put(app);
        }
        JSObject out = new JSObject();
        out.put("apps", list);
        call.resolve(out);
    }

    @PluginMethod
    public void start(PluginCall call) {
        try {
            JSArray windows = call.getArray("windows", new JSArray());
            ArrayList<Long> times = new ArrayList<>();
            for (int i = 0; i < windows.length(); i++) {
                JSONArray w = windows.getJSONArray(i);
                times.add(w.getLong(0));
                times.add(w.getLong(1));
            }
            JSArray allowed = call.getArray("allowed", new JSArray());
            Set<String> ids = new HashSet<>();
            for (int i = 0; i < allowed.length(); i++) ids.add(allowed.getString(i));
            FocusGuardService.start(getContext(), times, ids, call.getString("title", ""), Boolean.TRUE.equals(call.getBoolean("quiet", true)));
            call.resolve();
        } catch (JSONException e) {
            call.reject("Bad deep focus settings");
        } catch (Exception e) {
            call.reject("Deep focus couldn't start: " + e.getMessage());
        }
    }

    @PluginMethod
    public void stop(PluginCall call) {
        FocusGuardService.stop(getContext());
        call.resolve();
    }

    @PluginMethod
    public void allow(PluginCall call) {
        String id = call.getString("id");
        int minutes = call.getInt("minutes", 2);
        if (id != null) FocusGuardService.allow(id, minutes);
        call.resolve();
        Intent back = id == null ? null : getContext().getPackageManager().getLaunchIntentForPackage(id);
        if (back != null) getActivity().startActivity(back);
    }
}
