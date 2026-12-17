import { describe, expect, it } from 'vitest';
import { parseNutritionLabelText } from './nutritionLabelParser';

describe('parseNutritionLabelText (on-device ML Kit OCR parser)', () => {
  it('extracts per-100g values from dual-column Chilean/Latam table with comma decimals and ingredients', () => {
    const sample = `
      INFORMACION NUTRICIONAL
      Porcion: 60 g (1/4 taza)
      Cada 100 g | Por porcion
      Energia (kcal) 32 | 19
      Proteinas (g) 1,6 | 1,0
      Grasas Totales (g) 0,2 | 0,1
      Hidratos de Carbono disp. (g) 5,4 | 3,2
      Azucares totales (g) 3,8 | 2,3
      Fibra dietetica (g) 1,4 | 0,8
      Ingredientes: Tomate concentrado, agua, sal de mar, albahaca. Elaborado en planta...
    `;

    const parsed = parseNutritionLabelText(sample);
    expect(parsed.caloriesPer100g).toBe(32);
    expect(parsed.proteinPer100g).toBe(1.6);
    expect(parsed.fatsPer100g).toBe(0.2);
    expect(parsed.carbsPer100g).toBe(5.4);
    expect(parsed.sugarsPer100g).toBe(3.8);
    expect(parsed.fiberPer100g).toBe(1.4);
    expect(parsed.servingSizeGrams).toBe(60);
    expect(parsed.normalizedFromServing).toBe(false);
    expect(parsed.ingredientsText).toContain('Tomate concentrado');
  });

  it('picks the 100g column when "Por porcion" appears before "100 g"', () => {
    const sample = `
      Por porcion (30 g) | Cada 100 g
      Energia: 112 kcal | 375 kcal
      Proteina: 25,5 g | 85,0 g
      Carbohidratos: 0,8 g | 2,5 g
      Grasas Totales: 0,5 g | 1,5 g
    `;

    const parsed = parseNutritionLabelText(sample);
    expect(parsed.caloriesPer100g).toBe(375);
    expect(parsed.proteinPer100g).toBe(85);
    expect(parsed.carbsPer100g).toBe(2.5);
    expect(parsed.fatsPer100g).toBe(1.5);
    expect(parsed.normalizedFromServing).toBe(false);
  });

  it('normalizes macros automatically to 100g when only serving-size values exist', () => {
    const sample = `
      Porcion: 50 g
      Calorias: 80 kcal
      Proteinas: 6,0 g
      Carbohidratos: 10,0 g
      Grasas Totales: 1,5 g
    `;

    const parsed = parseNutritionLabelText(sample);
    expect(parsed.normalizedFromServing).toBe(true);
    expect(parsed.servingSizeGrams).toBe(50);
    expect(parsed.caloriesPer100g).toBe(160);
    expect(parsed.proteinPer100g).toBe(12);
    expect(parsed.carbsPer100g).toBe(20);
    expect(parsed.fatsPer100g).toBe(3);
  });

  it('converts kJ-only energy lines into kcal', () => {
    const sample = `
      Por 100 g
      Valor energetico: 418,4 kJ
      Proteinas: 5 g
    `;

    const parsed = parseNutritionLabelText(sample);
    expect(parsed.caloriesPer100g).toBe(100);
    expect(parsed.proteinPer100g).toBe(5);
  });

  it('accurately parses serving-only labels with "100 ml de agua" footnotes and "(g) 16" rows', () => {
    const userLabelOcr = `
      Información Nutricional
      Porción: 1 ½ cucharadas de mezcla en polvo (g) | 16
      (Mezcla preparada con 100 ml de agua equivale a ½ taza o 116g de producto listo para consumo).
      Porciones por envase | 15 Aprox.
      Cantidad por porción | % VD (*)
      Valor energético | 59 kcal | 3
      Carbohidratos | 14 g | 5
      Proteínas | 1,4 g | 2
      Grasas totales | 0 g | 0
      Grasas saturadas | 0 g | 0
      Grasas trans | 0 g | -
      Fibra alimentaria | 0 g | 0
      Sodio | 48 mg | 0
    `;

    const parsed = parseNutritionLabelText(userLabelOcr);
    expect(parsed.servingSizeGrams).toBe(16);
    expect(parsed.normalizedFromServing).toBe(true);
    expect(parsed.caloriesPer100g).toBe(369);
    expect(parsed.carbsPer100g).toBe(87.5);
    expect(parsed.proteinPer100g).toBe(8.8);
    expect(parsed.fatsPer100g).toBe(0);
    expect(parsed.fiberPer100g).toBe(0);
  });
});
