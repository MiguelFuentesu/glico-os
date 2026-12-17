import { describe, expect, it } from 'vitest';
import {
  backupExportSchema,
  mealEntryFormSchema,
  onboardingProfileSchema,
  openFoodFactsProductSchema,
  sanitizeExternalText,
} from './schemas';

describe('Zod runtime security & boundary schemas', () => {
  it('sanitizes HTML tags and control characters from untrusted strings', () => {
    const clean = sanitizeExternalText('<script>alert(1)</script>Harina\u0007 de <b>arroz</b>');
    expect(clean).toBe('alert(1) Harina de arroz');
  });

  it('rejects negative, NaN, or out-of-range meal entry payloads', () => {
    expect(
      mealEntryFormSchema.safeParse({
        foodId: '',
        grams: -50,
        window: 'PRE_WORKOUT',
        timestamp: '11:45',
      }).success
    ).toBe(false);

    expect(
      mealEntryFormSchema.safeParse({
        foodId: 'seed-arroz-blanco-cocido',
        grams: 'not-a-number',
        window: 'PRE_WORKOUT',
        timestamp: '99:99',
      }).success
    ).toBe(false);
  });

  it('coerces corrupt Open Food Facts nutriments safely without throwing', () => {
    const parsed = openFoodFactsProductSchema.safeParse({
      status: 1,
      product: {
        product_name: '<img src=x onerror=alert(1)>Avena',
        ingredients_text: 'Avena integral',
        nutriments: {
          'energy-kcal_100g': 'invalid',
          proteins_100g: -12,
          carbohydrates_100g: '65.5',
          fat_100g: null,
        },
      },
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.product?.product_name).toBe('Avena');
      expect(parsed.data.product?.nutriments?.['energy-kcal_100g']).toBe(0);
      expect(parsed.data.product?.nutriments?.proteins_100g).toBe(0);
      expect(parsed.data.product?.nutriments?.carbohydrates_100g).toBe(65.5);
    }
  });

  it('requires No-SaMD acceptance on onboarding', () => {
    const rejected = onboardingProfileSchema.safeParse({
      name: 'Atleta',
      weightKg: 75,
      heightCm: 175,
      defaultWorkoutTime: '13:00',
      workoutDurationMin: 69,
      trainingTargets: {
        calories: 1960,
        protein: 165,
        carbs: 200,
        fats: 55,
        stepsTarget: 8500,
        cardioZone2Minutes: 20,
      },
      restTargets: {
        calories: 1740,
        protein: 165,
        carbs: 135,
        fats: 60,
        stepsTarget: 11000,
        cardioZone2Minutes: 0,
      },
      noSaMdAccepted: false,
    });
    expect(rejected.success).toBe(false);
  });

  it('rejects corrupted backup JSON imports', () => {
    const result = backupExportSchema.safeParse({
      schemaVersion: 0,
      exportedAt: '',
      foods: [{ invalid: true }],
      meals: null,
      dailyLogs: [],
    });
    expect(result.success).toBe(false);
  });
});
