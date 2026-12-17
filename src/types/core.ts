export type DayType = 'TRAINING' | 'REST';

export type MealWindow =
  | 'BREAKFAST'
  | 'PRE_WORKOUT'
  | 'INTRA_WORKOUT'
  | 'POST_WORKOUT'
  | 'LUNCH'
  | 'DINNER'
  | 'SNACK';

export type AisleCategory =
  | 'CARNICERIA_PESCADERIA'
  | 'LACTEOS_HUEVOS'
  | 'FRUTAS_VERDURAS'
  | 'DESPENSA_SECOS'
  | 'PANADERIA'
  | 'SUPLEMENTOS'
  | 'OTROS';

export interface MacroTargets {
  calories: number;
  protein: number; // gramos
  carbs: number; // gramos
  fats: number; // gramos
  stepsTarget: number;
  cardioZone2Minutes: number;
}

export interface UserProfile {
  id: string; // 'default-user'
  name: string;
  weightKg: number;
  heightCm: number;
  waistCm?: number;
  visceralFatLevel?: number;
  bodyFatPercent?: number;
  targets: {
    TRAINING: MacroTargets;
    REST: MacroTargets;
  };
  schedule: {
    wakeTime: string; // Default: "09:30"
    defaultWorkoutTime: string; // Default: "13:00"
    workoutDurationMin: number; // Default: 69
    sleepTime: string; // Default: "00:00"
  };
  blacklistedIngredients: string[];
  noSaMdAccepted: boolean;
  noSaMdAcceptedAt?: string;
  updatedAt: string;
}

export interface FoodItem {
  id: string;
  barcode?: string;
  name: string;
  brand?: string;
  aisle: AisleCategory;
  macrosPer100g: {
    calories: number;
    protein: number;
    carbs: number;
    fats: number;
    fiber?: number;
    sugars?: number;
  };
  ingredientsText?: string;
  auditStatus: 'CLEAN' | 'WARNING' | 'TOXIC';
  flaggedIngredients?: string[];
  unitWeightGrams?: number;
  unitLabel?: string;
  isFavorite?: boolean;
  isCustom: boolean;
  updatedAt: string;
}

export interface MealEntry {
  id: string;
  date: string; // YYYY-MM-DD
  foodId: string;
  foodName: string;
  grams: number;
  window: MealWindow;
  timestamp: string; // HH:mm
  calculatedMacros: {
    calories: number;
    protein: number;
    carbs: number;
    fats: number;
  };
  deductedFromPantry: boolean;
  updatedAt: string;
}

export interface PeriWorkoutChecklist {
  preCarbsAndSalt: boolean;
  intraHydration: boolean;
  postOnTime: boolean;
  zone2Completed: boolean;
}

export interface DailyLog {
  date: string; // Primary Key: YYYY-MM-DD
  dayType: DayType;
  actualWorkoutTime?: string; // HH:mm override diario
  workoutDurationMin: number;
  stepsCompleted: number;
  cardioZone2CompletedMin: number;
  postWorkoutEnergyScore?: 1 | 2 | 3 | 4 | 5;
  periWorkoutChecklist: PeriWorkoutChecklist;
  notes?: string;
  updatedAt: string;
}

export interface PantryItem {
  id: string;
  foodId: string;
  foodName: string;
  aisle: AisleCategory;
  currentStockGrams: number;
  initialStockGrams: number;
  lowStockThresholdPercent: number;
  autoAddToShoppingList: boolean;
  updatedAt: string;
}

export interface BodyMetric {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  waistCm?: number;
  visceralFatLevel?: number;
  bodyFatPercent?: number;
  updatedAt: string;
}
