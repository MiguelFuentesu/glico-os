import { Dumbbell, Moon } from 'lucide-react';
import type { DayType } from '../../types/core';

interface DayTypeToggleProps {
  dayType: DayType;
  onChange: (nextType: DayType) => void;
}

export function DayTypeToggle({ dayType, onChange }: DayTypeToggleProps) {
  return (
    <div
      role="group"
      aria-label="Selector de tipo de día"
      className="grid grid-cols-2 gap-2 rounded-2xl border border-borderSubtle bg-surface p-1.5"
    >
      <button
        type="button"
        onClick={() => onChange('TRAINING')}
        aria-pressed={dayType === 'TRAINING'}
        className={[
          'cockpit-transition flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 text-xs font-bold',
          dayType === 'TRAINING'
            ? 'bg-accentPrimary text-canvas'
            : 'bg-transparent text-textMuted hover:text-textPrimary',
        ].join(' ')}
      >
        <Dumbbell className="h-4 w-4" aria-hidden="true" />
        Día de Pesas
      </button>

      <button
        type="button"
        onClick={() => onChange('REST')}
        aria-pressed={dayType === 'REST'}
        className={[
          'cockpit-transition flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 text-xs font-bold',
          dayType === 'REST'
            ? 'bg-accentAction text-canvas'
            : 'bg-transparent text-textMuted hover:text-textPrimary',
        ].join(' ')}
      >
        <Moon className="h-4 w-4" aria-hidden="true" />
        Día de Descanso
      </button>
    </div>
  );
}
