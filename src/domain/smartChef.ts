import { calculateMacrosForGrams, sumDailyMacros, type MacroTotals } from './macros';
import type { ChefContextWindow, MacroGap } from './macroChef';
import type { DayType, FoodItem, MealEntry, MealWindow, PantryItem } from '../types/core';

export type BudgetTier = 'ECONOMIC' | 'EXCLUSIVE';

export interface HistoryAnalysisSummary {
  todayMealsCount: number;
  todayConsumed: MacroTotals;
  todayFoodNames: string[];
  todayFoodIds: Set<string>;
  missingWindows: MealWindow[];
  topFoodIds: Set<string>;
  topFoodNames: string[];
  daysTracked30d: number;
  avgDailyCalories30d: number;
  avgDailyProtein30d: number;
}

export interface ShoppingIngredientLine {
  foodId: string;
  foodName: string;
  requiredGrams: number;
  inPantryGrams: number;
  toBuyGrams: number;
  aisle: FoodItem['aisle'];
}

export interface SmartShoppingRecipe {
  id: string;
  title: string;
  subtitle: string;
  budgetTier: BudgetTier;
  estimatedClpRange: string;
  prepMinutes: number;
  historyNote: string;
  ingredients: ShoppingIngredientLine[];
  macros: MacroTotals;
  steps: string[];
}

export interface FastFoodOption {
  id: string;
  title: string;
  budgetTier: BudgetTier;
  estimatedClpRange: string;
  venueHint: string;
  orderTip: string;
  macros: MacroTotals;
  suggestedGrams: number;
}

interface RecipeTemplate {
  id: string;
  title: string;
  subtitle: string;
  budgetTier: BudgetTier;
  estimatedClpRange: string;
  prepMinutes: number;
  proteinFoodId: string;
  carbFoodId: string;
  extraFoodIds: string[];
  steps: string[];
}

