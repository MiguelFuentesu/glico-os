import { describe, expect, it } from 'vitest';
import { DEFAULT_CLEAN_FOODS } from '../data/defaultFoods';
import {
  computeGramsFromPortion,
  convertQuantityBetweenUnits,
  formatPortionFraction,
  getPortionOptionsForFood,
  getPreferredUnitForFood,
} from './portions';
import type { FoodItem } from '../types/core';

describe('Household portion & fraction engine', () => {
  it('provides natural units and prefers them for countable items like apple and egg', () => {
    const apple = DEFAULT_CLEAN_FOODS.find((f) => f.id === 'seed-manzana-fresca')!;
    const egg = DEFAULT_CLEAN_FOODS.find((f) => f.id === 'seed-huevo-entero')!;

    const applePref = getPreferredUnitForFood(apple);
    const eggPref = getPreferredUnitForFood(egg);

    expect(applePref.isGramMode).not.toBe(true);
    expect(applePref.gramsPerUnit).toBe(160);
    expect(computeGramsFromPortion(0.5, applePref.gramsPerUnit)).toBe(80);

    expect(eggPref.gramsPerUnit).toBe(55);
    expect(computeGramsFromPortion(0.5, eggPref.gramsPerUnit)).toBe(28);
  });

  it('defaults to grams for weight-first foods while still offering household measures', () => {
    const chicken = DEFAULT_CLEAN_FOODS.find((f) => f.id === 'seed-pollo-pechuga-cocida')!;
    const pref = getPreferredUnitForFood(chicken);
    const all = getPortionOptionsForFood(chicken);

    expect(pref.isGramMode).toBe(true);
    expect(all.some((u) => u.id === 'fillet' && u.gramsPerUnit === 150)).toBe(true);
    expect(all.some((u) => u.id === 'grams')).toBe(true);
  });

  it('supports custom user-defined unitWeightGrams and unitLabel', () => {
    const customFood: FoodItem = {
      id: 'custom-barra-1',
      name: 'Barrita casera de avena',
      aisle: 'DESPENSA_SECOS',
      macrosPer100g: { calories: 380, protein: 20, carbs: 45, fats: 12 },
      auditStatus: 'CLEAN',
      unitWeightGrams: 42,
      unitLabel: 'barra',
      isCustom: true,
      updatedAt: '2026-12-17T00:00:00.000Z',
    };

    const pref = getPreferredUnitForFood(customFood);
    expect(pref.label).toBe('Barra');
    expect(pref.shortLabel).toBe('barra');
    expect(pref.gramsPerUnit).toBe(42);
    expect(computeGramsFromPortion(1.5, pref.gramsPerUnit)).toBe(63);
  });

  it('formats common fractions and converts quantities smoothly across units', () => {
    expect(formatPortionFraction(0.25)).toBe('¼');
    expect(formatPortionFraction(0.5)).toBe('½');
    expect(formatPortionFraction(0.75)).toBe('¾');
    expect(formatPortionFraction(1.5)).toBe('1½');

    const apple = DEFAULT_CLEAN_FOODS.find((f) => f.id === 'seed-manzana-fresca')!;
    const opts = getPortionOptionsForFood(apple);
    const unitOpt = opts.find((o) => !o.isGramMode)!;
    const gramsOpt = opts.find((o) => o.isGramMode)!;

    expect(convertQuantityBetweenUnits(80, gramsOpt, unitOpt)).toBe(0.5);
    expect(convertQuantityBetweenUnits(0.5, unitOpt, gramsOpt)).toBe(80);
  });
});
