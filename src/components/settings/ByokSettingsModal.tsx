import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, KeyRound, Plus, RotateCcw, ShieldCheck, Trash2, X } from 'lucide-react';
import { DEFAULT_BLACKLISTED_INGREDIENTS } from '../../data/defaultBlacklist';
import {
  clearByokCredentials,
  getAiConsentTimestamp,
  loadByokCredentials,
  revokeAiConsent,
  saveByokCredentials,
} from '../../services/credentials';
import { byokCredentialsSchema, sanitizeExternalText } from '../../types/schemas';

interface ByokSettingsModalProps {
  isOpen: boolean;
  blacklist: string[];
  onUpdateBlacklist: (nextList: string[]) => Promise<void>;
  onClose: () => void;
}

interface SecretFieldProps {
  label: string;
  placeholder: string;
  value: string;
  onChange: (val: string) => void;
  revealed: boolean;
  onToggleReveal: () => void;
  isPassword?: boolean;
}

function SecretField({
  label,
  placeholder,
  value,
  onChange,
  revealed,
  onToggleReveal,
  isPassword = true,
}: SecretFieldProps) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-textMuted">{label}</span>
      <div className="mt-1 flex items-center gap-1.5">
        <input
          type={isPassword && !revealed ? 'password' : 'text'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          className="min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 font-mono text-xs text-textPrimary placeholder:text-textMuted/60 focus:border-accentPrimary focus:outline-none"
        />
        {isPassword && (
          <button
            type="button"
            onClick={onToggleReveal}
            aria-label={revealed ? `Ocultar ${label}` : `Mostrar ${label}`}
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-borderSubtle bg-elevated text-textMuted hover:text-textPrimary"
          >
            {revealed ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        )}
      </div>
    </label>
  );
}

