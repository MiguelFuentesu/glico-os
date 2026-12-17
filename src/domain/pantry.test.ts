import { describe, expect, it } from 'vitest';
import {
  buildPredictiveShoppingList,
  getStockHealth,
  getStockPercent,
  isLowStock,
} from './pantry';
import type { MealEntry, PantryItem } from '../types/core';

describe('pantry & predictive shopping list engine ($0)', () => {
  const basePantry: PantryItem[] = [
    {
      id: 'p1',
      foodId: 'seed-pollo-pechuga-cocida',
      foodName: 'Pechuga de pollo (cocida/plancha)',
      aisle: 'CARNICERIA_PESCADERIA',
      currentStockGrams: 150,
      initialStockGrams: 1000, // 15% -> critical
      lowStockThresholdPercent: 20,
      autoAddToShoppingList: true,
      updatedAt: '2026-12-17T00:00:00.000Z',
    },
    {
      id: 'p2',
      foodId: 'seed-arroz-blanco-cocido',
      foodName: 'Arroz blanco (cocido)',
      aisle: 'DESPENSA_SECOS',
      currentStockGrams: 700,
      initialStockGrams: 1000, // 70% -> healthy
      lowStockThresholdPercent: 20,
      autoAddToShoppingList: true,
      updatedAt: '2026-12-17T00:00:00.000Z',
    },
    {
      id: 'p3',
      foodId: 'seed-platano-maduro',
      foodName: 'Plátano maduro (sin cáscara)',
      aisle: 'FRUTAS_VERDURAS',
      currentStockGrams: 100,
      initialStockGrams: 500, // exactly 20% -> critical
      lowStockThresholdPercent: 20,
      autoAddToShoppingList: true,
      updatedAt: '2026-12-17T00:00:00.000Z',
    },
  ];

  it('evaluates stock percentage and <= 20% critical threshold accurately', () => {
    expect(getStockPercent(basePantry[0])).toBe(15);
    expect(isLowStock(basePantry[0])).toBe(true);
    expect(getStockHealth(basePantry[0])).toBe('CRITICAL');

    expect(getStockPercent(basePantry[1])).toBe(70);
    expect(isLowStock(basePantry[1])).toBe(false);
    expect(getStockHealth(basePantry[1])).toBe('HEALTHY');

    expect(getStockPercent(basePantry[2])).toBe(20);
    expect(isLowStock(basePantry[2])).toBe(true);
  });

  it('groups low-stock items by aisle and calculates 7-day predictive restock', () => {
    const recentMeals: MealEntry[] = [
      {
        id: 'm1',
        date: '2026-12-15',
        foodId: 'seed-pollo-pechuga-cocida',
        foodName: 'Pechuga de pollo',
        grams: 1400,
        window: 'LUNCH',
        timestamp: '14:00',
        calculatedMacros: { calories: 2310, protein: 434, carbs: 0, fats: 50.4 },
        deductedFromPantry: true,
        updatedAt: '2026-12-15T14:00:00.000Z',
      },
    ];

    const groups = buildPredictiveShoppingList(basePantry, recentMeals, 7);
    expect(groups).toHaveLength(2);
    expect(groups[0].aisle).toBe('CARNICERIA_PESCADERIA');
    expect(groups[0].items[0].avgWeeklyConsumptionGrams).toBe(1400);
    expect(groups[0].items[0].suggestedRestockGrams).toBe(1250); // 1400 - 150

    expect(groups[1].aisle).toBe('FRUTAS_VERDURAS');
    expect(groups[1].items[0].suggestedRestockGrams).toBe(400); // fallback 500 - 100
  });
});
