package app.yedraken.wellness;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentResolver;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.CancellationSignal;
import android.os.Handler;
import android.os.Looper;
import android.os.ParcelFileDescriptor;
import android.provider.DocumentsContract;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Reads and writes one file you choose with Android's own file picker, which includes Google Drive. The app gets
 * that file and nothing else in your Drive, and there's no sign-in or token to look after.
 */
@CapacitorPlugin(name = "SyncFile")
public class SyncFilePlugin extends Plugin {

    private static final int BOTH = Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;
    private static final int MOST = 32 * 1024 * 1024;
    private static final long PATIENCE = 40_000;

    // One at a time and off the main thread: a cloud file can take a while to arrive.
    private final ExecutorService files = Executors.newSingleThreadExecutor();
    private final Handler timer = new Handler(Looper.getMainLooper());

    private ContentResolver resolver() {
        return getContext().getContentResolver();
    }

    @PluginMethod
    public void pick(PluginCall call) {
        boolean create = Boolean.TRUE.equals(call.getBoolean("create", false));
        Intent i = new Intent(create ? Intent.ACTION_CREATE_DOCUMENT : Intent.ACTION_OPEN_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        // Any type when opening: a file that reached Drive from a PC may not be labelled as JSON.
        i.setType(create ? "application/json" : "*/*");
        if (create) i.putExtra(Intent.EXTRA_TITLE, call.getString("name", "wellness-sync.json"));
        i.addFlags(BOTH | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
        try {
            startActivityForResult(call, i, "picked");
        } catch (ActivityNotFoundException e) {
            call.reject("No file picker", "NO_PICKER");
        }
    }

    @ActivityCallback
    private void picked(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent data = result.getData();
        Uri uri = result.getResultCode() == Activity.RESULT_OK && data != null ? data.getData() : null;
        if (uri == null) {
            call.reject("Cancelled", "CANCELLED");
            return;
        }
        files.execute(() -> {
            try {
                resolver().takePersistableUriPermission(uri, BOTH);
            } catch (SecurityException e) {
                call.reject("Access can't be kept", "NOT_KEPT");
                return;
            }
            JSObject r = new JSObject();
            r.put("uri", uri.toString());
            r.put("name", nameOf(uri));
            call.resolve(r);
        });
    }

    private String nameOf(Uri uri) {
        try (Cursor c = resolver().query(uri, new String[] { DocumentsContract.Document.COLUMN_DISPLAY_NAME }, null, null, null)) {
            if (c != null && c.moveToFirst() && !c.isNull(0)) return c.getString(0);
        } catch (Exception e) {
            // The name is only for show.
        }
        return "wellness-sync.json";
    }

    private interface Job {
        JSObject run(Uri uri, CancellationSignal stop) throws IOException;
    }

    private void on(PluginCall call, Job job) {
        String s = call.getString("uri");
        if (s == null) {
            call.reject("No file", "GONE");
            return;
        }
        files.execute(() -> {
            CancellationSignal stop = new CancellationSignal();
            Runnable giveUp = stop::cancel;
            timer.postDelayed(giveUp, PATIENCE);
            try {
                call.resolve(job.run(Uri.parse(s), stop));
            } catch (SecurityException e) {
                call.reject("No access", "NO_ACCESS");
            } catch (FileNotFoundException e) {
                call.reject("Not found", "GONE");
            } catch (Exception e) {
                call.reject("Failed", "FAILED");
            } finally {
                timer.removeCallbacks(giveUp);
            }
        });
    }

    @PluginMethod
    public void read(PluginCall call) {
        on(call, (uri, stop) -> {
            ParcelFileDescriptor fd = resolver().openFileDescriptor(uri, "r", stop);
            if (fd == null) throw new FileNotFoundException();
            ByteArrayOutputStream all = new ByteArrayOutputStream();
            try (InputStream in = new ParcelFileDescriptor.AutoCloseInputStream(fd)) {
                byte[] part = new byte[65536];
                for (int n; (n = in.read(part)) > 0; ) {
                    all.write(part, 0, n);
                    if (all.size() > MOST) throw new IOException("Too big to be ours");
                }
            }
            JSObject r = new JSObject();
            r.put("text", new String(all.toByteArray(), StandardCharsets.UTF_8));
            return r;
        });
    }

    @PluginMethod
    public void write(PluginCall call) {
        byte[] text = call.getString("text", "").getBytes(StandardCharsets.UTF_8);
        on(call, (uri, stop) -> {
            ParcelFileDescriptor fd;
            // Storage apps disagree about which of these means "replace what's there".
            try {
                fd = resolver().openFileDescriptor(uri, "wt", stop);
            } catch (IllegalArgumentException | UnsupportedOperationException e) {
                fd = resolver().openFileDescriptor(uri, "rwt", stop);
            }
            if (fd == null) throw new FileNotFoundException();
            try (FileOutputStream out = new ParcelFileDescriptor.AutoCloseOutputStream(fd)) {
                out.write(text);
                out.flush();
                try {
                    out.getChannel().truncate(text.length);
                } catch (Exception e) {
                    // A stream that can't be cut short was started empty.
                }
            }
            return new JSObject();
        });
    }

    @PluginMethod
    public void forget(PluginCall call) {
        try {
            resolver().releasePersistableUriPermission(Uri.parse(call.getString("uri", "")), BOTH);
        } catch (Exception e) {
            // Already gone.
        }
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        files.shutdown();
        super.handleOnDestroy();
    }
}
