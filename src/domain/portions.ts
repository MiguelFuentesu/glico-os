import type { FoodItem } from '../types/core';
import { normalizeSearchText } from './foodSearch';

export interface PortionUnitOption {
  id: string;
  label: string;
  shortLabel: string;
  gramsPerUnit: number;
  isGramMode?: boolean;
  quickQuantities: number[];
}

interface CuratedPortionPreset {
  units: PortionUnitOption[];
  preferFirstUnit?: boolean;
}

const GRAMS_OPTION: PortionUnitOption = {
  id: 'grams',
  label: 'Gramos (g)',
  shortLabel: 'g',
  gramsPerUnit: 1,
  isGramMode: true,
  quickQuantities: [50, 100, 150, 200],
};

const SEED_PORTION_PRESETS: Record<string, CuratedPortionPreset> = {
  'seed-huevo-entero': {
    preferFirstUnit: true,
    units: [
      { id: 'unit', label: 'Unidad (huevo)', shortLabel: 'huevo', gramsPerUnit: 55, quickQuantities: [0.5, 1, 2, 3] },
    ],
  },
  'seed-manzana-fresca': {
    preferFirstUnit: true,
    units: [
      { id: 'unit', label: 'Unidad (manzana)', shortLabel: 'manzana', gramsPerUnit: 160, quickQuantities: [0.5, 1, 1.5, 2] },
    ],
  },
  'seed-platano-maduro': {
    preferFirstUnit: true,
    units: [
      { id: 'unit', label: 'Unidad (plátano)', shortLabel: 'plátano', gramsPerUnit: 120, quickQuantities: [0.5, 1, 1.5, 2] },
    ],
  },
  'seed-palta-hass': {
    preferFirstUnit: true,
    units: [
      { id: 'unit', label: 'Unidad (palta)', shortLabel: 'palta', gramsPerUnit: 140, quickQuantities: [0.25, 0.5, 1, 1.5] },
      { id: 'tbsp', label: 'Cucharada', shortLabel: 'cda', gramsPerUnit: 20, quickQuantities: [1, 2, 3, 4] },
    ],
  },
  'seed-tortitas-arroz': {
    preferFirstUnit: true,
    units: [
      { id: 'unit', label: 'Tortita', shortLabel: 'tortita', gramsPerUnit: 9, quickQuantities: [1, 2, 3, 4] },
    ],
  },
  'seed-whey-isolate': {
    preferFirstUnit: true,
    units: [
      { id: 'unit', label: 'Scoop', shortLabel: 'scoop', gramsPerUnit: 30, quickQuantities: [0.5, 1, 1.5, 2] },
    ],
  },
  'seed-pan-masa-madre': {
    preferFirstUnit: true,
    units: [
      { id: 'unit', label: 'Rebanada', shortLabel: 'rebanada', gramsPerUnit: 45, quickQuantities: [0.5, 1, 2, 3] },
    ],
  },
  'seed-atun-agua': {
    preferFirstUnit: true,
    units: [
      { id: 'unit', label: 'Lata escurrida', shortLabel: 'lata', gramsPerUnit: 104, quickQuantities: [0.5, 1, 1.5, 2] },
    ],
  },
  'seed-yogur-proteico-natural': {
    preferFirstUnit: true,
    units: [
      { id: 'unit', label: 'Pote', shortLabel: 'pote', gramsPerUnit: 150, quickQuantities: [0.5, 1, 1.5, 2] },
    ],
  },
  'seed-leche-descremada': {
    preferFirstUnit: true,
    units: [
      { id: 'cup', label: 'Vaso / Taza', shortLabel: 'vaso', gramsPerUnit: 200, quickQuantities: [0.5, 1, 1.5, 2] },
    ],
  },
  'seed-aceite-oliva': {
    preferFirstUnit: true,
    units: [
      { id: 'tbsp', label: 'Cucharada', shortLabel: 'cda', gramsPerUnit: 10, quickQuantities: [0.5, 1, 1.5, 2] },
      { id: 'tsp', label: 'Cucharadita', shortLabel: 'cdta', gramsPerUnit: 5, quickQuantities: [0.5, 1, 2, 3] },
    ],
  },
  'seed-miel-pura': {
    preferFirstUnit: true,
    units: [
      { id: 'tbsp', label: 'Cucharada', shortLabel: 'cda', gramsPerUnit: 20, quickQuantities: [0.5, 1, 1.5, 2] },
      { id: 'tsp', label: 'Cucharadita', shortLabel: 'cdta', gramsPerUnit: 7, quickQuantities: [1, 2, 3] },
    ],
  },
  'seed-mantequilla-mani': {
    preferFirstUnit: true,
    units: [
      { id: 'tbsp', label: 'Cucharada', shortLabel: 'cda', gramsPerUnit: 16, quickQuantities: [0.5, 1, 1.5, 2] },
      { id: 'tsp', label: 'Cucharadita', shortLabel: 'cdta', gramsPerUnit: 6, quickQuantities: [1, 2, 3] },
    ],
  },
  'seed-salsa-tomate-natural': {
    preferFirstUnit: true,
    units: [
      { id: 'tbsp', label: 'Cucharada', shortLabel: 'cda', gramsPerUnit: 25, quickQuantities: [1, 2, 3, 4] },
      { id: 'cup', label: 'Taza', shortLabel: 'taza', gramsPerUnit: 240, quickQuantities: [0.25, 0.5, 1] },
    ],
  },
  'seed-tomate-fresco': {
    preferFirstUnit: true,
    units: [
      { id: 'unit', label: 'Unidad (tomate)', shortLabel: 'tomate', gramsPerUnit: 130, quickQuantities: [0.5, 1, 1.5, 2] },
    ],
  },
  'seed-papa-cocida': {
    preferFirstUnit: true,
    units: [
      { id: 'unit', label: 'Unidad mediana', shortLabel: 'papa', gramsPerUnit: 150, quickQuantities: [0.5, 1, 1.5, 2] },
    ],
  },
  'seed-camote-cocido': {
    preferFirstUnit: true,
    units: [
      { id: 'unit', label: 'Unidad mediana', shortLabel: 'camote', gramsPerUnit: 150, quickQuantities: [0.5, 1, 1.5, 2] },
    ],
  },
  'seed-zanahoria': {
    preferFirstUnit: true,
    units: [
      { id: 'unit', label: 'Unidad (zanahoria)', shortLabel: 'zanahoria', gramsPerUnit: 80, quickQuantities: [0.5, 1, 1.5, 2] },
    ],
  },
  'seed-almendras-naturales': {
    preferFirstUnit: true,
    units: [
      { id: 'handful', label: 'Puñado', shortLabel: 'puñado', gramsPerUnit: 25, quickQuantities: [0.5, 1, 1.5, 2] },
    ],
  },
  'seed-quesillo-magro': {
    preferFirstUnit: true,
    units: [
      { id: 'slice', label: 'Rebanada / Trozo', shortLabel: 'trozo', gramsPerUnit: 40, quickQuantities: [0.5, 1, 2, 3] },
    ],
  },
  'seed-arroz-blanco-cocido': {
    preferFirstUnit: false,
    units: [
      { id: 'cup', label: 'Taza cocida', shortLabel: 'taza', gramsPerUnit: 160, quickQuantities: [0.5, 1, 1.5, 2] },
    ],
  },
  'seed-fideos-pasta-cocida': {
    preferFirstUnit: false,
    units: [
      { id: 'cup', label: 'Taza cocida', shortLabel: 'taza', gramsPerUnit: 160, quickQuantities: [0.5, 1, 1.5, 2] },
    ],
  },
  'seed-lentejas-cocidas': {
    preferFirstUnit: false,
    units: [
      { id: 'cup', label: 'Taza cocida', shortLabel: 'taza', gramsPerUnit: 180, quickQuantities: [0.5, 1, 1.5, 2] },
    ],
  },
  'seed-porotos-negros-cocidos': {
    preferFirstUnit: false,
    units: [
      { id: 'cup', label: 'Taza cocida', shortLabel: 'taza', gramsPerUnit: 180, quickQuantities: [0.5, 1, 1.5, 2] },
    ],
  },
  'seed-quinoa-cocida': {
    preferFirstUnit: false,
    units: [
      { id: 'cup', label: 'Taza cocida', shortLabel: 'taza', gramsPerUnit: 160, quickQuantities: [0.5, 1, 1.5, 2] },
    ],
  },
  'seed-avena-hojuelas': {
    preferFirstUnit: false,
    units: [
      { id: 'cup', label: 'Taza', shortLabel: 'taza', gramsPerUnit: 80, quickQuantities: [0.5, 1, 1.5] },
      { id: 'tbsp', label: 'Cucharada', shortLabel: 'cda', gramsPerUnit: 10, quickQuantities: [1, 2, 3, 4] },
    ],
  },
  'seed-crema-de-arroz': {
    preferFirstUnit: false,
    units: [
      { id: 'cup', label: 'Taza', shortLabel: 'taza', gramsPerUnit: 80, quickQuantities: [0.5, 1, 1.5] },
      { id: 'tbsp', label: 'Cucharada', shortLabel: 'cda', gramsPerUnit: 10, quickQuantities: [1, 2, 3, 4] },
    ],
  },
  'seed-pollo-pechuga-cocida': {
    preferFirstUnit: false,
    units: [
      { id: 'fillet', label: 'Filete mediano', shortLabel: 'filete', gramsPerUnit: 150, quickQuantities: [0.5, 1, 1.5, 2] },
    ],
  },
  'seed-pollo-pechuga-cruda': {
    preferFirstUnit: false,
    units: [
      { id: 'fillet', label: 'Filete mediano', shortLabel: 'filete', gramsPerUnit: 150, quickQuantities: [0.5, 1, 1.5, 2] },
    ],
  },
  'seed-pavo-pechuga-cocida': {
    preferFirstUnit: false,
    units: [
      { id: 'fillet', label: 'Filete / Presa', shortLabel: 'filete', gramsPerUnit: 150, quickQuantities: [0.5, 1, 1.5, 2] },
    ],
  },
  'seed-pescado-blanco': {
    preferFirstUnit: false,
    units: [
      { id: 'fillet', label: 'Filete', shortLabel: 'filete', gramsPerUnit: 150, quickQuantities: [0.5, 1, 1.5, 2] },
    ],
  },
  'seed-salmon-fresco': {
    preferFirstUnit: false,
    units: [
      { id: 'fillet', label: 'Trozo / Filete', shortLabel: 'filete', gramsPerUnit: 150, quickQuantities: [0.5, 1, 1.5, 2] },
    ],
  },
  'seed-berries-frescos': {
    preferFirstUnit: false,
    units: [
      { id: 'cup', label: 'Taza', shortLabel: 'taza', gramsPerUnit: 140, quickQuantities: [0.5, 1, 1.5] },
    ],
  },
  'seed-brocoli-cocido': {
    preferFirstUnit: false,
    units: [
      { id: 'cup', label: 'Taza', shortLabel: 'taza', gramsPerUnit: 150, quickQuantities: [0.5, 1, 1.5, 2] },
    ],
  },
  'seed-hojas-verdes': {
    preferFirstUnit: false,
    units: [
      { id: 'cup', label: 'Taza', shortLabel: 'taza', gramsPerUnit: 35, quickQuantities: [1, 2, 3, 4] },
    ],
  },
};

