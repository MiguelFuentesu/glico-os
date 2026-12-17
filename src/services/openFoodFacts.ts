import { auditIngredients, type FoodAuditResult } from '../domain/foodAudit';
import type { FoodItem } from '../types/core';
import {
  barcodeSchema,
  openFoodFactsProductSchema,
  openFoodFactsSearchResponseSchema,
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

export type OffSearchResult =
  | {
      ok: true;
      items: Array<{
        food: FoodItem;
        audit: FoodAuditResult;
      }>;
    }
  | {
      ok: false;
      error: string;
    };

function mapOffProductToFoodItem(params: {
  id: string;
  barcode?: string;
  productName?: string;
  brands?: string;
  ingredientsTextRaw?: string;
  nutriments?: {
    'energy-kcal_100g': number;
    proteins_100g: number;
    carbohydrates_100g: number;
    fat_100g: number;
    fiber_100g?: number;
    sugars_100g?: number;
  };
  blacklist: string[];
}): { food: FoodItem; audit: FoodAuditResult } {
  const ingredientsText = params.ingredientsTextRaw
    ? sanitizeExternalText(params.ingredientsTextRaw)
    : undefined;
  const audit = auditIngredients(ingredientsText, params.blacklist);
  const nutriments = params.nutriments;

  const food: FoodItem = {
    id: params.id,
    barcode: params.barcode,
    name:
      params.productName && params.productName.length > 0
        ? params.productName
        : `Producto ${params.barcode ?? 'OFF'}`,
    brand: params.brands && params.brands.length > 0 ? params.brands : undefined,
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

  return { food, audit };
}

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
      error:
        response.status === 404
          ? `Producto ${barcode} no registrado en Open Food Facts. Puedes crearlo con Foto de Etiqueta (OCR offline) y quedará guardado para futuros escaneos.`
          : `Open Food Facts respondió HTTP ${response.status}.`,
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
      error: `Producto ${barcode} no encontrado en Open Food Facts. Puedes crearlo con Foto de Etiqueta (OCR offline).`,
    };
  }

  const product = parsed.data.product;
  const mapped = mapOffProductToFoodItem({
    id: `off-${barcode}`,
    barcode,
    productName: product.product_name,
    brands: product.brands,
    ingredientsTextRaw: product.ingredients_text,
    nutriments: product.nutriments,
    blacklist,
  });

  return { ok: true, food: mapped.food, audit: mapped.audit };
}

/**
 * Searches Open Food Facts by product name/text ($0, zero API keys, Zod-validated + audited).
 */
export async function searchProductsByText(
  rawQuery: string,
  blacklist: string[],
  fetchImpl: typeof fetch = fetch
): Promise<OffSearchResult> {
  const query = sanitizeExternalText(rawQuery);
  if (query.length < 2) {
    return {
      ok: false,
      error: 'Escribe al menos 2 caracteres para buscar en Open Food Facts.',
    };
  }

  const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(query)}&search_simple=1&action=process&json=1&page_size=8&fields=code,product_name,brands,ingredients_text,nutriments`;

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
      error: 'Sin conexión para buscar en Open Food Facts. Puedes usar el lector de etiqueta o ingreso manual.',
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

  const parsed = openFoodFactsSearchResponseSchema.safeParse(json);
  if (!parsed.success) {
    return {
      ok: false,
      error: 'La búsqueda en Open Food Facts devolvió un formato inesperado.',
    };
  }

  const seenIds = new Set<string>();
  const items: Array<{ food: FoodItem; audit: FoodAuditResult }> = [];

  for (const prod of parsed.data.products) {
    const cleanName = prod.product_name?.trim() ?? '';
    if (!cleanName) continue;
    const cleanCode = prod.code?.trim() || undefined;
    const id = cleanCode ? `off-${cleanCode}` : `off-q-${cleanName.toLowerCase().slice(0, 24).replace(/[^a-z0-9]+/g, '-')}`;
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    items.push(
      mapOffProductToFoodItem({
        id,
        barcode: cleanCode,
        productName: cleanName,
        brands: prod.brands,
        ingredientsTextRaw: prod.ingredients_text,
        nutriments: prod.nutriments,
        blacklist,
      })
    );
  }

  return { ok: true, items };
}
