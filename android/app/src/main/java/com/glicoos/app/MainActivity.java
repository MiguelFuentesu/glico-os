package com.glicoos.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(NutritionOcrPlugin.class);
        registerPlugin(NativeSpeechPlugin.class);
        registerPlugin(DeviceStepsPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
