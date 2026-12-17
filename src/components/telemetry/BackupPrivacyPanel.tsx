import { useRef, useState } from 'react';
import { Download, ShieldAlert, Trash2, Upload } from 'lucide-react';
import { NO_SAMD_DISCLAIMER, OFF_ODBL_ATTRIBUTION } from '../../data/defaultPresets';
import { downloadBackupFile, exportBackupJson, importBackupJson } from '../../services/backup';

interface BackupPrivacyPanelProps {
  todayKey: string;
  onPurgeAllData: () => Promise<void>;
}

export function BackupPrivacyPanel({
  todayKey,
  onPurgeAllData,
}: BackupPrivacyPanelProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [confirmStep, setConfirmStep] = useState<0 | 1>(0);
  const [purging, setPurging] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleExport = async () => {
    setErrorMsg(null);
    const json = await exportBackupJson();
    downloadBackupFile(json, todayKey);
    setStatusMsg('Respaldo .json exportado directamente en tu dispositivo.');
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
          Exporta o restaura el 100% de tus alimentos, ingestas, despensa y mediciones corporales en un archivo local validado con Zod. Sin servidores externos ni cuentas.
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
