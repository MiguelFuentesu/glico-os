import { z } from 'zod';

/**
 * Strip HTML tags and ASCII control characters from untrusted text before persisting or displaying.
 */
export function sanitizeExternalText(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const dayTypeSchema = z.enum(['TRAINING', 'REST']);

export const mealWindowSchema = z.enum([
  'BREAKFAST',
  'PRE_WORKOUT',
  'INTRA_WORKOUT',
  'POST_WORKOUT',
  'LUNCH',
  'DINNER',
  'SNACK',
]);

export const aisleCategorySchema = z.enum([
  'CARNICERIA_PESCADERIA',
  'LACTEOS_HUEVOS',
  'FRUTAS_VERDURAS',
  'DESPENSA_SECOS',
  'PANADERIA',
  'SUPLEMENTOS',
  'OTROS',
]);

export const timeHHMMSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Formato de hora inválido (HH:mm)');

export const macroTargetsSchema = z.object({
  calories: z.number().min(800).max(6000),
  protein: z.number().min(30).max(400),
  carbs: z.number().min(0).max(900),
  fats: z.number().min(15).max(300),
  stepsTarget: z.number().min(0).max(50000),
  cardioZone2Minutes: z.number().min(0).max(300),
});

export const onboardingProfileSchema = z.object({
  name: z
    .string()
    .transform(sanitizeExternalText)
    .pipe(z.string().min(1, 'Ingresa un alias local').max(60)),
  weightKg: z.coerce.number().min(30).max(260),
  heightCm: z.coerce.number().min(110).max(240),
  waistCm: z.coerce.number().min(45).max(200).optional(),
  visceralFatLevel: z.coerce.number().int().min(1).max(30).optional(),
  bodyFatPercent: z.coerce.number().min(3).max(65).optional(),
  defaultWorkoutTime: timeHHMMSchema,
  workoutDurationMin: z.coerce.number().int().min(15).max(240),
  trainingTargets: macroTargetsSchema,
  restTargets: macroTargetsSchema,
  noSaMdAccepted: z.literal(true, {
    errorMap: () => ({ message: 'Debes aceptar el aviso informativo No-SaMD para continuar.' }),
  }),
});

export const mealEntryFormSchema = z.object({
  foodId: z.string().min(1, 'Selecciona un alimento'),
  grams: z.coerce.number().min(1, 'Mínimo 1 g').max(3000, 'Máximo 3.000 g por registro'),
  window: mealWindowSchema,
  timestamp: timeHHMMSchema,
});

export const foodItemSchema = z.object({
  id: z.string().min(1),
  barcode: z.string().optional(),
  name: z.string().transform(sanitizeExternalText).pipe(z.string().min(1).max(120)),
  brand: z.string().transform(sanitizeExternalText).optional(),
  aisle: aisleCategorySchema,
  macrosPer100g: z.object({
    calories: z.number().min(0).max(1000),
    protein: z.number().min(0).max(100),
    carbs: z.number().min(0).max(100),
    fats: z.number().min(0).max(100),
    fiber: z.number().min(0).max(100).optional(),
    sugars: z.number().min(0).max(100).optional(),
  }),
  ingredientsText: z.string().transform(sanitizeExternalText).optional(),
  auditStatus: z.enum(['CLEAN', 'WARNING', 'TOXIC']),
  flaggedIngredients: z.array(z.string().transform(sanitizeExternalText)).optional(),
  unitWeightGrams: z.number().min(1).max(5000).optional(),
  isFavorite: z.boolean().optional(),
  isCustom: z.boolean(),
  updatedAt: z.string().min(1),
});

export const openFoodFactsNutrimentsSchema = z.object({
  'energy-kcal_100g': z.coerce.number().min(0).max(1000).catch(0),
  proteins_100g: z.coerce.number().min(0).max(100).catch(0),
  carbohydrates_100g: z.coerce.number().min(0).max(100).catch(0),
  fat_100g: z.coerce.number().min(0).max(100).catch(0),
  fiber_100g: z.coerce.number().min(0).max(100).optional().catch(undefined),
  sugars_100g: z.coerce.number().min(0).max(100).optional().catch(undefined),
});

export const openFoodFactsProductSchema = z.object({
  status: z.number(),
  product: z
    .object({
      product_name: z.string().transform(sanitizeExternalText).optional(),
      brands: z.string().transform(sanitizeExternalText).optional(),
      ingredients_text: z.string().transform(sanitizeExternalText).optional(),
      nutriments: openFoodFactsNutrimentsSchema.optional(),
    })
    .optional(),
});

export const mealEntrySchema = z.object({
  id: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  foodId: z.string().min(1),
  foodName: z.string().transform(sanitizeExternalText).pipe(z.string().min(1)),
  grams: z.number().min(1).max(5000),
  window: mealWindowSchema,
  timestamp: timeHHMMSchema,
  calculatedMacros: z.object({
    calories: z.number().min(0).max(10000),
    protein: z.number().min(0).max(1000),
    carbs: z.number().min(0).max(1000),
    fats: z.number().min(0).max(1000),
  }),
  deductedFromPantry: z.boolean(),
  updatedAt: z.string().min(1),
});

export const dailyLogSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  dayType: dayTypeSchema,
  actualWorkoutTime: timeHHMMSchema.optional(),
  workoutDurationMin: z.number().int().min(10).max(300),
  stepsCompleted: z.number().int().min(0).max(100000),
  cardioZone2CompletedMin: z.number().int().min(0).max(600),
  postWorkoutEnergyScore: z
    .union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)])
    .optional(),
  periWorkoutChecklist: z.object({
    preCarbsAndSalt: z.boolean(),
    intraHydration: z.boolean(),
    postOnTime: z.boolean(),
    zone2Completed: z.boolean(),
  }),
  notes: z.string().transform(sanitizeExternalText).optional(),
  updatedAt: z.string().min(1),
});

