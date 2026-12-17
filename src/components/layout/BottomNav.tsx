import { Activity, BookOpen, Gauge, Package, Plus } from 'lucide-react';

export type AppTab = 'cockpit' | 'registry' | 'pantry' | 'telemetry';

interface BottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenQuickAdd: () => void;
}

export function BottomNav({ activeTab, onSelectTab, onOpenQuickAdd }: BottomNavProps) {
  const navButtonClass = (tab: AppTab) =>
    [
      'cockpit-transition flex min-h-[44px] min-w-[44px] flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[11px] font-medium',
      activeTab === tab
        ? 'text-accentPrimary'
        : 'text-textMuted hover:text-textPrimary',
    ].join(' ');

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-borderSubtle bg-canvas/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <div className="mx-auto flex max-w-md items-center justify-between gap-1 px-2 py-1.5">
        <button
          type="button"
          onClick={() => onSelectTab('cockpit')}
          aria-current={activeTab === 'cockpit' ? 'page' : undefined}
          className={navButtonClass('cockpit')}
        >
          <Gauge className="h-5 w-5" aria-hidden="true" />
          <span>Cockpit</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('registry')}
          aria-current={activeTab === 'registry' ? 'page' : undefined}
          className={navButtonClass('registry')}
        >
          <BookOpen className="h-5 w-5" aria-hidden="true" />
          <span>Registro</span>
        </button>

        <button
          type="button"
          onClick={onOpenQuickAdd}
          aria-label="Registrar comida"
          className="cockpit-transition flex min-h-[48px] min-w-[52px] shrink-0 items-center justify-center rounded-2xl bg-accentPrimary px-3 text-canvas shadow-sm hover:brightness-110 active:scale-95"
        >
          <Plus className="h-6 w-6 stroke-[2.5]" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('pantry')}
          aria-current={activeTab === 'pantry' ? 'page' : undefined}
          className={navButtonClass('pantry')}
        >
          <Package className="h-5 w-5" aria-hidden="true" />
          <span>Despensa</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('telemetry')}
          aria-current={activeTab === 'telemetry' ? 'page' : undefined}
          className={navButtonClass('telemetry')}
        >
          <Activity className="h-5 w-5" aria-hidden="true" />
          <span>Telemetría</span>
        </button>
      </div>
    </nav>
  );
}
