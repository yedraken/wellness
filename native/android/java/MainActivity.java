package app.yedraken.wellness;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(FocusGuardPlugin.class);
        registerPlugin(VoicePlugin.class);
        registerPlugin(SyncFilePlugin.class);
        super.onCreate(savedInstanceState);
    }

    @Override
    public void onResume() {
        super.onResume();
        FocusGuardService.onScreen();
    }
}
