import { describe, expect, it } from 'vitest';
import { computePeriWorkoutPlan } from './crononutrition';
import { generatePeriWorkoutIcs } from './calendarIcs';

describe('calendarIcs RFC 5545 generator', () => {
  it('generates 3 VEVENT blocks for TRAINING windows with override time', () => {
    const plan = computePeriWorkoutPlan({
      dayType: 'TRAINING',
      workoutTime: '17:30',
      workoutDurationMin: 69,
    });
    const ics = generatePeriWorkoutIcs({
      date: '2026-12-17',
      plan,
      now: new Date('2026-12-17T12:00:00Z'),
    });

    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('DTSTART:20261217T161500');
    expect(ics).toContain('DTEND:20261217T163000');
    expect(ics).toContain('DTSTART:20261217T173000');
    expect(ics).toContain('DTSTART:20261217T185400');
    expect(ics).toContain('END:VCALENDAR');
  });

  it('generates NEAT postprandial walk events on REST days', () => {
    const plan = computePeriWorkoutPlan({
      dayType: 'REST',
      workoutTime: '13:00',
      workoutDurationMin: 69,
    });
    const ics = generatePeriWorkoutIcs({
      date: '2026-12-18',
      plan,
      now: new Date('2026-12-18T10:00:00Z'),
    });

    expect(ics).toContain('Caminata Postprandial 1');
    expect(ics).toContain('DTSTART:20261218T133000');
  });
});
