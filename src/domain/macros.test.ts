import { describe, expect, it } from 'vitest';
import {
  calculateFFM,
  calculateKatchMcArdleTMB,
  calculateMacrosForGrams,
  evaluateGlycogenSponge,
  sumDailyMacros,
  sumPeriWorkoutCarbs,
} from './macros';
import type { MealEntry } from '../types/core';

describe('macros & glycogen domain', () => {
  it('scales macros accurately from 100g base', () => {
    const result = calculateMacrosForGrams(
      { calories: 165, protein: 31.0, carbs: 0.0, fats: 3.6 },
      180
    );

    expect(result).toEqual({
      calories: 297,
      protein: 55.8,
      carbs: 0,
      fats: 6.5,
    });
  });

  it('sums daily macros and isolates peri-workout carbs', () => {
    const entries: MealEntry[] = [
      {
        id: '1',
        date: '2026-12-17',
        foodId: 'seed-platano-maduro',
        foodName: 'Plátano maduro',
        grams: 200,
        window: 'PRE_WORKOUT',
        timestamp: '11:45',
        calculatedMacros: { calories: 178, protein: 2.2, carbs: 45.6, fats: 0.6 },
        deductedFromPantry: false,
        updatedAt: '2026-12-17T11:45:00.000Z',
      },
      {
        id: '2',
        date: '2026-12-17',
        foodId: 'seed-pollo-pechuga-cocida',
        foodName: 'Pechuga de pollo',
        grams: 150,
        window: 'DINNER',
        timestamp: '20:30',
        calculatedMacros: { calories: 248, protein: 46.5, carbs: 0, fats: 5.4 },
        deductedFromPantry: false,
        updatedAt: '2026-12-17T20:30:00.000Z',
      },
    ];

    expect(sumDailyMacros(entries)).toEqual({
      calories: 426,
      protein: 48.7,
      carbs: 45.6,
      fats: 6,
    });
    expect(sumPeriWorkoutCarbs(entries)).toBe(45.6);
  });

  it('transitions Glycogen Sponge states according to Doc 03 palette', () => {
    const depleted = evaluateGlycogenSponge(40, 200, 40);
    expect(depleted.state).toBe('DEPLETED');
    expect(depleted.colorHex).toBe('#F59E0B');

    const optimal = evaluateGlycogenSponge(120, 200, 120);
    expect(optimal.state).toBe('OPTIMAL');
    expect(optimal.colorHex).toBe('#38BDF8');

    const saturated = evaluateGlycogenSponge(190, 200, 150);
    expect(saturated.state).toBe('SATURATED');
    expect(saturated.colorHex).toBe('#10B981');
  });

  it('computes FFM and Katch-McArdle TMB safely', () => {
    const ffm = calculateFFM(80, 20);
    expect(ffm).toBe(64);
    expect(calculateKatchMcArdleTMB(64)).toBe(1752);
    expect(calculateFFM(80, undefined)).toBeNull();
  });
});
