import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  Plus,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { OFF_ODBL_ATTRIBUTION } from '../../data/defaultPresets';
import { auditIngredients, type FoodAuditResult } from '../../domain/foodAudit';
import { calculateMacrosForGrams } from '../../domain/macros';
import { fetchProductByBarcode } from '../../services/openFoodFacts';
import { getCurrentHHMM } from '../../db/database';
import type { FoodItem, MealWindow } from '../../types/core';

interface BarcodeScannerPanelProps {
  foods: FoodItem[];
  blacklist: string[];
  onSaveFoodToCatalog: (food: FoodItem) => Promise<void>;
  onSaveAndLogFood: (payload: {
    food: FoodItem;
    grams: number;
    window: MealWindow;
    timestamp: string;
  }) => Promise<void>;
  onCreateFromBarcode?: (barcode: string) => void;
}

export function BarcodeScannerPanel({
  foods,
  blacklist,
  onSaveFoodToCatalog,
  onSaveAndLogFood,
  onCreateFromBarcode,
}: BarcodeScannerPanelProps) {
  const scannerRegionId = useId().replace(/:/g, '_');
  const scannerRef = useRef<Html5Qrcode | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [manualBarcode, setManualBarcode] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lookupResult, setLookupResult] = useState<{
    food: FoodItem;
    audit: FoodAuditResult;
  } | null>(null);
  const [grams, setGrams] = useState('100');
  const [windowValue, setWindowValue] = useState<MealWindow>('SNACK');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const stopCamera = async () => {
    const instance = scannerRef.current;
    scannerRef.current = null;
    setCameraActive(false);
    if (!instance) return;
    try {
      if (instance.isScanning) {
        await instance.stop();
      }
      instance.clear();
    } catch {
      // Ignore cleanup errors if stream already closed
    }
  };

  useEffect(() => {
    return () => {
      void stopCamera();
    };
  }, []);

  const handleLookup = async (rawCode: string) => {
    const code = rawCode.trim();
    setErrorMsg(null);
    setSavedNotice(null);

    const localMatch = foods.find((f) => f.barcode?.trim() === code);
    if (localMatch) {
      setLookupResult({
        food: localMatch,
        audit: auditIngredients(localMatch.ingredientsText, blacklist),
      });
      setSavedNotice('Encontrado en tu catálogo local (sin usar internet).');
      return;
    }

    setLoading(true);
    try {
      const res = await fetchProductByBarcode(code, blacklist);
      if (!res.ok) {
        setLookupResult(null);
        setErrorMsg(res.error);
        return;
      }
      setLookupResult({ food: res.food, audit: res.audit });
    } finally {
      setLoading(false);
    }
  };

  const handleStartCamera = async () => {
    setErrorMsg(null);
    setSavedNotice(null);
    try {
      const html5Qr = new Html5Qrcode(scannerRegionId);
      scannerRef.current = html5Qr;
      setCameraActive(true);
      await html5Qr.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 120 } },
        (decodedText) => {
          setManualBarcode(decodedText);
          void stopCamera();
          void handleLookup(decodedText);
        },
        () => undefined
      );
    } catch {
      await stopCamera();
      setErrorMsg(
        'No se pudo acceder a la cámara trasera. Puedes ingresar el código de barras manualmente abajo.'
      );
    }
  };

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    void handleLookup(manualBarcode);
  };

  const numericGrams = Math.max(1, Number(grams) || 100);
  const previewMacros = lookupResult
    ? calculateMacrosForGrams(lookupResult.food.macrosPer100g, numericGrams)
    : null;

  const badgeConfig =
    lookupResult?.audit.auditStatus === 'TOXIC'
      ? {
          label: 'TOXIC · Bloqueo recomendado',
          border: 'border-alert/60',
          text: 'text-alert',
          Icon: ShieldAlert,
        }
      : lookupResult?.audit.auditStatus === 'WARNING'
        ? {
            label: 'WARNING · Aditivos menores',
            border: 'border-accentPrimary/60',
            text: 'text-accentPrimary',
            Icon: AlertTriangle,
          }
        : {
            label: 'CLEAN · Aprobado',
            border: 'border-accentAction/60',
            text: 'text-accentAction',
            Icon: CheckCircle2,
          };

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-borderSubtle bg-surface p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-textPrimary">Escáner & Auditor Anti-Basura</h3>
            <p className="text-[11px] text-accentAction">
              Costo \$0 · Open Food Facts v2 + auditoría toxicológica local
            </p>
          </div>
          <button
            type="button"
            onClick={() => (cameraActive ? void stopCamera() : void handleStartCamera())}
            className={[
              'cockpit-transition inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-bold',
              cameraActive
                ? 'border border-alert/50 bg-elevated text-alert'
                : 'bg-accentPrimary text-canvas hover:brightness-110',
            ].join(' ')}
          >
            {cameraActive ? (
              <>
                <CameraOff className="h-4 w-4" aria-hidden="true" />
                Detener
              </>
            ) : (
              <>
                <Camera className="h-4 w-4" aria-hidden="true" />
                Cámara
              </>
            )}
          </button>
        </div>

        <div
          id={scannerRegionId}
          className={
            cameraActive
              ? 'mt-3 min-h-[200px] overflow-hidden rounded-xl border border-borderSubtle bg-canvas'
              : 'hidden'
          }
        />

        <form onSubmit={handleManualSubmit} className="mt-3 flex items-center gap-2">
          <input
            type="text"
            inputMode="numeric"
            value={manualBarcode}
            onChange={(e) => setManualBarcode(e.target.value)}
            placeholder="Código EAN/UPC (ej. 7801620001014)"
            aria-label="Código de barras manual"
            className="tabular-nums min-h-[44px] flex-1 rounded-xl border border-borderSubtle bg-canvas px-3 font-mono text-xs text-textPrimary placeholder:text-textMuted focus:border-accentPrimary focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            aria-label="Consultar código de barras"
            className="cockpit-transition inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-accentAction px-3 text-xs font-bold text-canvas hover:brightness-110 disabled:opacity-60"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      </section>

      {loading && (
        <div
          aria-busy="true"
          className="h-36 animate-pulse rounded-2xl border border-borderSubtle bg-surface"
        />
      )}

      {errorMsg && (
        <div role="alert" className="space-y-2.5 rounded-2xl border border-alert/40 bg-surface p-4 text-xs text-alert">
          <p>{errorMsg}</p>
          {onCreateFromBarcode && manualBarcode.trim().length > 0 && (
            <button
              type="button"
              onClick={() => onCreateFromBarcode(manualBarcode.trim())}
              className="cockpit-transition inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-accentPrimary px-3 text-xs font-bold text-canvas hover:brightness-110"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              Crear producto {manualBarcode.trim()} con Foto Etiqueta (OCR)
            </button>
          )}
        </div>
      )}

      {!loading && !lookupResult && !errorMsg && (
        <div className="rounded-2xl border border-borderSubtle bg-surface p-5 text-center text-xs text-textMuted">
          Escanea un código con la cámara trasera o ingrésalo manualmente para auditar sus ingredientes contra tu lista negra ({blacklist.length} términos).
        </div>
      )}

      {!loading && lookupResult && (
        <article className={`space-y-3 rounded-2xl border bg-surface p-4 ${badgeConfig.border}`}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-bold ${badgeConfig.text}`}
              >
                <badgeConfig.Icon className="h-4 w-4" aria-hidden="true" />
                {badgeConfig.label}
              </span>
              <h4 className="mt-1 text-base font-bold text-textPrimary">
                {lookupResult.food.name}
              </h4>
              {lookupResult.food.brand && (
                <p className="text-xs text-textMuted">{lookupResult.food.brand}</p>
              )}
            </div>
            <span className="tabular-nums rounded-lg bg-elevated px-2 py-1 font-mono text-[11px] text-textMuted">
              {lookupResult.food.barcode}
            </span>
          </div>

          <p className="text-xs text-textPrimary">{lookupResult.audit.summary}</p>

          {lookupResult.audit.flaggedIngredients.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {lookupResult.audit.flaggedIngredients.map((item) => (
                <span
                  key={item}
                  className="rounded-lg border border-alert/40 bg-elevated px-2 py-0.5 text-[11px] font-semibold text-alert"
                >
                  {item}
                </span>
              ))}
            </div>
          )}

          {lookupResult.food.ingredientsText && (
            <p className="rounded-xl border border-borderSubtle bg-canvas/70 p-2.5 text-[11px] leading-relaxed text-textMuted">
              <span className="font-semibold text-textPrimary">Ingredientes: </span>
              {lookupResult.food.ingredientsText}
            </p>
          )}

          <div className="grid grid-cols-4 gap-2 rounded-xl border border-borderSubtle bg-elevated/60 p-2.5 text-center">
            <div>
              <p className="text-[10px] text-textMuted">100g Kcal</p>
              <p className="tabular-nums font-mono text-xs font-bold text-textPrimary">
                {lookupResult.food.macrosPer100g.calories}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-protein">Prot</p>
              <p className="tabular-nums font-mono text-xs font-bold text-protein">
                {lookupResult.food.macrosPer100g.protein}g
              </p>
            </div>
            <div>
              <p className="text-[10px] text-carbs">Carb</p>
              <p className="tabular-nums font-mono text-xs font-bold text-carbs">
                {lookupResult.food.macrosPer100g.carbs}g
              </p>
            </div>
            <div>
              <p className="text-[10px] text-fats">Grasa</p>
              <p className="tabular-nums font-mono text-xs font-bold text-fats">
                {lookupResult.food.macrosPer100g.fats}g
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="text-[11px] text-textMuted">Gramos</span>
              <input
                type="number"
                min="1"
                max="3000"
                value={grams}
                onChange={(e) => setGrams(e.target.value)}
                className="tabular-nums mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 font-mono text-xs text-textPrimary"
              />
            </label>
            <label className="block">
              <span className="text-[11px] text-textMuted">Ventana</span>
              <select
                value={windowValue}
                onChange={(e) => setWindowValue(e.target.value as MealWindow)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-2 text-xs text-textPrimary"
              >
                <option value="BREAKFAST">Desayuno</option>
                <option value="PRE_WORKOUT">Pre-Entreno</option>
                <option value="POST_WORKOUT">Post-Entreno</option>
                <option value="LUNCH">Almuerzo</option>
                <option value="DINNER">Cena</option>
                <option value="SNACK">Snack</option>
              </select>
            </label>
          </div>

          {previewMacros && (
            <p className="tabular-nums text-center font-mono text-[11px] text-textMuted">
              Porción ({numericGrams} g): {previewMacros.calories} kcal · {previewMacros.protein}P · {previewMacros.carbs}C · {previewMacros.fats}G
            </p>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={async () => {
                await onSaveFoodToCatalog(lookupResult.food);
                setSavedNotice('Producto guardado en tu catálogo local.');
              }}
              className="min-h-[44px] rounded-xl border border-borderSubtle bg-elevated px-3 text-xs font-semibold text-textPrimary"
            >
              Guardar en Catálogo
            </button>
            <button
              type="button"
              onClick={async () => {
                await onSaveAndLogFood({
                  food: lookupResult.food,
                  grams: numericGrams,
                  window: windowValue,
                  timestamp: getCurrentHHMM(),
                });
                setSavedNotice('Guardado en catálogo y registrado en tus ingestas de hoy.');
              }}
              className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-accentAction px-3 text-xs font-bold text-canvas hover:brightness-110"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Registrar Hoy
            </button>
          </div>

          {savedNotice && (
            <p role="status" className="text-xs font-medium text-accentAction">
              {savedNotice}
            </p>
          )}

          <p className="border-t border-borderSubtle pt-2 text-[10px] leading-snug text-textMuted">
            {OFF_ODBL_ATTRIBUTION}
          </p>
        </article>
      )}
    </div>
  );
}
