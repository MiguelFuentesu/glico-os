import { Capacitor, registerPlugin } from '@capacitor/core';

interface DeviceStepsPluginInterface {
  hasStepPermission(): Promise<{ granted: boolean }>;
  getTodaySteps(): Promise<{
    steps: number;
    rawSensorTotal: number;
    source: string;
    healthConnectAvailable: boolean;
  }>;
}

const DeviceSteps = registerPlugin<DeviceStepsPluginInterface>('DeviceSteps');

export type StepSyncResult =
  | {
      ok: true;
      steps: number;
      source: string;
      healthConnectAvailable: boolean;
      message: string;
    }
  | {
      ok: false;
      error: string;
    };

export function isDeviceStepSyncSupported(): boolean {
  return Capacitor.isNativePlatform();
}

export async function hasDeviceStepPermission(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const res = await DeviceSteps.hasStepPermission();
    return Boolean(res.granted);
  } catch {
    return false;
  }
}

/**
 * Syncs today's step count directly from the Android hardware step sensor
 * (`TYPE_STEP_COUNTER`) at $0 with zero external cloud or API keys.
 */
export async function syncDeviceSteps(): Promise<StepSyncResult> {
  if (!Capacitor.isNativePlatform()) {
    return {
      ok: false,
      error:
        'La sincronización automática con el sensor de pasos corre nativamente en la app Android. Usa +1.000 o ingresa tus pasos manualmente aquí.',
    };
  }

  try {
    const res = await DeviceSteps.getTodaySteps();
    const steps = Math.max(0, Math.round(res.steps));
    return {
      ok: true,
      steps,
      source: res.source,
      healthConnectAvailable: Boolean(res.healthConnectAvailable),
      message:
        steps > 0
          ? `Sincronizados ${steps.toLocaleString('es-CL')} pasos desde el podómetro del teléfono.`
          : 'Sensor conectado (línea base de hoy fijada; camina para acumular pasos desde ahora).',
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'No se pudieron sincronizar los pasos del dispositivo.',
    };
  }
}
