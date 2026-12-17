import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';
import { DEFAULT_CLEAN_FOODS } from '../data/defaultFoods';
import { GlicoDatabase } from './database';
import {
  deleteMealWithPantryRestore,
  registerRecipeWithPantrySync,
  restockPantryItem,
  saveMealWithPantrySync,
  upsertPantryItem,
} from './pantryTransactions';
import type { MealEntry } from '../types/core';

describe('Dexie transactional pantry synchronization', () => {
  it('deducts on create, adjusts delta on update, and restores on delete', async () => {
    const testDb = new GlicoDatabase(`GlicoPantryTest_${Date.now()}`);
    const pollo = DEFAULT_CLEAN_FOODS.find((f) => f.id === 'seed-pollo-pechuga-cocida')!;

    await upsertPantryItem(
      {
        food: pollo,
        currentStockGrams: 1000,
        initialStockGrams: 1000,
      },
      testDb
    );

    const entry1: MealEntry = {
      id: 'm1',
      date: '2026-12-17',
      foodId: pollo.id,
      foodName: pollo.name,
      grams: 200,
      window: 'LUNCH',
      timestamp: '14:00',
      calculatedMacros: { calories: 330, protein: 62, carbs: 0, fats: 7.2 },
      deductedFromPantry: true,
      updatedAt: '2026-12-17T14:00:00.000Z',
    };

    await saveMealWithPantrySync({ entry: entry1 }, testDb);
    let pantryItem = await testDb.pantry.where('foodId').equals(pollo.id).first();
    expect(pantryItem?.currentStockGrams).toBe(800);

    // Edit entry1 from 200g to 350g -> stock should become 650g
    const updatedEntry: MealEntry = { ...entry1, grams: 350 };
    await saveMealWithPantrySync({ entry: updatedEntry, previousEntry: entry1 }, testDb);
    pantryItem = await testDb.pantry.where('foodId').equals(pollo.id).first();
    expect(pantryItem?.currentStockGrams).toBe(650);

    // Delete entry1 -> stock should restore back to 1000g
    await deleteMealWithPantryRestore('m1', testDb);
    pantryItem = await testDb.pantry.where('foodId').equals(pollo.id).first();
    expect(pantryItem?.currentStockGrams).toBe(1000);
    expect(await testDb.meals.count()).toBe(0);

    await testDb.delete();
  });

  it('clamps stock at 0 on over-deduction and supports recipe batch + restock', async () => {
    const testDb = new GlicoDatabase(`GlicoPantryBatch_${Date.now()}`);
    const arroz = DEFAULT_CLEAN_FOODS.find((f) => f.id === 'seed-arroz-blanco-cocido')!;

    const pItem = await upsertPantryItem(
      {
        food: arroz,
        currentStockGrams: 150,
        initialStockGrams: 500,
      },
      testDb
    );

    const recipeMeal: MealEntry = {
      id: 'r1',
      date: '2026-12-17',
      foodId: arroz.id,
      foodName: arroz.name,
      grams: 220, // more than 150g available -> clamps to 0
      window: 'POST_WORKOUT',
      timestamp: '14:30',
      calculatedMacros: { calories: 286, protein: 5.9, carbs: 62, fats: 0.7 },
      deductedFromPantry: true,
      updatedAt: '2026-12-17T14:30:00.000Z',
    };

    await registerRecipeWithPantrySync([recipeMeal], testDb);
    let stored = await testDb.pantry.get(pItem.id);
    expect(stored?.currentStockGrams).toBe(0);

    await restockPantryItem(pItem.id, 600, testDb);
    stored = await testDb.pantry.get(pItem.id);
    expect(stored?.currentStockGrams).toBe(600);
    expect(stored?.initialStockGrams).toBe(600);

    await testDb.delete();
  });

  it('migrates cleanly from v1 (without foodName index) to v2 preserving data', async () => {
    const dbName = `GlicoMigrateV1V2_${Date.now()}`;
    const legacyDb = new Dexie(dbName);
    legacyDb.version(1).stores({
      profile: 'id',
      foods: 'id, barcode, name, aisle, auditStatus, isFavorite',
      meals: 'id, date, foodId, window, [date+window]',
      dailyLogs: 'date, dayType',
      pantry: 'id, foodId, aisle',
      bodyMetrics: 'id, date',
    });
    await legacyDb.open();
    await legacyDb.table('pantry').put({
      id: 'p-legacy',
      foodId: 'seed-arroz-blanco-cocido',
      foodName: 'Arroz blanco (cocido)',
      aisle: 'DESPENSA_SECOS',
      currentStockGrams: 400,
      initialStockGrams: 1000,
      lowStockThresholdPercent: 20,
      autoAddToShoppingList: true,
      updatedAt: '2026-12-17T00:00:00.000Z',
    });
    legacyDb.close();

    const upgradedDb = new GlicoDatabase(dbName);
    await upgradedDb.open();
    const sorted = await upgradedDb.pantry.orderBy('foodName').toArray();
    expect(sorted).toHaveLength(1);
    expect(sorted[0].foodName).toBe('Arroz blanco (cocido)');
    expect(sorted[0].currentStockGrams).toBe(400);

    await upgradedDb.delete();
  });
});
