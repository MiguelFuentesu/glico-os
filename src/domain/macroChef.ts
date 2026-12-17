import type { FoodItem, MacroTargets, PantryItem } from '../types/core';
import { calculateMacrosForGrams, type MacroTotals } from './macros';

export type ChefContextWindow = 'GENERAL' | 'PRE_WORKOUT' | 'POST_WORKOUT';

export interface MacroGap {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

export interface ChefIngredientPortion {
  foodId?: string;
  foodName: string;
  grams: number;
}

export interface ChefRecipeOption {
  id: string;
  title: string;
  prepMinutes: number;
  ingredients: ChefIngredientPortion[];
  macros: MacroTotals;
  marginDelta: {
    protein: number;
    carbs: number;
    fats: number;
  };
  steps: string[];
  source: 'OFFLINE_HEURISTIC' | 'GEMINI_BYOK';
}

interface StockFoodPair {
  pantry: PantryItem;
  food: FoodItem;
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function computeMacroGap(targets: MacroTargets, consumed: MacroTotals): MacroGap {
  return {
    calories: Math.max(0, Math.round(targets.calories - consumed.calories)),
    protein: Math.max(0, round1(targets.protein - consumed.protein)),
    carbs: Math.max(0, round1(targets.carbs - consumed.carbs)),
    fats: Math.max(0, round1(targets.fats - consumed.fats)),
  };
}

function sumIngredientsMacros(
  portions: Array<{ food: FoodItem; grams: number }>
): MacroTotals {
  return portions.reduce(
    (acc, p) => {
      const m = calculateMacrosForGrams(p.food.macrosPer100g, p.grams);
      acc.calories += m.calories;
      acc.protein = round1(acc.protein + m.protein);
      acc.carbs = round1(acc.carbs + m.carbs);
      acc.fats = round1(acc.fats + m.fats);
      return acc;
    },
    { calories: 0, protein: 0, carbs: 0, fats: 0 }
  );
}

function clampGrams(desired: number, maxStock: number, step = 5): number {
  const capped = Math.min(desired, maxStock);
  if (capped < 5) return 0;
  return Math.max(5, Math.min(Math.floor(maxStock), Math.round(capped / step) * step));
}

function buildOptionFromSources(params: {
  id: string;
  title: string;
  gap: MacroGap;
  contextWindow: ChefContextWindow;
  proteinSource?: StockFoodPair;
  carbSource?: StockFoodPair;
  fatSource?: StockFoodPair;
}): ChefRecipeOption | null {
  const { gap, contextWindow, proteinSource, carbSource, fatSource } = params;
  const targetProtein =
    contextWindow === 'PRE_WORKOUT'
      ? Math.min(10, gap.protein)
      : contextWindow === 'POST_WORKOUT'
        ? Math.min(55, Math.max(25, gap.protein))
        : gap.protein;
  const targetCarbs =
    contextWindow === 'PRE_WORKOUT'
      ? Math.min(50, Math.max(gap.carbs > 0 ? Math.min(45, gap.carbs) : 0, 0))
      : contextWindow === 'POST_WORKOUT'
        ? Math.min(80, gap.carbs)
        : gap.carbs;
  const targetFats =
    contextWindow === 'PRE_WORKOUT'
      ? 1.5
      : contextWindow === 'POST_WORKOUT'
        ? Math.min(15, gap.fats)
        : gap.fats;

  const chosen: Array<{ food: FoodItem; grams: number }> = [];
  let accP = 0;
  let accC = 0;
  let accF = 0;

  if (proteinSource && targetProtein >= 5 && proteinSource.food.macrosPer100g.protein > 0) {
    const neededGrams = (targetProtein / proteinSource.food.macrosPer100g.protein) * 100;
    const maxSafeForPre =
      contextWindow === 'PRE_WORKOUT' && proteinSource.food.macrosPer100g.fats > 0
        ? (1.5 / proteinSource.food.macrosPer100g.fats) * 100
        : neededGrams;
    const g = clampGrams(Math.min(neededGrams, maxSafeForPre, 350), proteinSource.pantry.currentStockGrams);
    if (g > 0) {
      chosen.push({ food: proteinSource.food, grams: g });
      const m = calculateMacrosForGrams(proteinSource.food.macrosPer100g, g);
      accP += m.protein;
      accC += m.carbs;
      accF += m.fats;
    }
  }

  if (carbSource && Math.max(0, targetCarbs - accC) >= 5 && carbSource.food.macrosPer100g.carbs > 0) {
    const remC = Math.max(0, targetCarbs - accC);
    const neededGrams = (remC / carbSource.food.macrosPer100g.carbs) * 100;
    const g = clampGrams(Math.min(neededGrams, 450), carbSource.pantry.currentStockGrams);
    if (g > 0) {
      const existing = chosen.find((c) => c.food.id === carbSource.food.id);
      if (!existing) {
        chosen.push({ food: carbSource.food, grams: g });
        const m = calculateMacrosForGrams(carbSource.food.macrosPer100g, g);
        accP += m.protein;
        accC += m.carbs;
        accF += m.fats;
      }
    }
  }

  if (
    contextWindow !== 'PRE_WORKOUT' &&
    fatSource &&
    Math.max(0, targetFats - accF) >= 3 &&
    fatSource.food.macrosPer100g.fats > 0
  ) {
    const remF = Math.max(0, targetFats - accF);
    const neededGrams = (remF / fatSource.food.macrosPer100g.fats) * 100;
    const g = clampGrams(Math.min(neededGrams, 150), fatSource.pantry.currentStockGrams, 1);
    if (g >= 2) {
      const existing = chosen.find((c) => c.food.id === fatSource.food.id);
      if (!existing) {
        chosen.push({ food: fatSource.food, grams: g });
      }
    }
  }

  if (chosen.length === 0) return null;

  const macros = sumIngredientsMacros(chosen);
  const steps =
    contextWindow === 'PRE_WORKOUT'
      ? [
          `Pesar ${chosen.map((c) => `${c.grams} g de ${c.food.name}`).join(' + ')}.`,
          'Disolver ~2,5 g de sal (1.000 mg Na) en 400–500 ml de agua junto a la carga glucídica.',
        ]
      : [
          `Porcionar ${chosen.map((c) => `${c.grams} g de ${c.food.name}`).join(', ')}.`,
          'Preparación rápida (<15 min) priorizando cocción limpia sin aceites refinados.',
        ];

  return {
    id: params.id,
    title: params.title,
    prepMinutes: contextWindow === 'PRE_WORKOUT' ? 5 : 12,
    ingredients: chosen.map((c) => ({
      foodId: c.food.id,
      foodName: c.food.name,
      grams: c.grams,
    })),
    macros,
    marginDelta: {
      protein: round1(macros.protein - gap.protein),
      carbs: round1(macros.carbs - gap.carbs),
      fats: round1(macros.fats - gap.fats),
    },
    steps,
    source: 'OFFLINE_HEURISTIC',
  };
}

/**
 * Deterministic Offline Heuristic "Tetris de Macros" fallback ($0, 0 AI tokens).
 * Combines available CLEAN/WARNING pantry stock respecting peri-workout constraints.
 */
export function generateHeuristicRecipes(params: {
  gap: MacroGap;
  pantry: PantryItem[];
  foods: FoodItem[];
  contextWindow: ChefContextWindow;
}): ChefRecipeOption[] {
  const { gap, pantry, foods, contextWindow } = params;
  if (gap.protein < 4 && gap.carbs < 5 && gap.fats < 3) {
    return [];
  }

  const foodMap = new Map(foods.map((f) => [f.id, f]));
  const available: StockFoodPair[] = pantry
    .filter((p) => p.currentStockGrams >= 5)
    .map((p) => {
      const food = foodMap.get(p.foodId);
      return food ? { pantry: p, food } : null;
    })
    .filter((pair): pair is StockFoodPair => pair !== null && pair.food.auditStatus !== 'TOXIC');

  if (available.length === 0) return [];

  const proteins = available
    .filter((s) => s.food.macrosPer100g.protein >= 10 && s.food.macrosPer100g.protein >= s.food.macrosPer100g.carbs)
    .sort((a, b) => b.food.macrosPer100g.protein - a.food.macrosPer100g.protein);

  const carbs = available
    .filter((s) => {
      if (s.food.macrosPer100g.carbs < 15) return false;
      if (contextWindow === 'PRE_WORKOUT') {
        return s.food.macrosPer100g.fats <= 3;
      }
      return true;
    })
    .sort((a, b) => b.food.macrosPer100g.carbs - a.food.macrosPer100g.carbs);

  const fats = available
    .filter((s) => s.food.macrosPer100g.fats >= 9 && s.food.macrosPer100g.fats > s.food.macrosPer100g.protein * 0.5)
    .sort((a, b) => b.food.macrosPer100g.fats - a.food.macrosPer100g.fats);

  const options: ChefRecipeOption[] = [];

  const opt1 = buildOptionFromSources({
    id: 'heuristic-1',
    title:
      contextWindow === 'PRE_WORKOUT'
        ? 'Carga Pre-Entreno Rápida'
        : contextWindow === 'POST_WORKOUT'
          ? 'Bowl Post-Entreno GLUT-4'
          : 'Combo Tetris Base (Despensa)',
    gap,
    contextWindow,
    proteinSource: contextWindow === 'PRE_WORKOUT' ? proteins.find((p) => p.food.macrosPer100g.fats <= 2) : proteins[0],
    carbSource: carbs[0],
    fatSource: fats[0],
  });
  if (opt1) options.push(opt1);

  const altProtein = proteins[1] ?? proteins[0];
  const altCarb = carbs[1] ?? carbs[0];
  const altFat = fats[1] ?? fats[0];
  const hasDistinctAlt =
    (proteins.length > 1 || carbs.length > 1 || fats.length > 1) &&
    (altProtein?.food.id !== proteins[0]?.food.id ||
      altCarb?.food.id !== carbs[0]?.food.id ||
      altFat?.food.id !== fats[0]?.food.id);

  if (hasDistinctAlt) {
    const opt2 = buildOptionFromSources({
      id: 'heuristic-2',
      title:
        contextWindow === 'PRE_WORKOUT'
          ? 'Alternativa Pre-Entreno Ligera'
          : 'Alternativa de Despensa',
      gap,
      contextWindow,
      proteinSource: contextWindow === 'PRE_WORKOUT' ? undefined : altProtein,
      carbSource: altCarb,
      fatSource: altFat,
    });
    if (opt2) options.push(opt2);
  }

  return options;
}
