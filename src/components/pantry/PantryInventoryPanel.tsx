import { useState, type FormEvent } from 'react';
import { AlertTriangle, Package, Plus, Sparkles, Trash2 } from 'lucide-react';
import { AISLE_LABELS_ES, getStockHealth, getStockPercent } from '../../domain/pantry';
import { pantryItemFormSchema } from '../../types/schemas';
import type { FoodItem, PantryItem } from '../../types/core';

interface PantryInventoryPanelProps {
  pantry: PantryItem[];
  foods: FoodItem[];
  onUpsertItem: (input: {
    food: FoodItem;
    currentStockGrams: number;
    initialStockGrams: number;
    lowStockThresholdPercent: number;
    autoAddToShoppingList: boolean;
  }) => Promise<void>;
  onRestockItem: (pantryItemId: string, addedGrams: number) => Promise<void>;
  onDeleteItem: (pantryItemId: string) => Promise<void>;
  onLoadSuggestedStaples: () => Promise<number>;
}

export function PantryInventoryPanel({
  pantry,
  foods,
  onUpsertItem,
  onRestockItem,
  onDeleteItem,
  onLoadSuggestedStaples,
}: PantryInventoryPanelProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [foodId, setFoodId] = useState(foods[0]?.id ?? '');
  const [stockGrams, setStockGrams] = useState('500');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const selectedFood = foods.find((f) => f.id === foodId) ?? foods[0];
    if (!selectedFood) {
      setErrorMsg('No hay alimentos en el catálogo.');
      return;
    }

    const parsed = pantryItemFormSchema.safeParse({
      foodId: selectedFood.id,
      currentStockGrams: stockGrams,
      initialStockGrams: stockGrams,
      lowStockThresholdPercent: 20,
      autoAddToShoppingList: true,
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Cantidad inválida.');
      return;
    }

    setSaving(true);
    try {
      await onUpsertItem({
        food: selectedFood,
        currentStockGrams: parsed.data.currentStockGrams,
        initialStockGrams: parsed.data.initialStockGrams,
        lowStockThresholdPercent: parsed.data.lowStockThresholdPercent,
        autoAddToShoppingList: parsed.data.autoAddToShoppingList,
      });
      setFormOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const lowCount = pantry.filter((item) => getStockHealth(item) === 'CRITICAL').length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-borderSubtle bg-surface px-4 py-3">
        <div>
          <h2 className="text-sm font-bold text-textPrimary">Despensa Viva</h2>
          <p className="tabular-nums font-mono text-[11px] text-textMuted">
            {pantry.length} ítems ·{' '}
            <span className={lowCount > 0 ? 'font-semibold text-alert' : 'text-accentAction'}>
              {lowCount} bajo 20%
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFormOpen((prev) => !prev)}
          className="cockpit-transition inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-accentPrimary px-3 text-xs font-bold text-canvas hover:brightness-110"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Agregar Stock
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="space-y-3 rounded-2xl border border-accentPrimary/40 bg-surface p-4"
        >
          <label className="block">
            <span className="text-xs font-medium text-textMuted">Alimento del catálogo</span>
            <select
              value={foodId}
              onChange={(e) => setFoodId(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 text-xs text-textPrimary"
            >
              {foods.map((food) => (
                <option key={food.id} value={food.id}>
                  {food.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-textMuted">Stock disponible (gramos)</span>
            <input
              type="number"
              min="0"
              max="50000"
              value={stockGrams}
              onChange={(e) => setStockGrams(e.target.value)}
              required
              className="tabular-nums mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 font-mono text-sm text-textPrimary"
            />
          </label>

          {errorMsg && (
            <p role="alert" className="text-xs text-alert">
              {errorMsg}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="min-h-[44px] rounded-xl border border-borderSubtle bg-elevated text-xs font-semibold text-textPrimary"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] rounded-xl bg-accentAction text-xs font-bold text-canvas hover:brightness-110"
            >
              {saving ? 'Guardando...' : 'Guardar en Despensa'}
            </button>
          </div>
        </form>
      )}

      {pantry.length === 0 ? (
        <div className="rounded-2xl border border-borderSubtle bg-surface p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-elevated text-accentPrimary">
            <Package className="h-6 w-6" aria-hidden="true" />
          </div>
          <h3 className="mt-3 text-sm font-bold text-textPrimary">Despensa vacía</h3>
          <p className="mt-1 text-xs text-textMuted">
            Agrega alimentos manualmente o carga los básicos limpios sugeridos para activar el descuento automático y el Chef Tetris.
          </p>
          <button
            type="button"
            onClick={() => void onLoadSuggestedStaples()}
            className="cockpit-transition mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-accentAction px-4 text-xs font-bold text-canvas hover:brightness-110"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Cargar despensa base sugerida
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {pantry.map((item) => {
            const pct = getStockPercent(item);
            const clamped = Math.max(0, Math.min(100, pct));
            const health = getStockHealth(item);
            const barColor =
              health === 'CRITICAL'
                ? 'bg-alert'
                : health === 'LOW'
                  ? 'bg-accentPrimary'
                  : 'bg-accentAction';
            const badgeText =
              health === 'CRITICAL'
                ? 'text-alert'
                : health === 'LOW'
                  ? 'text-accentPrimary'
                  : 'text-accentAction';

            return (
              <article
                key={item.id}
                className="space-y-2.5 rounded-2xl border border-borderSubtle bg-surface p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-textMuted">
                      {AISLE_LABELS_ES[item.aisle]}
                    </span>
                    <h3 className="truncate text-sm font-bold text-textPrimary">{item.foodName}</h3>
                  </div>

                  <div className="text-right">
                    <span className={`tabular-nums font-mono text-xs font-bold ${badgeText}`}>
                      {pct}%
                    </span>
                    <p className="tabular-nums font-mono text-[11px] text-textMuted">
                      {item.currentStockGrams} / {item.initialStockGrams} g
                    </p>
                  </div>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-elevated">
                  <div
                    className={`cockpit-transition h-full rounded-full ${barColor}`}
                    style={{ width: `${clamped}%` }}
                  />
                </div>

                {health === 'CRITICAL' && (
                  <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-alert">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    Stock crítico (≤ {item.lowStockThresholdPercent}%) · Promovido a Lista de Compras
                  </p>
                )}

                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void onRestockItem(item.id, 250)}
                      className="min-h-[44px] rounded-xl border border-borderSubtle bg-elevated px-3 font-mono text-xs font-semibold text-accentAction hover:border-accentAction/60"
                    >
                      +250 g
                    </button>
                    <button
                      type="button"
                      onClick={() => void onRestockItem(item.id, 500)}
                      className="min-h-[44px] rounded-xl border border-borderSubtle bg-elevated px-3 font-mono text-xs font-semibold text-protein hover:border-protein/60"
                    >
                      +500 g
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => void onDeleteItem(item.id)}
                    aria-label={`Eliminar ${item.foodName} de despensa`}
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-borderSubtle bg-elevated text-alert hover:border-alert/60"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
