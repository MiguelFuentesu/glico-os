import { describe, expect, it, vi } from 'vitest';
import { analyzePlateWithGemini } from './geminiVision';

describe('Gemini 2.5 Flash Vision client (BYOK + Zod + Opt-In)', () => {
  it('blocks API call if AI opt-in consent has not been granted', async () => {
    const fetchSpy = vi.fn();
    const res = await analyzePlateWithGemini({
      base64Jpeg: 'ZmFrZQ==',
      apiKey: 'test-gemini-key-fixture',
      fetchImpl: fetchSpy,
      consentGranted: false,
    });

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.requiresConsent).toBe(true);
    }
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('sends key via x-goog-api-key header (never in URL) and validates structured JSON', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      items: [
                        {
                          name: 'Pechuga de pollo',
                          estimatedGrams: 180,
                          calories: 297,
                          protein: 55.8,
                          carbs: 0,
                          fats: 6.5,
                          confidence: 0.91,
                        },
                      ],
                      notes: 'Plato limpio',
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

    const res = await analyzePlateWithGemini({
      base64Jpeg: 'ZmFrZQ==',
      apiKey: 'test-gemini-key-fixture',
      fetchImpl: fetchSpy,
      consentGranted: true,
    });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [calledUrl, calledInit] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(calledUrl).not.toContain('test-gemini-key-fixture');
    expect((calledInit.headers as Record<string, string>)['x-goog-api-key']).toBe(
      'test-gemini-key-fixture'
    );

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.items).toHaveLength(1);
      expect(res.items[0].estimatedGrams).toBe(180);
      expect(res.items[0].protein).toBe(55.8);
    }
  });

  it('rejects hallucinated out-of-range calories via Zod safeParse', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      items: [
                        {
                          name: 'Plato corrupto',
                          estimatedGrams: 100,
                          calories: 999999,
                          protein: 10,
                          carbs: 10,
                          fats: 10,
                          confidence: 0.5,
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

    const res = await analyzePlateWithGemini({
      base64Jpeg: 'ZmFrZQ==',
      apiKey: 'test-gemini-key-fixture',
      fetchImpl: fetchSpy,
      consentGranted: true,
    });

    expect(res.ok).toBe(false);
  });
});
