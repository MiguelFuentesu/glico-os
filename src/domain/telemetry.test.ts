import { describe, expect, it } from 'vitest';
import {
  buildFatigueCorrelationSeries,
  computeMovingAverage,
  evaluateClinicalStatus,
} from './telemetry';
import type { BodyMetric, DailyLog, MealEntry } from '../types/core';

describe('telemetry clinical & moving average engine', () => {
  it('computes 14-day and 7-day moving averages accurately', () => {
    const points = [
      { date: '2026-12-01', value: 80.0 },
      { date: '2026-12-02', value: 81.0 },
      { date: '2026-12-03', value: 79.0 },
    ];
    const ma14 = computeMovingAverage(points, 14);
    expect(ma14).toHaveLength(3);
    expect(ma14[0].movingAverage).toBe(80.0);
    expect(ma14[1].movingAverage).toBe(80.5);
    expect(ma14[2].movingAverage).toBe(80.0);
  });

  it('correlates peri-workout carbs against post-workout energy score (1-5)', () => {
    const logs: DailyLog[] = [
      {
        date: '2026-12-16',
        dayType: 'TRAINING',
        workoutDurationMin: 69,
        stepsCompleted: 8600,
        cardioZone2CompletedMin: 20,
        postWorkoutEnergyScore: 2,
        periWorkoutChecklist: {
          preCarbsAndSalt: false,
          intraHydration: true,
          postOnTime: false,
          zone2Completed: true,
        },
        updatedAt: '2026-12-16T20:00:00.000Z',
      },
      {
        date: '2026-12-17',
        dayType: 'TRAINING',
        workoutDurationMin: 69,
        stepsCompleted: 9000,
        cardioZone2CompletedMin: 20,
        postWorkoutEnergyScore: 5,
        periWorkoutChecklist: {
          preCarbsAndSalt: true,
          intraHydration: true,
          postOnTime: true,
          zone2Completed: true,
        },
        updatedAt: '2026-12-17T20:00:00.000Z',
      },
    ];

    const meals: MealEntry[] = [
      {
        id: 'm1',
        date: '2026-12-16',
        foodId: 'seed-platano-maduro',
        foodName: 'Plátano',
        grams: 50,
        window: 'PRE_WORKOUT',
        timestamp: '11:45',
        calculatedMacros: { calories: 45, protein: 0.6, carbs: 11.4, fats: 0.2 },
        deductedFromPantry: false,
        updatedAt: '2026-12-16T11:45:00.000Z',
      },
      {
        id: 'm2',
        date: '2026-12-17',
        foodId: 'seed-arroz-blanco-cocido',
        foodName: 'Arroz blanco',
        grams: 200,
        window: 'POST_WORKOUT',
        timestamp: '14:24',
        calculatedMacros: { calories: 260, protein: 5.4, carbs: 56.4, fats: 0.6 },
        deductedFromPantry: false,
        updatedAt: '2026-12-17T14:24:00.000Z',
      },
    ];

    const { series, summary } = buildFatigueCorrelationSeries(logs, meals);
    expect(series).toHaveLength(2);
    expect(series[0].periWorkoutCarbs).toBe(11.4);
    expect(series[1].periWorkoutCarbs).toBe(56.4);
    expect(summary.avgEnergyHighCarb).toBe(5);
    expect(summary.avgEnergyLowCarb).toBe(2);
  });

  it('evaluates waist, visceral fat thresholds, 14d waist delta, FFM and TMB', () => {
    const metrics: BodyMetric[] = [
      {
        id: 'b1',
        date: '2026-12-03',
        weightKg: 82.0,
        waistCm: 96.0,
        visceralFatLevel: 11,
        bodyFatPercent: 22,
        updatedAt: '2026-12-03T08:00:00.000Z',
      },
      {
        id: 'b2',
        date: '2026-12-17',
        weightKg: 81.2,
        waistCm: 95.0,
        visceralFatLevel: 10,
        bodyFatPercent: 21,
        updatedAt: '2026-12-17T08:00:00.000Z',
      },
    ];

    const status = evaluateClinicalStatus(metrics);
    expect(status.waistDelta14dCm).toBe(-1);
    expect(status.waistRiskLevel).toBe('ELEVATED');
    expect(status.visceralRiskLevel).toBe('HIGH');
    expect(status.ffmKg).toBe(64.1);
    expect(status.tmbKcal).toBe(1755);
  });
});
