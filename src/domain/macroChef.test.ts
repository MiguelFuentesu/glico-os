import { describe, expect, it } from 'vitest';
import { DEFAULT_CLEAN_FOODS } from '../data/defaultFoods';
import { computeMacroGap, generateHeuristicRecipes } from './macroChef';
import type { FoodItem, PantryItem } from '../types/core';

describe('macroChef Offline Heuristic Engine ($0)', () => {
  const pantry: PantryItem[] = [
    {
      id: 'p-pollo',
      foodId: 'seed-pollo-pechuga-cocida',
      foodName: 'Pechuga de pollo (cocida/plancha)',
      aisle: 'CARNICERIA_PESCADERIA',
      currentStockGrams: 500,
      initialStockGrams: 500,
      lowStockThresholdPercent: 20,
      autoAddToShoppingList: true,
      updatedAt: '2026-12-17T00:00:00.000Z',
    },
    {
      id: 'p-arroz',
      foodId: 'seed-arroz-blanco-cocido',
      foodName: 'Arroz blanco (cocido)',
      aisle: 'DESPENSA_SECOS',
      currentStockGrams: 600,
      initialStockGrams: 600,
      lowStockThresholdPercent: 20,
      autoAddToShoppingList: true,
      updatedAt: '2026-12-17T00:00:00.000Z',
    },
    {
      id: 'p-platano',
      foodId: 'seed-platano-maduro',
      foodName: 'Plátano maduro (sin cáscara)',
      aisle: 'FRUTAS_VERDURAS',
      currentStockGrams: 300,
      initialStockGrams: 300,
      lowStockThresholdPercent: 20,
      autoAddToShoppingList: true,
      updatedAt: '2026-12-17T00:00:00.000Z',
    },
    {
      id: 'p-aceite',
      foodId: 'seed-aceite-oliva',
      foodName: 'Aceite de oliva extra virgen',
      aisle: 'DESPENSA_SECOS',
      currentStockGrams: 250,
      initialStockGrams: 250,
      lowStockThresholdPercent: 20,
      autoAddToShoppingList: true,
      updatedAt: '2026-12-17T00:00:00.000Z',
    },
  ];

  it('computes non-negative remaining macro gap', () => {
    const gap = computeMacroGap(
      { calories: 1960, protein: 165, carbs: 200, fats: 55, stepsTarget: 8500, cardioZone2Minutes: 20 },
      { calories: 2100, protein: 100, carbs: 120, fats: 60 }
    );
    expect(gap).toEqual({ calories: 0, protein: 65, carbs: 80, fats: 0 });
  });

  it('generates balanced recipes without exceeding pantry stock', () => {
    const recipes = generateHeuristicRecipes({
      gap: { calories: 600, protein: 50, carbs: 75, fats: 12 },
      pantry,
      foods: DEFAULT_CLEAN_FOODS,
      contextWindow: 'POST_WORKOUT',
    });

    expect(recipes.length).toBeGreaterThanOrEqual(1);
    const primary = recipes[0];
    expect(primary.source).toBe('OFFLINE_HEURISTIC');
    for (const ing of primary.ingredients) {
      const stock = pantry.find((p) => p.foodId === ing.foodId);
      expect(ing.grams).toBeLessThanOrEqual(stock?.currentStockGrams ?? 0);
    }
    expect(primary.macros.protein).toBeGreaterThan(25);
    expect(primary.macros.carbs).toBeGreaterThan(40);
  });

  it('enforces PRE_WORKOUT low-fat constraint (< 2g fat)', () => {
    const recipes = generateHeuristicRecipes({
      gap: { calories: 400, protein: 20, carbs: 60, fats: 25 },
      pantry,
      foods: DEFAULT_CLEAN_FOODS,
      contextWindow: 'PRE_WORKOUT',
    });

    expect(recipes.length).toBeGreaterThanOrEqual(1);
    expect(recipes[0].macros.fats).toBeLessThanOrEqual(2);
    expect(recipes[0].ingredients.some((i) => i.foodId === 'seed-aceite-oliva')).toBe(false);
  });

  it('excludes TOXIC foods from recipe generation', () => {
    const toxicFood: FoodItem = {
      id: 'toxic-snack',
      name: 'Snack Tóxico',
      aisle: 'OTROS',
      macrosPer100g: { calories: 450, protein: 30, carbs: 50, fats: 10 },
      auditStatus: 'TOXIC',
      flaggedIngredients: ['jarabe de maíz de alta fructosa'],
      isCustom: true,
      updatedAt: '2026-12-17T00:00:00.000Z',
    };
    const toxicPantry: PantryItem[] = [
      {
        id: 'p-toxic',
        foodId: 'toxic-snack',
        foodName: 'Snack Tóxico',
        aisle: 'OTROS',
        currentStockGrams: 500,
        initialStockGrams: 500,
        lowStockThresholdPercent: 20,
        autoAddToShoppingList: true,
        updatedAt: '2026-12-17T00:00:00.000Z',
      },
    ];

    const recipes = generateHeuristicRecipes({
      gap: { calories: 400, protein: 30, carbs: 40, fats: 10 },
      pantry: toxicPantry,
      foods: [toxicFood],
      contextWindow: 'GENERAL',
    });
    expect(recipes).toHaveLength(0);
  });
});
