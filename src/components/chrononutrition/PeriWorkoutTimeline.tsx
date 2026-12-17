import { CalendarPlus, CheckSquare, Square, Droplets, Zap, ShieldCheck, Footprints } from 'lucide-react';
import { downloadIcsFile, generatePeriWorkoutIcs } from '../../domain/calendarIcs';
import { getLocalDateKey } from '../../db/database';
import type { ChrononutritionPlan } from '../../domain/crononutrition';
import type { PeriWorkoutChecklist } from '../../types/core';

interface PeriWorkoutTimelineProps {
  plan: ChrononutritionPlan;
  checklist: PeriWorkoutChecklist;
  onToggleChecklist: (key: keyof PeriWorkoutChecklist) => void;
}

export function PeriWorkoutTimeline({
  plan,
  checklist,
  onToggleChecklist,
}: PeriWorkoutTimelineProps) {
  if (plan.dayType === 'REST' && plan.restProtocol) {
    return (
      <section
        aria-label="Protocolo de día de descanso"
        className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-textPrimary">Protocolo Día de Descanso (NEAT)</h2>
          <span className="tabular-nums rounded-full border border-accentAction/30 bg-elevated px-2.5 py-0.5 font-mono text-[11px] font-semibold text-accentAction">
            -{plan.restProtocol.carbReductionGrams} g C / -{plan.restProtocol.calorieReductionKcal} kcal
          </span>
        </div>

        <p className="text-xs leading-relaxed text-textMuted">{plan.restProtocol.guidance}</p>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-xl border border-borderSubtle bg-elevated/60 p-3">
            <span className="inline-flex items-center gap-1 font-semibold text-accentAction">
              <Footprints className="h-3.5 w-3.5" aria-hidden="true" />
              Meta NEAT
            </span>
            <p className="tabular-nums mt-1 font-mono font-bold text-textPrimary">
              {plan.restProtocol.neatStepsRange}
            </p>
          </div>
          <div className="rounded-xl border border-borderSubtle bg-elevated/60 p-3">
            <span className="font-semibold text-protein">Caminata postprandial</span>
            <p className="tabular-nums mt-1 font-mono font-bold text-textPrimary">
              {plan.restProtocol.postprandialWalkMin}
            </p>
          </div>
        </div>
      </section>
    );
  }

  const checklistItems: Array<{
    key: keyof PeriWorkoutChecklist;
    label: string;
    detail: string;
  }> = [
    {
      key: 'preCarbsAndSalt',
      label: 'Pre-entreno: carbos alto IG + 1.000 mg Na',
      detail: '40–50 g C, <2 g grasa/fibra, ~2,5 g sal en 400–500 ml agua',
    },
    {
      key: 'intraHydration',
      label: 'Intra-entreno: hidratación + electrolitos 0 g C',
      detail: '700–1.000 ml agua mineralizada sin azúcar',
    },
    {
      key: 'postOnTime',
      label: 'Post-entreno crítico a tiempo (+15 a 45 min)',
      detail: '70–80 g carbos complejos + 50 g proteína + 10–15 g grasa',
    },
    {
      key: 'zone2Completed',
      label: 'Cardio Zona 2 completado',
      detail: 'Meta de sesión aeróbica suave cumplida',
    },
  ];

  return (
    <section
      aria-label="Ventanas dinámicas de crononutrición"
      className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-textPrimary">Crononutrición Peri-Entreno</h2>
        <div className="flex items-center gap-2">
          <span className="tabular-nums font-mono text-xs text-accentPrimary">
            T0 = {plan.workoutTime} ({plan.workoutDurationMin}m)
          </span>
          <button
            type="button"
            onClick={() => {
              const dateKey = getLocalDateKey();
              downloadIcsFile(
                generatePeriWorkoutIcs({ date: dateKey, plan }),
                `glico-os-${dateKey}.ics`
              );
            }}
            aria-label="Exportar ventanas de hoy a calendario .ics"
            className="cockpit-transition inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-borderSubtle bg-elevated px-2.5 font-mono text-[11px] font-semibold text-textPrimary hover:border-accentPrimary/60"
          >
            <CalendarPlus className="h-3.5 w-3.5 text-accentPrimary" aria-hidden="true" />
            .ics
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        {plan.windows.map((w) => {
          const Icon =
            w.id === 'PRE_WORKOUT' ? Zap : w.id === 'INTRA_WORKOUT' ? Droplets : ShieldCheck;
          const accentText =
            w.id === 'PRE_WORKOUT'
              ? 'text-accentPrimary'
              : w.id === 'INTRA_WORKOUT'
                ? 'text-protein'
                : 'text-accentAction';

          return (
            <article
              key={w.id}
              className="rounded-xl border border-borderSubtle bg-elevated/60 p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Icon className={`h-4 w-4 shrink-0 ${accentText}`} aria-hidden="true" />
                  <h3 className="text-xs font-bold text-textPrimary">{w.title}</h3>
                </div>
                <span className={`tabular-nums font-mono text-xs font-bold ${accentText}`}>
                  {w.startTime}–{w.endTime}
                </span>
              </div>

              <div className="mt-2 grid grid-cols-1 gap-1 text-[11px] text-textMuted">
                <p>
                  <span className="font-semibold text-textPrimary">Macros:</span>{' '}
                  {w.carbsPrescription} · {w.proteinPrescription} · {w.fatsPrescription}
                </p>
                <p>
                  <span className="font-semibold text-textPrimary">Hidratación/Na:</span>{' '}
                  {w.hydrationAndSodium}
                </p>
              </div>
            </article>
          );
        })}
      </div>

      <div className="border-t border-borderSubtle pt-3">
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-textMuted">
          Checklist Peri-Entreno
        </h3>
        <div className="space-y-1.5">
          {checklistItems.map((item) => {
            const checked = checklist[item.key];
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onToggleChecklist(item.key)}
                aria-pressed={checked}
                className="cockpit-transition flex min-h-[44px] w-full items-start gap-2.5 rounded-xl border border-borderSubtle bg-canvas/60 px-3 py-2 text-left hover:border-accentPrimary/40"
              >
                {checked ? (
                  <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-accentAction" aria-hidden="true" />
                ) : (
                  <Square className="mt-0.5 h-4 w-4 shrink-0 text-textMuted" aria-hidden="true" />
                )}
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-xs font-semibold ${
                      checked ? 'text-accentAction' : 'text-textPrimary'
                    }`}
                  >
                    {item.label}
                  </p>
                  <p className="text-[11px] text-textMuted">{item.detail}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
