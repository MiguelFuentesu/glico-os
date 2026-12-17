import { useRef, useState } from 'react';
import { Cloud, Download, ShieldAlert, Trash2, Upload } from 'lucide-react';
import { NO_SAMD_DISCLAIMER, OFF_ODBL_ATTRIBUTION } from '../../data/defaultPresets';
import { downloadBackupFile, exportBackupJson, importBackupJson } from '../../services/backup';
import { loadByokCredentials } from '../../services/credentials';
import { syncWithSupabase } from '../../services/supabaseSync';

interface BackupPrivacyPanelProps {
  todayKey: string;
  onPurgeAllData: () => Promise<void>;
  onOpenSettings: () => void;
}

export function BackupPrivacyPanel({
  todayKey,
  onPurgeAllData,
  onOpenSettings,
}: BackupPrivacyPanelProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [confirmStep, setConfirmStep] = useState<0 | 1>(0);
  const [purging, setPurging] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const creds = loadByokCredentials();
  const hasSupabase = Boolean(creds.supabaseUrl && creds.supabaseAnonKey);

  const handleExport = async () => {
    setErrorMsg(null);
    const json = await exportBackupJson();
    downloadBackupFile(json, todayKey);
    setStatusMsg('Respaldo .json exportado (claves BYOK excluidas por seguridad).');
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setStatusMsg(null);
    const text = await file.text();
    const res = await importBackupJson(text);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    setStatusMsg(
      `Importado: ${res.counts.foods} alimentos, ${res.counts.meals} ingestas, ${res.counts.bodyMetrics} mediciones.`
    );
  };

  const handleSupabaseSync = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    setSyncing(true);
    try {
      const res = await syncWithSupabase();
      if (res.ok) setStatusMsg(res.message);
      else setErrorMsg(res.message);
    } finally {
      setSyncing(false);
    }
  };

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
    <div className="space-y-4">
      <section className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-4">
        <h2 className="text-sm font-bold text-textPrimary">Respaldo & Portabilidad (.json)</h2>
        <p className="text-xs text-textMuted">
          Exporta o restaura tus alimentos, ingestas, despensa y mediciones corporales. Validado con Zod y sin credenciales BYOK.
        </p>

        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(e) => void handleImportFile(e.target.files?.[0])}
        />

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void handleExport()}
            className="cockpit-transition inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-accentAction px-3 text-xs font-bold text-canvas hover:brightness-110"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Exportar JSON
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="cockpit-transition inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated px-3 text-xs font-semibold text-textPrimary"
          >
            <Upload className="h-4 w-4 text-accentPrimary" aria-hidden="true" />
            Importar JSON
          </button>
        </div>
      </section>

      <section className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-4">
        <div className="flex items-center gap-2">
          <Cloud className="h-4 w-4 text-protein" aria-hidden="true" />
          <h2 className="text-sm font-bold text-textPrimary">Sincronización BYO-Supabase</h2>
        </div>
        <p className="text-xs text-textMuted">
          Sincronización opcional Last-Write-Wins (<span className="font-mono">updatedAt</span>) usando tu propia tabla <span className="font-mono">glico_sync_snapshots (id text primary key, payload jsonb, updated_at text)</span>.
        </p>
        {hasSupabase ? (
          <button
            type="button"
            disabled={syncing}
            onClick={() => void handleSupabaseSync()}
            className="cockpit-transition inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-protein px-4 text-xs font-bold text-canvas hover:brightness-110 disabled:opacity-60"
          >
            <Cloud className="h-4 w-4" aria-hidden="true" />
            {syncing ? 'Sincronizando...' : 'Sincronizar Ahora (Last-Write-Wins)'}
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenSettings}
            className="min-h-[44px] w-full rounded-xl border border-borderSubtle bg-elevated px-4 text-xs font-semibold text-textMuted hover:text-textPrimary"
          >
            Configurar SUPABASE_URL y ANON_KEY en Ajustes BYOK
          </button>
        )}
      </section>

      {errorMsg && (
        <p role="alert" className="rounded-xl border border-alert/40 bg-surface p-3 text-xs text-alert">
          {errorMsg}
        </p>
      )}
      {statusMsg && (
        <p role="status" className="rounded-xl border border-accentAction/40 bg-surface p-3 text-xs text-accentAction">
          {statusMsg}
        </p>
      )}

      <section
        aria-label="Privacidad, cumplimiento legal y eliminación de datos"
        className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-4"
      >
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-accentPrimary" aria-hidden="true" />
          <h2 className="text-sm font-bold text-textPrimary">Privacidad & Cumplimiento Legal</h2>
        </div>

        <p className="rounded-xl border border-borderSubtle bg-elevated/50 p-3 text-[11px] leading-relaxed text-textMuted">
          {NO_SAMD_DISCLAIMER}
        </p>

        <p className="text-[11px] text-textMuted">{OFF_ODBL_ATTRIBUTION}</p>

        <div className="border-t border-borderSubtle pt-3">
          {confirmStep === 0 ? (
            <button
              type="button"
              onClick={() => void handlePurge()}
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
                  onClick={() => void handlePurge()}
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
  );
}
