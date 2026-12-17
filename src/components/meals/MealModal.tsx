import { useMemo, useState, type FormEvent } from 'react';
import { Search, Star, X } from 'lucide-react';
import { calculateMacrosForGrams } from '../../domain/macros';
import { getCurrentHHMM } from '../../db/database';
import { mealEntryFormSchema } from '../../types/schemas';
import type { FoodItem, MealEntry, MealWindow, PantryItem } from '../../types/core';

interface MealModalProps {
  isOpen: boolean;
  foods: FoodItem[];
  pantryItems?: PantryItem[];
  editingEntry: MealEntry | null;
  initialFoodId?: string;
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    food: FoodItem;
    grams: number;
    window: MealWindow;
    timestamp: string;
    deductFromPantry: boolean;
  }) => Promise<void>;
}

const WINDOW_OPTIONS: Array<{ value: MealWindow; label: string }> = [
  { value: 'BREAKFAST', label: 'Desayuno' },
  { value: 'PRE_WORKOUT', label: 'Pre-Entreno' },
  { value: 'INTRA_WORKOUT', label: 'Intra-Entreno' },
  { value: 'POST_WORKOUT', label: 'Post-Entreno' },
  { value: 'LUNCH', label: 'Almuerzo' },
  { value: 'DINNER', label: 'Cena' },
  { value: 'SNACK', label: 'Snack' },
];

