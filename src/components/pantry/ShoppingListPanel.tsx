import { CheckCircle2, ShoppingCart } from 'lucide-react';
import type { ShoppingAisleGroup } from '../../domain/pantry';

interface ShoppingListPanelProps {
  groups: ShoppingAisleGroup[];
  onRestockItem: (pantryItemId: string, addedGrams: number) => Promise<void>;
}

export function ShoppingListPanel({ groups, onRestockItem }: ShoppingListPanelProps) {
  const totalItems = groups.reduce((sum, g) => sum + g.items.length, 0);

  if (totalItems === 0) {
    return (
      <div className="rounded-2xl border border-borderSubtle bg-surface p-6 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-elevated text-accentAction">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <h3 className="mt-3 text-sm font-bold text-textPrimary">Lista de Compras al Día</h3>
        <p className="mt-1 text-xs text-textMuted">
          Ningún ítem de tu despensa está bajo el umbral crítico del 20%. Cuando consumas stock, aparecerán aquí agrupados por pasillo.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-2xl border border-borderSubtle bg-surface px-4 py-3">
        <div className="flex items-center gap-2">
          <ShoppingCart className="h-4 w-4 text-accentPrimary" aria-hidden="true" />
          <h2 className="text-sm font-bold text-textPrimary">Lista Predictiva (7 días)</h2>
        </div>
        <span className="tabular-nums font-mono text-xs font-bold text-alert">
          {totalItems} por reponer
        </span>
      </div>

      {groups.map((group) => (
        <section
          key={group.aisle}
          aria-label={`Pasillo ${group.label}`}
          className="space-y-2 rounded-2xl border border-borderSubtle bg-surface p-4"
        >
          <h3 className="text-xs font-bold uppercase tracking-wider text-accentPrimary">
            {group.label} ({group.items.length})
          </h3>

          <div className="space-y-2">
            {group.items.map((item) => (
              <div
                key={item.pantryItemId}
                className="flex items-center justify-between gap-2 rounded-xl border border-borderSubtle bg-elevated/60 p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-textPrimary">{item.foodName}</p>
                  <p className="tabular-nums mt-0.5 font-mono text-[11px] text-textMuted">
                    Quedan {item.currentStockGrams} g ({item.stockPercent}%) · Consumo 7d:{' '}
                    {item.avgWeeklyConsumptionGrams} g
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void onRestockItem(item.pantryItemId, item.suggestedRestockGrams)}
                  className="cockpit-transition tabular-nums min-h-[44px] shrink-0 rounded-xl bg-accentAction px-3 font-mono text-xs font-bold text-canvas hover:brightness-110"
                >
                  +{item.suggestedRestockGrams} g
                </button>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
