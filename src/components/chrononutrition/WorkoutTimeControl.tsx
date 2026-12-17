import { Clock, RotateCcw } from 'lucide-react';
import type { DayType } from '../../types/core';

interface WorkoutTimeControlProps {
  dayType: DayType;
  activeWorkoutTime: string;
  defaultWorkoutTime: string;
  isOverridden: boolean;
  onChangeTime: (hhmm: string) => void;
  onResetTime: () => void;
}

export function WorkoutTimeControl({
  dayType,
  activeWorkoutTime,
  defaultWorkoutTime,
  isOverridden,
  onChangeTime,
  onResetTime,
}: WorkoutTimeControlProps) {
  if (dayType === 'REST') return null;

  return (
    <div className="flex items-center justify-between gap-2 rounded-2xl border border-borderSubtle bg-surface px-4 py-3">
      <div className="flex items-center gap-2.5">
        <Clock className="h-4 w-4 shrink-0 text-accentPrimary" aria-hidden="true" />
        <div>
          <p className="text-xs font-semibold text-textPrimary">Hora de Entreno Hoy</p>
          <p className="text-[11px] text-textMuted">
            {isOverridden
              ? `Override activo (base ${defaultWorkoutTime})`
              : 'Recalcula ventanas Pre/Intra/Post'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <input
          type="time"
          aria-label="Hora de entrenamiento de hoy"
          value={activeWorkoutTime}
          onChange={(e) => {
            if (e.target.value) onChangeTime(e.target.value);
          }}
          className="tabular-nums min-h-[44px] rounded-xl border border-borderSubtle bg-elevated px-2.5 font-mono text-sm font-semibold text-textPrimary focus:border-accentPrimary focus:outline-none"
        />
        {isOverridden && (
          <button
            type="button"
            onClick={onResetTime}
            aria-label="Restaurar hora de entreno por defecto"
            className="cockpit-transition flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-borderSubtle bg-elevated text-textMuted hover:text-textPrimary"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