export function MealModal({
  isOpen,
  foods,
  pantryItems = [],
  editingEntry,
  initialFoodId,
  onClose,
  onSave,
}: MealModalProps) {
  const [search, setSearch] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [foodId, setFoodId] = useState(
    editingEntry?.foodId ?? initialFoodId ?? foods[0]?.id ?? ''
  );
  const [grams, setGrams] = useState(String(editingEntry?.grams ?? 150));
  const [windowValue, setWindowValue] = useState<MealWindow>(
    editingEntry?.window ?? 'PRE_WORKOUT'
  );
  const [timestamp, setTimestamp] = useState(editingEntry?.timestamp ?? getCurrentHHMM());
  const [deductEnabled, setDeductEnabled] = useState<boolean>(
    editingEntry ? editingEntry.deductedFromPantry : true
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const filteredFoods = useMemo(() => {
    const q = search.trim().toLowerCase();
    return foods.filter((f) => {
      if (onlyFavorites && !f.isFavorite) return false;
      if (!q) return true;
      return f.name.toLowerCase().includes(q);
    });
  }, [foods, search, onlyFavorites]);

  const selectedFood = useMemo(
    () => foods.find((f) => f.id === foodId) ?? filteredFoods[0] ?? foods[0],
    [foods, filteredFoods, foodId]
  );

  const matchingPantryItem = useMemo(
    () => pantryItems.find((p) => p.foodId === selectedFood?.id) ?? null,
    [pantryItems, selectedFood?.id]
  );

  const previewMacros = useMemo(() => {
    if (!selectedFood) return null;
    const numericGrams = Number(grams);
    if (!Number.isFinite(numericGrams) || numericGrams <= 0) return null;
    return calculateMacrosForGrams(selectedFood.macrosPer100g, numericGrams);
  }, [selectedFood, grams]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!selectedFood) {
      setErrorMsg('No hay alimentos disponibles en el catálogo.');
      return;
    }

    const parsed = mealEntryFormSchema.safeParse({
      foodId: selectedFood.id,
      grams,
      window: windowValue,
      timestamp,
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Revisa los datos de la ingesta.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        id: editingEntry?.id,
        food: selectedFood,
        grams: parsed.data.grams,
        window: parsed.data.window,
        timestamp: parsed.data.timestamp,
        deductFromPantry: Boolean(matchingPantryItem) && deductEnabled,
      });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al guardar comida.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="meal-modal-title"
      className="fixed inset-0 z-50 flex flex-col items-center justify-end overflow-hidden bg-canvas/85 px-2 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-[calc(0.5rem+env(safe-area-inset-bottom)+var(--keyboard-inset,0px))] sm:justify-center"
    >
      <div className="flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-2xl border border-borderSubtle bg-surface text-textPrimary">
        <div className="flex shrink-0 items-center justify-between border-b border-borderSubtle px-4 py-3">
          <h2 id="meal-modal-title" className="text-base font-bold text-textPrimary">
            {editingEntry ? 'Editar Ingesta' : 'Registrar Ingesta'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-borderSubtle bg-elevated text-textMuted hover:text-textPrimary"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="modal-scroll-body flex-1 overflow-y-auto px-4 py-3">
          <form onSubmit={handleSubmit} className="space-y-3 pb-6">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-textMuted"
                aria-hidden="true"
              />
              <input
                type="search"
                placeholder="Buscar alimento..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas pl-9 pr-3 text-sm text-textPrimary placeholder:text-textMuted focus:border-accentPrimary focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setOnlyFavorites((prev) => !prev)}
              aria-pressed={onlyFavorites}
              aria-label="Filtrar favoritos"
              className={[
                'cockpit-transition flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border px-3',
                onlyFavorites
                  ? 'border-accentPrimary bg-accentPrimary text-canvas'
                  : 'border-borderSubtle bg-elevated text-textMuted',
              ].join(' ')}
            >
              <Star className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-textMuted">Alimento (por 100 g)</span>
            <select
              value={selectedFood?.id ?? ''}
              onChange={(e) => setFoodId(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 text-sm text-textPrimary focus:border-accentPrimary focus:outline-none"
            >
              {filteredFoods.map((food) => (
                <option key={food.id} value={food.id}>
                  {food.isFavorite ? '★ ' : ''}
                  {food.name} ({food.macrosPer100g.calories} kcal / {food.macrosPer100g.carbs}g C)
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-textMuted">Gramos (g)</span>
              <input
                type="number"
                step="1"
                min="1"
                max="3000"
                value={grams}
                onChange={(e) => setGrams(e.target.value)}
                required
                className="tabular-nums mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 font-mono text-sm text-textPrimary focus:border-accentPrimary focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-textMuted">Hora</span>
              <input
                type="time"
                value={timestamp}
                onChange={(e) => setTimestamp(e.target.value)}
                required
                className="tabular-nums mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 font-mono text-sm text-textPrimary focus:border-accentPrimary focus:outline-none"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-textMuted">Ventana Crononutricional</span>
            <select
              value={windowValue}
              onChange={(e) => setWindowValue(e.target.value as MealWindow)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 text-sm text-textPrimary focus:border-accentPrimary focus:outline-none"
            >
              {WINDOW_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          {previewMacros && (
            <div className="grid grid-cols-4 gap-2 rounded-xl border border-borderSubtle bg-elevated/70 p-2.5 text-center">
              <div>
                <p className="text-[10px] text-textMuted">Kcal</p>
                <p className="tabular-nums font-mono text-xs font-bold text-textPrimary">
                  {previewMacros.calories}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-protein">Prot</p>
                <p className="tabular-nums font-mono text-xs font-bold text-protein">
                  {previewMacros.protein}g
                </p>
              </div>
              <div>
                <p className="text-[10px] text-carbs">Carb</p>
                <p className="tabular-nums font-mono text-xs font-bold text-carbs">
                  {previewMacros.carbs}g
                </p>
              </div>
              <div>
                <p className="text-[10px] text-fats">Grasa</p>
                <p className="tabular-nums font-mono text-xs font-bold text-fats">
                  {previewMacros.fats}g
                </p>
              </div>
            </div>
          )}

          {matchingPantryItem && (
            <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-2 rounded-xl border border-borderSubtle bg-elevated/60 px-3 py-2">
              <span className="text-xs text-textPrimary">
                Descontar de Despensa{' '}
                <span className="tabular-nums font-mono text-textMuted">
                  (disp. {matchingPantryItem.currentStockGrams} g)
                </span>
              </span>
              <input
                type="checkbox"
                checked={deductEnabled}
                onChange={(e) => setDeductEnabled(e.target.checked)}
                className="h-5 w-5 accent-emerald-500"
              />
            </label>
          )}

          {errorMsg && (
            <p role="alert" className="text-xs font-medium text-alert">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="cockpit-transition min-h-[48px] w-full rounded-xl bg-accentAction px-4 py-3 text-sm font-bold text-canvas hover:brightness-110 disabled:opacity-60"
          >
            {saving ? 'Guardando...' : editingEntry ? 'Actualizar Ingesta' : 'Confirmar Ingesta'}
          </button>
        </form>
        </div>
      </div>
    </div>
  );
}
