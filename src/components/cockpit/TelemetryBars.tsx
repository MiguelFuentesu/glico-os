import { useState } from 'react';
import { Footprints, Flame, HeartPulse, RefreshCw } from 'lucide-react';
import type { MacroTotals } from '../../domain/macros';
import type { MacroTargets } from '../../types/core';

interface TelemetryBarsProps {
  consumed: MacroTotals;
  targets: MacroTargets;
  stepsCompleted: number;
  cardioZone2CompletedMin: number;
  onAddSteps: (delta: number) => void;
  onSyncDeviceSteps?: () => Promise<{ ok: boolean; message: string }>;
  onAddZone2: (delta: number) => void;
}

interface MacroBarProps {
  label: string;
  current: number;
  target: number;
  unit: string;
  barClass: string;
  textClass: string;
}

function MacroBar({ label, current, target, unit, barClass, textClass }: MacroBarProps) {
  const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between text-xs">
        <span className={`font-semibold ${textClass}`}>{label}</span>
        <span className="tabular-nums font-mono text-textPrimary">
          {current.toFixed(1)}
          <span className="text-textMuted">
            {' '}
            / {target} {unit}
          </span>
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-elevated">
        <div
          className={`cockpit-transition h-full rounded-full ${barClass}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function TelemetryBars({
  consumed,
  targets,
  stepsCompleted,
  cardioZone2CompletedMin,
  onAddSteps,
  onSyncDeviceSteps,
  onAddZone2,
}: TelemetryBarsProps) {
  const [syncingSteps, setSyncingSteps] = useState(false);
  const [stepNotice, setStepNotice] = useState<string | null>(null);
  const kcalRemaining = Math.max(0, targets.calories - consumed.calories);
  const kcalPct =
    targets.calories > 0 ? Math.min(100, Math.round((consumed.calories / targets.calories) * 100)) : 0;
  const stepsPct =
    targets.stepsTarget > 0
      ? Math.min(100, Math.round((stepsCompleted / targets.stepsTarget) * 100))
      : 100;
  const zone2Pct =
    targets.cardioZone2Minutes > 0
      ? Math.min(100, Math.round((cardioZone2CompletedMin / targets.cardioZone2Minutes) * 100))
      : 100;

  return (
    <section
      aria-label="Telemetría de macronutrientes y NEAT"
      className="space-y-4 rounded-2xl border border-borderSubtle bg-surface p-4"
    >
      <div className="flex items-center justify-between border-b border-borderSubtle pb-3">
        <div className="flex items-center gap-2">
          <Flame className="h-4 w-4 text-accentPrimary" aria-hidden="true" />
          <span className="text-xs font-semibold uppercase tracking-wider text-textMuted">
            Energía Diaria
          </span>
        </div>
        <div className="text-right">
          <span className="tabular-nums font-mono text-base font-bold text-textPrimary">
            {consumed.calories} / {targets.calories} kcal
          </span>
          <p className="tabular-nums font-mono text-[11px] text-textMuted">
            Restante: {kcalRemaining} kcal ({kcalPct}%)
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <MacroBar
          label="Proteínas"
          current={consumed.protein}
          target={targets.protein}
          unit="g"
          barClass="bg-protein"
          textClass="text-protein"
        />
        <MacroBar
          label="Carbohidratos"
          current={consumed.carbs}
          target={targets.carbs}
          unit="g"
          barClass="bg-carbs"
          textClass="text-carbs"
        />
        <MacroBar
          label="Grasas"
          current={consumed.fats}
          target={targets.fats}
          unit="g"
          barClass="bg-fats"
          textClass="text-fats"
        />
      </div>

      <div className="grid grid-cols-2 gap-3 border-t border-borderSubtle pt-3">
        <div className="rounded-xl border border-borderSubtle bg-elevated/60 p-3">
          <div className="flex items-center justify-between text-xs text-textMuted">
            <span className="inline-flex items-center gap-1 font-medium">
              <Footprints className="h-3.5 w-3.5 text-accentAction" aria-hidden="true" />
              Pasos NEAT
            </span>
            <span className="tabular-nums font-mono text-[11px]">{stepsPct}%</span>
          </div>
          <p className="tabular-nums mt-1 font-mono text-sm font-bold text-textPrimary">
            {stepsCompleted.toLocaleString('es-CL')}
            <span className="text-xs font-normal text-textMuted">
              {' '}
              / {targets.stepsTarget.toLocaleString('es-CL')}
            </span>
          </p>
          <div className="mt-2 flex gap-1.5">
            <button
              type="button"
              onClick={() => onAddSteps(1000)}
              className="cockpit-transition min-h-[44px] flex-1 rounded-lg border border-borderSubtle bg-surface px-2 font-mono text-[11px] font-semibold text-accentAction hover:border-accentAction/60"
            >
              +1.000
            </button>
            {onSyncDeviceSteps && (
              <button
                type="button"
                disabled={syncingSteps}
                aria-label="Sincronizar pasos del teléfono"
                onClick={async () => {
                  setSyncingSteps(true);
                  setStepNotice(null);
                  try {
                    const res = await onSyncDeviceSteps();
                    setStepNotice(res.message);
                  } finally {
                    setSyncingSteps(false);
                  }
                }}
                className="cockpit-transition inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-borderSubtle bg-surface px-2 text-protein hover:border-protein/60 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-4 w-4 ${syncingSteps ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
              </button>
            )}
          </div>
          {stepNotice && (
            <p className="mt-1.5 text-[10px] leading-snug text-textMuted">{stepNotice}</p>
          )}
        </div>

        <div className="rounded-xl border border-borderSubtle bg-elevated/60 p-3">
          <div className="flex items-center justify-between text-xs text-textMuted">
            <span className="inline-flex items-center gap-1 font-medium">
              <HeartPulse className="h-3.5 w-3.5 text-protein" aria-hidden="true" />
              Zona 2
            </span>
            <span className="tabular-nums font-mono text-[11px]">{zone2Pct}%</span>
          </div>
          <p className="tabular-nums mt-1 font-mono text-sm font-bold text-textPrimary">
            {cardioZone2CompletedMin}
            <span className="text-xs font-normal text-textMuted">
              {' '}
              / {targets.cardioZone2Minutes} min
            </span>
          </p>
          <button
            type="button"
            onClick={() => onAddZone2(5)}
            className="cockpit-transition mt-2 min-h-[44px] w-full rounded-lg border border-borderSubtle bg-surface px-2 font-mono text-xs font-semibold text-protein hover:border-protein/60"
          >
            +5 min
          </button>
        </div>
      </div>
    </section>
  );
}
