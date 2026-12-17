import { describe, expect, it } from 'vitest';
import { DEFAULT_CLEAN_FOODS } from '../data/defaultFoods';
import {
  analyzeEatingHistory,
  generateFastFoodOptions,
  generateShoppingRecipes,
} from './smartChef';
import type { MealEntry, PantryItem } from '../types/core';

const SAMPLE_TODAY_MEALS: MealEntry[] = [
  {
    id: 'm1',
    date: '2026-12-17',
    foodId: 'seed-huevo-entero',
    foodName: 'Huevo entero fresco',
    grams: 165,
    window: 'BREAKFAST',
    timestamp: '09:45',
    calculatedMacros: { calories: 236, protein: 20.8, carbs: 1.2, fats: 15.7 },
    deductedFromPantry: false,
    updatedAt: '2026-12-17T09:45:00.000Z',
  },
];

const SAMPLE_ALL_MEALS: MealEntry[] = [
  ...SAMPLE_TODAY_MEALS,
  {
    id: 'm-hist-1',
    date: '2026-12-10',
    foodId: 'seed-pollo-pechuga-cocida',
    foodName: 'Pechuga de pollo (cocida/plancha)',
    grams: 180,
    window: 'LUNCH',
    timestamp: '13:30',
    calculatedMacros: { calories: 297, protein: 55.8, carbs: 0, fats: 6.5 },
    deductedFromPantry: false,
    updatedAt: '2026-12-10T13:30:00.000Z',
  },
  {
    id: 'm-hist-2',
    date: '2026-12-11',
    foodId: 'seed-pollo-pechuga-cocida',
    foodName: 'Pechuga de pollo (cocida/plancha)',
    grams: 180,
    window: 'LUNCH',
    timestamp: '13:30',
    calculatedMacros: { calories: 297, protein: 55.8, carbs: 0, fats: 6.5 },
    deductedFromPantry: false,
    updatedAt: '2026-12-11T13:30:00.000Z',
  },
];

const SAMPLE_PANTRY: PantryItem[] = [
  {
    id: 'p1',
    foodId: 'seed-fideos-pasta-cocida',
    foodName: 'Fideos / Pasta tradicional (cocida)',
    aisle: 'DESPENSA_SECOS',
    currentStockGrams: 500,
    initialStockGrams: 1000,
    lowStockThresholdPercent: 20,
    autoAddToShoppingList: true,
    updatedAt: '2026-12-17T08:00:00.000Z',
  },
];

describe('smartChef intelligent history, shopping & budget engine', () => {
  it('analyzes today missing windows and 30-day recurring food patterns', () => {
    const history = analyzeEatingHistory({
      todayMeals: SAMPLE_TODAY_MEALS,
      allMeals: SAMPLE_ALL_MEALS,
      dayType: 'TRAINING',
      todayKey: '2026-12-17',
    });

    expect(history.todayMealsCount).toBe(1);
    expect(history.missingWindows).toContain('PRE_WORKOUT');
    expect(history.missingWindows).toContain('POST_WORKOUT');
    expect(history.missingWindows).toContain('LUNCH');
    expect(history.missingWindows).not.toContain('BREAKFAST');
    expect(history.topFoodIds.has('seed-pollo-pechuga-cocida')).toBe(true);
    expect(history.daysTracked30d).toBe(3);
  });

  it('builds ECONOMIC (Acuenta) recipes including Tallarines con Salsa and computes exact pantry vs shopping deltas', () => {
    const history = analyzeEatingHistory({
      todayMeals: SAMPLE_TODAY_MEALS,
      allMeals: SAMPLE_ALL_MEALS,
      dayType: 'TRAINING',
      todayKey: '2026-12-17',
    });

    const recipes = generateShoppingRecipes({
      gap: { calories: 900, protein: 70, carbs: 100, fats: 25 },
      budgetTier: 'ECONOMIC',
      pantry: SAMPLE_PANTRY,
      foods: DEFAULT_CLEAN_FOODS,
      history,
      contextWindow: 'GENERAL',
    });

    expect(recipes.length).toBe(3);
    const tallarines = recipes.find((r) => r.id === 'econ-tallarines-salsa-pollo');
    expect(tallarines).toBeDefined();
    if (tallarines) {
      const fideosLine = tallarines.ingredients.find(
        (i) => i.foodId === 'seed-fideos-pasta-cocida'
      );
      const salsaLine = tallarines.ingredients.find(
        (i) => i.foodId === 'seed-salsa-tomate-natural'
      );
      expect(fideosLine?.toBuyGrams).toBe(0); // 500g in pantry covers requiredGrams
      expect(salsaLine?.toBuyGrams).toBeGreaterThan(0); // missing from pantry
    }
  });

  it('generates distinct ECONOMIC vs EXCLUSIVE fast-food delivery recommendations', () => {
    const econFastFood = generateFastFoodOptions({
      gap: { calories: 700, protein: 45, carbs: 70, fats: 20 },
      budgetTier: 'ECONOMIC',
      contextWindow: 'LUNCH' as never,
    });
    const exclFastFood = generateFastFoodOptions({
      gap: { calories: 700, protein: 45, carbs: 70, fats: 20 },
      budgetTier: 'EXCLUSIVE',
      contextWindow: 'POST_WORKOUT',
    });

    expect(econFastFood).toHaveLength(3);
    expect(exclFastFood).toHaveLength(3);
    expect(econFastFood[0].budgetTier).toBe('ECONOMIC');
    expect(exclFastFood[0].budgetTier).toBe('EXCLUSIVE');
    expect(econFastFood[0].title).not.toBe(exclFastFood[0].title);
  });
});
