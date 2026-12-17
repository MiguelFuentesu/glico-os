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

  it('finds "salsa de tomate" in expanded catalog and returns null for unknown items without falling back', () => {
    const tomatoMatches = filterCatalogFoods(DEFAULT_CLEAN_FOODS, { query: 'salsa de tomate' });
    expect(tomatoMatches.some((f) => f.id === 'seed-salsa-tomate-natural')).toBe(true);

    const unknownMatches = filterCatalogFoods(DEFAULT_CLEAN_FOODS, {
      query: 'producto inexistente xyz',
    });
    expect(unknownMatches).toEqual([]);

    const resolved = resolveSelectedFood(unknownMatches, DEFAULT_CLEAN_FOODS[0]?.id ?? '');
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
