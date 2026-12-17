import { sanitizeExternalText } from '../types/schemas';

export interface ParsedNutritionLabel {
  caloriesPer100g?: number;
  proteinPer100g?: number;
  carbsPer100g?: number;
  fatsPer100g?: number;
  fiberPer100g?: number;
  sugarsPer100g?: number;
  servingSizeGrams?: number;
  ingredientsText?: string;
  normalizedFromServing: boolean;
  detectedFields: number;
  rawText: string;
}

function normalizeOcrLine(raw: string): string {
  return raw
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/[|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripAccentsLower(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function extractNumbers(text: string): number[] {
  const matches = text.match(/\d+(?:\.\d+)?/g);
  if (!matches) return [];
  return matches.map((m) => Number(m)).filter((n) => Number.isFinite(n));
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function roundOne(value: number): number {
  return Math.round(value * 10) / 10;
}

function pickColumnValue(numbers: number[], col100Index: 0 | 1): number | undefined {
  if (numbers.length === 0) return undefined;
  if (numbers.length === 1) return numbers[0];
  return col100Index === 1 ? numbers[1] : numbers[0];
}

function detectServingSizeGrams(normalizedLines: string[]): number | undefined {
  for (const line of normalizedLines) {
    const low = stripAccentsLower(line);
    if (!/\b(porcion|tamano de la porcion|serving size)\b/.test(low)) continue;
    if (/\bporciones\s+por\s+envase\b/.test(low)) continue;

    // 1. Standard format: "Porcion: 60 g" or "Porcion 200 ml"
    const standardMatch = low.match(/(\d+(?:\.\d+)?)\s*(g|gr|ml)\b/);
    if (standardMatch) {
      const val = Number(standardMatch[1]);
      if (Number.isFinite(val) && val >= 1 && val <= 5000) {
        return Math.round(val);
      }
    }

    // 2. Unit-in-parentheses format: "Porcion: 1 1/2 cucharadas de mezcla en polvo (g) | 16"
    if (/\((g|gr|ml)\)/.test(low)) {
      const parenIdx = low.search(/\((g|gr|ml)\)/);
      const tailNums = extractNumbers(low.slice(parenIdx));
      if (tailNums.length > 0 && tailNums[0] >= 1 && tailNums[0] <= 5000) {
        return Math.round(tailNums[0]);
      }
    }
  }
  return undefined;
}

function detectIngredientsText(rawText: string): string | undefined {
  const normalized = rawText.replace(/\r/g, '\n');
  const match = normalized.match(/(?:ingredientes?|ingredients?)\s*:?\s*([\s\S]+)/i);
  if (!match) return undefined;

  let section = match[1].replace(/\n+/g, ' ').trim();
  const stopMatch = section.match(
    /\b(elaborado por|envasado por|fabricado por|distribuido por|informacion nutricional|nutrition facts|conservar en|mantener en|consumir antes|lote:|vence:)/i
  );
  if (stopMatch && typeof stopMatch.index === 'number' && stopMatch.index > 3) {
    section = section.slice(0, stopMatch.index).trim();
  }
  const clean = sanitizeExternalText(section).slice(0, 450).trim();
  return clean.length >= 3 ? clean : undefined;
}

function detectColumnLayout(normalizedLines: string[]): {
  has100gHeader: boolean;
  col100Index: 0 | 1;
} {
  for (const line of normalizedLines) {
    const low = stripAccentsLower(line);
    // Ignore preparation notes like "(Mezcla preparada con 100 ml de agua equivale a ...)"
    if (/\b(agua|leche|equivale|preparada|listo para consumo)\b/.test(low)) {
      continue;
    }

    const match100 = low.match(/\b(?:por|cada|en)\s+100\s*(g|gr|ml)\b|\b100\s*(g|gr|ml)\b/);
    if (!match100) continue;

    // Require header-like context or explicit "por/cada 100g"
    const isExplicitColumnHeader =
      /\b(?:por|cada|en)\s+100\s*(g|gr|ml)\b/.test(low) ||
      /\b(porcion|serving|% vd|%vd)\b/.test(low);
    if (!isExplicitColumnHeader) continue;

    const idx100 = match100.index ?? 0;
    const idxPorcion = low.search(/\b(porcion|serving)\b/);
    if (idxPorcion !== -1 && idxPorcion < idx100) {
      return { has100gHeader: true, col100Index: 1 };
    }
    return { has100gHeader: true, col100Index: 0 };
  }
  return { has100gHeader: false, col100Index: 0 };
}

/**
 * Deterministic local parser for Nutrition Facts tables & ingredient lists
 * captured via on-device OCR (Google ML Kit). Zero AI / API key dependency.
 */
export function parseNutritionLabelText(rawText: string): ParsedNutritionLabel {
  const cleanLines = rawText
    .split(/\r?\n/)
    .map(normalizeOcrLine)
    .filter((l) => l.length > 0);

  const { has100gHeader, col100Index } = detectColumnLayout(cleanLines);
  const servingSizeGrams = detectServingSizeGrams(cleanLines);
  const ingredientsText = detectIngredientsText(rawText);

  let calories: number | undefined;
  let protein: number | undefined;
  let carbs: number | undefined;
  let fats: number | undefined;
  let fiber: number | undefined;
  let sugars: number | undefined;

  for (const line of cleanLines) {
    const low = stripAccentsLower(line);

    if (
      calories === undefined &&
      /\b(energia|valor energetico|calorias|energy|calories|kcal)\b/.test(low) &&
      !/\bdieta\s+de\s+2000\b/.test(low)
    ) {
      const kcalMatches = Array.from(
        line.matchAll(/(\d+(?:\.\d+)?)\s*kcal\b/gi),
        (m) => Number(m[1])
      ).filter((n) => Number.isFinite(n));
      if (kcalMatches.length > 0) {
        calories = pickColumnValue(kcalMatches, col100Index);
      } else {
        const afterLabel = line.replace(
          /^.*?\b(?:energia|valor energetico|calorias|energy|calories)\b\s*:?/i,
          ''
        );
        const nums = extractNumbers(afterLabel);
        const picked = pickColumnValue(nums, col100Index);
        if (picked !== undefined) {
          calories = /\bkj\b/i.test(low) && !/\bkcal\b/i.test(low) ? picked / 4.184 : picked;
        }
      }
      continue;
    }

    if (protein === undefined && /\b(proteinas?|protein)\b/.test(low)) {
      const afterLabel = line.replace(/^.*?\b(?:proteinas?|protein)\b\s*:?/i, '');
      const picked = pickColumnValue(extractNumbers(afterLabel), col100Index);
      if (picked !== undefined) protein = picked;
      continue;
    }

    if (
      carbs === undefined &&
      /\b(hidratos?\s+de\s+carbono|carbohidratos?|carbs?|total\s+carbohydrate)\b/.test(low)
    ) {
      const afterLabel = line.replace(
        /^.*?\b(?:hidratos?\s+de\s+carbono|carbohidratos?|carbs?|total\s+carbohydrate)\b\s*:?/i,
        ''
      );
      const picked = pickColumnValue(extractNumbers(afterLabel), col100Index);
      if (picked !== undefined) carbs = picked;
      continue;
    }

    if (sugars === undefined && /\b(azucares?(\s+totales)?|sugars?)\b/.test(low)) {
      const afterLabel = line.replace(/^.*?\b(?:azucares?(?:\s+totales)?|sugars?)\b\s*:?/i, '');
      const picked = pickColumnValue(extractNumbers(afterLabel), col100Index);
      if (picked !== undefined) sugars = picked;
      continue;
    }

    if (
      fats === undefined &&
      /\b(grasas?\s+totales?|lipidos?|total\s+fat|grasas?)\b/.test(low) &&
      !/\b(saturad|trans|monoinsatur|poliinsatur)\b/.test(low)
    ) {
      const afterLabel = line.replace(
        /^.*?\b(?:grasas?\s+totales?|lipidos?|total\s+fat|grasas?)\b\s*:?/i,
        ''
      );
      const picked = pickColumnValue(extractNumbers(afterLabel), col100Index);
      if (picked !== undefined) fats = picked;
      continue;
    }

    if (
      fiber === undefined &&
      /\b(fibra(\s+(dietetica|alimentaria|total))?|dietary\s+fiber)\b/.test(low)
    ) {
      const afterLabel = line.replace(
        /^.*?\b(?:fibra(?:\s+(?:dietetica|alimentaria|total))?|dietary\s+fiber)\b\s*:?/i,
        ''
      );
      const picked = pickColumnValue(extractNumbers(afterLabel), col100Index);
      if (picked !== undefined) fiber = picked;
    }
  }

  let normalizedFromServing = false;
  if (!has100gHeader && servingSizeGrams && servingSizeGrams > 0 && servingSizeGrams !== 100) {
    const scale = 100 / servingSizeGrams;
    if (calories !== undefined) calories *= scale;
    if (protein !== undefined) protein *= scale;
    if (carbs !== undefined) carbs *= scale;
    if (fats !== undefined) fats *= scale;
    if (fiber !== undefined) fiber *= scale;
    if (sugars !== undefined) sugars *= scale;
    normalizedFromServing = true;
  }

  const finalCalories =
    calories !== undefined ? Math.round(clamp(calories, 0, 1000)) : undefined;
  const finalProtein =
    protein !== undefined ? roundOne(clamp(protein, 0, 100)) : undefined;
  const finalCarbs =
    carbs !== undefined ? roundOne(clamp(carbs, 0, 100)) : undefined;
  const finalFats =
    fats !== undefined ? roundOne(clamp(fats, 0, 100)) : undefined;
  const finalFiber =
    fiber !== undefined ? roundOne(clamp(fiber, 0, 100)) : undefined;
  const finalSugars =
    sugars !== undefined ? roundOne(clamp(sugars, 0, 100)) : undefined;

  const detectedFields = [
    finalCalories,
    finalProtein,
    finalCarbs,
    finalFats,
    finalFiber,
    finalSugars,
    ingredientsText,
  ].filter((v) => v !== undefined).length;

  return {
    caloriesPer100g: finalCalories,
    proteinPer100g: finalProtein,
    carbsPer100g: finalCarbs,
    fatsPer100g: finalFats,
    fiberPer100g: finalFiber,
    sugarsPer100g: finalSugars,
    servingSizeGrams,
    ingredientsText,
    normalizedFromServing,
    detectedFields,
    rawText: sanitizeExternalText(rawText).slice(0, 1000),
  };
}
