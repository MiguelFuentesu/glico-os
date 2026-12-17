import { describe, expect, it } from 'vitest';
import { DEFAULT_CLEAN_FOODS } from '../data/defaultFoods';
import { parseSpanishVoiceCommand } from './voiceParser';

describe('voiceParser Spanish local parser ($0, 0 AI tokens)', () => {
  it('parses the canonical spoken phrase with two foods, Spanish numbers, and LUNCH window', () => {
    const result = parseSpanishVoiceCommand(
      'Registra doscientos gramos de pechuga de pollo cocida y ciento cincuenta de arroz blanco cocido en el almuerzo',
      DEFAULT_CLEAN_FOODS
    );

    expect(result.window).toBe('LUNCH');
    expect(result.items).toHaveLength(2);

    expect(result.items[0].food.id).toBe('seed-pollo-pechuga-cocida');
    expect(result.items[0].grams).toBe(200);

    expect(result.items[1].food.id).toBe('seed-arroz-blanco-cocido');
    expect(result.items[1].grams).toBe(150);
  });

  it('supports numeric units using unitWeightGrams (e.g. 2 huevos)', () => {
    const result = parseSpanishVoiceCommand(
      '2 huevos en el desayuno',
      DEFAULT_CLEAN_FOODS
    );

    expect(result.window).toBe('BREAKFAST');
    expect(result.items).toHaveLength(1);
    expect(result.items[0].food.id).toBe('seed-huevo-entero');
    expect(result.items[0].grams).toBe(110); // 2 * 55g
  });

  it('detects peri-workout windows and explicit grams', () => {
    const result = parseSpanishVoiceCommand(
      '120 g de platano maduro y 20 g de miel pura en pre entreno',
      DEFAULT_CLEAN_FOODS
    );

    expect(result.window).toBe('PRE_WORKOUT');
    expect(result.items).toHaveLength(2);
    expect(result.items[0].grams).toBe(120);
    expect(result.items[1].grams).toBe(20);
  });

  it('supports fractional spoken portions like "media manzana y medio huevo"', () => {
    const result = parseSpanishVoiceCommand(
      'media manzana y medio huevo en el snack',
      DEFAULT_CLEAN_FOODS
    );

    expect(result.window).toBe('SNACK');
    expect(result.items).toHaveLength(2);
    expect(result.items[0].food.id).toBe('seed-manzana-fresca');
    expect(result.items[0].grams).toBe(80);
    expect(result.items[1].food.id).toBe('seed-huevo-entero');
    expect(result.items[1].grams).toBe(28);
  });

  it('reports unmatched segments gracefully', () => {
    const result = parseSpanishVoiceCommand(
      '100 gramos de comida espacial desconocida',
      DEFAULT_CLEAN_FOODS
    );
    expect(result.items).toHaveLength(0);
    expect(result.unmatchedSegments).toHaveLength(1);
  });
});
