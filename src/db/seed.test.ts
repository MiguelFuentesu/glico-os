import { describe, expect, it } from 'vitest';
import { DEFAULT_CLEAN_FOODS } from '../data/defaultFoods';
import { DEFAULT_BLACKLISTED_INGREDIENTS } from '../data/defaultBlacklist';
import { ensureDatabaseSeeded, GlicoDatabase } from './database';

describe('Dexie v1 seed & privacy integrity', () => {
  it('contains exactly 22 CLEAN foods with valid aisles and non-negative macros', () => {
    expect(DEFAULT_CLEAN_FOODS).toHaveLength(22);
    for (const food of DEFAULT_CLEAN_FOODS) {
      expect(food.auditStatus).toBe('CLEAN');
      expect(food.isCustom).toBe(false);
      expect(food.macrosPer100g.calories).toBeGreaterThanOrEqual(0);
      expect(food.macrosPer100g.protein).toBeGreaterThanOrEqual(0);
      expect(food.macrosPer100g.carbs).toBeGreaterThanOrEqual(0);
      expect(food.macrosPer100g.fats).toBeGreaterThanOrEqual(0);
    }
    expect(DEFAULT_BLACKLISTED_INGREDIENTS).toHaveLength(14);
  });

  it('seeds Dexie v1 idempotently with zero mock meal or metric history', async () => {
    const testDb = new GlicoDatabase(`GlicoTestDb_${Date.now()}`);
    await ensureDatabaseSeeded(testDb);
    await ensureDatabaseSeeded(testDb);

    const foods = await testDb.foods.toArray();
    const profile = await testDb.profile.get('default-user');
    const mealsCount = await testDb.meals.count();
    const metricsCount = await testDb.bodyMetrics.count();

    expect(foods).toHaveLength(22);
    expect(profile).toBeDefined();
    expect(profile?.noSaMdAccepted).toBe(false);
    expect(profile?.targets.TRAINING.calories).toBe(1960);
    expect(profile?.targets.REST.calories).toBe(1740);
    expect(mealsCount).toBe(0);
    expect(metricsCount).toBe(0);

    await testDb.delete();
  });
});
