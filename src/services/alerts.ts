import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { ChrononutritionPlan } from '../domain/crononutrition';
import {
  buildDailyNotificationSpecs,
  GLICO_NOTIFICATION_IDS,
} from '../domain/notificationSchedule';

const DEVICE_ALERTS_KEY = 'glico_device_alerts_v1_enabled';
const ANDROID_CHANNEL_ID = 'glico-peri-workout';

export function isDeviceAlertsEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(DEVICE_ALERTS_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setDeviceAlertsEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (enabled) {
      window.localStorage.setItem(DEVICE_ALERTS_KEY, 'true');
    } else {
      window.localStorage.removeItem(DEVICE_ALERTS_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

async function ensureNotificationChannel(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await LocalNotifications.createChannel({
      id: ANDROID_CHANNEL_ID,
      name: 'Ventanas Peri-Entreno GLICO OS',
      description: 'Recordatorios de carga de glucógeno, sodio, hidratación y caminatas NEAT',
      importance: 4,
      visibility: 1,
      vibration: true,
    });
  } catch {
    // Channel may already exist or not be supported on current OS level
  }
}

async function requestNativeNotificationPermission(): Promise<boolean> {
  const status = await LocalNotifications.checkPermissions();
  if (status.display === 'granted') return true;
  const requested = await LocalNotifications.requestPermissions();
  return requested.display === 'granted';
}

export async function sendLocalWebNotification(
  title: string,
  body: string
): Promise<{ ok: boolean; message: string }> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return {
      ok: false,
      message: 'Web Notification API no disponible en este navegador/webview.',
    };
  }

  let permission = window.Notification.permission;
  if (permission === 'default') {
    permission = await window.Notification.requestPermission();
  }

  if (permission !== 'granted') {
    return {
      ok: false,
      message: 'Permiso de notificaciones denegado por el usuario.',
    };
  }

  new window.Notification(title, {
    body,
    icon: './pwa-192x192.png',
  });

  return { ok: true, message: 'Notificación local enviada.' };
}

/**
 * Fires an immediate test notification directly on the Android device (via Capacitor
 * LocalNotifications) or via Web Notification API in browsers.
 */
export async function sendTestDeviceNotification(
  title: string,
  body: string
): Promise<{ ok: boolean; message: string }> {
  if (!Capacitor.isNativePlatform()) {
    return sendLocalWebNotification(title, body);
  }

  try {
    const granted = await requestNativeNotificationPermission();
    if (!granted) {
      return {
        ok: false,
        message: 'Permiso de notificaciones denegado en Android. Habilítalo en Ajustes de la app.',
      };
    }

    await ensureNotificationChannel();
    await LocalNotifications.cancel({
      notifications: [{ id: 1099 }],
    });

    await LocalNotifications.schedule({
      notifications: [
        {
          id: 1099,
          title,
          body,
          channelId: ANDROID_CHANNEL_ID,
          schedule: {
            at: new Date(Date.now() + 1500),
            allowWhileIdle: true,
          },
        },
      ],
    });

    return {
      ok: true,
      message: 'Notificación de prueba disparada directamente en tu dispositivo.',
    };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? err.message
          : 'No se pudo disparar la notificación nativa en el dispositivo.',
    };
  }
}

/**
 * Schedules today's remaining chrononutrition windows directly on the Android device.
 */
export async function schedulePlanDeviceNotifications(params: {
  date: string;
  plan: ChrononutritionPlan;
}): Promise<{
  ok: boolean;
  scheduledCount: number;
  times: string[];
  message: string;
}> {
  const specs = buildDailyNotificationSpecs({
    date: params.date,
    plan: params.plan,
    now: new Date(),
  });

  if (!Capacitor.isNativePlatform()) {
    setDeviceAlertsEnabled(true);
    const webRes = await sendLocalWebNotification(
      'GLICO OS — Alertas de Dispositivo Activas',
      specs.length > 0
        ? `Próximas ventanas de hoy: ${specs.map((s) => s.timeHHMM).join(', ')}.`
        : 'Las ventanas de hoy ya pasaron o es fin de jornada. Se reactivarán mañana.'
    );
    return {
      ok: true,
      scheduledCount: specs.length,
      times: specs.map((s) => s.timeHHMM),
      message: webRes.ok
        ? `Preferencia activada en navegador (${specs.length} ventanas hoy). En la APK Android corren en segundo plano.`
        : 'Preferencia activada. Para alarmas en segundo plano usa la APK Android o exporta el archivo .ics.',
    };
  }

  try {
    const granted = await requestNativeNotificationPermission();
    if (!granted) {
      return {
        ok: false,
        scheduledCount: 0,
        times: [],
        message: 'Permiso de notificaciones denegado en Android. Actívalo en Ajustes del teléfono.',
      };
    }

    await ensureNotificationChannel();
    await LocalNotifications.cancel({
      notifications: GLICO_NOTIFICATION_IDS.map((id) => ({ id })),
    });

    setDeviceAlertsEnabled(true);

    if (specs.length === 0) {
      return {
        ok: true,
        scheduledCount: 0,
        times: [],
        message:
          'Alertas activadas. Las ventanas de hoy ya pasaron; se reprogramarán automáticamente al cambiar la hora de entreno o el día.',
      };
    }

    await LocalNotifications.schedule({
      notifications: specs.map((spec) => ({
        id: spec.id,
        title: spec.title,
        body: spec.body,
        channelId: ANDROID_CHANNEL_ID,
        schedule: {
          at: spec.scheduledAt,
          allowWhileIdle: true,
        },
      })),
    });

    const times = specs.map((s) => s.timeHHMM);
    return {
      ok: true,
      scheduledCount: specs.length,
      times,
      message: `${specs.length} alertas nativas programadas en tu teléfono (${times.join(', ')}).`,
    };
  } catch (err) {
    return {
      ok: false,
      scheduledCount: 0,
      times: [],
      message:
        err instanceof Error
          ? err.message
          : 'Error al programar notificaciones locales en Android.',
    };
  }
}

export async function cancelAllDeviceNotifications(): Promise<{
  ok: boolean;
  message: string;
}> {
  setDeviceAlertsEnabled(false);
  if (Capacitor.isNativePlatform()) {
    try {
      await LocalNotifications.cancel({
        notifications: GLICO_NOTIFICATION_IDS.map((id) => ({ id })),
      });
    } catch {
      // Ignore cancel errors if none pending
    }
  }
  return {
    ok: true,
    message: 'Alertas directas del dispositivo desactivadas.',
  };
}
