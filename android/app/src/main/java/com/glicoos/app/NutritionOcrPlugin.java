package com.glicoos.app;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Rect;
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
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@CapacitorPlugin(name = "NutritionOcr")
public class NutritionOcrPlugin extends Plugin {

    private static final class LineBox {
        final String text;
        final int left;
        final float centerY;
        final float height;

        LineBox(String text, Rect box) {
            this.text = text;
            this.left = box != null ? box.left : 0;
            this.centerY = box != null ? (box.top + box.bottom) / 2.0f : 0.0f;
            this.height = box != null ? Math.max(12.0f, box.height()) : 20.0f;
        }
    }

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
                List<LineBox> collected = new ArrayList<>();
                for (Text.TextBlock block : visionText.getTextBlocks()) {
                    for (Text.Line line : block.getLines()) {
                        String txt = line.getText() != null ? line.getText().trim() : "";
                        if (!txt.isEmpty()) {
                            collected.add(new LineBox(txt, line.getBoundingBox()));
                        }
                    }
                }

                List<String> reconstructedRows = reconstructGeometricRows(collected);
                String joinedText = String.join("\n", reconstructedRows);
                if (joinedText.trim().isEmpty() && visionText.getText() != null) {
                    joinedText = visionText.getText();
                }

                JSObject result = new JSObject();
                result.put("text", joinedText);
                JSArray linesArray = new JSArray();
                for (String row : reconstructedRows) {
                    linesArray.put(row);
                }
                result.put("lines", linesArray);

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

    private List<String> reconstructGeometricRows(List<LineBox> items) {
        if (items.isEmpty()) {
            return Collections.emptyList();
        }

        List<LineBox> sorted = new ArrayList<>(items);
        sorted.sort((a, b) -> Float.compare(a.centerY, b.centerY));

        List<List<LineBox>> clusters = new ArrayList<>();
        for (LineBox item : sorted) {
            if (clusters.isEmpty()) {
                List<LineBox> row = new ArrayList<>();
                row.add(item);
                clusters.add(row);
                continue;
            }

            List<LineBox> lastRow = clusters.get(clusters.size() - 1);
            float avgY = 0.0f;
            float avgH = 0.0f;
            for (LineBox member : lastRow) {
                avgY += member.centerY;
                avgH += member.height;
            }
            avgY /= lastRow.size();
            avgH /= lastRow.size();

            float tolerance = Math.max(12.0f, Math.min(avgH, item.height) * 0.65f);
            if (Math.abs(item.centerY - avgY) <= tolerance) {
                lastRow.add(item);
            } else {
                List<LineBox> newRow = new ArrayList<>();
                newRow.add(item);
                clusters.add(newRow);
            }
        }

        List<String> rows = new ArrayList<>(clusters.size());
        for (List<LineBox> row : clusters) {
            row.sort((a, b) -> Integer.compare(a.left, b.left));
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < row.size(); i++) {
                if (i > 0) sb.append(" | ");
                sb.append(row.get(i).text);
            }
            rows.add(sb.toString());
        }
        return rows;
    }
}
