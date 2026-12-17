import type { FoodItem, MealWindow } from '../types/core';
import { normalizeForAudit } from './foodAudit';
import { getPrimaryUnitWeightGrams } from './portions';

export interface ParsedVoiceMealItem {
  food: FoodItem;
  grams: number;
  matchedText: string;
}

export interface VoiceParseResult {
  window: MealWindow | null;
  items: ParsedVoiceMealItem[];
  unmatchedSegments: string[];
  rawTranscript: string;
}

const SPANISH_NUMBER_WORDS: Record<string, number> = {
  un: 1,
  uno: 1,
  una: 1,
  medio: 0.5,
  media: 0.5,
  cuarto: 0.25,
  dos: 2,
  tres: 3,
  cuatro: 4,
  cinco: 5,
  seis: 6,
  siete: 7,
  ocho: 8,
  nueve: 9,
  diez: 10,
  once: 11,
  doce: 12,
  trece: 13,
  catorce: 14,
  quince: 15,
  veinte: 20,
  veinticinco: 25,
  treinta: 30,
  cuarenta: 40,
  cincuenta: 50,
  sesenta: 60,
  setenta: 70,
  ochenta: 80,
  noventa: 90,
  cien: 100,
  ciento: 100,
  doscientos: 200,
  doscientas: 200,
  trescientos: 300,
  trescientas: 300,
  cuatrocientos: 400,
  cuatrocientas: 400,
  quinientos: 500,
  quinientas: 500,
  seiscientos: 600,
  setecientos: 700,
  ochocientos: 800,
  novecientos: 900,
};

const STOP_WORDS = new Set([
  'registra',
  'registrar',
  'agrega',
  'agregar',
  'anota',
  'anotar',
  'comi',
  'de',
  'del',
  'la',
  'el',
  'los',
  'las',
  'en',
  'para',
  'con',
  'por',
  'gramos',
  'gramo',
  'gr',
  'g',
  'ml',
  'mililitros',
  'unidades',
  'unidad',
  'porcion',
  'porciones',
]);

const WINDOW_PATTERNS: Array<{ pattern: RegExp; window: MealWindow }> = [
  { pattern: /\b(pre\s*-?\s*entreno|antes de entrenar)\b/, window: 'PRE_WORKOUT' },
  { pattern: /\b(intra\s*-?\s*entreno|durante el entreno)\b/, window: 'INTRA_WORKOUT' },
  { pattern: /\b(post\s*-?\s*entreno|despues de entrenar)\b/, window: 'POST_WORKOUT' },
  { pattern: /\b(desayuno|desayunar)\b/, window: 'BREAKFAST' },
  { pattern: /\b(almuerzo|almorzar|comida)\b/, window: 'LUNCH' },
  { pattern: /\b(cena|cenar|once)\b/, window: 'DINNER' },
  { pattern: /\b(snack|colacion|merienda)\b/, window: 'SNACK' },
];

