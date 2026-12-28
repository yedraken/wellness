package app.yedraken.wellness;

import android.media.AudioAttributes;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Locale;

/** Reads short lines aloud with the phone's own voice. Android's web view has no speech of its own. */
@CapacitorPlugin(name = "Voice")
public class VoicePlugin extends Plugin {

    private TextToSpeech tts;
    private boolean ready = false;
    private boolean failed = false;
    private String waiting;
    private float waitingRate = 0.95f;
    private float volume = 1f;

    /** The voice takes a moment to start, so the first line waits for it. */
    private void begin() {
        if (tts != null || failed) return;
        try {
            tts = new TextToSpeech(getContext(), (status) -> {
                if (status != TextToSpeech.SUCCESS) {
                    failed = true;
                    return;
                }
                if (tts.setLanguage(Locale.UK) < TextToSpeech.LANG_AVAILABLE) tts.setLanguage(Locale.getDefault());
                tts.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
                ready = true;
                if (waiting != null) say(waiting, waitingRate);
                waiting = null;
            });
        } catch (Exception e) {
            failed = true;
        }
    }

    private void say(String text, float rate) {
        tts.setSpeechRate(rate);
        Bundle how = new Bundle();
        how.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, volume);
        tts.speak(text, TextToSpeech.QUEUE_FLUSH, how, "wellness");
    }

    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text", "");
        float rate = call.getFloat("rate", 0.95f);
        volume = Math.max(0f, Math.min(1f, call.getFloat("volume", 1f)));
        begin();
        if (ready) say(text, rate);
        else {
            waiting = text;
            waitingRate = rate;
        }
        JSObject r = new JSObject();
        r.put("ok", !failed);
        call.resolve(r);
    }

    @PluginMethod
    public void hush(PluginCall call) {
        waiting = null;
        if (ready) tts.stop();
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        if (tts != null) tts.shutdown();
        tts = null;
        ready = false;
        super.handleOnDestroy();
    }
}