function inferKeywordPreset(food: FoodItem): CuratedPortionPreset | null {
  const norm = normalizeSearchText(food.name);
  if (norm.includes('manzana')) {
    return {
      preferFirstUnit: true,
      units: [
        { id: 'unit', label: 'Unidad (manzana)', shortLabel: 'manzana', gramsPerUnit: 160, quickQuantities: [0.5, 1, 1.5, 2] },
      ],
    };
  }
  if (norm.includes('huevo') && !norm.includes('clara')) {
    return {
      preferFirstUnit: true,
      units: [
        { id: 'unit', label: 'Unidad (huevo)', shortLabel: 'huevo', gramsPerUnit: 55, quickQuantities: [0.5, 1, 2, 3] },
      ],
    };
  }
  if (norm.includes('platano') || norm.includes('banana')) {
    return {
      preferFirstUnit: true,
      units: [
        { id: 'unit', label: 'Unidad (plátano)', shortLabel: 'plátano', gramsPerUnit: 120, quickQuantities: [0.5, 1, 1.5, 2] },
      ],
    };
  }
  if (norm.includes('palta') || norm.includes('aguacate')) {
    return {
      preferFirstUnit: true,
      units: [
        { id: 'unit', label: 'Unidad (palta)', shortLabel: 'palta', gramsPerUnit: 140, quickQuantities: [0.25, 0.5, 1, 1.5] },
      ],
    };
  }
  if (norm.includes('salsa')) {
    return {
      preferFirstUnit: true,
      units: [
        { id: 'tbsp', label: 'Cucharada', shortLabel: 'cda', gramsPerUnit: 25, quickQuantities: [1, 2, 3, 4] },
        { id: 'cup', label: 'Taza', shortLabel: 'taza', gramsPerUnit: 240, quickQuantities: [0.25, 0.5, 1] },
      ],
    };
  }
  if (norm.includes('pan ')) {
    return {
      preferFirstUnit: true,
      units: [
        { id: 'unit', label: 'Rebanada / Unidad', shortLabel: 'rebanada', gramsPerUnit: 45, quickQuantities: [0.5, 1, 2, 3] },
      ],
    };
  }
  return null;
}