export function detectMealWindow(normalizedText: string): {
  window: MealWindow | null;
  cleanedText: string;
} {
  for (const { pattern, window } of WINDOW_PATTERNS) {
    if (pattern.test(normalizedText)) {
      const cleanedText = normalizedText
        .replace(pattern, ' ')
        .replace(/\b(en el|en la|para el|para la|de)\s*$/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      return { window, cleanedText };
    }
  }
  return { window: null, cleanedText: normalizedText };
}

function parseSpokenQuantity(segment: string): {
  quantity: number | null;
  isExplicitWeightUnit: boolean;
  remainder: string;
} {
  let working = segment
    .replace(/^(registra|registrar|agrega|agregar|anota|anotar|comi)\s+/i, '')
    .trim();

  // Handle "medio kilo" / "1/2 kilo"
  if (/\bmedio\s+kilo\b/.test(working)) {
    return {
      quantity: 500,
      isExplicitWeightUnit: true,
      remainder: working.replace(/\bmedio\s+kilo(\s+de)?\b/, '').trim(),
    };
  }

  // Handle numeric digits e.g. "200 g", "150 gramos", "2 huevos"
  const numericMatch = working.match(
    /^(\d+(?:[.,]\d+)?)\s*(kg|kilos?|g|gr|gramos?|ml|mililitros?)?\b/
  );
  if (numericMatch) {
    const rawNum = Number(numericMatch[1].replace(',', '.'));
    const unit = numericMatch[2] ?? '';
    const isKg = /^k/i.test(unit);
    const isExplicitWeightUnit = unit.length > 0;
    const quantity = isKg ? rawNum * 1000 : rawNum;
    const remainder = working.slice(numericMatch[0].length).replace(/^de\s+/, '').trim();
    return { quantity, isExplicitWeightUnit, remainder };
  }

  // Handle Spanish spoken numbers (e.g. "doscientos gramos", "ciento cincuenta de arroz")
  const tokens = working.split(' ');
  let total = 0;
  let consumedTokens = 0;

  for (let i = 0; i < tokens.length && i < 4; i += 1) {
    const tok = tokens[i];
    if (tok === 'y' && total > 0 && i + 1 < tokens.length && SPANISH_NUMBER_WORDS[tokens[i + 1]]) {
      consumedTokens += 1;
      continue;
    }
    const val = SPANISH_NUMBER_WORDS[tok];
    if (val !== undefined) {
      total += val;
      consumedTokens += 1;
    } else {
      break;
    }
  }

  if (consumedTokens > 0 && total > 0) {
    let rest = tokens.slice(consumedTokens).join(' ');
    const unitMatch = rest.match(/^(kg|kilos?|g|gr|gramos?|ml|mililitros?)\b\s*/);
    let isExplicitWeightUnit = false;
    if (unitMatch) {
      isExplicitWeightUnit = true;
      if (/^k/i.test(unitMatch[1])) {
        total *= 1000;
      }
      rest = rest.slice(unitMatch[0].length);
    }
    rest = rest.replace(/^de\s+/, '').trim();
    return { quantity: total, isExplicitWeightUnit, remainder: rest };
  }

  return { quantity: null, isExplicitWeightUnit: false, remainder: working };
}

function scoreFoodMatch(phrase: string, food: FoodItem): number {
  const normPhrase = normalizeForAudit(phrase);
  const normFood = normalizeForAudit(food.name);
  if (!normPhrase) return 0;
  if (normFood === normPhrase) return 1000;
  if (normFood.includes(normPhrase)) return 700 - (normFood.length - normPhrase.length);

  const phraseTokens = normPhrase
    .split(/[\s/()-]+/)
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
  const foodTokens = normFood
    .split(/[\s/()-]+/)
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));

  if (phraseTokens.length === 0) return 0;

  let hits = 0;
  for (const pt of phraseTokens) {
    if (foodTokens.some((ft) => ft === pt || ft.startsWith(pt) || pt.startsWith(ft))) {
      hits += 1;
    }
  }
  if (hits === 0) return 0;

  const coverage = hits / phraseTokens.length;
  const specificity = hits / foodTokens.length;
  return coverage * 400 + specificity * 100;
}

function findBestFoodMatch(phrase: string, catalog: FoodItem[]): FoodItem | null {
  let bestFood: FoodItem | null = null;
  let bestScore = 0;

  for (const food of catalog) {
    const score = scoreFoodMatch(phrase, food);
    if (score > bestScore) {
      bestScore = score;
      bestFood = food;
    }
  }

  return bestScore >= 200 ? bestFood : null;
}

/**
 * Pure local Spanish voice command parser ("Modo Cocina", es-CL / es-ES).
 * Runs 100% offline ($0, 0 AI tokens).
 */
export function parseSpanishVoiceCommand(
  rawTranscript: string,
  catalog: FoodItem[]
): VoiceParseResult {
  const normalized = normalizeForAudit(rawTranscript);
  if (!normalized) {
    return { window: null, items: [], unmatchedSegments: [], rawTranscript };
  }

  const { window, cleanedText } = detectMealWindow(normalized);

  // Split by comma, " y " (when followed by a number/quantity), or " mas "
  const segments = cleanedText
    .split(/,|\bmas\b|\by\b(?=\s+(?:\d|un|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|quince|veinte|treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa|cien|ciento|doscientos|trescientos|cuatrocientos|quinientos|medio|media|cuarto))/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  const items: ParsedVoiceMealItem[] = [];
  const unmatchedSegments: string[] = [];

  for (const segment of segments) {
    const { quantity, isExplicitWeightUnit, remainder } = parseSpokenQuantity(segment);
    const foodPhrase = remainder.replace(/\b(en el|en la|para el|para la)\s*$/g, '').trim();
    const matchedFood = findBestFoodMatch(foodPhrase, catalog);

    if (!matchedFood) {
      unmatchedSegments.push(segment);
      continue;
    }

    const unitWeight = getPrimaryUnitWeightGrams(matchedFood);
    let grams = 100;
    if (quantity !== null && quantity > 0) {
      if (!isExplicitWeightUnit && unitWeight && quantity <= 20) {
        grams = Math.round(quantity * unitWeight);
      } else {
        grams = Math.round(quantity);
      }
    } else if (unitWeight) {
      grams = unitWeight;
    }

    items.push({
      food: matchedFood,
      grams: Math.max(1, Math.min(3000, grams)),
      matchedText: segment,
    });
  }

  return {
    window,
    items,
    unmatchedSegments,
    rawTranscript,
  };
}
