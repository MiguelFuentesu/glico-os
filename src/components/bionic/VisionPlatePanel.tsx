import { useRef, useState } from 'react';
import { Camera, CheckCircle2, KeyRound, RotateCcw, Sparkles, Upload } from 'lucide-react';
import { AiConsentModal } from './AiConsentModal';
import { grantAiConsent, hasAiConsent, loadByokCredentials } from '../../services/credentials';
import { analyzePlateWithGemini, type GeminiVisionItem } from '../../services/geminiVision';
import { compressImageToJpegBase64 } from '../../services/imageCompress';
import { getCurrentHHMM } from '../../db/database';
import type { MealEntry, MealWindow } from '../../types/core';

interface EditableVisionItem extends GeminiVisionItem {
  baseGrams: number;
  baseCalories: number;
  baseProtein: number;
  baseCarbs: number;
  baseFats: number;
}

interface VisionPlatePanelProps {
  todayKey: string;
  onOpenSettings: () => void;
  onOpenManualModal: () => void;
  onRegisterMeals: (entries: MealEntry[]) => Promise<void>;
}

export function VisionPlatePanel({
  todayKey,
  onOpenSettings,
  onOpenManualModal,
  onRegisterMeals,
}: VisionPlatePanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pendingBase64, setPendingBase64] = useState<string | null>(null);
  const [consentModalOpen, setConsentModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [items, setItems] = useState<EditableVisionItem[]>([]);
  const [notes, setNotes] = useState<string | null>(null);
  const [windowValue, setWindowValue] = useState<MealWindow>('LUNCH');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const geminiKey = loadByokCredentials().geminiApiKey;

  const runAnalysis = async (base64Jpeg: string, overrideConsent = false) => {
    setLoading(true);
    setErrorMsg(null);
    setSavedNotice(null);
    try {
      const result = await analyzePlateWithGemini({
        base64Jpeg,
        apiKey: loadByokCredentials().geminiApiKey,
        consentGranted: overrideConsent || hasAiConsent(),
      });

      if (!result.ok) {
        if (result.requiresConsent) {
          setPendingBase64(base64Jpeg);
          setConsentModalOpen(true);
          return;
        }
        setErrorMsg(result.error);
        return;
      }

      setItems(
        result.items.map((item) => ({
          ...item,
          baseGrams: item.estimatedGrams,
          baseCalories: item.calories,
          baseProtein: item.protein,
          baseCarbs: item.carbs,
          baseFats: item.fats,
        }))
      );
      setNotes(result.notes ?? null);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setSavedNotice(null);
    setItems([]);

    try {
      const compressed = await compressImageToJpegBase64(file, 1024, 0.8);
      setPreviewUrl(`data:image/jpeg;base64,${compressed.base64Data}`);
      setPendingBase64(compressed.base64Data);

      if (!hasAiConsent()) {
        setConsentModalOpen(true);
        return;
      }
      await runAnalysis(compressed.base64Data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo procesar la foto.');
    }
  };

  const handleUpdateGrams = (idx: number, rawVal: string) => {
    const nextGrams = Math.max(1, Math.min(3000, Number(rawVal) || 1));
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const ratio = nextGrams / Math.max(1, item.baseGrams);
        return {
          ...item,
          estimatedGrams: nextGrams,
          calories: Math.round(item.baseCalories * ratio),
          protein: Math.round(item.baseProtein * ratio * 10) / 10,
          carbs: Math.round(item.baseCarbs * ratio * 10) / 10,
          fats: Math.round(item.baseFats * ratio * 10) / 10,
        };
      })
    );
  };

  const handleConfirmAll = async () => {
    if (items.length === 0) return;
    const nowIso = new Date().toISOString();
    const hhmm = getCurrentHHMM();
    const entries: MealEntry[] = items.map((item) => ({
      id: crypto.randomUUID(),
      date: todayKey,
      foodId: `vision-${item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32)}`,
      foodName: `${item.name} (IA)`,
      grams: item.estimatedGrams,
      window: windowValue,
      timestamp: hhmm,
      calculatedMacros: {
        calories: item.calories,
        protein: item.protein,
        carbs: item.carbs,
        fats: item.fats,
      },
      deductedFromPantry: false,
      updatedAt: nowIso,
    }));

    await onRegisterMeals(entries);
    setSavedNotice(`${entries.length} ingrediente(s) registrados en tu día.`);
    setItems([]);
  };

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-borderSubtle bg-surface p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-textPrimary">Visión IA de Platos</h3>
            <p className="text-[11px] text-textMuted">
              BYOK Gemini 2.5 Flash · Compresión local ≤ 1024px JPEG
            </p>
          </div>
          <span className="rounded-full border border-accentPrimary/35 bg-elevated px-2.5 py-0.5 text-[10px] font-semibold text-accentPrimary">
            Usa tu API Key
          </span>
        </div>

        {!geminiKey ? (
          <div className="mt-3 space-y-3 rounded-xl border border-borderSubtle bg-elevated/60 p-4 text-center">
            <KeyRound className="mx-auto h-6 w-6 text-accentPrimary" aria-hidden="true" />
            <p className="text-xs text-textPrimary">
              Para estimar platos por foto necesitas vincular tu propia <strong>GEMINI_API_KEY</strong> (tier gratuito en Google AI Studio).
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onOpenSettings}
                className="min-h-[44px] rounded-xl bg-accentPrimary px-3 text-xs font-bold text-canvas"
              >
                Configurar BYOK
              </button>
              <button
                type="button"
                onClick={onOpenManualModal}
                className="min-h-[44px] rounded-xl border border-borderSubtle bg-surface px-3 text-xs font-semibold text-textPrimary"
              >
                Registro Manual ($0)
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => void handleFileChange(e.target.files?.[0])}
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="cockpit-transition inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-accentPrimary px-3 text-xs font-bold text-canvas hover:brightness-110"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                Foto / Subir Plato
              </button>
              <button
                type="button"
                onClick={onOpenSettings}
                className="cockpit-transition inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated px-3 text-xs font-semibold text-textPrimary"
              >
                <Upload className="h-4 w-4 text-textMuted" aria-hidden="true" />
                Ajustes BYOK
              </button>
            </div>
          </div>
        )}
      </section>

      {previewUrl && (
        <div className="overflow-hidden rounded-2xl border border-borderSubtle bg-surface p-2">
          <img
            src={previewUrl}
            alt="Vista previa del plato comprimido"
            className="max-h-56 w-full rounded-xl object-cover"
          />
        </div>
      )}

      {loading && (
        <div
          aria-busy="true"
          className="space-y-2 rounded-2xl border border-borderSubtle bg-surface p-4"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-accentPrimary">
            <Sparkles className="h-4 w-4 animate-pulse" aria-hidden="true" />
            Analizando plato con Gemini 2.5 Flash...
          </div>
          <div className="h-16 animate-pulse rounded-xl bg-elevated" />
          <div className="h-16 animate-pulse rounded-xl bg-elevated" />
        </div>
      )}

      {errorMsg && (
        <div role="alert" className="space-y-2 rounded-2xl border border-alert/40 bg-surface p-4">
          <p className="text-xs text-alert">{errorMsg}</p>
          <div className="flex gap-2">
            {pendingBase64 && (
              <button
                type="button"
                onClick={() => void runAnalysis(pendingBase64)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated px-3 text-xs font-semibold text-textPrimary"
              >
                <RotateCcw className="h-3.5 w-3.5 text-accentPrimary" aria-hidden="true" />
                Reintentar
              </button>
            )}
            <button
              type="button"
              onClick={onOpenManualModal}
              className="min-h-[44px] rounded-xl bg-accentAction px-3 text-xs font-bold text-canvas"
            >
              Ingresar manualmente
            </button>
          </div>
        </div>
      )}

      {!loading && items.length > 0 && (
        <section className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-textPrimary">
              Ingredientes Detectados ({items.length})
            </h4>
            <select
              aria-label="Ventana para ingredientes detectados"
              value={windowValue}
              onChange={(e) => setWindowValue(e.target.value as MealWindow)}
              className="min-h-[44px] rounded-xl border border-borderSubtle bg-canvas px-2 text-xs text-textPrimary"
            >
              <option value="BREAKFAST">Desayuno</option>
              <option value="PRE_WORKOUT">Pre-Entreno</option>
              <option value="POST_WORKOUT">Post-Entreno</option>
              <option value="LUNCH">Almuerzo</option>
              <option value="DINNER">Cena</option>
              <option value="SNACK">Snack</option>
            </select>
          </div>

          {notes && <p className="text-xs text-textMuted">{notes}</p>}

          <div className="space-y-2">
            {items.map((item, idx) => (
              <div
                key={`${item.name}-${idx}`}
                className="rounded-xl border border-borderSubtle bg-elevated/60 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-textPrimary">{item.name}</p>
                  <span className="tabular-nums font-mono text-[11px] text-accentAction">
                    {Math.round(item.confidence * 100)}% conf.
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between gap-3">
                  <label className="flex items-center gap-1.5 text-xs text-textMuted">
                    <span>Gramos:</span>
                    <input
                      type="number"
                      min="1"
                      max="3000"
                      value={item.estimatedGrams}
                      onChange={(e) => handleUpdateGrams(idx, e.target.value)}
                      className="tabular-nums min-h-[44px] w-20 rounded-lg border border-borderSubtle bg-canvas px-2 font-mono text-xs text-textPrimary"
                    />
                  </label>
                  <p className="tabular-nums font-mono text-[11px] text-textMuted">
                    {item.calories} kcal · <span className="text-protein">{item.protein}P</span>{' '}
                    <span className="text-carbs">{item.carbs}C</span>{' '}
                    <span className="text-fats">{item.fats}G</span>
                  </p>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void handleConfirmAll()}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-xl bg-accentAction px-4 text-sm font-bold text-canvas hover:brightness-110"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Confirmar y Registrar Todo
          </button>
        </section>
      )}

      {savedNotice && (
        <p role="status" className="rounded-xl border border-accentAction/40 bg-surface p-3 text-xs font-semibold text-accentAction">
          {savedNotice}
        </p>
      )}

      <AiConsentModal
        isOpen={consentModalOpen}
        onCancel={() => setConsentModalOpen(false)}
        onAccept={() => {
          grantAiConsent();
          setConsentModalOpen(false);
          if (pendingBase64) {
            void runAnalysis(pendingBase64, true);
          }
        }}
      />
    </div>
  );
}