const RECIPE_TEMPLATES: RecipeTemplate[] = [
  // ECONOMIC (Acuenta / Mayorista)
  {
    id: 'econ-tallarines-salsa-pollo',
    title: 'Tallarines con Salsa Natural y Pollo',
    subtitle: 'Clásico económico alto en proteína y glucógeno limpio',
    budgetTier: 'ECONOMIC',
    estimatedClpRange: '~\$2.600 – \$3.500',
    prepMinutes: 15,
    proteinFoodId: 'seed-pollo-pechuga-cocida',
    carbFoodId: 'seed-fideos-pasta-cocida',
    extraFoodIds: ['seed-salsa-tomate-natural'],
    steps: [
      'Hierve los fideos al dente y escúrrelos.',
      'Saltea la pechuga en cubos e integra la salsa de tomate natural sin azúcar.',
    ],
  },
  {
    id: 'econ-arroz-huevos-tomate',
    title: 'Arroz Blanco con Huevos y Tomate',
    subtitle: 'Rápido, saciante y económico de preparar en 10 min',
    budgetTier: 'ECONOMIC',
    estimatedClpRange: '~\$1.800 – \$2.500',
    prepMinutes: 10,
    proteinFoodId: 'seed-huevo-entero',
    carbFoodId: 'seed-arroz-blanco-cocido',
    extraFoodIds: ['seed-tomate-fresco'],
    steps: [
      'Calienta el arroz blanco cocido en sartén o microondas.',
      'Prepara huevos revueltos o a la plancha y acompaña con tomate picado fresco.',
    ],
  },
  {
    id: 'econ-lentejas-atun-arroz',
    title: 'Bowl de Lentejas, Arroz y Atún al Agua',
    subtitle: 'Fibra prebiótica + proteína magra de despensa',
    budgetTier: 'ECONOMIC',
    estimatedClpRange: '~\$2.400 – \$3.200',
    prepMinutes: 12,
    proteinFoodId: 'seed-atun-agua',
    carbFoodId: 'seed-lentejas-cocidas',
    extraFoodIds: ['seed-aceite-oliva'],
    steps: [
      'Mezcla las lentejas cocidas tibias con el atún al agua escurrido.',
      'Aliña con aceite de oliva y limón o especias a gusto.',
    ],
  },
  // EXCLUSIVE (Jumbo / Gourmet)
  {
    id: 'excl-salmon-quinoa-palta',
    title: 'Salmón a la Plancha con Quínoa y Palta Hass',
    subtitle: 'Omega-3 + carbos complejos de bajo índice glucémico',
    budgetTier: 'EXCLUSIVE',
    estimatedClpRange: '~\$7.500 – \$10.500',
    prepMinutes: 16,
    proteinFoodId: 'seed-salmon-fresco',
    carbFoodId: 'seed-quinoa-cocida',
    extraFoodIds: ['seed-palta-hass'],
    steps: [
      'Sella el salmón a la plancha 3–4 min por lado con sal de mar y pimienta.',
      'Sirve sobre quínoa cocida tibia y corona con láminas de palta Hass.',
    ],
  },
  {
    id: 'excl-posta-camote-brocoli',
    title: 'Posta Magra Sellada con Camote y Brócoli',
    subtitle: 'Corte magro premium + recuperación muscular post-entreno',
    budgetTier: 'EXCLUSIVE',
    estimatedClpRange: '~\$6.200 – \$8.800',
    prepMinutes: 18,
    proteinFoodId: 'seed-posta-magra-cruda',
    carbFoodId: 'seed-camote-cocido',
    extraFoodIds: ['seed-brocoli-cocido'],
    steps: [
      'Dora la posta magra en sartén bien caliente al punto deseado.',
      'Acompaña con camote cocido y brócoli al vapor.',
    ],
  },
  {
    id: 'excl-pavo-masa-madre-berries',
    title: 'Pavo a la Plancha, Masa Madre y Yogur con Berries',
    subtitle: 'Alto valor biológico y densidad nutricional premium',
    budgetTier: 'EXCLUSIVE',
    estimatedClpRange: '~\$5.800 – \$8.200',
    prepMinutes: 10,
    proteinFoodId: 'seed-pavo-pechuga-cocida',
    carbFoodId: 'seed-pan-masa-madre',
    extraFoodIds: ['seed-berries-frescos'],
    steps: [
      'Tuesta el pan de masa madre y sirve con filete de pavo a la plancha.',
      'Completa con arándanos/frutillas frescas para antioxidantes y carbos limpios.',
    ],
  },
];

function clampStep(val: number, min: number, max: number, step = 10): number {
  const rounded = Math.round(val / step) * step;
  return Math.max(min, Math.min(max, rounded));
}

function getTargetWindowsForDay(dayType: DayType): MealWindow[] {
  return dayType === 'TRAINING'
    ? ['BREAKFAST', 'PRE_WORKOUT', 'POST_WORKOUT', 'LUNCH', 'DINNER']
    : ['BREAKFAST', 'LUNCH', 'SNACK', 'DINNER'];
}

/**
 * Analyzes today's intake alongside the trailing 30 days of MealEntries to determine
 * missing meal windows, recurring preferences, and variety cues ($0 local).
 */
