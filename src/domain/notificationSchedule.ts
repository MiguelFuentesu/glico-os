import type { ChrononutritionPlan } from './crononutrition';

export interface ScheduledNotificationSpec {
  id: number;
  title: string;
  body: string;
  timeHHMM: string;
  scheduledAt: Date;
}

export const GLICO_NOTIFICATION_IDS = [1001, 1002, 1003, 1004, 1005, 1099] as const;

function parseLocalDateTime(dateKey: string, hhmm: string): Date | null {
  const dateMatch = dateKey.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const timeMatch = hhmm.match(/^(\d{2}):(\d{2})$/);
  if (!dateMatch || !timeMatch) return null;

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]) - 1;
  const day = Number(dateMatch[3]);
  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);

  const dt = new Date(year, month, day, hour, minute, 0, 0);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

/**
 * Builds upcoming native device notification specs for the active day's
 * chrononutrition plan (peri-workout windows on TRAINING, NEAT walks on REST).
 */
export function buildDailyNotificationSpecs(params: {
  date: string;
  plan: ChrononutritionPlan;
  now?: Date;
}): ScheduledNotificationSpec[] {
  const nowMs = (params.now ?? new Date()).getTime();
  const candidates: Array<{
    id: number;
    title: string;
    body: string;
    timeHHMM: string;
  }> = [];

  if (params.plan.dayType === 'TRAINING') {
    const pre = params.plan.windows.find((w) => w.id === 'PRE_WORKOUT');
    const intra = params.plan.windows.find((w) => w.id === 'INTRA_WORKOUT');
    const post = params.plan.windows.find((w) => w.id === 'POST_WORKOUT');

    if (pre) {
      candidates.push({
        id: 1001,
        title: 'Pre-Entreno: Carga Glucógeno + Sodio',
        body: `${pre.carbsPrescription} · ${pre.hydrationAndSodium}.`,
        timeHHMM: pre.startTime,
      });
    }
    if (intra) {
      candidates.push({
        id: 1002,
        title: 'Intra-Entreno: Hidratación',
        body: '700–1.000 ml agua + electrolitos sin azúcar (0 g carbos).',
        timeHHMM: intra.startTime,
      });
    }
    if (post) {
      candidates.push({
        id: 1003,
        title: 'Ventana Crítica Post-Entreno (GLUT-4)',
        body: '70–80 g carbos complejos + 50 g proteína magra + 10–15 g grasa.',
        timeHHMM: post.startTime,
      });
    }
  } else {
    candidates.push(
      {
        id: 1004,
        title: 'Día de Descanso: Caminata Postprandial',
        body: '15–20 min de caminata tras el almuerzo para activar AMPK.',
        timeHHMM: '14:30',
      },
      {
        id: 1005,
        title: 'Meta NEAT Diaria (11.000 pasos)',
        body: 'Caminata suave post-cena para cerrar tu objetivo de pasos.',
        timeHHMM: '20:30',
      }
    );
  }

  const upcoming: ScheduledNotificationSpec[] = [];
  for (const item of candidates) {
    const scheduledAt = parseLocalDateTime(params.date, item.timeHHMM);
    if (scheduledAt && scheduledAt.getTime() > nowMs) {
      upcoming.push({
        ...item,
        scheduledAt,
      });
    }
  }

  return upcoming;
}