function capitalizeLabel(raw: string): string {
  const clean = raw.trim();
  if (!clean) return 'Porción / Unidad';
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

/**
 * Returns all available portion / weight measurement options for a given FoodItem,
 * combining exact grams, curated or food-defined portions, and household measures.
 */
export function getPortionOptionsForFood(food: FoodItem): PortionUnitOption[] {
  const options: PortionUnitOption[] = [];
  const preset = SEED_PORTION_PRESETS[food.id] ?? inferKeywordPreset(food);

  if (food.unitWeightGrams && food.unitWeightGrams > 0) {
    const customShort = food.unitLabel?.trim()
      ? food.unitLabel.trim().toLowerCase()
      : preset?.units[0]?.shortLabel ?? 'porción';
    const customFull = food.unitLabel?.trim()
      ? capitalizeLabel(food.unitLabel)
      : preset?.units[0]?.label ?? 'Unidad / Porción';

    options.push({
      id: preset?.units[0]?.id ?? 'custom-unit',
      label: customFull,
      shortLabel: customShort,
      gramsPerUnit: Math.round(food.unitWeightGrams),
      quickQuantities: preset?.units[0]?.quickQuantities ?? [0.5, 1, 1.5, 2],
    });
  }

  if (preset) {
    for (const u of preset.units) {
      if (!options.some((existing) => existing.id === u.id)) {
        options.push(u);
      }
    }
  }

  options.push(GRAMS_OPTION);

  if (!options.some((u) => u.id === 'tbsp')) {
    options.push({
      id: 'tbsp',
      label: 'Cucharada (aprox.)',
      shortLabel: 'cda',
      gramsPerUnit: 15,
      quickQuantities: [0.5, 1, 2, 3],
    });
  }

  if (!options.some((u) => u.id === 'cup')) {
    options.push({
      id: 'cup',
      label: 'Taza (aprox.)',
      shortLabel: 'taza',
      gramsPerUnit: 150,
      quickQuantities: [0.25, 0.5, 1, 1.5],
    });
  }

  return options;
}

/**
 * Picks the default input unit when selecting a food (prefers natural unit for countable
 * items such as eggs/apples/scoops, or grams for meats/rice/oats).
 */
export function getPreferredUnitForFood(food: FoodItem): PortionUnitOption {
  const options = getPortionOptionsForFood(food);
  const preset = SEED_PORTION_PRESETS[food.id] ?? inferKeywordPreset(food);

  if ((food.unitWeightGrams && food.unitWeightGrams > 0) || preset?.preferFirstUnit) {
    return options[0] ?? GRAMS_OPTION;
  }

  return GRAMS_OPTION;
}

/**
 * Converts a quantity in the chosen portion unit into rounded approximate grams (1..3000 g).
 */
export function computeGramsFromPortion(quantity: number, gramsPerUnit: number): number {
  if (!Number.isFinite(quantity) || !Number.isFinite(gramsPerUnit)) return 0;
  if (quantity <= 0 || gramsPerUnit <= 0) return 0;
  return Math.max(1, Math.min(3000, Math.round(quantity * gramsPerUnit)));
}

/**
 * Converts a numeric quantity smoothly when the user switches measurement units.
 */
export function convertQuantityBetweenUnits(
  currentQty: number,
  fromUnit: PortionUnitOption,
  toUnit: PortionUnitOption
): number {
  if (!Number.isFinite(currentQty) || currentQty <= 0) {
    return toUnit.isGramMode ? 100 : 1;
  }
  const currentGrams = currentQty * fromUnit.gramsPerUnit;
  if (toUnit.isGramMode) {
    return Math.max(1, Math.min(3000, Math.round(currentGrams)));
  }
  const rawUnits = currentGrams / toUnit.gramsPerUnit;
  return Math.max(0.25, Math.round(rawUnits * 4) / 4);
}

/**
 * Formats common fractions cleanly for quick-tap portion chips (0.5 -> ½, 1.5 -> 1½).
 */
export function formatPortionFraction(qty: number): string {
  const rounded = Math.round(qty * 100) / 100;
  if (rounded === 0.25) return '¼';
  if (rounded === 0.5) return '½';
  if (rounded === 0.75) return '¾';
  if (rounded === 1.5) return '1½';
  if (rounded === 2.5) return '2½';
  return String(rounded);
}

/**
 * Returns the primary single-unit approximate weight in grams if applicable (for voice & portions).
 */
export function getPrimaryUnitWeightGrams(food: FoodItem): number | undefined {
  if (food.unitWeightGrams && food.unitWeightGrams > 0) {
    return Math.round(food.unitWeightGrams);
  }
  const preset = SEED_PORTION_PRESETS[food.id] ?? inferKeywordPreset(food);
  const first = preset?.units[0];
  return first ? first.gramsPerUnit : undefined;
}
