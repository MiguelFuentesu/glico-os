import { db, type GlicoDatabase } from '../db/database';
import type {
  BodyMetric,
  DailyLog,
  FoodItem,
  MealEntry,
  PantryItem,
  UserProfile,
} from '../types/core';
import { backupExportSchema } from '../types/schemas';

export interface GlicoBackupPayload {
  schemaVersion: number;
  exportedAt: string;
  profile?: UserProfile;
  foods: FoodItem[];
  meals: MealEntry[];
  dailyLogs: DailyLog[];
  pantry: PantryItem[];
  bodyMetrics: BodyMetric[];
}

/**
 * Exports all local nutritional/metabolic IndexedDB tables to JSON.
 * By design (ADR-006 / Doc 03), BYOK API keys and tokens in localStorage are strictly excluded.
 */
export async function exportBackupPayload(
  dbInstance: GlicoDatabase = db
): Promise<GlicoBackupPayload> {
  const [rawProfile, foods, meals, dailyLogs, pantry, bodyMetrics] = await Promise.all([
    dbInstance.profile.get('default-user'),
    dbInstance.foods.toArray(),
    dbInstance.meals.toArray(),
    dbInstance.dailyLogs.toArray(),
    dbInstance.pantry.toArray(),
    dbInstance.bodyMetrics.toArray(),
  ]);

  let safeProfile: UserProfile | undefined;
  if (rawProfile) {
    // Explicitly copy non-secret fields only
    safeProfile = {
      id: rawProfile.id,
      name: rawProfile.name,
      weightKg: rawProfile.weightKg,
      heightCm: rawProfile.heightCm,
      waistCm: rawProfile.waistCm,
      visceralFatLevel: rawProfile.visceralFatLevel,
      bodyFatPercent: rawProfile.bodyFatPercent,
      targets: rawProfile.targets,
      schedule: rawProfile.schedule,
      blacklistedIngredients: rawProfile.blacklistedIngredients,
      noSaMdAccepted: rawProfile.noSaMdAccepted,
      noSaMdAcceptedAt: rawProfile.noSaMdAcceptedAt,
      updatedAt: rawProfile.updatedAt,
    };
  }

  return {
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    profile: safeProfile,
    foods,
    meals,
    dailyLogs,
    pantry,
    bodyMetrics,
  };
}

export async function exportBackupJson(dbInstance: GlicoDatabase = db): Promise<string> {
  const payload = await exportBackupPayload(dbInstance);
  return JSON.stringify(payload, null, 2);
}

export function downloadBackupFile(jsonContent: string, dateKey: string): void {
  const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `glico-os-backup-${dateKey}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function importBackupJson(
  rawText: string,
  dbInstance: GlicoDatabase = db
): Promise<{
  ok: true;
  counts: { foods: number; meals: number; dailyLogs: number; pantry: number; bodyMetrics: number };
} | { ok: false; error: string }> {
  let rawJson: unknown;
  try {
    rawJson = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'El archivo seleccionado no es JSON válido.' };
  }

  const parsed = backupExportSchema.safeParse(rawJson);
  if (!parsed.success) {
    return {
      ok: false,
      error: 'El respaldo JSON no cumple el esquema de validación Zod de GLICO OS.',
    };
  }

  const data = parsed.data;

  await dbInstance.transaction(
    'rw',
    [
      dbInstance.profile,
      dbInstance.foods,
      dbInstance.meals,
      dbInstance.dailyLogs,
      dbInstance.pantry,
      dbInstance.bodyMetrics,
    ],
    async () => {
      if (data.profile) {
        await dbInstance.profile.put(data.profile);
      }
      if (data.foods.length > 0) {
        await dbInstance.foods.bulkPut(data.foods);
      }
      if (data.meals.length > 0) {
        await dbInstance.meals.bulkPut(data.meals);
      }
      if (data.dailyLogs.length > 0) {
        await dbInstance.dailyLogs.bulkPut(data.dailyLogs);
      }
      if (data.pantry.length > 0) {
        await dbInstance.pantry.bulkPut(data.pantry);
      }
      if (data.bodyMetrics.length > 0) {
        await dbInstance.bodyMetrics.bulkPut(data.bodyMetrics);
      }
    }
  );

  return {
    ok: true,
    counts: {
      foods: data.foods.length,
      meals: data.meals.length,
      dailyLogs: data.dailyLogs.length,
      pantry: data.pantry.length,
      bodyMetrics: data.bodyMetrics.length,
    },
  };
}
