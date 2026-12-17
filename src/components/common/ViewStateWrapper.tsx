import type { ReactNode } from 'react';
import { AlertCircle, Inbox, RotateCcw } from 'lucide-react';

interface ViewStateWrapperProps {
  isLoading: boolean;
  error?: string | null;
  onRetry?: () => void;
  isEmpty?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  skeleton?: ReactNode;
  children: ReactNode;
}

export function DefaultSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Cargando datos locales">
      <div className="h-40 animate-pulse rounded-2xl border border-borderSubtle bg-surface" />
      <div className="grid grid-cols-2 gap-3">
        <div className="h-24 animate-pulse rounded-2xl border border-borderSubtle bg-surface" />
        <div className="h-24 animate-pulse rounded-2xl border border-borderSubtle bg-surface" />
      </div>
      <div className="h-28 animate-pulse rounded-2xl border border-borderSubtle bg-surface" />
    </div>
  );
}

export function ViewStateWrapper({
  isLoading,
  error,
  onRetry,
  isEmpty = false,
  emptyTitle = 'Sin registros aún',
  emptyDescription = 'Agrega tu primer registro para comenzar.',
  emptyAction,
  skeleton,
  children,
}: ViewStateWrapperProps) {
  if (isLoading) {
    return <>{skeleton ?? <DefaultSkeleton />}</>;
  }

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-alert/40 bg-surface p-5 text-textPrimary"
      >
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-alert" aria-hidden="true" />
          <div className="flex-1">
            <h3 className="text-base font-semibold">No se pudo cargar esta vista</h3>
            <p className="mt-1 text-sm text-textMuted">{error}</p>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="cockpit-transition mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-borderSubtle bg-elevated px-4 py-2 text-sm font-semibold text-textPrimary"
              >
                <RotateCcw className="h-4 w-4 text-accentPrimary" aria-hidden="true" />
                Reintentar
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (isEmpty) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-borderSubtle bg-surface px-5 py-8 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-elevated text-textMuted">
          <Inbox className="h-6 w-6" aria-hidden="true" />
        </div>
        <h3 className="mt-3 text-base font-semibold text-textPrimary">{emptyTitle}</h3>
        <p className="mt-1 max-w-xs text-sm text-textMuted">{emptyDescription}</p>
        {emptyAction && <div className="mt-4">{emptyAction}</div>}
      </div>
    );
  }

  return <>{children}</>;
}
