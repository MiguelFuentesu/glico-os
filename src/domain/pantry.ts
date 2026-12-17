import type { AisleCategory, MealEntry, PantryItem } from '../types/core';

export type StockHealth = 'CRITICAL' | 'LOW' | 'HEALTHY';

export interface ShoppingListItem {
  pantryItemId: string;
  foodId: string;
  foodName: string;
  aisle: AisleCategory;
  currentStockGrams: number;
  initialStockGrams: number;
  stockPercent: number;
  avgWeeklyConsumptionGrams: number;
  suggestedRestockGrams: number;
}

export interface ShoppingAisleGroup {
  aisle: AisleCategory;
  label: string;
  items: ShoppingListItem[];
}

export const AISLE_DISPLAY_ORDER: AisleCategory[] = [
  'CARNICERIA_PESCADERIA',
  'LACTEOS_HUEVOS',
  'FRUTAS_VERDURAS',
  'DESPENSA_SECOS',
  'PANADERIA',
  'SUPLEMENTOS',
  'OTROS',
];

export const AISLE_LABELS_ES: Record<AisleCategory, string> = {
  CARNICERIA_PESCADERIA: 'Carnicería y Pescadería',
  LACTEOS_HUEVOS: 'Lácteos y Huevos',
  FRUTAS_VERDURAS: 'Frutas y Verduras',
  DESPENSA_SECOS: 'Despensa Secos',
  PANADERIA: 'Panadería',
  SUPLEMENTOS: 'Suplementos',
  OTROS: 'Otros',
};

export function getStockPercent(item: Pick<PantryItem, 'currentStockGrams' | 'initialStockGrams'>): number {
  if (item.initialStockGrams <= 0) return item.currentStockGrams > 0 ? 100 : 0;
  const pct = (Math.max(0, item.currentStockGrams) / item.initialStockGrams) * 100;
  return Math.round(pct);
}

export function isLowStock(item: PantryItem): boolean {
  const threshold = item.lowStockThresholdPercent > 0 ? item.lowStockThresholdPercent : 20;
  return getStockPercent(item) <= threshold || item.currentStockGrams <= 0;
}

export function getStockHealth(item: PantryItem): StockHealth {
  const pct = getStockPercent(item);
  const threshold = item.lowStockThresholdPercent > 0 ? item.lowStockThresholdPercent : 20;
  if (pct <= threshold || item.currentStockGrams <= 0) return 'CRITICAL';
  if (pct <= 40) return 'LOW';
  return 'HEALTHY';
}

function roundUpTo50(grams: number): number {
  if (grams <= 0) return 100;
  return Math.max(100, Math.ceil(grams / 50) * 50);
}

/**
 * Builds a predictive 7-day restock shopping list grouped by supermarket aisle.
 * Runs 100% locally ($0, 0 AI tokens).
 */
export function buildPredictiveShoppingList(
  pantry: PantryItem[],
  recentMeals: MealEntry[],
  lookbackDays = 7
): ShoppingAisleGroup[] {
  const safeDays = Math.max(1, lookbackDays);
  const consumedByFood = new Map<string, number>();

  for (const meal of recentMeals) {
    consumedByFood.set(
      meal.foodId,
      (consumedByFood.get(meal.foodId) ?? 0) + Math.max(0, meal.grams)
    );
  }

  const grouped = new Map<AisleCategory, ShoppingListItem[]>();

  for (const item of pantry) {
    if (!item.autoAddToShoppingList) continue;
    if (!isLowStock(item)) continue;

    const totalRecent = consumedByFood.get(item.foodId) ?? 0;
    const weeklyProjection = Math.round((totalRecent / safeDays) * 7);
    const deficitToInitial = Math.max(0, item.initialStockGrams - item.currentStockGrams);
    const rawTarget = Math.max(weeklyProjection - item.currentStockGrams, deficitToInitial);
    const suggestedRestockGrams = roundUpTo50(rawTarget);

    const listItem: ShoppingListItem = {
      pantryItemId: item.id,
      foodId: item.foodId,
      foodName: item.foodName,
      aisle: item.aisle,
      currentStockGrams: Math.round(item.currentStockGrams),
      initialStockGrams: Math.round(item.initialStockGrams),
      stockPercent: getStockPercent(item),
      avgWeeklyConsumptionGrams: weeklyProjection,
      suggestedRestockGrams,
    };

    const existing = grouped.get(item.aisle) ?? [];
    existing.push(listItem);
    grouped.set(item.aisle, existing);
  }

  const result: ShoppingAisleGroup[] = [];
  for (const aisle of AISLE_DISPLAY_ORDER) {
    const items = grouped.get(aisle);
    if (items && items.length > 0) {
      items.sort((a, b) => a.stockPercent - b.stockPercent || a.foodName.localeCompare(b.foodName));
      result.push({
        aisle,
        label: AISLE_LABELS_ES[aisle],
        items,
      });
    }
  }

  return result;
}