export function analyzeEatingHistory(params: {
  todayMeals: MealEntry[];
  allMeals: MealEntry[];
  dayType: DayType;
  todayKey: string;
}): HistoryAnalysisSummary {
  const { todayMeals, allMeals, dayType, todayKey } = params;
  const todayConsumed = sumDailyMacros(todayMeals);
  const loggedWindows = new Set(todayMeals.map((m) => m.window));
  const missingWindows = getTargetWindowsForDay(dayType).filter((w) => !loggedWindows.has(w));

  const todayFoodIds = new Set(todayMeals.map((m) => m.foodId));
  const todayFoodNames = Array.from(new Set(todayMeals.map((m) => m.foodName)));

  const cutoffDate = new Date(`${todayKey}T12:00:00`);
  cutoffDate.setDate(cutoffDate.getDate() - 30);
  const cutoffIsoDate = cutoffDate.toISOString().slice(0, 10);

  const recent30 = allMeals.filter((m) => m.date >= cutoffIsoDate && m.date <= todayKey);
  const freqMap = new Map<string, { name: string; count: number }>();
  const dailyTotals = new Map<string, { kcal: number; protein: number }>();

  for (const m of recent30) {
    const prev = freqMap.get(m.foodId);
    freqMap.set(m.foodId, {
      name: m.foodName,
      count: (prev?.count ?? 0) + 1,
    });

    const dayPrev = dailyTotals.get(m.date) ?? { kcal: 0, protein: 0 };
    dailyTotals.set(m.date, {
      kcal: dayPrev.kcal + m.calculatedMacros.calories,
      protein: dayPrev.protein + m.calculatedMacros.protein,
    });
  }

  const topSorted = Array.from(freqMap.entries()).sort((a, b) => b[1].count - a[1].count);
  const topFoodIds = new Set(topSorted.slice(0, 6).map(([id]) => id));
  const topFoodNames = topSorted.slice(0, 4).map(([, info]) => info.name);

  const daysTracked30d = dailyTotals.size;
  const totalKcal30 = Array.from(dailyTotals.values()).reduce((s, d) => s + d.kcal, 0);
  const totalProt30 = Array.from(dailyTotals.values()).reduce((s, d) => s + d.protein, 0);

  return {
    todayMealsCount: todayMeals.length,
    todayConsumed,
    todayFoodNames,
    todayFoodIds,
    missingWindows,
    topFoodIds,
    topFoodNames,
    daysTracked30d,
    avgDailyCalories30d: daysTracked30d > 0 ? Math.round(totalKcal30 / daysTracked30d) : 0,
    avgDailyProtein30d: daysTracked30d > 0 ? Math.round(totalProt30 / daysTracked30d) : 0,
  };
}

/**
 * Generates supermarket-ready meal recipes calibrated to remaining macros, 30-day history,
 * today's variety, pantry stock deltas, and chosen budget tier (Acuenta vs Jumbo).
 */
