package com.glicoos.app;

import android.app.Activity;
import android.content.Intent;
import android.speech.RecognizerIntent;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;

@CapacitorPlugin(name = "NativeSpeech")
public class NativeSpeechPlugin extends Plugin {

    @PluginMethod
    public void startDictation(PluginCall call) {
        String lang = call.getString("lang", "es-CL");
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(
            RecognizerIntent.EXTRA_LANGUAGE_MODEL,
            RecognizerIntent.LANGUAGE_MODEL_FREE_FORM
        );
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, lang);
        intent.putExtra(
            RecognizerIntent.EXTRA_PROMPT,
            "Dicta tu comida (ej. 2 huevos y media palta en el desayuno)"
        );
        intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);

        if (intent.resolveActivity(getContext().getPackageManager()) == null) {
            call.reject(
                "No hay servicio de dictado de voz instalado en este teléfono. Activa Google Voz o escribe la frase."
            );
            return;
        }

        startActivityForResult(call, intent, "handleSpeechResult");
    }

    @ActivityCallback
    private void handleSpeechResult(PluginCall call, ActivityResult result) {
        if (call == null) return;

        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
            call.reject("Dictado cancelado o sin audio detectado.");
            return;
        }

        ArrayList<String> matches = result
            .getData()
            .getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
        String transcript =
            matches != null && !matches.isEmpty() && matches.get(0) != null
                ? matches.get(0).trim()
                : "";

        if (transcript.isEmpty()) {
            call.reject("No se reconoció texto en el audio.");
            return;
        }

        JSObject ret = new JSObject();
        ret.put("transcript", transcript);
        call.resolve(ret);
    }
}
