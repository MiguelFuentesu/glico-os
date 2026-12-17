import { Package, Sparkles } from 'lucide-react';
import { ViewStateWrapper } from '../components/common/ViewStateWrapper';

interface PantryPlaceholderViewProps {
  isLoading: boolean;
  pantryCount: number;
}

export function PantryPlaceholderView({
  isLoading,
  pantryCount,
}: PantryPlaceholderViewProps) {
  return (
    <ViewStateWrapper
      isLoading={isLoading}
      isEmpty={pantryCount === 0}
      emptyTitle="Despensa Viva y Chef Tetris (Fase 3)"
      emptyDescription="En la Fase 3 aquí gestionarás tu stock en gramos con alertas <20%, lista predictiva por pasillos y recetas heurísticas/IA."
      emptyAction={
        <div className="inline-flex items-center gap-2 rounded-xl border border-borderSubtle bg-elevated px-3.5 py-2 text-xs font-medium text-textMuted">
          <Sparkles className="h-4 w-4 text-accentPrimary" aria-hidden="true" />
          Fase 2 Ojo Biónico activa · Próximo paso: Fase 3 Despensa
        </div>
      }
    >
      <div className="rounded-2xl border border-borderSubtle bg-surface p-4">
        <div className="flex items-center gap-2">
          <Package className="h-4 w-4 text-accentPrimary" aria-hidden="true" />
          <h2 className="text-sm font-bold text-textPrimary">Inventario en Despensa</h2>
        </div>
        <p className="tabular-nums mt-2 font-mono text-sm text-textMuted">
          {pantryCount} ítems registrados.
        </p>
      </div>
    </ViewStateWrapper>
  );
}
