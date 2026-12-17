import type { BodyMetric, DailyLog, MealEntry, UserProfile } from '../types/core';
import { calculateFFM, calculateKatchMcArdleTMB, sumPeriWorkoutCarbs } from './macros';

export interface MovingAveragePoint {
  date: string;
  shortDate: string;
  value: number;
  movingAverage: number;
}

export interface FatigueCorrelationPoint {
  date: string;
  shortDate: string;
  periWorkoutCarbs: number;
  energyScore: number | null;
  stepsCompleted: number;
  totalCalories: number;
}

export interface FatigueCorrelationSummary {
  avgEnergyHighCarb: number | null; // periCarbs >= 40g
  avgEnergyLowCarb: number | null; // periCarbs < 40g
  highCarbCount: number;
  lowCarbCount: number;
}

export interface ClinicalStatusSummary {
  latestWeightKg: number | null;
  latestWaistCm: number | null;
  waistDelta14dCm: number | null;
  waistRiskLabel: string;
  waistRiskLevel: 'HEALTHY' | 'ELEVATED' | 'HIGH' | 'UNKNOWN';
  visceralFatLevel: number | null;
  visceralRiskLabel: string;
  visceralRiskLevel: 'HEALTHY' | 'HIGH' | 'VERY_HIGH' | 'UNKNOWN';
  ffmKg: number | null;
  tmbKcal: number | null;
}

