package com.lifeos.app;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Draw behind the system bars and let Capacitor's SystemBars insets
        // handling keep the web content inside the safe area.
        EdgeToEdge.enable(this);
    }
}
