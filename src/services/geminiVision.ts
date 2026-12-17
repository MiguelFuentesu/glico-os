import { z } from 'zod';
import { hasAiConsent } from './credentials';
import {
  geminiNutritionLabelSchema,
  geminiVisionResponseSchema,
  geminiVoiceFallbackSchema,
} from '../types/schemas';

export type GeminiVisionItem = z.infer<typeof geminiVisionResponseSchema>['items'][number];
export type GeminiNutritionLabelData = z.infer<typeof geminiNutritionLabelSchema>;

export type GeminiVisionResult =
  | {
      ok: true;
      items: GeminiVisionItem[];
      notes?: string;
    }
  | {
      ok: false;
      error: string;
      requiresConsent?: boolean;
    };

export type GeminiVoiceFallbackResult =
  | {
      ok: true;
      data: z.infer<typeof geminiVoiceFallbackSchema>;
    }
  | {
      ok: false;
      error: string;
      requiresConsent?: boolean;
    };

export type GeminiNutritionLabelResult =
  | {
      ok: true;
      label: GeminiNutritionLabelData;
    }
  | {
      ok: false;
      error: string;
      requiresConsent?: boolean;
    };

const GEMINI_MODEL_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

function extractJsonText(rawText: string): string {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

function extractGeminiCandidateText(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const candidates = (payload as { candidates?: unknown[] }).candidates;
  if (!Array.isArray(candidates) || candidates.length === 0) return null;
  const first = candidates[0] as {
    content?: { parts?: Array<{ text?: unknown }> };
  };
  const parts = first?.content?.parts;
  if (!Array.isArray(parts) || parts.length === 0) return null;
  const text = parts[0]?.text;
  return typeof text === 'string' ? text : null;
}

export async function analyzePlateWithGemini(params: {
  base64Jpeg: string;
  apiKey: string;
  fetchImpl?: typeof fetch;
  consentGranted?: boolean;
}): Promise<GeminiVisionResult> {
  const consentOk = params.consentGranted ?? hasAiConsent();
  if (!consentOk) {
    return {
      ok: false,
      requiresConsent: true,
      error: 'Se requiere consentimiento explícito antes de enviar imágenes a Google Gemini.',
    };
  }

  const trimmedKey = params.apiKey.trim();
  if (!trimmedKey) {
    return {
      ok: false,
      error: 'Configura tu GEMINI_API_KEY en Ajustes BYOK antes de analizar fotos.',
    };
  }

  const fetchFn = params.fetchImpl ?? fetch;
  const prompt = [
    'Eres un analizador nutricional preciso para GLICO OS.',
    'Analiza los alimentos visibles en el plato y devuelve ÚNICAMENTE un JSON válido con este esquema exacto:',
    '{"items":[{"name":"string","estimatedGrams":number,"calories":number,"protein":number,"carbs":number,"fats":number,"confidence":number}],"notes":"string opcional"}',
    'Reglas: macros totales correspondientes al gramaje estimado de cada ingrediente, valores >= 0, confidence entre 0 y 1, en español.',
  ].join(' ');

  let response: Response;
  try {
    response = await fetchFn(GEMINI_MODEL_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': trimmedKey,
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: 'image/jpeg',
                  data: params.base64Jpeg,
                },
              },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.1,
        },
      }),
    });
  } catch {
    return {
      ok: false,
      error: 'Error de red al conectar con Gemini API. Puedes registrar tu comida manualmente.',
    };
  }

  if (!response.ok) {
    return {
      ok: false,
      error:
        response.status === 401 || response.status === 403
          ? 'Clave de Gemini rechazada o sin permisos (HTTP ' + response.status + ').'
          : `Gemini API respondió HTTP ${response.status}.`,
    };
  }

  let rawResponseJson: unknown;
  try {
    rawResponseJson = await response.json();
  } catch {
    return {
      ok: false,
      error: 'Respuesta no JSON desde Gemini API.',
    };
  }

  const candidateText = extractGeminiCandidateText(rawResponseJson);
  if (!candidateText) {
    return {
      ok: false,
      error: 'Gemini no devolvió contenido analizable para esta imagen.',
    };
  }

  let parsedModelJson: unknown;
  try {
    parsedModelJson = JSON.parse(extractJsonText(candidateText));
  } catch {
    return {
      ok: false,
      error: 'La respuesta de Gemini no es JSON válido. Intenta con otra foto o registro manual.',
    };
  }

  const validated = geminiVisionResponseSchema.safeParse(parsedModelJson);
  if (!validated.success) {
    return {
      ok: false,
      error: 'La estimación de Gemini excedió límites fisiológicos o formato esperado.',
    };
  }

  return {
    ok: true,
    items: validated.data.items,
    notes: validated.data.notes,
  };
}