export const bodyMetricFormSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha inválida (YYYY-MM-DD)'),
  weightKg: z.coerce.number().min(30, 'Peso mínimo 30 kg').max(260),
  waistCm: z.coerce.number().min(45, 'Cintura mínima 45 cm').max(200).optional(),
  visceralFatLevel: z.coerce.number().int().min(1).max(30).optional(),
  bodyFatPercent: z.coerce.number().min(3).max(65).optional(),
});

export const bodyMetricSchema = z.object({
  id: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  weightKg: z.number().min(30).max(260),
  waistCm: z.number().min(45).max(200).optional(),
  visceralFatLevel: z.number().int().min(1).max(30).optional(),
  bodyFatPercent: z.number().min(3).max(65).optional(),
  updatedAt: z.string().min(1),
});

export const pantryItemSchema = z.object({
  id: z.string().min(1),
  foodId: z.string().min(1),
  foodName: z.string().transform(sanitizeExternalText).pipe(z.string().min(1)),
  aisle: aisleCategorySchema,
  currentStockGrams: z.number().min(0).max(50000),
  initialStockGrams: z.number().min(1).max(50000),
  lowStockThresholdPercent: z.number().min(1).max(80),
  autoAddToShoppingList: z.boolean(),
  updatedAt: z.string().min(1),
});

export const userProfileBackupSchema = z.object({
  id: z.string().min(1),
  name: z.string().transform(sanitizeExternalText).pipe(z.string().min(1).max(60)),
  weightKg: z.number().min(30).max(260),
  heightCm: z.number().min(110).max(240),
  waistCm: z.number().min(45).max(200).optional(),
  visceralFatLevel: z.number().int().min(1).max(30).optional(),
  bodyFatPercent: z.number().min(3).max(65).optional(),
  targets: z.object({
    TRAINING: macroTargetsSchema,
    REST: macroTargetsSchema,
  }),
  schedule: z.object({
    wakeTime: timeHHMMSchema,
    defaultWorkoutTime: timeHHMMSchema,
    workoutDurationMin: z.number().int().min(15).max(240),
    sleepTime: timeHHMMSchema,
  }),
  blacklistedIngredients: z.array(z.string().transform(sanitizeExternalText)),
  noSaMdAccepted: z.boolean(),
  noSaMdAcceptedAt: z.string().optional(),
  updatedAt: z.string().min(1),
});

export const backupExportSchema = z.object({
  schemaVersion: z.number().int().min(1),
  exportedAt: z.string().min(1),
  profile: userProfileBackupSchema.optional(),
  foods: z.array(foodItemSchema),
  meals: z.array(mealEntrySchema),
  dailyLogs: z.array(dailyLogSchema),
  pantry: z.array(pantryItemSchema).optional().default([]),
  bodyMetrics: z.array(bodyMetricSchema).optional().default([]),
});

export const barcodeSchema = z
  .string()
  .trim()
  .regex(/^\d{8,14}$/, 'Código de barras inválido (8 a 14 dígitos numéricos).');

export const geminiVisionItemSchema = z.object({
  name: z
    .string()
    .transform(sanitizeExternalText)
    .pipe(z.string().min(1, 'Nombre requerido').max(120)),
  estimatedGrams: z.coerce.number().min(1).max(3000),
  calories: z.coerce.number().min(0).max(5000),
  protein: z.coerce.number().min(0).max(500),
  carbs: z.coerce.number().min(0).max(500),
  fats: z.coerce.number().min(0).max(500),
  confidence: z.coerce.number().min(0).max(1).catch(0.5),
});

