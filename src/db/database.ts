import Dexie, { type Table } from 'dexie';
import { DEFAULT_CLEAN_FOODS } from '../data/defaultFoods';
import { createDefaultUserProfile } from '../data/defaultPresets';
import type {
  BodyMetric,
  DailyLog,
  FoodItem,
  MealEntry,
  PantryItem,
  UserProfile,
} from '../types/core';

export class GlicoDatabase extends Dexie {
  profile!: Table<UserProfile, string>;
  foods!: Table<FoodItem, string>;
  meals!: Table<MealEntry, string>;
  dailyLogs!: Table<DailyLog, string>;
  pantry!: Table<PantryItem, string>;
  bodyMetrics!: Table<BodyMetric, string>;

  constructor(dbName = 'GlicoOsDatabase') {
    super(dbName);
    this.version(1).stores({
      profile: 'id',
      foods: 'id, barcode, name, aisle, auditStatus, isFavorite',
      meals: 'id, date, foodId, window, [date+window]',
      dailyLogs: 'date, dayType',
      pantry: 'id, foodId, aisle',
      bodyMetrics: 'id, date',
    });

    this.version(2)
      .stores({
        profile: 'id',
        foods: 'id, barcode, name, aisle, auditStatus, isFavorite',
        meals: 'id, date, foodId, window, [date+window]',
        dailyLogs: 'date, dayType',
        pantry: 'id, foodId, foodName, aisle',
        bodyMetrics: 'id, date',
      })
      .upgrade(async (tx) => {
        // Idempotent normalization ensuring every pantry record has valid defaults
        await tx
          .table('pantry')
          .toCollection()
          .modify((item: Partial<PantryItem>) => {
            if (typeof item.lowStockThresholdPercent !== 'number') {
              item.lowStockThresholdPercent = 20;
            }
            if (typeof item.autoAddToShoppingList !== 'boolean') {
              item.autoAddToShoppingList = true;
            }
          });
      });
  }
}

export const db = new GlicoDatabase();

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getCurrentHHMM(date: Date = new Date()): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

/**
 * Idempotently seeds the anonymous factory profile and 40 clean foods on launch,
 * adding any missing default catalog items without overwriting existing favorites or custom items.
 * Never injects mock MealEntry or BodyMetric history.
 */
export async function ensureDatabaseSeeded(dbInstance: GlicoDatabase = db): Promise<void> {
  await dbInstance.transaction('rw', dbInstance.profile, dbInstance.foods, async () => {
    const existingProfile = await dbInstance.profile.get('default-user');
    if (!existingProfile) {
      await dbInstance.profile.put(createDefaultUserProfile());
    }

    const existingDefaults = await dbInstance.foods.bulkGet(
      DEFAULT_CLEAN_FOODS.map((food) => food.id)
    );
    const missingFoods = DEFAULT_CLEAN_FOODS.filter(
      (_food, idx) => existingDefaults[idx] === undefined
    );
    if (missingFoods.length > 0) {
      await dbInstance.foods.bulkAdd(missingFoods);
    }
  });
}

export function createEmptyDailyLog(date: string, workoutDurationMin = 69): DailyLog {
  return {
    date,
    dayType: 'TRAINING',
    workoutDurationMin,
    stepsCompleted: 0,
    cardioZone2CompletedMin: 0,
    periWorkoutChecklist: {
      preCarbsAndSalt: false,
      intraHydration: false,
      postOnTime: false,
      zone2Completed: false,
    },
    updatedAt: new Date().toISOString(),
  };
}

export async function getOrCreateDailyLog(
  date: string,
  defaultWorkoutDurationMin = 69,
  dbInstance: GlicoDatabase = db
): Promise<DailyLog> {
  const existing = await dbInstance.dailyLogs.get(date);
  if (existing) return existing;

  const created = createEmptyDailyLog(date, defaultWorkoutDurationMin);
  await dbInstance.dailyLogs.put(created);
  return created;
}

/**
 * Ley 21.719 / GDPR Art. 9: Atomic total local data erasure ("Eliminar todos mis datos locales").
 */
export async function purgeAllLocalData(dbInstance: GlicoDatabase = db): Promise<void> {
  await dbInstance.delete();
  if (typeof window !== 'undefined') {
    window.localStorage.clear();
    window.sessionStorage.clear();
    if ('caches' in window) {
      const cacheNames = await window.caches.keys();
      await Promise.all(cacheNames.map((name) => window.caches.delete(name)));
    }
    window.location.reload();
  }
}
