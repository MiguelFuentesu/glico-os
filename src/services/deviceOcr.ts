import { Capacitor, registerPlugin } from '@capacitor/core';
import {
  parseNutritionLabelText,
  type ParsedNutritionLabel,
} from '../domain/nutritionLabelParser';

interface NutritionOcrPluginInterface {
  recognizeText(options: { base64Jpeg: string }): Promise<{
    text: string;
    lines: string[];
  }>;
}

const NutritionOcr = registerPlugin<NutritionOcrPluginInterface>('NutritionOcr');

export type DeviceOcrScanResult =
  | {
      ok: true;
      parsed: ParsedNutritionLabel;
    }
  | {
      ok: false;
      error: string;
    };

/**
 * Runs on-device ML Kit text recognition on Android (0 API keys, 100% offline)
 * and parses Nutrition Facts + Ingredients into per-100g values.
 */
export async function scanNutritionLabelOnDevice(
  base64Jpeg: string
): Promise<DeviceOcrScanResult> {
  if (!Capacitor.isNativePlatform()) {
    return {
      ok: false,
      error:
        'El lector OCR por cámara sin API Keys corre nativamente en la app Android. En navegador web puedes buscar el producto gratis en Open Food Facts o ingresar los valores por 100 g.',
    };
  }

  try {
    const res = await NutritionOcr.recognizeText({ base64Jpeg });
    const text = res.text?.trim() ?? '';
    if (!text) {
      return {
        ok: false,
        error:
          'No se detectó texto legible en la fotografía. Acerca la cámara con buena luz a la tabla nutricional.',
      };
    }

    const parsed = parseNutritionLabelText(text);
    if (parsed.detectedFields === 0) {
      return {
        ok: false,
        error:
          'Se leyó texto de la foto, pero no se identificaron filas nutricionales estándar. Puedes ajustar la toma o completar manualmente.',
      };
    }

    return { ok: true, parsed };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'No se pudo procesar la lectura OCR en el dispositivo.',
    };
  }
}