function formatShortDate(yyyyMmDd: string): string {
  const parts = yyyyMmDd.split('-');
  if (parts.length !== 3) return yyyyMmDd;
  return `${parts[2]}/${parts[1]}`;
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

/**
 * Computes trailing N-day moving average (Doc 02 primary: 14 days; optional 7-day toggle).
 */
export function computeMovingAverage(
  points: Array<{ date: string; value: number }>,
  windowDays: 7 | 14 = 14
): MovingAveragePoint[] {
  const sorted = [...points].sort((a, b) => a.date.localeCompare(b.date));
  const result: MovingAveragePoint[] = [];

  for (let i = 0; i < sorted.length; i += 1) {
    const startIdx = Math.max(0, i - windowDays + 1);
    const slice = sorted.slice(startIdx, i + 1);
    const avg = slice.reduce((sum, p) => sum + p.value, 0) / slice.length;
    result.push({
      date: sorted[i].date,
      shortDate: formatShortDate(sorted[i].date),
      value: round1(sorted[i].value),
      movingAverage: round1(avg),
    });
  }

  return result;
}

export function buildFatigueCorrelationSeries(
  dailyLogs: DailyLog[],
  meals: MealEntry[]
): {
  series: FatigueCorrelationPoint[];
  summary: FatigueCorrelationSummary;
} {
  const mealsByDate = new Map<string, MealEntry[]>();
  for (const meal of meals) {
    const list = mealsByDate.get(meal.date) ?? [];
    list.push(meal);
    mealsByDate.set(meal.date, list);
  }

  const sortedLogs = [...dailyLogs].sort((a, b) => a.date.localeCompare(b.date));
  const series: FatigueCorrelationPoint[] = sortedLogs.map((log) => {
    const dayMeals = mealsByDate.get(log.date) ?? [];
    const periCarbs = sumPeriWorkoutCarbs(dayMeals);
    const totalCalories = Math.round(
      dayMeals.reduce((sum, m) => sum + m.calculatedMacros.calories, 0)
    );
    return {
      date: log.date,
      shortDate: formatShortDate(log.date),
      periWorkoutCarbs: round1(periCarbs),
      energyScore: log.postWorkoutEnergyScore ?? null,
      stepsCompleted: log.stepsCompleted,
      totalCalories,
    };
  });

  const scored = series.filter((p) => p.energyScore !== null);
  const highCarb = scored.filter((p) => p.periWorkoutCarbs >= 40);
  const lowCarb = scored.filter((p) => p.periWorkoutCarbs < 40);

  const avg = (arr: FatigueCorrelationPoint[]): number | null => {
    if (arr.length === 0) return null;
    const sum = arr.reduce((s, p) => s + (p.energyScore ?? 0), 0);
    return round1(sum / arr.length);
  };

  return {
    series,
    summary: {
      avgEnergyHighCarb: avg(highCarb),
      avgEnergyLowCarb: avg(lowCarb),
      highCarbCount: highCarb.length,
      lowCarbCount: lowCarb.length,
    },
  };
}

export function evaluateClinicalStatus(
  metrics: BodyMetric[],
  fallbackProfile?: UserProfile
): ClinicalStatusSummary {
  const sorted = [...metrics].sort((a, b) => a.date.localeCompare(b.date));
  const latest = sorted[sorted.length - 1];

  const latestWeightKg = latest?.weightKg ?? fallbackProfile?.weightKg ?? null;
  const latestWaistCm = latest?.waistCm ?? fallbackProfile?.waistCm ?? null;
  const visceralFatLevel =
    latest?.visceralFatLevel ?? fallbackProfile?.visceralFatLevel ?? null;
  const bodyFatPercent = latest?.bodyFatPercent ?? fallbackProfile?.bodyFatPercent;

  let waistDelta14dCm: number | null = null;
  if (latest?.waistCm !== undefined && sorted.length >= 2) {
    const latestTime = new Date(`${latest.date}T00:00:00`).getTime();
    const targetBaselineTime = latestTime - 14 * 24 * 60 * 60 * 1000;
    const baselineCandidates = sorted.filter(
      (m) => m.id !== latest.id && m.waistCm !== undefined
    );
    if (baselineCandidates.length > 0) {
      baselineCandidates.sort(
        (a, b) =>
          Math.abs(new Date(`${a.date}T00:00:00`).getTime() - targetBaselineTime) -
          Math.abs(new Date(`${b.date}T00:00:00`).getTime() - targetBaselineTime)
      );
      const ref = baselineCandidates[0];
      if (ref.waistCm !== undefined) {
        waistDelta14dCm = round1(latest.waistCm - ref.waistCm);
      }
    }
  }

  let waistRiskLabel = 'Sin registro';
  let waistRiskLevel: ClinicalStatusSummary['waistRiskLevel'] = 'UNKNOWN';
  if (latestWaistCm !== null) {
    if (latestWaistCm <= 94) {
      waistRiskLabel = 'Rango saludable (≤ 94 cm)';
      waistRiskLevel = 'HEALTHY';
    } else if (latestWaistCm <= 102) {
      waistRiskLabel = 'Riesgo incrementado (> 94 cm)';
      waistRiskLevel = 'ELEVATED';
    } else {
      waistRiskLabel = 'Riesgo sustancialmente elevado (> 102 cm)';
      waistRiskLevel = 'HIGH';
    }
  }

  let visceralRiskLabel = 'Sin registro';
  let visceralRiskLevel: ClinicalStatusSummary['visceralRiskLevel'] = 'UNKNOWN';
  if (visceralFatLevel !== null) {
    if (visceralFatLevel <= 9) {
      visceralRiskLabel = 'Normal saludable (1–9)';
      visceralRiskLevel = 'HEALTHY';
    } else if (visceralFatLevel <= 14) {
      visceralRiskLabel = 'Rango alto (10–14)';
      visceralRiskLevel = 'HIGH';
    } else {
      visceralRiskLabel = 'Rango muy alto (≥ 15)';
      visceralRiskLevel = 'VERY_HIGH';
    }
  }

  const ffmKg =
    latestWeightKg !== null ? calculateFFM(latestWeightKg, bodyFatPercent) : null;
  const tmbKcal = ffmKg !== null ? calculateKatchMcArdleTMB(ffmKg) : null;

  return {
    latestWeightKg,
    latestWaistCm,
    waistDelta14dCm,
    waistRiskLabel,
    waistRiskLevel,
    visceralFatLevel,
    visceralRiskLabel,
    visceralRiskLevel,
    ffmKg,
    tmbKcal,
  };
}
