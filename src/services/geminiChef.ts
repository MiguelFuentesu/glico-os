import { hasAiConsent } from './credentials';
import type { ChefContextWindow, ChefRecipeOption, MacroGap } from '../domain/macroChef';
import type { PantryItem } from '../types/core';
import { geminiChefResponseSchema } from '../types/schemas';

export type GeminiChefResult =
  | {
      ok: true;
      recipes: ChefRecipeOption[];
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

function extractCandidateText(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const candidates = (payload as { candidates?: unknown[] }).candidates;
  if (!Array.isArray(candidates) || candidates.length === 0) return null;
  const first = candidates[0] as { content?: { parts?: Array<{ text?: unknown }> } };
  const text = first?.content?.parts?.[0]?.text;
  return typeof text === 'string' ? text : null;
}

export async function generateChefRecipesWithGemini(params: {
  gap: MacroGap;
  pantry: PantryItem[];
  contextWindow: ChefContextWindow;
  apiKey: string;
  fetchImpl?: typeof fetch;
  consentGranted?: boolean;
}): Promise<GeminiChefResult> {
  const consentOk = params.consentGranted ?? hasAiConsent();
  if (!consentOk) {
    return {
      ok: false,
      requiresConsent: true,
      error: 'Se requiere consentimiento explícito antes de consultar a Google Gemini.',
    };
  }

  const trimmedKey = params.apiKey.trim();
  if (!trimmedKey) {
    return {
      ok: false,
      error: 'Configura tu GEMINI_API_KEY en Ajustes BYOK para usar el Chef IA.',
    };
  }

  const available = params.pantry
    .filter((p) => p.currentStockGrams >= 5)
    .slice(0, 25)
    .map((p) => `${p.foodId}|${p.foodName}:${p.currentStockGrams}g`);

  if (available.length === 0) {
    return {
      ok: false,
      error: 'Agrega stock a tu Despensa Viva antes de generar recetas.',
    };
  }

  const windowConstraint =
    params.contextWindow === 'PRE_WORKOUT'
      ? 'Contexto PRE_WORKOUT: prioriza carbos de digestión rápida, grasas <2g totales y proteína <=10g.'
      : params.contextWindow === 'POST_WORKOUT'
        ? 'Contexto POST_WORKOUT: prioriza carbos complejos + proteína magra (~50g si el presupuesto alcanza) y grasas moderadas.'
        : 'Contexto GENERAL: cuadra los macros restantes con margen <=5g sin exceder el stock.';

  const prompt = [
    'Eres el Chef Algorítmico Tetris de Macros de GLICO OS.',
    `Brecha restante hoy: ${params.gap.calories} kcal, ${params.gap.protein}g P, ${params.gap.carbs}g C, ${params.gap.fats}g G.`,
    windowConstraint,
    `Stock disponible (foodId|nombre:gramos): ${available.join('; ')}.`,
    'Genera 2 recetas rápidas (<15 min) usando SOLO ingredientes del stock disponible sin exceder los gramos de cada uno.',
    'Responde SOLO JSON válido:',
    '{"recipes":[{"title":"string","prepMinutes":10,"ingredients":[{"foodId":"string","foodName":"string","grams":100}],"macros":{"calories":400,"protein":35,"carbs":45,"fats":8},"steps":["Paso 1","Paso 2"]}]}',
  ].join(' ');

  const fetchFn = params.fetchImpl ?? fetch;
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
          temperature: 0.2,
        },
      }),
    });
  } catch {
    return {
      ok: false,
      error: 'Sin conexión para Gemini Chef. Usa las recetas del Motor Heurístico Offline.',
    };
  }

  if (!response.ok) {
    return {
      ok: false,
      error: `Gemini Chef respondió HTTP ${response.status}. Usa el Motor Heurístico Offline.`,
    };
  }

  let bodyJson: unknown;
  try {
    bodyJson = await response.json();
  } catch {
    return { ok: false, error: 'Respuesta inválida de Gemini Chef.' };
  }

  const candidateText = extractCandidateText(bodyJson);
  if (!candidateText) {
    return { ok: false, error: 'Gemini Chef no devolvió recetas.' };
  }

  let modelJson: unknown;
  try {
    modelJson = JSON.parse(extractJsonText(candidateText));
  } catch {
    return { ok: false, error: 'Formato JSON inválido desde Gemini Chef.' };
  }

  const validated = geminiChefResponseSchema.safeParse(modelJson);
  if (!validated.success) {
    return { ok: false, error: 'Las recetas generadas no cumplieron el esquema de seguridad.' };
  }

  const recipes: ChefRecipeOption[] = validated.data.recipes.map((r, idx) => ({
    id: `gemini-chef-${idx + 1}`,
    title: r.title,
    prepMinutes: r.prepMinutes,
    ingredients: r.ingredients,
    macros: {
      calories: Math.round(r.macros.calories),
      protein: Math.round(r.macros.protein * 10) / 10,
      carbs: Math.round(r.macros.carbs * 10) / 10,
      fats: Math.round(r.macros.fats * 10) / 10,
    },
    marginDelta: {
      protein: Math.round((r.macros.protein - params.gap.protein) * 10) / 10,
      carbs: Math.round((r.macros.carbs - params.gap.carbs) * 10) / 10,
      fats: Math.round((r.macros.fats - params.gap.fats) * 10) / 10,
    },
    steps: r.steps,
    source: 'GEMINI_BYOK',
  }));

  return { ok: true, recipes };
}
