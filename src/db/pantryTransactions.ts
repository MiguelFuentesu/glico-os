import { db, type GlicoDatabase } from './database';
import type { FoodItem, MealEntry, PantryItem } from '../types/core';

async function adjustPantryStockByFoodId(
  dbInstance: GlicoDatabase,
  foodId: string,
  deltaGrams: number,
  nowIso: string
): Promise<void> {
  if (deltaGrams === 0) return;
  const item = await dbInstance.pantry.where('foodId').equals(foodId).first();
  if (!item) return;

  const nextStock = Math.max(0, Math.round(item.currentStockGrams + deltaGrams));
  await dbInstance.pantry.update(item.id, {
    currentStockGrams: nextStock,
    updatedAt: nowIso,
  });
}

/**
 * Atomically saves (creates or updates) a MealEntry and syncs matching PantryItem stock.
 */
export async function saveMealWithPantrySync(
  payload: {
    entry: MealEntry;
    previousEntry?: MealEntry | null;
  },
  dbInstance: GlicoDatabase = db
): Promise<void> {
  const nowIso = payload.entry.updatedAt || new Date().toISOString();

  await dbInstance.transaction('rw', dbInstance.meals, dbInstance.pantry, async () => {
    const prev = payload.previousEntry;
    if (prev && prev.deductedFromPantry) {
      await adjustPantryStockByFoodId(dbInstance, prev.foodId, prev.grams, nowIso);
    }

    if (payload.entry.deductedFromPantry) {
      await adjustPantryStockByFoodId(
        dbInstance,
        payload.entry.foodId,
        -payload.entry.grams,
        nowIso
      );
    }

    await dbInstance.meals.put(payload.entry);
  });
}

/**
 * Atomically deletes a MealEntry and restores deducted grams back to PantryItem if applicable.
 */
export async function deleteMealWithPantryRestore(
  mealId: string,
  dbInstance: GlicoDatabase = db
): Promise<void> {
  const nowIso = new Date().toISOString();
  await dbInstance.transaction('rw', dbInstance.meals, dbInstance.pantry, async () => {
    const existing = await dbInstance.meals.get(mealId);
    if (!existing) return;

    if (existing.deductedFromPantry) {
      await adjustPantryStockByFoodId(dbInstance, existing.foodId, existing.grams, nowIso);
    }
    await dbInstance.meals.delete(mealId);
  });
}

/**
 * Registers all ingredients of a Macro Chef recipe as MealEntry rows and deducts stock transactionally.
 */
export async function registerRecipeWithPantrySync(
  entries: MealEntry[],
  dbInstance: GlicoDatabase = db
): Promise<void> {
  if (entries.length === 0) return;
  const nowIso = new Date().toISOString();

  await dbInstance.transaction('rw', dbInstance.meals, dbInstance.pantry, async () => {
    for (const entry of entries) {
      if (entry.deductedFromPantry) {
        await adjustPantryStockByFoodId(dbInstance, entry.foodId, -entry.grams, nowIso);
      }
    }
    await dbInstance.meals.bulkPut(entries);
  });
}

export async function upsertPantryItem(
  input: {
    food: FoodItem;
    currentStockGrams: number;
    initialStockGrams: number;
    lowStockThresholdPercent?: number;
    autoAddToShoppingList?: boolean;
  },
  dbInstance: GlicoDatabase = db
): Promise<PantryItem> {
  const existing = await dbInstance.pantry.where('foodId').equals(input.food.id).first();
  const nowIso = new Date().toISOString();
  const current = Math.max(0, Math.round(input.currentStockGrams));
  const initial = Math.max(1, Math.round(Math.max(input.initialStockGrams, current)));

  const record: PantryItem = {
    id: existing?.id ?? `pantry-${input.food.id}`,
    foodId: input.food.id,
    foodName: input.food.name,
    aisle: input.food.aisle,
    currentStockGrams: current,
    initialStockGrams: initial,
    lowStockThresholdPercent: input.lowStockThresholdPercent ?? existing?.lowStockThresholdPercent ?? 20,
    autoAddToShoppingList: input.autoAddToShoppingList ?? existing?.autoAddToShoppingList ?? true,
    updatedAt: nowIso,
  };

  await dbInstance.pantry.put(record);
  return record;
}

export async function restockPantryItem(
  pantryItemId: string,
  addedGrams: number,
  dbInstance: GlicoDatabase = db
): Promise<void> {
  if (addedGrams <= 0) return;
  const item = await dbInstance.pantry.get(pantryItemId);
  if (!item) return;

  const nextStock = Math.round(item.currentStockGrams + addedGrams);
  await dbInstance.pantry.update(item.id, {
    currentStockGrams: nextStock,
    initialStockGrams: Math.max(item.initialStockGrams, nextStock),
    updatedAt: new Date().toISOString(),
  });
}

export async function deletePantryItem(
  pantryItemId: string,
  dbInstance: GlicoDatabase = db
): Promise<void> {
  await dbInstance.pantry.delete(pantryItemId);
}

const SUGGESTED_STAPLES: Array<{ foodId: string; grams: number }> = [
  { foodId: 'seed-pollo-pechuga-cocida', grams: 800 },
  { foodId: 'seed-huevo-entero', grams: 660 },
  { foodId: 'seed-whey-isolate', grams: 900 },
  { foodId: 'seed-arroz-blanco-cocido', grams: 1000 },
  { foodId: 'seed-platano-maduro', grams: 720 },
  { foodId: 'seed-avena-hojuelas', grams: 800 },
  { foodId: 'seed-palta-hass', grams: 450 },
  { foodId: 'seed-aceite-oliva', grams: 500 },
];

/**
 * User-triggered helper from Pantry Empty State to populate clean pantry staples.
 */
export async function loadSuggestedPantryStaples(
  foods: FoodItem[],
  dbInstance: GlicoDatabase = db
): Promise<number> {
  const foodMap = new Map(foods.map((f) => [f.id, f]));
  const nowIso = new Date().toISOString();
  const toInsert: PantryItem[] = [];

  for (const staple of SUGGESTED_STAPLES) {
    const food = foodMap.get(staple.foodId);
    if (!food) continue;
    toInsert.push({
      id: `pantry-${food.id}`,
      foodId: food.id,
      foodName: food.name,
      aisle: food.aisle,
      currentStockGrams: staple.grams,
      initialStockGrams: staple.grams,
      lowStockThresholdPercent: 20,
      autoAddToShoppingList: true,
      updatedAt: nowIso,
    });
  }

  if (toInsert.length > 0) {
    await dbInstance.pantry.bulkPut(toInsert);
  }
  return toInsert.length;
}
