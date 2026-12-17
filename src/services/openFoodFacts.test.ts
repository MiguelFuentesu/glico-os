import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_BLACKLISTED_INGREDIENTS } from '../data/defaultBlacklist';
import { fetchProductByBarcode } from './openFoodFacts';

describe('Open Food Facts v2 client', () => {
  it('validates barcode format before calling network', async () => {
    const fetchSpy = vi.fn();
    const res = await fetchProductByBarcode('abc-123', DEFAULT_BLACKLISTED_INGREDIENTS, fetchSpy);
    expect(res.ok).toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('parses, sanitizes XSS, and audits a TOXIC product payload', async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          status: 1,
          product: {
            product_name: '<script>alert(1)</script>Yogur Dulce',
            brands: 'Marca X',
            ingredients_text: 'Leche, gelatina, sucralosa, colorante <img src=x>',
            nutriments: {
              'energy-kcal_100g': '95',
              proteins_100g: 7.5,
              carbohydrates_100g: 12,
              fat_100g: -3, // negative coerced to 0
            },
          },
        }),
        { status: 200 }
      )
    );

    const res = await fetchProductByBarcode(
      '7801234567890',
      DEFAULT_BLACKLISTED_INGREDIENTS,
      mockFetch
    );

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.food.name).toBe('alert(1) Yogur Dulce');
      expect(res.food.macrosPer100g.calories).toBe(95);
      expect(res.food.macrosPer100g.fats).toBe(0);
      expect(res.audit.auditStatus).toBe('TOXIC');
      expect(res.audit.flaggedIngredients).toContain('gelatina');
      expect(res.audit.flaggedIngredients).toContain('sucralosa');
    }
  });

  it('handles network failures and corrupt JSON gracefully', async () => {
    const offlineFetch = vi.fn().mockRejectedValue(new Error('Network down'));
    const offlineRes = await fetchProductByBarcode(
      '7801234567890',
      DEFAULT_BLACKLISTED_INGREDIENTS,
      offlineFetch
    );
    expect(offlineRes.ok).toBe(false);

    const badJsonFetch = vi.fn().mockResolvedValue(new Response('not-json', { status: 200 }));
    const badRes = await fetchProductByBarcode(
      '7801234567890',
      DEFAULT_BLACKLISTED_INGREDIENTS,
      badJsonFetch
    );
    expect(badRes.ok).toBe(false);
  });
});
