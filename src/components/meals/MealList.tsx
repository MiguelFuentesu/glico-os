import { Pencil, Trash2, Utensils } from 'lucide-react';
import type { MealEntry, MealWindow } from '../../types/core';

interface MealListProps {
  entries: MealEntry[];
  onEdit: (entry: MealEntry) => void;
  onDelete: (id: string) => void;
  onAddNew: () => void;
}

const WINDOW_LABELS: Record<MealWindow, string> = {
  BREAKFAST: 'Desayuno',
  PRE_WORKOUT: 'Pre-Entreno',
  INTRA_WORKOUT: 'Intra-Entreno',
  POST_WORKOUT: 'Post-Entreno',
  LUNCH: 'Almuerzo',
  DINNER: 'Cena',
  SNACK: 'Snack',
};

export function MealList({ entries, onEdit, onDelete, onAddNew }: MealListProps) {
  if (entries.length === 0) {
    return (
      <div className="rounded-2xl border border-borderSubtle bg-surface p-5 text-center">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-elevated text-textMuted">
          <Utensils className="h-5 w-5" aria-hidden="true" />
        </div>
        <h3 className="mt-2.5 text-sm font-bold text-textPrimary">Sin ingestas registradas hoy</h3>
        <p className="mt-1 text-xs text-textMuted">
          Usa el botón + o registra desde el catálogo limpio para cargar tu Esponja de Glucógeno.
        </p>
        <button
          type="button"
          onClick={onAddNew}
          className="cockpit-transition mt-3 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-accentPrimary px-4 text-xs font-bold text-canvas hover:brightness-110"
        >
          Registrar primera ingesta
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {entries.map((entry) => (
        <article
          key={entry.id}
          className="flex items-center justify-between gap-2 rounded-2xl border border-borderSubtle bg-surface px-3.5 py-3"
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="tabular-nums font-mono text-[11px] font-semibold text-accentPrimary">
                {entry.timestamp}
              </span>
              <span className="rounded-md bg-elevated px-1.5 py-0.5 text-[10px] font-medium text-textMuted">
                {WINDOW_LABELS[entry.window]}
              </span>
            </div>
            <p className="mt-0.5 truncate text-sm font-semibold text-textPrimary">
              {entry.foodName}
            </p>
            <p className="tabular-nums mt-0.5 font-mono text-[11px] text-textMuted">
              {entry.grams} g · {entry.calculatedMacros.calories} kcal ·{' '}
              <span className="text-protein">{entry.calculatedMacros.protein}P</span>{' '}
              <span className="text-carbs">{entry.calculatedMacros.carbs}C</span>{' '}
              <span className="text-fats">{entry.calculatedMacros.fats}G</span>
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => onEdit(entry)}
              aria-label={`Editar ${entry.foodName}`}
              className="cockpit-transition flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-borderSubtle bg-elevated text-textMuted hover:text-textPrimary"
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(entry.id)}
              aria-label={`Eliminar ${entry.foodName}`}
              className="cockpit-transition flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-borderSubtle bg-elevated text-alert hover:border-alert/60"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
