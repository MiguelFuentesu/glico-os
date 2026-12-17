package com.glicoos.app;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.Base64;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.Text;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;

@CapacitorPlugin(name = "NutritionOcr")
public class NutritionOcrPlugin extends Plugin {

    @PluginMethod
    public void recognizeText(PluginCall call) {
        String rawBase64 = call.getString("base64Jpeg");
        if (rawBase64 == null || rawBase64.trim().isEmpty()) {
            call.reject("Missing base64Jpeg payload.");
            return;
        }

        String cleanBase64 = rawBase64.trim();
        int commaIndex = cleanBase64.indexOf(',');
        if (commaIndex >= 0 && cleanBase64.startsWith("data:")) {
            cleanBase64 = cleanBase64.substring(commaIndex + 1);
        }

        byte[] bytes;
        try {
            bytes = Base64.decode(cleanBase64, Base64.DEFAULT);
        } catch (IllegalArgumentException err) {
            call.reject("Invalid base64 image data.");
            return;
        }

        final Bitmap bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
        if (bitmap == null) {
            call.reject("Could not decode image bitmap.");
            return;
        }

        InputImage image = InputImage.fromBitmap(bitmap, 0);
        TextRecognizer recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);

        recognizer
            .process(image)
            .addOnSuccessListener(visionText -> {
                JSObject result = new JSObject();
                result.put("text", visionText.getText() != null ? visionText.getText() : "");
                JSArray lines = new JSArray();
                for (Text.TextBlock block : visionText.getTextBlocks()) {
                    for (Text.Line line : block.getLines()) {
                        lines.put(line.getText());
                    }
                }
                result.put("lines", lines);
                if (!bitmap.isRecycled()) {
                    bitmap.recycle();
                }
                call.resolve(result);
            })
            .addOnFailureListener(err -> {
                if (!bitmap.isRecycled()) {
                    bitmap.recycle();
                }
                call.reject("On-device OCR failed: " + err.getMessage());
            });
    }
}
