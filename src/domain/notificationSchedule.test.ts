import { describe, expect, it } from 'vitest';
import { computePeriWorkoutPlan } from './crononutrition';
import { buildDailyNotificationSpecs } from './notificationSchedule';

describe('buildDailyNotificationSpecs', () => {
  it('schedules Pre, Intra, and Post workout notifications for upcoming TRAINING windows', () => {
    const plan = computePeriWorkoutPlan({
      dayType: 'TRAINING',
      workoutTime: '13:00',
      workoutDurationMin: 69,
    });

    const specs = buildDailyNotificationSpecs({
      date: '2026-12-17',
      plan,
      now: new Date(2026, 11, 17, 10, 0, 0),
    });

    expect(specs.map((s) => ({ id: s.id, time: s.timeHHMM }))).toEqual([
      { id: 1001, time: '11:45' },
      { id: 1002, time: '13:00' },
      { id: 1003, time: '14:24' },
    ]);
  });

  it('filters out windows that already passed on the current day', () => {
    const plan = computePeriWorkoutPlan({
      dayType: 'TRAINING',
      workoutTime: '13:00',
      workoutDurationMin: 69,
    });

    const specs = buildDailyNotificationSpecs({
      date: '2026-12-17',
      plan,
      now: new Date(2026, 11, 17, 13, 30, 0),
    });

    expect(specs.map((s) => s.id)).toEqual([1003]);
  });

  it('schedules postprandial and NEAT walk alerts on REST days', () => {
    const plan = computePeriWorkoutPlan({
      dayType: 'REST',
      workoutTime: '13:00',
      workoutDurationMin: 69,
    });

    const specs = buildDailyNotificationSpecs({
      date: '2026-12-17',
      plan,
      now: new Date(2026, 11, 17, 9, 0, 0),
    });

    expect(specs.map((s) => ({ id: s.id, time: s.timeHHMM }))).toEqual([
      { id: 1004, time: '14:30' },
      { id: 1005, time: '20:30' },
    ]);
  });
});
