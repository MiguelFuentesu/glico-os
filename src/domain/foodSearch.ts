import type { AisleCategory, FoodItem } from '../types/core';

/**
 * Normalizes text for accent-insensitive, case-insensitive food search.
 */
export function normalizeSearchText(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export interface FoodCatalogFilterOptions {
  query?: string;
  aisle?: AisleCategory | 'ALL';
  onlyFavorites?: boolean;
}

/**
 * Filters food items by favorites, aisle, and accent-insensitive name/brand/barcode query.
 */
export function filterCatalogFoods(
  foods: FoodItem[],
  opts: FoodCatalogFilterOptions = {}
): FoodItem[] {
  const q = normalizeSearchText(opts.query ?? '');
  const aisle = opts.aisle ?? 'ALL';
  const onlyFavorites = Boolean(opts.onlyFavorites);

  return foods.filter((food) => {
    if (onlyFavorites && !food.isFavorite) return false;
    if (aisle !== 'ALL' && food.aisle !== aisle) return false;
    if (!q) return true;

    const haystacks = [food.name, food.brand ?? '', food.barcode ?? ''];
    return haystacks.some((text) => normalizeSearchText(text).includes(q));
  });
}

/**
 * Resolves the currently selected FoodItem strictly from the filtered list.
 * Never falls back to unfiltered foods when filteredFoods is empty.
 */
export function resolveSelectedFood(
  filteredFoods: FoodItem[],
  currentFoodId: string
): FoodItem | null {
  if (filteredFoods.length === 0) return null;
  const exact = filteredFoods.find((item) => item.id === currentFoodId);
  return exact ?? filteredFoods[0] ?? null;
}