export const geminiVisionResponseSchema = z.object({
  items: z.array(geminiVisionItemSchema).min(1).max(20),
  notes: z.string().transform(sanitizeExternalText).optional(),
});

export const geminiVoiceFallbackSchema = z.object({
  window: mealWindowSchema.nullable().catch(null),
  items: z
    .array(
      z.object({
        foodName: z.string().transform(sanitizeExternalText).pipe(z.string().min(1).max(120)),
        grams: z.coerce.number().min(1).max(3000),
      })
    )
    .min(1)
    .max(15),
});

export const byokCredentialsSchema = z.object({
  geminiApiKey: z.string().trim().max(256).optional().default(''),
  supabaseUrl: z
    .string()
    .trim()
    .refine(
      (v) => v === '' || /^https:\/\/[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(v),
      'SUPABASE_URL debe comenzar con https://'
    )
    .optional()
    .default(''),
  supabaseAnonKey: z.string().trim().max(512).optional().default(''),
});

export const geminiNutritionLabelSchema = z.object({
  name: z
    .string()
    .transform(sanitizeExternalText)
    .pipe(z.string().min(1, 'Nombre requerido').max(120)),
  brand: z.string().transform(sanitizeExternalText).optional(),
  aisle: aisleCategorySchema.catch('OTROS'),
  caloriesPer100g: z.coerce.number().min(0).max(1000),
  proteinPer100g: z.coerce.number().min(0).max(100),
  carbsPer100g: z.coerce.number().min(0).max(100),
  fatsPer100g: z.coerce.number().min(0).max(100),
  fiberPer100g: z.coerce.number().min(0).max(100).optional(),
  sugarsPer100g: z.coerce.number().min(0).max(100).optional(),
  servingSizeGrams: z.coerce.number().min(1).max(5000).optional(),
  ingredientsText: z.string().transform(sanitizeExternalText).optional(),
  confidence: z.coerce.number().min(0).max(1).catch(0.6),
});

export const customFoodFormSchema = z.object({
  name: z
    .string()
    .transform(sanitizeExternalText)
    .pipe(z.string().min(1, 'Nombre del alimento requerido').max(120)),
  brand: z.string().transform(sanitizeExternalText).optional(),
  aisle: aisleCategorySchema,
  calories: z.coerce.number().min(0, 'Calorías >= 0').max(1000, 'Máximo 1000 kcal / 100g'),
  protein: z.coerce.number().min(0, 'Proteínas >= 0').max(100, 'Máximo 100 g / 100g'),
  carbs: z.coerce.number().min(0, 'Carbos >= 0').max(100, 'Máximo 100 g / 100g'),
  fats: z.coerce.number().min(0, 'Grasas >= 0').max(100, 'Máximo 100 g / 100g'),
  fiber: z.coerce.number().min(0).max(100).optional(),
  sugars: z.coerce.number().min(0).max(100).optional(),
  unitWeightGrams: z.coerce.number().min(1).max(5000).optional(),
  ingredientsText: z.string().transform(sanitizeExternalText).optional(),
});

export const pantryItemFormSchema = z.object({
  foodId: z.string().min(1, 'Selecciona un alimento'),
  currentStockGrams: z.coerce.number().min(0, 'Stock mínimo 0 g').max(50000),
  initialStockGrams: z.coerce.number().min(1, 'Referencia mínima 1 g').max(50000),
  lowStockThresholdPercent: z.coerce.number().min(5).max(50).default(20),
  autoAddToShoppingList: z.boolean().default(true),
});

export const geminiChefRecipeSchema = z.object({
  title: z.string().transform(sanitizeExternalText).pipe(z.string().min(1).max(120)),
  prepMinutes: z.coerce.number().int().min(1).max(60),
  ingredients: z
    .array(
      z.object({
        foodId: z.string().optional(),
        foodName: z.string().transform(sanitizeExternalText).pipe(z.string().min(1).max(120)),
        grams: z.coerce.number().min(1).max(2000),
      })
    )
    .min(1)
    .max(12),
  macros: z.object({
    calories: z.coerce.number().min(0).max(5000),
    protein: z.coerce.number().min(0).max(300),
    carbs: z.coerce.number().min(0).max(500),
    fats: z.coerce.number().min(0).max(200),
  }),
  steps: z.array(z.string().transform(sanitizeExternalText).pipe(z.string().min(1).max(300))).min(1).max(8),
});

export const geminiChefResponseSchema = z.object({
  recipes: z.array(geminiChefRecipeSchema).min(1).max(2),
});


