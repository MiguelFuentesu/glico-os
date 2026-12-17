import { useState } from 'react';
import { Activity, ShieldAlert, Trash2 } from 'lucide-react';
import { ViewStateWrapper } from '../components/common/ViewStateWrapper';
import { NO_SAMD_DISCLAIMER, OFF_ODBL_ATTRIBUTION } from '../data/defaultPresets';
import { calculateFFM, calculateKatchMcArdleTMB } from '../domain/macros';
import type { UserProfile } from '../types/core';

interface TelemetryPlaceholderViewProps {
  isLoading: boolean;
  profile: UserProfile | undefined;
  onPurgeAllData: () => Promise<void>;
}

export function TelemetryPlaceholderView({
  isLoading,
  profile,
  onPurgeAllData,
}: TelemetryPlaceholderViewProps) {
  const [confirmStep, setConfirmStep] = useState<0 | 1 | 2>(0);
  const [purging, setPurging] = useState(false);

  const ffm = profile ? calculateFFM(profile.weightKg, profile.bodyFatPercent) : null;
  const tmb = ffm ? calculateKatchMcArdleTMB(ffm) : null;

  const handlePurge = async () => {
    if (confirmStep === 0) {
      setConfirmStep(1);
      return;
    }
    setPurging(true);
    try {
      await onPurgeAllData();
    } finally {
      setPurging(false);
    }
  };

  return (
    <ViewStateWrapper
      isLoading={isLoading}
      isEmpty={!isLoading && !profile}
      emptyTitle="Sin perfil local"
      emptyDescription="Completa el onboarding para ver tu telemetría y controles de privacidad."
    >
      {profile && (
        <div className="space-y-4">
          <section className="rounded-2xl border border-borderSubtle bg-surface p-4">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-protein" aria-hidden="true" />
              <h2 className="text-sm font-bold text-textPrimary">
                Telemetría Corporal (Base + Fase 4)
              </h2>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl border border-borderSubtle bg-elevated/60 p-3">
                <p className="text-textMuted">Peso registrado</p>
                <p className="tabular-nums mt-1 font-mono text-base font-bold text-textPrimary">
                  {profile.weightKg.toFixed(1)} kg
                </p>
              </div>
              <div className="rounded-xl border border-borderSubtle bg-elevated/60 p-3">
                <p className="text-textMuted">Cintura / Visceral</p>
                <p className="tabular-nums mt-1 font-mono text-base font-bold text-textPrimary">
                  {profile.waistCm ? `${profile.waistCm} cm` : '—'} ·{' '}
                  {profile.visceralFatLevel ?? '—'}
                </p>
              </div>
              <div className="rounded-xl border border-borderSubtle bg-elevated/60 p-3">
                <p className="text-textMuted">Masa Magra (FFM)</p>
                <p className="tabular-nums mt-1 font-mono text-sm font-bold text-protein">
                  {ffm ? `${ffm} kg` : 'Ingresa % grasa'}
                </p>
              </div>
              <div className="rounded-xl border border-borderSubtle bg-elevated/60 p-3">
                <p className="text-textMuted">TMB Katch-McArdle</p>
                <p className="tabular-nums mt-1 font-mono text-sm font-bold text-accentAction">
                  {tmb ? `${tmb} kcal` : '—'}
                </p>
              </div>
            </div>

            <p className="mt-3 text-xs text-textMuted">
              Los gráficos Tufte de correlación (carbos peri-entreno vs. energía 1–5 y media móvil 14 días) se habilitarán en Fase 4.
            </p>
          </section>

          <section
            aria-label="Privacidad, cumplimiento legal y eliminación de datos"
            className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-4"
          >
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-accentPrimary" aria-hidden="true" />
              <h2 className="text-sm font-bold text-textPrimary">Privacidad & Cumplimiento</h2>
            </div>

            <p className="rounded-xl border border-borderSubtle bg-elevated/50 p-3 text-[11px] leading-relaxed text-textMuted">
              {NO_SAMD_DISCLAIMER}
            </p>

            <p className="text-[11px] text-textMuted">{OFF_ODBL_ATTRIBUTION}</p>

            <div className="border-t border-borderSubtle pt-3">
              {confirmStep === 0 ? (
                <button
                  type="button"
                  onClick={handlePurge}
                  className="cockpit-transition flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-alert/40 bg-elevated px-4 py-2.5 text-xs font-bold text-alert hover:border-alert"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Eliminar todos mis datos locales
                </button>
              ) : (
                <div className="space-y-2 rounded-xl border border-alert/50 bg-elevated p-3">
                  <p className="text-xs font-semibold text-alert">
                    Confirmación irreversible: se eliminarán IndexedDB, localStorage, sessionStorage y caché del Service Worker.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmStep(0)}
                      className="min-h-[44px] rounded-xl border border-borderSubtle bg-surface px-3 text-xs font-semibold text-textPrimary"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      disabled={purging}
                      onClick={handlePurge}
                      className="min-h-[44px] rounded-xl bg-alert px-3 text-xs font-bold text-canvas disabled:opacity-60"
                    >
                      {purging ? 'Purgando...' : 'Sí, eliminar todo'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </ViewStateWrapper>
  );
}
