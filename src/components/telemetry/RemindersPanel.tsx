import { useMemo, useState } from 'react';
import { Bell, BellOff, BellRing, CalendarPlus, CheckCircle2 } from 'lucide-react';
import { downloadIcsFile, generatePeriWorkoutIcs } from '../../domain/calendarIcs';
import type { ChrononutritionPlan } from '../../domain/crononutrition';
import { buildDailyNotificationSpecs } from '../../domain/notificationSchedule';
import {
  cancelAllDeviceNotifications,
  isDeviceAlertsEnabled,
  schedulePlanDeviceNotifications,
  sendTestDeviceNotification,
} from '../../services/alerts';

interface RemindersPanelProps {
  todayKey: string;
  plan: ChrononutritionPlan;
  onOpenSettings?: () => void;
}

export function RemindersPanel({ todayKey, plan }: RemindersPanelProps) {
  const [alertsEnabled, setAlertsEnabled] = useState<boolean>(() => isDeviceAlertsEnabled());
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const upcomingSpecs = useMemo(
    () =>
      buildDailyNotificationSpecs({
        date: todayKey,
        plan,
        now: new Date(0),
      }),
    [todayKey, plan]
  );

  const handleScheduleDevice = async () => {
    setBusy(true);
    try {
      const res = await schedulePlanDeviceNotifications({ date: todayKey, plan });
      if (res.ok) {
        setAlertsEnabled(true);
      }
      setStatusMsg(res.message);
    } finally {
      setBusy(false);
    }
  };

  const handleTestNotification = async () => {
    setBusy(true);
    try {
      const nextWindow =
        plan.dayType === 'TRAINING' && plan.windows[0]
          ? `${plan.windows[0].title} (${plan.windows[0].startTime})`
          : 'Día de Descanso: caminatas postprandiales NEAT';
      const res = await sendTestDeviceNotification(
        'GLICO OS — Recordatorio Activo',
        `Notificación directa verificada. Próximo hito: ${nextWindow}.`
      );
      setStatusMsg(res.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDisableDevice = async () => {
    setBusy(true);
    try {
      const res = await cancelAllDeviceNotifications();
      setAlertsEnabled(false);
      setStatusMsg(res.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadIcs = () => {
    const ics = generatePeriWorkoutIcs({ date: todayKey, plan });
    downloadIcsFile(ics, `glico-os-${todayKey}.ics`);
    setStatusMsg(`Calendario glico-os-${todayKey}.ics descargado para Apple / Google Calendar.`);
  };

  return (
    <div className="space-y-3">
      <section className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-accentPrimary" aria-hidden="true" />
            <h2 className="text-sm font-bold text-textPrimary">
              Notificaciones Directas en este Dispositivo
            </h2>
          </div>
          {alertsEnabled && (
            <span className="inline-flex items-center gap-1 rounded-full bg-elevated px-2 py-0.5 text-[11px] font-semibold text-accentAction">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              Activas
            </span>
          )}
        </div>

        <p className="text-xs leading-relaxed text-textMuted">
          Sin bots externos ni cuentas de terceros: el teléfono dispara directamente tus alertas de
          glucógeno, hidratación y caminatas NEAT a costo <span className="font-mono">$0</span>.
        </p>

        <div className="space-y-1.5 rounded-xl border border-borderSubtle bg-elevated/60 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-textMuted">
            Ventanas de hoy ({todayKey})
          </p>
          {upcomingSpecs.map((spec) => (
            <div key={spec.id} className="flex items-center justify-between gap-2 text-xs">
              <span className="truncate text-textPrimary">{spec.title}</span>
              <span className="tabular-nums shrink-0 font-mono text-xs font-bold text-accentPrimary">
                {spec.timeHHMM}
              </span>
            </div>
          ))}
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => void handleScheduleDevice()}
          className="cockpit-transition inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-accentAction px-4 text-xs font-bold text-canvas hover:brightness-110 disabled:opacity-60"
        >
          <BellRing className="h-4 w-4" aria-hidden="true" />
          {alertsEnabled ? 'Reprogramar Alertas de Hoy' : 'Programar Alertas en este Dispositivo'}
        </button>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleTestNotification()}
            className="cockpit-transition inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-borderSubtle bg-elevated px-3 text-xs font-semibold text-textPrimary hover:border-protein/60 disabled:opacity-60"
          >
            <Bell className="h-4 w-4 text-protein" aria-hidden="true" />
            Probar Notificación Ahora
          </button>

          {alertsEnabled && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleDisableDevice()}
              className="cockpit-transition inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-alert/35 bg-elevated px-3 text-xs font-semibold text-alert disabled:opacity-60"
            >
              <BellOff className="h-4 w-4" aria-hidden="true" />
              Desactivar Alertas
            </button>
          )}
        </div>
      </section>

      <section className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-4">
        <div className="flex items-center gap-2">
          <CalendarPlus className="h-4 w-4 text-accentPrimary" aria-hidden="true" />
          <h2 className="text-sm font-bold text-textPrimary">Respaldo Calendario iCalendar (.ics)</h2>
        </div>
        <p className="text-xs text-textMuted">
          Exporta tus ventanas horarias de hoy (
          {plan.dayType === 'TRAINING' ? `T0 = ${plan.workoutTime}` : 'Caminatas NEAT'}) en formato
          estándar <span className="font-mono">.ics</span>.
        </p>
        <button
          type="button"
          onClick={handleDownloadIcs}
          className="cockpit-transition inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-borderSubtle bg-elevated px-4 text-xs font-bold text-accentPrimary hover:border-accentPrimary/60"
        >
          <CalendarPlus className="h-4 w-4" aria-hidden="true" />
          Exportar Ventanas (.ics)
        </button>
      </section>

      {statusMsg && (
        <p
          role="status"
          className="rounded-xl border border-borderSubtle bg-surface p-3 text-xs font-medium text-accentAction"
        >
          {statusMsg}
        </p>
      )}
    </div>
  );
}
