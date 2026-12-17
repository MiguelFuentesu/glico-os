import { describe, expect, it } from 'vitest';
import {
  computePeriWorkoutPlan,
  formatMinutesToTime,
  isTimeInWindow,
  parseTimeToMinutes,
} from './crononutrition';

describe('crononutrition pure engine', () => {
  it('computes default TRAINING peri-workout windows for 13:00 / 69 min', () => {
    const plan = computePeriWorkoutPlan({
      dayType: 'TRAINING',
      workoutTime: '13:00',
      workoutDurationMin: 69,
    });

    expect(plan.dayType).toBe('TRAINING');
    expect(plan.restProtocol).toBeNull();
    expect(plan.windows).toHaveLength(3);

    const [pre, intra, post] = plan.windows;
    expect(pre.id).toBe('PRE_WORKOUT');
    expect(pre.startTime).toBe('11:45');
    expect(pre.endTime).toBe('12:00');
    expect(pre.hydrationAndSodium).toContain('1.000 mg Na');
    expect(pre.fatsPrescription).toContain('< 2 g');

    expect(intra.id).toBe('INTRA_WORKOUT');
    expect(intra.startTime).toBe('13:00');
    expect(intra.endTime).toBe('14:09');
    expect(intra.carbsPrescription).toBe('0 g carbos');

    expect(post.id).toBe('POST_WORKOUT');
    expect(post.startTime).toBe('14:24');
    expect(post.endTime).toBe('14:54');
    expect(post.proteinPrescription).toContain('50 g');
  });

  it('recalculates all windows dynamically when workoutTime overrides 13:00 -> 17:30', () => {
    const plan = computePeriWorkoutPlan({
      dayType: 'TRAINING',
      workoutTime: '17:30',
      workoutDurationMin: 69,
    });

    const [pre, intra, post] = plan.windows;
    expect(pre.startTime).toBe('16:15');
    expect(pre.endTime).toBe('16:30');
    expect(intra.startTime).toBe('17:30');
    expect(intra.endTime).toBe('18:39');
    expect(post.startTime).toBe('18:54');
    expect(post.endTime).toBe('19:24');
  });

  it('handles midnight rollover cleanly for late-night workouts', () => {
    const plan = computePeriWorkoutPlan({
      dayType: 'TRAINING',
      workoutTime: '23:30',
      workoutDurationMin: 60,
    });

    const [pre, intra, post] = plan.windows;
    expect(pre.startTime).toBe('22:15');
    expect(pre.endTime).toBe('22:30');
    expect(intra.startTime).toBe('23:30');
    expect(intra.endTime).toBe('00:30');
    expect(post.startTime).toBe('00:45');
    expect(post.endTime).toBe('01:15');
    expect(isTimeInWindow('00:15', intra.startTime, intra.endTime)).toBe(true);
  });

  it('omits peri-workout windows and prescribes NEAT protocol on REST days', () => {
    const plan = computePeriWorkoutPlan({
      dayType: 'REST',
      workoutTime: '13:00',
      workoutDurationMin: 69,
    });

    expect(plan.windows).toHaveLength(0);
    expect(plan.restProtocol).not.toBeNull();
    expect(plan.restProtocol?.carbReductionGrams).toBe(65);
    expect(plan.restProtocol?.calorieReductionKcal).toBe(260);
    expect(plan.restProtocol?.neatStepsRange).toContain('10.000');
  });

  it('parses and formats minutes safely', () => {
    expect(parseTimeToMinutes('09:30')).toBe(570);
    expect(formatMinutesToTime(-15)).toBe('23:45');
    expect(() => parseTimeToMinutes('25:99')).toThrow();
  });
});