export function ByokSettingsModal({
  isOpen,
  blacklist,
  onUpdateBlacklist,
  onClose,
}: ByokSettingsModalProps) {
  const initialCreds = loadByokCredentials();
  const [geminiApiKey, setGeminiApiKey] = useState(initialCreds.geminiApiKey);
  const [supabaseUrl, setSupabaseUrl] = useState(initialCreds.supabaseUrl);
  const [supabaseAnonKey, setSupabaseAnonKey] = useState(initialCreds.supabaseAnonKey);
  const [telegramBotToken, setTelegramBotToken] = useState(initialCreds.telegramBotToken);
  const [telegramChatId, setTelegramChatId] = useState(initialCreds.telegramChatId);

  const [revealMap, setRevealMap] = useState<Record<string, boolean>>({});
  const [newTerm, setNewTerm] = useState('');
  const [consentAt, setConsentAt] = useState<string | null>(() => getAiConsentTimestamp());
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const toggleReveal = (key: string) =>
    setRevealMap((prev) => ({ ...prev, [key]: !prev[key] }));

  const handleSaveCredentials = (e: FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setErrorMsg(null);

    const parsed = byokCredentialsSchema.safeParse({
      geminiApiKey,
      supabaseUrl,
      supabaseAnonKey,
      telegramBotToken,
      telegramChatId,
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Credenciales inválidas.');
      return;
    }

    saveByokCredentials(parsed.data);
    setStatusMsg('Credenciales guardadas únicamente en localStorage (excluidas de backups JSON).');
  };

  const handleClearCredentials = () => {
    clearByokCredentials();
    setGeminiApiKey('');
    setSupabaseUrl('');
    setSupabaseAnonKey('');
    setTelegramBotToken('');
    setTelegramChatId('');
    setStatusMsg('Credenciales BYOK eliminadas de localStorage.');
  };

  const handleAddBlacklistTerm = async () => {
    const clean = sanitizeExternalText(newTerm).toLowerCase();
    if (!clean) return;
    if (blacklist.some((item) => item.toLowerCase() === clean)) {
      setNewTerm('');
      return;
    }
    await onUpdateBlacklist([...blacklist, clean]);
    setNewTerm('');
    setStatusMsg(`Agregado "${clean}" a la lista negra local.`);
  };

  const handleRemoveBlacklistTerm = async (term: string) => {
    await onUpdateBlacklist(blacklist.filter((item) => item !== term));
  };

  const handleRestoreDefaults = async () => {
    await onUpdateBlacklist([...DEFAULT_BLACKLISTED_INGREDIENTS]);
    setStatusMsg('Lista negra restaurada a los 14 compuestos de fábrica.');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="byok-settings-title"
      className="fixed inset-0 z-50 flex flex-col items-center justify-end overflow-hidden bg-canvas/90 px-2 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-[calc(0.5rem+env(safe-area-inset-bottom)+var(--keyboard-inset,0px))] sm:justify-center"
    >
      <div className="flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-2xl border border-borderSubtle bg-surface text-textPrimary">
        <div className="flex shrink-0 items-center justify-between border-b border-borderSubtle px-4 py-3">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-accentPrimary" aria-hidden="true" />
            <div>
              <h2 id="byok-settings-title" className="text-base font-bold text-textPrimary">
                Ajustes BYOK & Lista Negra
              </h2>
              <p className="text-[11px] text-textMuted">
                Solo en este navegador · Nunca en backups .json
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ajustes"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-borderSubtle bg-elevated text-textMuted hover:text-textPrimary"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="modal-scroll-body flex-1 overflow-y-auto px-4 py-4 pb-6">
        <form onSubmit={handleSaveCredentials} className="space-y-3">
          <div className="flex items-center gap-2 rounded-xl border border-accentAction/30 bg-elevated/60 p-3 text-xs text-textPrimary">
            <ShieldCheck className="h-4 w-4 shrink-0 text-accentAction" aria-hidden="true" />
            <span>
              El escáner de códigos, auditoría anti-basura y voz funcionan a <strong>$0</strong> sin claves. Solo <strong>Foto IA</strong> usa tu Gemini API Key.
            </span>
          </div>

          <SecretField
            label="GEMINI_API_KEY (Opcional — Foto IA)"
            placeholder="AIza..."
            value={geminiApiKey}
            onChange={setGeminiApiKey}
            revealed={Boolean(revealMap.gemini)}
            onToggleReveal={() => toggleReveal('gemini')}
          />

          <SecretField
            label="SUPABASE_URL (Opcional — Fase 4)"
            placeholder="https://tu-proyecto.supabase.co"
            value={supabaseUrl}
            onChange={setSupabaseUrl}
            revealed
            onToggleReveal={() => undefined}
            isPassword={false}
          />

          <SecretField
            label="SUPABASE_ANON_KEY (Opcional — Fase 4)"
            placeholder="Anon key"
            value={supabaseAnonKey}
            onChange={setSupabaseAnonKey}
            revealed={Boolean(revealMap.supabase)}
            onToggleReveal={() => toggleReveal('supabase')}
          />

          <SecretField
            label="TELEGRAM_BOT_TOKEN (Opcional — Fase 4)"
            placeholder="Token de bot"
            value={telegramBotToken}
            onChange={setTelegramBotToken}
            revealed={Boolean(revealMap.telegram)}
            onToggleReveal={() => toggleReveal('telegram')}
          />

          <SecretField
            label="TELEGRAM_CHAT_ID (Opcional — Fase 4)"
            placeholder="Chat ID numérico"
            value={telegramChatId}
            onChange={setTelegramChatId}
            revealed
            onToggleReveal={() => undefined}
            isPassword={false}
          />

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleClearCredentials}
              className="cockpit-transition inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-alert/40 bg-elevated px-3 text-xs font-semibold text-alert"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Limpiar claves
            </button>
            <button
              type="submit"
              className="cockpit-transition min-h-[44px] rounded-xl bg-accentAction px-3 text-xs font-bold text-canvas hover:brightness-110"
            >
              Guardar BYOK
            </button>
          </div>
        </form>

        <div className="mt-4 border-t border-borderSubtle pt-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-textPrimary">Consentimiento Gemini IA</span>
            {consentAt ? (
              <button
                type="button"
                onClick={() => {
                  revokeAiConsent();
                  setConsentAt(null);
                  setStatusMsg('Consentimiento de envío a Gemini IA revocado.');
                }}
                className="min-h-[44px] rounded-lg border border-borderSubtle bg-elevated px-2.5 text-[11px] font-semibold text-alert"
              >
                Revocar Opt-In
              </button>
            ) : (
              <span className="text-[11px] text-textMuted">Pendiente (se pedirá antes de enviar)</span>
            )}
          </div>
        </div>

        <section className="mt-4 space-y-2.5 border-t border-borderSubtle pt-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-textMuted">
              Lista Negra Anti-Basura ({blacklist.length})
            </h3>
            <button
              type="button"
              onClick={() => void handleRestoreDefaults()}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-borderSubtle bg-elevated px-2.5 text-[11px] font-semibold text-textMuted hover:text-textPrimary"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Restaurar 14
            </button>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newTerm}
              onChange={(e) => setNewTerm(e.target.value)}
              placeholder="Ej. aceite de soya"
              className="min-h-[44px] flex-1 rounded-xl border border-borderSubtle bg-canvas px-3 text-xs text-textPrimary placeholder:text-textMuted focus:border-accentPrimary focus:outline-none"
            />
            <button
              type="button"
              onClick={() => void handleAddBlacklistTerm()}
              aria-label="Agregar ingrediente a lista negra"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-accentPrimary text-canvas hover:brightness-110"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {blacklist.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => void handleRemoveBlacklistTerm(term)}
                aria-label={`Quitar ${term}`}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-alert/35 bg-elevated px-2.5 py-1 text-[11px] text-textPrimary hover:border-alert"
              >
                <span>{term}</span>
                <X className="h-3 w-3 text-alert" aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>

        {errorMsg && (
          <p role="alert" className="mt-3 text-xs font-medium text-alert">
            {errorMsg}
          </p>
        )}
        {statusMsg && (
          <p role="status" className="mt-3 text-xs font-medium text-accentAction">
            {statusMsg}
          </p>
        )}
        </div>
      </div>
    </div>
  );
}
