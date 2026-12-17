import { describe, expect, it } from 'vitest';
import { DEFAULT_CLEAN_FOODS } from '../data/defaultFoods';
import { filterCatalogFoods, normalizeSearchText, resolveSelectedFood } from './foodSearch';

describe('foodSearch domain helper', () => {
  it('normalizes accents, case, and whitespace', () => {
    expect(normalizeSearchText('  Plátano   MADURO ')).toBe('platano maduro');
  });

  it('finds foods accent-insensitively across the default catalog', () => {
    const matches = filterCatalogFoods(DEFAULT_CLEAN_FOODS, { query: 'platano' });
    expect(matches.some((f) => f.name.includes('Plátano'))).toBe(true);
  });

  it('returns empty array for unknown items like "salsa de tomate" and NEVER falls back to Aceite de oliva', () => {
    const matches = filterCatalogFoods(DEFAULT_CLEAN_FOODS, { query: 'salsa de tomate' });
    expect(matches).toEqual([]);

    const resolved = resolveSelectedFood(matches, DEFAULT_CLEAN_FOODS[0]?.id ?? '');
    expect(resolved).toBeNull();
  });

  it('matches by brand or barcode as well as name', () => {
    const customCatalog = [
      {
        ...DEFAULT_CLEAN_FOODS[0],
        id: 'food-tomato-1',
        name: 'Salsa de tomate natural',
        brand: 'Huerta Limpia',
        barcode: '7801234567890',
      },
    ];

    expect(filterCatalogFoods(customCatalog, { query: 'huerta' })).toHaveLength(1);
    expect(filterCatalogFoods(customCatalog, { query: '7801234567890' })).toHaveLength(1);
  });
});
