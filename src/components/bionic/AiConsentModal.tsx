import { CheckCircle2, ShieldAlert, X } from 'lucide-react';
import { useRegisterBackOverlay } from '../../hooks/useAndroidBackButton';

interface AiConsentModalProps {
  isOpen: boolean;
  onAccept: () => void;
  onCancel: () => void;
}

export function AiConsentModal({ isOpen, onAccept, onCancel }: AiConsentModalProps) {
  useRegisterBackOverlay(isOpen, onCancel);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-consent-title"
      className="fixed inset-0 z-[70] flex flex-col items-center justify-end overflow-hidden bg-canvas/90 px-3 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-[calc(0.75rem+env(safe-area-inset-bottom)+var(--keyboard-inset,0px))] sm:justify-center"
    >
      <div className="modal-scroll-body max-h-full w-full max-w-md overflow-y-auto rounded-2xl border border-borderSubtle bg-surface p-5 text-textPrimary shadow-lg">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-elevated text-accentPrimary">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="ai-consent-title" className="text-base font-bold text-textPrimary">
                Consentimiento para Análisis con IA
              </h2>
              <p className="mt-0.5 text-xs text-textMuted">
                Ley 21.719 (Chile) & GDPR Art. 9 · Opt-In Explícito
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="Cerrar consentimiento"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-borderSubtle bg-elevated text-textMuted hover:text-textPrimary"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-2.5 rounded-xl border border-borderSubtle bg-elevated/60 p-3.5 text-xs leading-relaxed text-textPrimary">
          <p>
            <span className="font-semibold text-accentPrimary">Qué datos salen de tu dispositivo:</span>{' '}
            únicamente la fotografía comprimida del plato (o la frase de alimentos dictada) que decidas analizar en esta acción. No se envían tu nombre, medidas corporales ni historial médico.
          </p>
          <p>
            <span className="font-semibold text-protein">Destinatario externo:</span>{' '}
            los datos se envían directamente desde tu navegador a la API de{' '}
            <span className="font-mono">Google LLC (generativelanguage.googleapis.com)</span> usando tu propia clave BYOK bajo sus términos de servicio.
          </p>
          <p className="text-textMuted">
            Puedes revocar este permiso en cualquier momento desde Ajustes BYOK.
          </p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="cockpit-transition min-h-[44px] rounded-xl border border-borderSubtle bg-elevated px-3 text-xs font-semibold text-textPrimary hover:border-textMuted"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onAccept}
            className="cockpit-transition inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-accentAction px-3 text-xs font-bold text-canvas hover:brightness-110"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Acepto enviar a Gemini
          </button>
        </div>
      </div>
    </div>
  );
}