export async function parseVoiceWithGeminiFallback(params: {
  transcript: string;
  catalogNames: string[];
  apiKey: string;
  fetchImpl?: typeof fetch;
  consentGranted?: boolean;
}): Promise<GeminiVoiceFallbackResult> {
  const consentOk = params.consentGranted ?? hasAiConsent();
  if (!consentOk) {
    return {
      ok: false,
      requiresConsent: true,
      error: 'Se requiere consentimiento explícito antes de enviar texto a Google Gemini.',
    };
  }

  const trimmedKey = params.apiKey.trim();
  if (!trimmedKey) {
    return {
      ok: false,
      error: 'Falta GEMINI_API_KEY en Ajustes BYOK.',
    };
  }

  const fetchFn = params.fetchImpl ?? fetch;
  const prompt = [
    'Extrae los alimentos, gramos y ventana de esta frase en español:',
    `"${params.transcript}"`,
    'Ventanas posibles: BREAKFAST, PRE_WORKOUT, INTRA_WORKOUT, POST_WORKOUT, LUNCH, DINNER, SNACK o null.',
    `Catálogo sugerido: ${params.catalogNames.slice(0, 30).join(', ')}.`,
    'Responde SOLO JSON: {"window": "LUNCH" | null, "items": [{"foodName": "string", "grams": number}]}',
  ].join(' ');

  let response: Response;
  try {
    response = await fetchFn(GEMINI_MODEL_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': trimmedKey,
      },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.1,
        },
      }),
    });
  } catch {
    return { ok: false, error: 'Error de red al consultar Gemini.' };
  }

  if (!response.ok) {
    return { ok: false, error: `Gemini respondió HTTP ${response.status}.` };
  }

  let bodyJson: unknown;
  try {
    bodyJson = await response.json();
  } catch {
    return { ok: false, error: 'Respuesta inválida de Gemini.' };
  }

  const candidateText = extractGeminiCandidateText(bodyJson);
  if (!candidateText) {
    return { ok: false, error: 'Sin texto en respuesta de Gemini.' };
  }

  let modelJson: unknown;
  try {
    modelJson = JSON.parse(extractJsonText(candidateText));
  } catch {
    return { ok: false, error: 'Formato JSON inválido en respuesta de voz.' };
  }

  const validated = geminiVoiceFallbackSchema.safeParse(modelJson);
  if (!validated.success) {
    return { ok: false, error: 'La respuesta de Gemini no cumple el esquema esperado.' };
  }

  return { ok: true, data: validated.data };
}

/**
 * Extracts normalized per-100g nutrition facts and ingredients from a photographed
 * packaged food Nutrition Facts label using Gemini 2.5 Flash.
 */
export async function analyzeNutritionLabelWithGemini(params: {
  base64Jpeg: string;
  apiKey: string;
  fetchImpl?: typeof fetch;
  consentGranted?: boolean;
}): Promise<GeminiNutritionLabelResult> {
  const consentOk = params.consentGranted ?? hasAiConsent();
  if (!consentOk) {
    return {
      ok: false,
      requiresConsent: true,
      error: 'Se requiere consentimiento explícito antes de enviar la etiqueta a Google Gemini.',
    };
  }

  const trimmedKey = params.apiKey.trim();
  if (!trimmedKey) {
    return {
      ok: false,
      error:
        'Falta tu GEMINI_API_KEY en Ajustes BYOK para leer etiquetas por foto. Puedes ingresar los valores manualmente a costo $0.',
    };
  }

  const fetchFn = params.fetchImpl ?? fetch;
  const prompt = [
    'Eres un lector OCR nutricional preciso para GLICO OS.',
    'Lee la tabla de Información Nutricional y la lista de Ingredientes del envase fotografiado.',
    'Convierte y normaliza OBLIGATORIAMENTE todos los valores nutricionales estrictamente por cada 100g o 100ml (si la etiqueta viene por porción, calcula la proporción exacta a 100g/100ml).',
    'Devuelve ÚNICAMENTE un JSON válido con este esquema exacto:',
    '{"name":"string","brand":"string opcional","aisle":"CARNICERIA_PESCADERIA|LACTEOS_HUEVOS|FRUTAS_VERDURAS|DESPENSA_SECOS|PANADERIA|SUPLEMENTOS|OTROS","caloriesPer100g":number,"proteinPer100g":number,"carbsPer100g":number,"fatsPer100g":number,"fiberPer100g":number opcional,"sugarsPer100g":number opcional,"servingSizeGrams":number opcional,"ingredientsText":"string opcional en español","confidence":number}',
  ].join(' ');

  let response: Response;
  try {
    response = await fetchFn(GEMINI_MODEL_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': trimmedKey,
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: 'image/jpeg',
                  data: params.base64Jpeg,
                },
              },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.1,
        },
      }),
    });
  } catch {
    return {
      ok: false,
      error: 'Error de red al conectar con Gemini API. Ingresa los datos manualmente.',
    };
  }

  if (!response.ok) {
    return {
      ok: false,
      error:
        response.status === 401 || response.status === 403
          ? `Clave de Gemini rechazada o sin permisos (HTTP ${response.status}).`
          : `Gemini API respondió HTTP ${response.status}.`,
    };
  }

  let rawJson: unknown;
  try {
    rawJson = await response.json();
  } catch {
    return { ok: false, error: 'Respuesta inválida desde Gemini API.' };
  }

  const candidateText = extractGeminiCandidateText(rawJson);
  if (!candidateText) {
    return { ok: false, error: 'No se pudo leer la etiqueta en la fotografía.' };
  }

  let modelJson: unknown;
  try {
    modelJson = JSON.parse(extractJsonText(candidateText));
  } catch {
    return { ok: false, error: 'Gemini devolvió un JSON inválido al leer la etiqueta.' };
  }

  const validated = geminiNutritionLabelSchema.safeParse(modelJson);
  if (!validated.success) {
    return {
      ok: false,
      error: 'Los valores leídos exceden límites nutricionales plausibles.',
    };
  }

  return { ok: true, label: validated.data };
}
