import type { DayType, MealWindow } from '../types/core';

export interface PeriWorkoutWindowSpec {
  id: Extract<MealWindow, 'PRE_WORKOUT' | 'INTRA_WORKOUT' | 'POST_WORKOUT'>;
  title: string;
  startTime: string;
  endTime: string;
  carbsPrescription: string;
  proteinPrescription: string;
  fatsPrescription: string;
  hydrationAndSodium: string;
  physiologicalGoal: string;
}

export interface RestDayProtocol {
  carbReductionGrams: number;
  calorieReductionKcal: number;
  neatStepsRange: string;
  postprandialWalkMin: string;
  guidance: string;
}

export interface ChrononutritionPlan {
  dayType: DayType;
  workoutTime: string;
  workoutDurationMin: number;
  windows: PeriWorkoutWindowSpec[];
  restProtocol: RestDayProtocol | null;
}

export function parseTimeToMinutes(hhmm: string): number {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm.trim());
  if (!match) {
    throw new Error(`Invalid HH:mm time string: "${hhmm}"`);
  }
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours * 60 + minutes;
}

export function formatMinutesToTime(totalMinutes: number): string {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const hours = Math.floor(normalized / 60);
  const mins = normalized % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function isTimeInWindow(currentHHMM: string, startHHMM: string, endHHMM: string): boolean {
  const current = parseTimeToMinutes(currentHHMM);
  const start = parseTimeToMinutes(startHHMM);
  const end = parseTimeToMinutes(endHHMM);
  if (start <= end) {
    return current >= start && current <= end;
  }
  // Midnight wrap-around window
  return current >= start || current <= end;
}

/**
 * Pure clinical chrononutrition engine (Doc 02 precedence).
 * Computes dynamic physiological windows from actualWorkoutTime and workoutDurationMin.
 */
export function computePeriWorkoutPlan(params: {
  dayType: DayType;
  workoutTime: string;
  workoutDurationMin: number;
}): ChrononutritionPlan {
  const duration = Math.max(15, Math.min(240, Math.round(params.workoutDurationMin)));

  if (params.dayType === 'REST') {
    return {
      dayType: 'REST',
      workoutTime: params.workoutTime,
      workoutDurationMin: duration,
      windows: [],
      restProtocol: {
        carbReductionGrams: 65,
        calorieReductionKcal: 260,
        neatStepsRange: '10.000–12.000 pasos',
        postprandialWalkMin: '15–20 min tras comidas principales',
        guidance:
          'Sin carga pre-entreno. Prioriza proteína magra distribuida, vegetales fibrosos y caminatas postprandiales para activar captación AMPK sin picos de insulina.',
      },
    };
  }

  const t0 = parseTimeToMinutes(params.workoutTime);
  const preStart = formatMinutesToTime(t0 - 75);
  const preEnd = formatMinutesToTime(t0 - 60);
  const intraStart = formatMinutesToTime(t0);
  const intraEnd = formatMinutesToTime(t0 + duration);
  const postStart = formatMinutesToTime(t0 + duration + 15);
  const postEnd = formatMinutesToTime(t0 + duration + 45);

  return {
    dayType: 'TRAINING',
    workoutTime: formatMinutesToTime(t0),
    workoutDurationMin: duration,
    windows: [
      {
        id: 'PRE_WORKOUT',
        title: 'Pre-Entreno (T - 75 a 60 min)',
        startTime: preStart,
        endTime: preEnd,
        carbsPrescription: '40–50 g carbos alto IG, vaciado rápido',
        proteinPrescription: '0–10 g proteína opcional/mínima',
        fatsPrescription: '< 2 g grasa y fibra',
        hydrationAndSodium: '1.000 mg Na (~2,5 g sal) + 400–500 ml agua',
        physiologicalGoal: 'Expansión plasmática, co-transporte SGLT1 y glucosa exógena lista.',
      },
      {
        id: 'INTRA_WORKOUT',
        title: `Intra-Entreno (0 a ${duration} min)`,
        startTime: intraStart,
        endTime: intraEnd,
        carbsPrescription: '0 g carbos',
        proteinPrescription: '0 g proteína',
        fatsPrescription: '0 g grasa',
        hydrationAndSodium: '700–1.000 ml agua + electrolitos sin azúcar',
        physiologicalGoal: 'Sostener osmolaridad plasmática, gasto cardíaco y conducción nerviosa.',
      },
      {
        id: 'POST_WORKOUT',
        title: 'Post-Entreno Crítico (+15 a 45 min)',
        startTime: postStart,
        endTime: postEnd,
        carbsPrescription: '70–80 g carbos complejos',
        proteinPrescription: '50 g proteína magra (mTORC1)',
        fatsPrescription: '10–15 g grasa saludable',
        hydrationAndSodium: 'Hidratación ad libitum',
        physiologicalGoal: 'Resíntesis muscular vía GLUT-4 no insulínica y control del cortisol.',
      },
    ],
    restProtocol: null,
  };
}
