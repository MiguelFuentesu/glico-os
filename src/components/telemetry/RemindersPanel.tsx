import { useState } from 'react';
import { Bell, CalendarPlus, Send } from 'lucide-react';
import { downloadIcsFile, generatePeriWorkoutIcs } from '../../domain/calendarIcs';
import type { ChrononutritionPlan } from '../../domain/crononutrition';
import { sendLocalWebNotification, sendTelegramAlert } from '../../services/alerts';
import { loadByokCredentials } from '../../services/credentials';

interface RemindersPanelProps {
  todayKey: string;
  plan: ChrononutritionPlan;
  onOpenSettings: () => void;
}

export function RemindersPanel({ todayKey, plan, onOpenSettings }: RemindersPanelProps) {
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [sendingTg, setSendingTg] = useState(false);

  const creds = loadByokCredentials();
  const hasTelegram = Boolean(creds.telegramBotToken && creds.telegramChatId);

  const handleDownloadIcs = () => {
    const ics = generatePeriWorkoutIcs({ date: todayKey, plan });
    downloadIcsFile(ics, `glico-os-${todayKey}.ics`);
    setStatusMsg(`Calendario glico-os-${todayKey}.ics descargado para Apple / Google Calendar.`);
  };

  const handleWebPush = async () => {
    const summary =
      plan.dayType === 'TRAINING' && plan.windows[0]
        ? `Próxima ventana: ${plan.windows[0].title} (${plan.windows[0].startTime}–${plan.windows[0].endTime})`
        : 'Día de Descanso: meta 10.000–12.000 pasos con caminatas postprandiales.';
    const res = await sendLocalWebNotification('GLICO OS v2.0 — Recordatorio', summary);
    setStatusMsg(res.message);
  };

  const handleTelegram = async () => {
    setSendingTg(true);
    try {
      const lines =
        plan.dayType === 'TRAINING'
          ? plan.windows.map((w) => `• ${w.title}: ${w.startTime}-${w.endTime} (${w.carbsPrescription})`)
          : ['• Día de Descanso: -65g C, meta 10.000-12.000 pasos NEAT.'];

      const res = await sendTelegramAlert({
        botToken: creds.telegramBotToken,
        chatId: creds.telegramChatId,
        message: `GLICO OS (${todayKey}):\n${lines.join('\n')}`,
      });
      setStatusMsg(res.message);
    } finally {
      setSendingTg(false);
    }
  };

  return (
    <div className="space-y-3">
      <section className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-4">
        <div className="flex items-center gap-2">
          <CalendarPlus className="h-4 w-4 text-accentPrimary" aria-hidden="true" />
          <h2 className="text-sm font-bold text-textPrimary">Calendario iCalendar (.ics)</h2>
        </div>
        <p className="text-xs text-textMuted">
          Exporta tus ventanas horarias de hoy ({plan.dayType === 'TRAINING' ? `T0 = ${plan.workoutTime}` : 'Caminatas NEAT'}) en un archivo estándar <span className="font-mono">.ics</span> a costo $0.
        </p>
        <button
          type="button"
          onClick={handleDownloadIcs}
          className="cockpit-transition inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-accentPrimary px-4 text-xs font-bold text-canvas hover:brightness-110"
        >
          <CalendarPlus className="h-4 w-4" aria-hidden="true" />
          Exportar Ventanas (.ics)
        </button>
      </section>

      <section className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-4">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-protein" aria-hidden="true" />
          <h2 className="text-sm font-bold text-textPrimary">Notificaciones Locales & Telegram</h2>
        </div>

        <button
          type="button"
          onClick={() => void handleWebPush()}
          className="cockpit-transition inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-borderSubtle bg-elevated px-4 text-xs font-semibold text-textPrimary hover:border-protein/60"
        >
          <Bell className="h-4 w-4 text-protein" aria-hidden="true" />
          Probar Notificación Web Local ($0)
        </button>

        {hasTelegram ? (
          <button
            type="button"
            disabled={sendingTg}
            onClick={() => void handleTelegram()}
            className="cockpit-transition inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-accentAction px-4 text-xs font-bold text-canvas hover:brightness-110 disabled:opacity-60"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            {sendingTg ? 'Enviando...' : 'Enviar Agenda de Hoy a Telegram'}
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenSettings}
            className="min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-4 text-xs font-medium text-textMuted hover:text-textPrimary"
          >
            Vincular Telegram Bot en Ajustes BYOK (opcional)
          </button>
        )}
      </section>

      {statusMsg && (
        <p role="status" className="rounded-xl border border-borderSubtle bg-surface p-3 text-xs font-medium text-accentAction">
          {statusMsg}
        </p>
      )}
    </div>
  );
}