export function generateShoppingRecipes(params: {
  gap: MacroGap;
  budgetTier: BudgetTier;
  pantry: PantryItem[];
  foods: FoodItem[];
  history: HistoryAnalysisSummary;
  contextWindow: ChefContextWindow;
}): SmartShoppingRecipe[] {
  const { gap, budgetTier, pantry, foods, history, contextWindow } = params;
  if (gap.calories < 100 && gap.protein < 8 && gap.carbs < 10) {
    return [];
  }

  const foodMap = new Map(foods.map((f) => [f.id, f]));
  const pantryStockByFoodId = new Map<string, number>();
  for (const p of pantry) {
    pantryStockByFoodId.set(
      p.foodId,
      (pantryStockByFoodId.get(p.foodId) ?? 0) + p.currentStockGrams
    );
  }

  const desiredP =
    contextWindow === 'PRE_WORKOUT'
      ? Math.min(10, gap.protein)
      : contextWindow === 'POST_WORKOUT'
        ? Math.min(55, Math.max(25, gap.protein))
        : Math.max(15, Math.min(60, gap.protein));
  const desiredC =
    contextWindow === 'PRE_WORKOUT'
      ? Math.min(50, Math.max(25, gap.carbs))
      : contextWindow === 'POST_WORKOUT'
        ? Math.min(80, Math.max(35, gap.carbs))
        : Math.max(20, Math.min(85, gap.carbs));

  const tierTemplates = RECIPE_TEMPLATES.filter((t) => t.budgetTier === budgetTier);
  const scored: Array<{ score: number; recipe: SmartShoppingRecipe }> = [];

  for (const tpl of tierTemplates) {
    const protFood = foodMap.get(tpl.proteinFoodId);
    const carbFood = foodMap.get(tpl.carbFoodId);
    if (!protFood || !carbFood) continue;

    const pPer100 = Math.max(1, protFood.macrosPer100g.protein);
    const cPer100 = Math.max(1, carbFood.macrosPer100g.carbs);

    const protGrams =
      desiredP >= 8
        ? clampStep((desiredP / pPer100) * 100, 60, 260, 10)
        : 0;
    const carbGrams =
      desiredC >= 10
        ? clampStep((desiredC / cPer100) * 100, 80, 320, 10)
        : 0;

    const ingredients: ShoppingIngredientLine[] = [];
    const portionsForMacros: Array<{ food: FoodItem; grams: number }> = [];

    if (protGrams > 0) {
      const inPantry = Math.round(pantryStockByFoodId.get(protFood.id) ?? 0);
      ingredients.push({
        foodId: protFood.id,
        foodName: protFood.name,
        requiredGrams: protGrams,
        inPantryGrams: inPantry,
        toBuyGrams: Math.max(0, protGrams - inPantry),
        aisle: protFood.aisle,
      });
      portionsForMacros.push({ food: protFood, grams: protGrams });
    }

    if (carbGrams > 0) {
      const inPantry = Math.round(pantryStockByFoodId.get(carbFood.id) ?? 0);
      ingredients.push({
        foodId: carbFood.id,
        foodName: carbFood.name,
        requiredGrams: carbGrams,
        inPantryGrams: inPantry,
        toBuyGrams: Math.max(0, carbGrams - inPantry),
        aisle: carbFood.aisle,
      });
      portionsForMacros.push({ food: carbFood, grams: carbGrams });
    }

    for (const extraId of tpl.extraFoodIds) {
      const extraFood = foodMap.get(extraId);
      if (!extraFood) continue;
      if (contextWindow === 'PRE_WORKOUT' && extraFood.macrosPer100g.fats > 8) {
        continue;
      }
      const extraGrams =
        extraFood.id === 'seed-aceite-oliva'
          ? 10
          : extraFood.id === 'seed-palta-hass'
            ? 70
            : extraFood.id === 'seed-salsa-tomate-natural'
              ? 80
              : 100;
      const inPantry = Math.round(pantryStockByFoodId.get(extraFood.id) ?? 0);
      ingredients.push({
        foodId: extraFood.id,
        foodName: extraFood.name,
        requiredGrams: extraGrams,
        inPantryGrams: inPantry,
        toBuyGrams: Math.max(0, extraGrams - inPantry),
        aisle: extraFood.aisle,
      });
      portionsForMacros.push({ food: extraFood, grams: extraGrams });
    }

    const macros = sumDailyMacros(
      portionsForMacros.map((p, idx) => ({
        id: `sim-${idx}`,
        date: '2026-01-01',
        foodId: p.food.id,
        foodName: p.food.name,
        grams: p.grams,
        window: 'LUNCH',
        timestamp: '13:00',
        calculatedMacros: calculateMacrosForGrams(p.food.macrosPer100g, p.grams),
        deductedFromPantry: false,
        updatedAt: '2026-01-01T00:00:00.000Z',
      }))
    );

    const isFavoriteIn30d =
      history.topFoodIds.has(protFood.id) || history.topFoodIds.has(carbFood.id);
    const repeatedToday =
      history.todayFoodIds.has(protFood.id) || history.todayFoodIds.has(carbFood.id);

    let score = 50;
    if (isFavoriteIn30d) score += 25;
    if (!repeatedToday) score += 20;
    const pantryHits = ingredients.filter((i) => i.toBuyGrams === 0).length;
    score += pantryHits * 10;

    const historyNote = repeatedToday
      ? 'Incluye ingredientes ya usados hoy (ideal si quieres repetir menú).'
      : isFavoriteIn30d
        ? 'Coincide con tus hábitos de los últimos 30 días y aporta variedad hoy.'
        : 'Opción variada para no repetir lo que ya comiste hoy.';

    scored.push({
      score,
      recipe: {
        id: tpl.id,
        title: tpl.title,
        subtitle: tpl.subtitle,
        budgetTier: tpl.budgetTier,
        estimatedClpRange: tpl.estimatedClpRange,
        prepMinutes: tpl.prepMinutes,
        historyNote,
        ingredients,
        macros,
        steps: tpl.steps,
      },
    });
  }

  return scored.sort((a, b) => b.score - a.score).map((s) => s.recipe);
}

/**
 * Generates realistic Chile/Latam fast-food / takeout options tailored to budget tier
 * and remaining macro budget, including ordering instructions to avoid hidden fats/additives.
 */
