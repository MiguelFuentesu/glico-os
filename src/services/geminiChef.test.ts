import { describe, expect, it, vi } from 'vitest';
import { generateChefRecipesWithGemini } from './geminiChef';
import type { PantryItem } from '../types/core';

describe('Gemini Chef service (BYOK + Opt-In + Zod)', () => {
  const samplePantry: PantryItem[] = [
    {
      id: 'p1',
      foodId: 'seed-pollo-pechuga-cocida',
      foodName: 'Pechuga de pollo (cocida/plancha)',
      aisle: 'CARNICERIA_PESCADERIA',
      currentStockGrams: 500,
      initialStockGrams: 500,
      lowStockThresholdPercent: 20,
      autoAddToShoppingList: true,
      updatedAt: '2026-12-17T00:00:00.000Z',
    },
  ];

  it('blocks API call without explicit AI opt-in consent', async () => {
    const fetchSpy = vi.fn();
    const res = await generateChefRecipesWithGemini({
      gap: { calories: 400, protein: 40, carbs: 40, fats: 8 },
      pantry: samplePantry,
      contextWindow: 'POST_WORKOUT',
      apiKey: 'test-gemini-key-fixture',
      fetchImpl: fetchSpy,
      consentGranted: false,
    });

    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.requiresConsent).toBe(true);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('parses valid structured recipes and sends key in header only', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      recipes: [
                        {
                          title: 'Pollo Express',
                          prepMinutes: 10,
                          ingredients: [
                            {
                              foodId: 'seed-pollo-pechuga-cocida',
                              foodName: 'Pechuga de pollo',
                              grams: 150,
                            },
                          ],
                          macros: { calories: 248, protein: 46.5, carbs: 0, fats: 5.4 },
                          steps: ['Calentar y servir'],
                        },
                      ],
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200 }
      )
    );

    const res = await generateChefRecipesWithGemini({
      gap: { calories: 300, protein: 45, carbs: 0, fats: 5 },
      pantry: samplePantry,
      contextWindow: 'GENERAL',
      apiKey: 'test-gemini-key-fixture',
      fetchImpl: fetchSpy,
      consentGranted: true,
    });

    expect(res.ok).toBe(true);
    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).not.toContain('test-gemini-key-fixture');
    expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe(
      'test-gemini-key-fixture'
    );
    if (res.ok) {
      expect(res.recipes).toHaveLength(1);
      expect(res.recipes[0].source).toBe('GEMINI_BYOK');
    }
  });

  it('rejects malformed recipe JSON cleanly via Zod safeParse', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: '{"recipes": []}' }] } }],
        }),
        { status: 200 }
      )
    );

    const res = await generateChefRecipesWithGemini({
      gap: { calories: 300, protein: 45, carbs: 0, fats: 5 },
      pantry: samplePantry,
      contextWindow: 'GENERAL',
      apiKey: 'test-gemini-key-fixture',
      fetchImpl: fetchSpy,
      consentGranted: true,
    });
    expect(res.ok).toBe(false);
  });
});
