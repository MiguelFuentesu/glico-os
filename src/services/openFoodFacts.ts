import { auditIngredients, type FoodAuditResult } from '../domain/foodAudit';
import type { FoodItem } from '../types/core';
import {
  barcodeSchema,
  openFoodFactsProductSchema,
  sanitizeExternalText,
} from '../types/schemas';

export type OffLookupResult =
  | {
      ok: true;
      food: FoodItem;
      audit: FoodAuditResult;
    }
  | {
      ok: false;
      error: string;
    };

export async function fetchProductByBarcode(
  rawBarcode: string,
  blacklist: string[],
  fetchImpl: typeof fetch = fetch
): Promise<OffLookupResult> {
  const parsedBarcode = barcodeSchema.safeParse(rawBarcode);
  if (!parsedBarcode.success) {
    return {
      ok: false,
      error: parsedBarcode.error.issues[0]?.message ?? 'Código de barras inválido.',
    };
  }

  const barcode = parsedBarcode.data;
  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json`;

  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
    });
  } catch {
    return {
      ok: false,
      error: 'Sin conexión para consultar Open Food Facts. Usa el catálogo local o ingreso manual.',
    };
  }

  if (!response.ok) {
    return {
      ok: false,
      error: `Open Food Facts respondió HTTP ${response.status}.`,
    };
  }

  let json: unknown;
  try {
    json = await response.json();
  } catch {
    return {
      ok: false,
      error: 'Respuesta JSON inválida desde Open Food Facts.',
    };
  }

  const parsed = openFoodFactsProductSchema.safeParse(json);
  if (!parsed.success) {
    return {
      ok: false,
      error: 'El payload recibido de Open Food Facts no cumple el esquema de validación.',
    };
  }

  if (parsed.data.status !== 1 || !parsed.data.product) {
    return {
      ok: false,
      error: `Producto ${barcode} no encontrado en Open Food Facts.`,
    };
  }

  const product = parsed.data.product;
  const nutriments = product.nutriments;
  const ingredientsText = product.ingredients_text
    ? sanitizeExternalText(product.ingredients_text)
    : undefined;

  const audit = auditIngredients(ingredientsText, blacklist);

  const food: FoodItem = {
    id: `off-${barcode}`,
    barcode,
    name: product.product_name && product.product_name.length > 0
      ? product.product_name
      : `Producto ${barcode}`,
    brand: product.brands && product.brands.length > 0 ? product.brands : undefined,
    aisle: 'OTROS',
    macrosPer100g: {
      calories: Math.round(nutriments?.['energy-kcal_100g'] ?? 0),
      protein: Math.round((nutriments?.proteins_100g ?? 0) * 10) / 10,
      carbs: Math.round((nutriments?.carbohydrates_100g ?? 0) * 10) / 10,
      fats: Math.round((nutriments?.fat_100g ?? 0) * 10) / 10,
      fiber:
        nutriments?.fiber_100g !== undefined
          ? Math.round(nutriments.fiber_100g * 10) / 10
          : undefined,
      sugars:
        nutriments?.sugars_100g !== undefined
          ? Math.round(nutriments.sugars_100g * 10) / 10
          : undefined,
    },
    ingredientsText,
    auditStatus: audit.auditStatus,
    flaggedIngredients: audit.flaggedIngredients,
    isCustom: true,
    updatedAt: new Date().toISOString(),
  };

  return { ok: true, food, audit };
}