export function generateFastFoodOptions(params: {
  gap: MacroGap;
  budgetTier: BudgetTier;
  contextWindow: ChefContextWindow;
}): FastFoodOption[] {
  const { gap, budgetTier, contextWindow } = params;
  if (gap.calories < 120) return [];

  const economicOptions: FastFoodOption[] = [
    {
      id: 'ff-econ-pollo-asado',
      title: '¼ Pollo Asado (Pechuga sin piel) + Arroz o Papa',
      budgetTier: 'ECONOMIC',
      estimatedClpRange: '~\$4.200 – \$5.500',
      venueHint: 'Rosticería local / Patio de comidas / Supermercado',
      orderTip:
        'Pide la pieza de pechuga, retira la piel y elige arroz blanco o papas cocidas (evita papas fritas).',
      macros: { calories: 520, protein: 46, carbs: 58, fats: 9 },
      suggestedGrams: 350,
    },
    {
      id: 'ff-econ-ave-palta',
      title: 'Churrasco o Ave Palta en Marraqueta (sin mayo)',
      budgetTier: 'ECONOMIC',
      estimatedClpRange: '~\$4.500 – \$5.900',
      venueHint: 'Fuente de soda / Sanguchería de barrio',
      orderTip:
        'Pide filete de ave o posta a la plancha en marraqueta sin miga ni mayonesa; la palta cubre las grasas limpias.',
      macros: { calories: 485, protein: 34, carbs: 50, fats: 16 },
      suggestedGrams: 280,
    },
    {
      id: 'ff-econ-fajita-pollo',
      title: 'Fajita o Bowl de Pollo a la Plancha (sin queso ni cremas)',
      budgetTier: 'ECONOMIC',
      estimatedClpRange: '~\$4.900 – \$6.400',
      venueHint: 'Cadena rápida / Comida mexicana casual',
      orderTip:
        'Doble porción de pollo, arroz o porotos negros, tomate y lechuga; pide salsas picantes o limón aparte.',
      macros: { calories: 495, protein: 40, carbs: 56, fats: 11 },
      suggestedGrams: 360,
    },
  ];

  const exclusiveOptions: FastFoodOption[] = [
    {
      id: 'ff-excl-poke-salmon',
      title: 'Poke Bowl de Salmón Fresco + Arroz + Palta',
      budgetTier: 'EXCLUSIVE',
      estimatedClpRange: '~\$9.900 – \$13.500',
      venueHint: 'Poke Bar / Delivery Saludable',
      orderTip:
        contextWindow === 'PRE_WORKOUT'
          ? 'Antes de entrenar pide pollo/camarón cocido, doble arroz y sin palta ni salsas aceitosas.'
          : 'Base de arroz sushi/quínoa, salmón fresco, edamame, palta y soya/ponzu aparte.',
      macros: { calories: 610, protein: 38, carbs: 68, fats: 19 },
      suggestedGrams: 400,
    },
    {
      id: 'ff-excl-gohan-pollo',
      title: 'Gohan Teriyaki Pollo o Salmón (sin queso crema ni tempura)',
      budgetTier: 'EXCLUSIVE',
      estimatedClpRange: '~\$8.500 – \$11.900',
      venueHint: 'Sushi Bar / Cocina Nikkei',
      orderTip:
        'Pide explícitamente sin queso crema ni apanado/tempura; agrega doble proteína y teriyaki moderado.',
      macros: { calories: 580, protein: 36, carbs: 74, fats: 13 },
      suggestedGrams: 380,
    },
    {
      id: 'ff-excl-bife-magro',
      title: 'Filete / Lomo Liso a la Parrilla + Camote o Papas + Ensalada',
      budgetTier: 'EXCLUSIVE',
      estimatedClpRange: '~\$12.000 – \$16.900',
      venueHint: 'Restaurante de carnes / Bistró',
      orderTip:
        'Corte magro a la plancha sin mantequilla encima, acompañado de papa cocida o camote asado.',
      macros: { calories: 560, protein: 48, carbs: 46, fats: 18 },
      suggestedGrams: 380,
    },
  ];

  return budgetTier === 'ECONOMIC' ? economicOptions : exclusiveOptions;
}
