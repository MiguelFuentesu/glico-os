import type { MacroTargets, UserProfile } from '../types/core';
import { DEFAULT_BLACKLISTED_INGREDIENTS } from './defaultBlacklist';

export const DEFAULT_TRAINING_TARGETS: MacroTargets = {
  calories: 1960,
  protein: 165,
  carbs: 200,
  fats: 55,
  stepsTarget: 8500,
  cardioZone2Minutes: 20,
};

export const DEFAULT_REST_TARGETS: MacroTargets = {
  calories: 1740,
  protein: 165,
  carbs: 135,
  fats: 60,
  stepsTarget: 11000,
  cardioZone2Minutes: 0,
};

export const DEFAULT_SCHEDULE = {
  wakeTime: '09:30',
  defaultWorkoutTime: '13:00',
  workoutDurationMin: 69,
  sleepTime: '00:00',
};

export function createDefaultUserProfile(nowIso: string = new Date().toISOString()): UserProfile {
  return {
    id: 'default-user',
    name: 'Atleta Local',
    weightKg: 75,
    heightCm: 175,
    targets: {
      TRAINING: { ...DEFAULT_TRAINING_TARGETS },
      REST: { ...DEFAULT_REST_TARGETS },
    },
    schedule: { ...DEFAULT_SCHEDULE },
    blacklistedIngredients: [...DEFAULT_BLACKLISTED_INGREDIENTS],
    noSaMdAccepted: false,
    updatedAt: nowIso,
  };
}

export const NO_SAMD_DISCLAIMER =
  'Aviso Importante de Uso y Responsabilidad Médica: GLICO OS es una herramienta informativa de registro nutricional y educación metabólica diseñada exclusivamente para fines de bienestar general. Esta aplicación no constituye un dispositivo médico y su contenido, estimaciones de carga glucémica o sugerencias generadas por inteligencia artificial no reemplazan el consejo, diagnóstico ni tratamiento de un médico o profesional de la salud certificado. Nunca utilice los datos de esta aplicación para determinar dosis de insulina u otros medicamentos. Ante cualquier duda sobre su condición médica o antes de realizar cambios significativos en su dieta, consulte siempre a su equipo médico.';

export const OFF_ODBL_ATTRIBUTION =
  'Datos nutricionales y de ingredientes proporcionados por Open Food Facts, disponibles bajo la licencia Open Database License (ODbL).';
