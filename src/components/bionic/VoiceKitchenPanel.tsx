import { useMemo, useRef, useState } from 'react';
import { CheckCircle2, Mic, MicOff } from 'lucide-react';
import { calculateMacrosForGrams } from '../../domain/macros';
import { parseSpanishVoiceCommand } from '../../domain/voiceParser';
import { getCurrentHHMM } from '../../db/database';
import type { FoodItem, MealEntry, MealWindow } from '../../types/core';

interface VoiceKitchenPanelProps {
  todayKey: string;
  foods: FoodItem[];
  onRegisterMeals: (entries: MealEntry[]) => Promise<void>;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstanceLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

const WINDOW_LABELS: Record<MealWindow, string> = {
  BREAKFAST: 'Desayuno',
  PRE_WORKOUT: 'Pre-Entreno',
  INTRA_WORKOUT: 'Intra-Entreno',
  POST_WORKOUT: 'Post-Entreno',
  LUNCH: 'Almuerzo',
  DINNER: 'Cena',
  SNACK: 'Snack',
};

export function VoiceKitchenPanel({
  todayKey,
  foods,
  onRegisterMeals,
}: VoiceKitchenPanelProps) {
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [selectedWindow, setSelectedWindow] = useState<MealWindow>('LUNCH');
  const [windowTouched, setWindowTouched] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const speechSupported = getSpeechRecognitionCtor() !== null;

  const parsed = useMemo(
    () => parseSpanishVoiceCommand(transcript, foods),
    [transcript, foods]
  );

  const effectiveWindow: MealWindow =
    !windowTouched && parsed.window ? parsed.window : selectedWindow;

  const startListening = (lang: 'es-CL' | 'es-ES' = 'es-CL') => {
    setErrorMsg(null);
    setSavedNotice(null);
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setErrorMsg(
        'El reconocimiento por voz no está disponible en este dispositivo. Puedes escribir o pegar la frase manualmente abajo.'
      );
      return;
    }

    try {
      const rec = new Ctor();
      rec.lang = lang;
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const text = event.results?.[0]?.[0]?.transcript ?? '';
        setTranscript(text);
      };
      rec.onerror = () => {
        setListening(false);
        setErrorMsg('No se pudo capturar audio. Verifica permisos de micrófono o escribe la frase.');
      };
      rec.onend = () => {
        setListening(false);
      };
      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      setErrorMsg('No se pudo iniciar el micrófono.');
    }
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setListening(false);
  };

  const handleConfirmLocal = async () => {
    if (parsed.items.length === 0) return;
    const nowIso = new Date().toISOString();
    const hhmm = getCurrentHHMM();
    const entries: MealEntry[] = parsed.items.map((item) => ({
      id: crypto.randomUUID(),
      date: todayKey,
      foodId: item.food.id,
      foodName: item.food.name,
      grams: item.grams,
      window: effectiveWindow,
      timestamp: hhmm,
      calculatedMacros: calculateMacrosForGrams(item.food.macrosPer100g, item.grams),
      deductedFromPantry: false,
      updatedAt: nowIso,
    }));

    await onRegisterMeals(entries);
    setSavedNotice(
      `Registrado(s) ${entries.length} alimento(s) en ${WINDOW_LABELS[effectiveWindow]}.`
    );
    setTranscript('');
    setWindowTouched(false);
  };

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-borderSubtle bg-surface p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-textPrimary">Modo Cocina por Voz</h3>
            <p className="text-[11px] text-accentAction">
              100% En tu Dispositivo · Sin API Keys ni gastos externos
            </p>
          </div>
          <button
            type="button"
            onClick={() => (listening ? stopListening() : startListening('es-CL'))}
            className={[
              'cockpit-transition inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-bold',
              listening
                ? 'bg-alert text-canvas'
                : 'bg-accentPrimary text-canvas hover:brightness-110',
            ].join(' ')}
          >
            {listening ? (
              <>
                <MicOff className="h-4 w-4" aria-hidden="true" />
                Detener
              </>
            ) : (
              <>
                <Mic className="h-4 w-4" aria-hidden="true" />
                {speechSupported ? 'Dictar' : 'Dictar (No disp.)'}
              </>
            )}
          </button>
        </div>

        <label className="mt-3 block">
          <span className="text-[11px] text-textMuted">
            Frase dictada o escrita (ej. &ldquo;doscientos gramos de pechuga de pollo cocida y ciento cincuenta de arroz blanco en el almuerzo&rdquo;)
          </span>
          <textarea
            rows={3}
            value={transcript}
            onChange={(e) => {
              setTranscript(e.target.value);
              setSavedNotice(null);
            }}
            placeholder="Dicta o escribe aquí tu comida..."
            className="mt-1 w-full rounded-xl border border-borderSubtle bg-canvas p-3 text-xs text-textPrimary placeholder:text-textMuted focus:border-accentPrimary focus:outline-none"
          />
        </label>
      </section>

      {errorMsg && (
        <div role="alert" className="rounded-2xl border border-alert/40 bg-surface p-3 text-xs text-alert">
          {errorMsg}
        </div>
      )}

      {transcript.trim() === '' ? (
        <div className="rounded-2xl border border-borderSubtle bg-surface p-5 text-center text-xs text-textMuted">
          Dicta ingredientes y gramos en español para detectarlos al instante usando tu catálogo local.
        </div>
      ) : (
        <section className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-4">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-textMuted">
              Interpretación Local ({parsed.items.length})
            </h4>
            <select
              aria-label="Ventana detectada"
              value={effectiveWindow}
              onChange={(e) => {
                setSelectedWindow(e.target.value as MealWindow);
                setWindowTouched(true);
              }}
              className="min-h-[44px] rounded-xl border border-borderSubtle bg-canvas px-2 text-xs text-textPrimary"
            >
              {(Object.keys(WINDOW_LABELS) as MealWindow[]).map((w) => (
                <option key={w} value={w}>
                  {WINDOW_LABELS[w]}
                </option>
              ))}
            </select>
          </div>

          {parsed.items.length > 0 ? (
            <div className="space-y-2">
              {parsed.items.map((item, idx) => {
                const macros = calculateMacrosForGrams(item.food.macrosPer100g, item.grams);
                return (
                  <div
                    key={`${item.food.id}-${idx}`}
                    className="flex items-center justify-between rounded-xl border border-borderSubtle bg-elevated/60 px-3 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-textPrimary">
                        {item.food.name}
                      </p>
                      <p className="tabular-nums font-mono text-[11px] text-textMuted">
                        {item.grams} g · {macros.calories} kcal ·{' '}
                        <span className="text-protein">{macros.protein}P</span>{' '}
                        <span className="text-carbs">{macros.carbs}C</span>{' '}
                        <span className="text-fats">{macros.fats}G</span>
                      </p>
                    </div>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={() => void handleConfirmLocal()}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-xl bg-accentAction px-4 text-sm font-bold text-canvas hover:brightness-110"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Registrar en {WINDOW_LABELS[effectiveWindow]}
              </button>
            </div>
          ) : (
            <p className="text-xs text-textMuted">
              No se encontraron coincidencias directas en el catálogo local. Usa nombres similares a tu catálogo (ej. &ldquo;200 g de pechuga de pollo y 150 g de arroz blanco&rdquo;).
            </p>
          )}
        </section>
      )}

      {savedNotice && (
        <p role="status" className="rounded-xl border border-accentAction/40 bg-surface p-3 text-xs font-semibold text-accentAction">
          {savedNotice}
        </p>
      )}
    </div>
  );
}
