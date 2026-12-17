package com.glicoos.app;

import android.Manifest;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

@CapacitorPlugin(
    name = "DeviceSteps",
    permissions = {
        @Permission(
            alias = "activity",
            strings = { Manifest.permission.ACTIVITY_RECOGNITION }
        )
    }
)
public class DeviceStepsPlugin extends Plugin {

    private static final String PREFS_NAME = "glico_steps_prefs";
    private static final String KEY_BASELINE_DATE = "baseline_date";
    private static final String KEY_BASELINE_STEPS = "baseline_steps";
    private static final String KEY_LAST_TODAY_STEPS = "last_today_steps";

    @PluginMethod
    public void hasStepPermission(PluginCall call) {
        boolean granted =
            Build.VERSION.SDK_INT < Build.VERSION_CODES.Q ||
            getPermissionState("activity") == PermissionState.GRANTED;
        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    @PluginMethod
    public void getTodaySteps(PluginCall call) {
        if (
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q &&
            getPermissionState("activity") != PermissionState.GRANTED
        ) {
            requestPermissionForAlias("activity", call, "activityPermsCallback");
            return;
        }
        readStepCounterSensor(call);
    }

    @PermissionCallback
    private void activityPermsCallback(PluginCall call) {
        if (
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q &&
            getPermissionState("activity") != PermissionState.GRANTED
        ) {
            call.reject(
                "Permiso de Actividad Física requerido para leer el podómetro del teléfono."
            );
            return;
        }
        readStepCounterSensor(call);
    }

    private void readStepCounterSensor(PluginCall call) {
        SensorManager sensorManager = (SensorManager) getContext()
            .getSystemService(Context.SENSOR_SERVICE);
        if (sensorManager == null) {
            call.reject("Servicio de sensores no disponible en este dispositivo.");
            return;
        }

        Sensor stepCounter = sensorManager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
        boolean healthConnect = isHealthConnectAvailable();

        if (stepCounter == null) {
            call.reject(
                "Este equipo no expone sensor hardware de podómetro (TYPE_STEP_COUNTER)."
            );
            return;
        }

        final Handler handler = new Handler(Looper.getMainLooper());
        final boolean[] completed = { false };

        final SensorEventListener[] listenerHolder = new SensorEventListener[1];
        final Runnable timeoutRunnable = () -> {
            if (completed[0]) return;
            completed[0] = true;
            if (listenerHolder[0] != null) {
                sensorManager.unregisterListener(listenerHolder[0]);
            }
            SharedPreferences prefs = getContext()
                .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            String today = getTodayDateKey();
            String savedDate = prefs.getString(KEY_BASELINE_DATE, "");
            int cached = today.equals(savedDate) ? prefs.getInt(KEY_LAST_TODAY_STEPS, 0) : 0;

            JSObject ret = new JSObject();
            ret.put("steps", cached);
            ret.put("rawSensorTotal", -1);
            ret.put("source", "android_step_sensor_cached");
            ret.put("healthConnectAvailable", healthConnect);
            call.resolve(ret);
        };

        SensorEventListener listener = new SensorEventListener() {
            @Override
            public void onSensorChanged(SensorEvent event) {
                if (completed[0] || event.values == null || event.values.length == 0) {
                    return;
                }
                completed[0] = true;
                handler.removeCallbacks(timeoutRunnable);
                sensorManager.unregisterListener(this);

                int rawTotal = Math.round(event.values[0]);
                int todaySteps = computeAndPersistTodaySteps(rawTotal);

                JSObject ret = new JSObject();
                ret.put("steps", todaySteps);
                ret.put("rawSensorTotal", rawTotal);
                ret.put("source", "android_step_sensor");
                ret.put("healthConnectAvailable", healthConnect);
                call.resolve(ret);
            }

            @Override
            public void onAccuracyChanged(Sensor sensor, int accuracy) {}
        };

        listenerHolder[0] = listener;
        boolean registered = sensorManager.registerListener(
            listener,
            stepCounter,
            SensorManager.SENSOR_DELAY_NORMAL
        );

        if (!registered) {
            call.reject("No se pudo iniciar la lectura del sensor de pasos.");
            return;
        }

        handler.postDelayed(timeoutRunnable, 2500);
    }

    private int computeAndPersistTodaySteps(int rawTotal) {
        SharedPreferences prefs = getContext()
            .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String today = getTodayDateKey();
        String savedDate = prefs.getString(KEY_BASELINE_DATE, "");
        int savedBaseline = prefs.getInt(KEY_BASELINE_STEPS, -1);

        int baseline;
        if (!today.equals(savedDate) || savedBaseline < 0 || rawTotal < savedBaseline) {
            // New day or device rebooted (hardware counter reset): anchor today's baseline
            baseline = rawTotal;
            prefs
                .edit()
                .putString(KEY_BASELINE_DATE, today)
                .putInt(KEY_BASELINE_STEPS, baseline)
                .putInt(KEY_LAST_TODAY_STEPS, 0)
                .apply();
            return 0;
        }

        int todaySteps = Math.max(0, rawTotal - savedBaseline);
        prefs.edit().putInt(KEY_LAST_TODAY_STEPS, todaySteps).apply();
        return todaySteps;
    }

    private String getTodayDateKey() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    }

    private boolean isHealthConnectAvailable() {
        if (Build.VERSION.SDK_INT >= 34) {
            return true;
        }
        try {
            getContext()
                .getPackageManager()
                .getPackageInfo("com.google.android.apps.healthdata", 0);
            return true;
        } catch (PackageManager.NameNotFoundException e) {
            return false;
        }
    }
}
