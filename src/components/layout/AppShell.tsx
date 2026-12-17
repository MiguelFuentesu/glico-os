import type { ReactNode } from 'react';
import { Settings, ShieldCheck } from 'lucide-react';
import { BottomNav, type AppTab } from './BottomNav';

interface AppShellProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenQuickAdd: () => void;
  onOpenSettings: () => void;
  dateLabel: string;
  children: ReactNode;
}

export function AppShell({
  activeTab,
  onSelectTab,
  onOpenQuickAdd,
  onOpenSettings,
  dateLabel,
  children,
}: AppShellProps) {
  return (
    <div className="min-h-[100dvh] w-full overflow-x-hidden bg-canvas text-textPrimary">
      <div className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col pb-[calc(6rem+env(safe-area-inset-bottom)+var(--keyboard-inset,0px))]">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-borderSubtle bg-canvas/95 px-4 pb-2.5 pt-[calc(0.625rem+env(safe-area-inset-top))] backdrop-blur">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-borderSubtle bg-surface font-mono text-xs font-bold text-accentPrimary">
              G2
            </span>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-textPrimary">
                GLICO OS <span className="font-mono text-xs text-accentPrimary">v2.0</span>
              </h1>
              <p className="font-mono text-[11px] tabular-nums text-textMuted">{dateLabel}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full border border-borderSubtle bg-surface px-2.5 py-1 text-[11px] font-medium text-accentAction">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Local-First
            </span>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Abrir ajustes de perfil, metas y lista negra"
              className="cockpit-transition flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-borderSubtle bg-surface text-textMuted hover:border-accentPrimary/50 hover:text-textPrimary"
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 pt-4">{children}</main>
      </div>

      <BottomNav
        activeTab={activeTab}
        onSelectTab={onSelectTab}
        onOpenQuickAdd={onOpenQuickAdd}
      />
    </div>
  );
}
