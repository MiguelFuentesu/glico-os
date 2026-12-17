import { BatteryCharging } from 'lucide-react';
import type { DayType } from '../../types/core';

interface PostWorkoutEnergyPickerProps {
  dayType: DayType;
  score?: 1 | 2 | 3 | 4 | 5;
  onSelect: (score: 1 | 2 | 3 | 4 | 5) => void;
}

const SCORE_LABELS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'Crash / Fatiga extrema',
  2: 'Energía baja',
  3: 'Estable / Neutro',
  4: 'Óptimo / Claridad mental',
  5: 'Rendimiento máximo',
};

export function PostWorkoutEnergyPicker({
  dayType,
  score,
  onSelect,
}: PostWorkoutEnergyPickerProps) {
  if (dayType === 'REST') return null;

  const scores: Array<1 | 2 | 3 | 4 | 5> = [1, 2, 3, 4, 5];

  return (
    <section
      aria-label="Termómetro de Energía Post-Entreno"
      className="rounded-2xl border border-borderSubtle bg-surface p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BatteryCharging className="h-4 w-4 text-accentAction" aria-hidden="true" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-textMuted">
            Energía Post-Entreno (60m)
          </h2>
        </div>
        {score && (
          <span className="tabular-nums font-mono text-xs font-semibold text-accentAction">
            {score}/5 · {SCORE_LABELS[score]}
          </span>
        )}
      </div>

      <div className="mt-3 grid grid-cols-5 gap-2">
        {scores.map((value) => {
          const active = score === value;
          return (
            <button
              key={value}
              type="button"
              onClick={() => onSelect(value)}
              aria-pressed={active}
              aria-label={`Energía post-entreno ${value} de 5: ${SCORE_LABELS[value]}`}
              className={[
                'cockpit-transition tabular-nums flex min-h-[44px] items-center justify-center rounded-xl border font-mono text-sm font-bold',
                active
                  ? value >= 4
                    ? 'border-accentAction bg-accentAction text-canvas'
                    : value <= 2
                      ? 'border-alert bg-alert text-canvas'
                      : 'border-accentPrimary bg-accentPrimary text-canvas'
                  : 'border-borderSubtle bg-elevated text-textPrimary hover:border-accentPrimary/50',
              ].join(' ')}
            >
              {value}
            </button>
          );
        })}
      </div>
    </section>
  );
}
