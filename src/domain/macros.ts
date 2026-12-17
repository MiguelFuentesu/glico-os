import type { FoodItem, MealEntry, MealWindow } from '../types/core';

export interface MacroTotals {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

export type GlycogenState = 'DEPLETED' | 'OPTIMAL' | 'SATURATED';

export interface GlycogenSpongeStatus {
  percent: number;
  clampedPercent: number;
  state: GlycogenState;
  colorHex: '#F59E0B' | '#38BDF8' | '#10B981';
  label: string;
  periWorkoutCarbsGrams: number;
}

const PERI_WORKOUT_WINDOWS: ReadonlySet<MealWindow> = new Set([
  'PRE_WORKOUT',
  'INTRA_WORKOUT',
  'POST_WORKOUT',
]);

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function calculateMacrosForGrams(
  macrosPer100g: FoodItem['macrosPer100g'],
  grams: number
): MacroTotals {
  const safeGrams = Math.max(0, grams);
  const factor = safeGrams / 100;
  return {
    calories: Math.round(macrosPer100g.calories * factor),
    protein: round1(macrosPer100g.protein * factor),
    carbs: round1(macrosPer100g.carbs * factor),
    fats: round1(macrosPer100g.fats * factor),
  };
}

export function sumDailyMacros(entries: MealEntry[]): MacroTotals {
  const totals = entries.reduce(
    (acc, entry) => {
      acc.calories += entry.calculatedMacros.calories;
      acc.protein += entry.calculatedMacros.protein;
      acc.carbs += entry.calculatedMacros.carbs;
      acc.fats += entry.calculatedMacros.fats;
      return acc;
    },
    { calories: 0, protein: 0, carbs: 0, fats: 0 }
  );

  return {
    calories: Math.round(totals.calories),
    protein: round1(totals.protein),
    carbs: round1(totals.carbs),
    fats: round1(totals.fats),
  };
}

export function sumPeriWorkoutCarbs(entries: MealEntry[]): number {
  const total = entries
    .filter((entry) => PERI_WORKOUT_WINDOWS.has(entry.window))
    .reduce((sum, entry) => sum + entry.calculatedMacros.carbs, 0);
  return round1(total);
}

/**
 * Glycogen Sponge state aligned with ADR-007 & Doc 03 palette:
 * - <30%: DEPLETED (#F59E0B Amber)
 * - 30%-85%: OPTIMAL (#38BDF8 Sky Blue)
 * - >85%: SATURATED (#10B981 Emerald)
 */
export function evaluateGlycogenSponge(
  consumedCarbs: number,
  targetCarbs: number,
  periWorkoutCarbsGrams = 0
): GlycogenSpongeStatus {
  const safeTarget = targetCarbs > 0 ? targetCarbs : 1;
  const rawPercent = (Math.max(0, consumedCarbs) / safeTarget) * 100;
  const percent = round1(rawPercent);
  const clampedPercent = Math.max(0, Math.min(100, percent));

  if (percent < 30) {
    return {
      percent,
      clampedPercent,
      state: 'DEPLETED',
      colorHex: '#F59E0B',
      label: 'Depletado / Carga inicial',
      periWorkoutCarbsGrams: round1(periWorkoutCarbsGrams),
    };
  }

  if (percent <= 85) {
    return {
      percent,
      clampedPercent,
      state: 'OPTIMAL',
      colorHex: '#38BDF8',
      label: 'Óptimo / Cebado',
      periWorkoutCarbsGrams: round1(periWorkoutCarbsGrams),
    };
  }

  return {
    percent,
    clampedPercent,
    state: 'SATURATED',
    colorHex: '#10B981',
    label: 'Saturado / Supercompensación',
    periWorkoutCarbsGrams: round1(periWorkoutCarbsGrams),
  };
}

export function calculateFFM(weightKg: number, bodyFatPercent?: number): number | null {
  if (bodyFatPercent === undefined || bodyFatPercent <= 0 || bodyFatPercent >= 80 || weightKg <= 0) {
    return null;
  }
  return round1(weightKg * (1 - bodyFatPercent / 100));
}

export function calculateKatchMcArdleTMB(ffmKg: number): number {
  return Math.round(370 + 21.6 * Math.max(0, ffmKg));
}
