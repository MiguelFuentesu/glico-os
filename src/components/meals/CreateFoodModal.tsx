import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  QrCode,
  ScanText,
  ShieldAlert,
  Upload,
  X,
} from 'lucide-react';
import { auditIngredients } from '../../domain/foodAudit';
import { useRegisterBackOverlay } from '../../hooks/useAndroidBackButton';
import { scanNutritionLabelOnDevice } from '../../services/deviceOcr';
import { compressImageToJpegBase64 } from '../../services/imageCompress';
import { customFoodFormSchema } from '../../types/schemas';
import type { AisleCategory, FoodItem } from '../../types/core';

interface CreateFoodModalProps {
  isOpen: boolean;
  initialName?: string;
  initialBarcode?: string;
  blacklist: string[];
  onClose: () => void;
  onSaveFood: (food: FoodItem) => Promise<void>;
  onSaveAndUseFood?: (food: FoodItem) => Promise<void>;
  onOpenBarcodeScanner?: () => void;
}

const AISLE_OPTIONS: Array<{ value: AisleCategory; label: string }> = [
  { value: 'DESPENSA_SECOS', label: 'Despensa Secos / Conservas' },
  { value: 'CARNICERIA_PESCADERIA', label: 'Carnes / Pescado' },
  { value: 'LACTEOS_HUEVOS', label: 'Lácteos / Huevos' },
  { value: 'FRUTAS_VERDURAS', label: 'Frutas / Verduras' },
  { value: 'PANADERIA', label: 'Panadería' },
  { value: 'SUPLEMENTOS', label: 'Suplementos' },
  { value: 'OTROS', label: 'Otros' },
];

export function CreateFoodModal({
  isOpen,
  initialName = '',
  initialBarcode = '',
  blacklist,
  onClose,
  onSaveFood,
  onSaveAndUseFood,
  onOpenBarcodeScanner,
}: CreateFoodModalProps) {
  useRegisterBackOverlay(isOpen, onClose);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(initialName);
  const [barcode, setBarcode] = useState(initialBarcode);
  const [brand, setBrand] = useState('');
  const [aisle, setAisle] = useState<AisleCategory>('DESPENSA_SECOS');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fats, setFats] = useState('');
  const [fiber, setFiber] = useState('');
  const [sugars, setSugars] = useState('');
  const [unitWeightGrams, setUnitWeightGrams] = useState('');
  const [unitLabel, setUnitLabel] = useState('');
  const [ingredientsText, setIngredientsText] = useState('');

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [rawOcrText, setRawOcrText] = useState<string | null>(null);
  const [scanningLabel, setScanningLabel] = useState(false);
  const [ocrStatus, setOcrStatus] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setName(initialName);
    setBarcode(initialBarcode);
  }, [isOpen, initialName, initialBarcode]);

  const liveAudit = useMemo(
    () => auditIngredients(ingredientsText, blacklist),
    [ingredientsText, blacklist]
  );

  if (!isOpen) return null;

  const handleLabelPhoto = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setOcrStatus(null);
    setRawOcrText(null);
    setScanningLabel(true);
    try {
      const compressed = await compressImageToJpegBase64(file, 1400, 0.88);
      setPreviewUrl(`data:image/jpeg;base64,${compressed.base64Data}`);

      const res = await scanNutritionLabelOnDevice(compressed.base64Data);
      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }

      const d = res.parsed;
      if (d.caloriesPer100g !== undefined) setCalories(String(d.caloriesPer100g));
      if (d.proteinPer100g !== undefined) setProtein(String(d.proteinPer100g));
      if (d.carbsPer100g !== undefined) setCarbs(String(d.carbsPer100g));
      if (d.fatsPer100g !== undefined) setFats(String(d.fatsPer100g));
      if (d.fiberPer100g !== undefined) setFiber(String(d.fiberPer100g));
      if (d.sugarsPer100g !== undefined) setSugars(String(d.sugarsPer100g));
      if (d.servingSizeGrams !== undefined) setUnitWeightGrams(String(d.servingSizeGrams));
      if (d.ingredientsText) setIngredientsText(d.ingredientsText);
      setRawOcrText(d.rawText);

      setOcrStatus(
        d.normalizedFromServing
          ? `OCR nativo completó ${d.detectedFields} dato(s) y los normalizó automáticamente de porción (${d.servingSizeGrams} g) a 100 g.`
          : `OCR nativo completó ${d.detectedFields} dato(s) por 100 g/ml directo en tu dispositivo.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo procesar la foto.');
    } finally {
      setScanningLabel(false);
    }
  };

  const handlePersist = async (useImmediately: boolean) => {
    setErrorMsg(null);

    const parsed = customFoodFormSchema.safeParse({
      name,
      brand: brand.trim() === '' ? undefined : brand,
      aisle,
      calories,
      protein,
      carbs,
      fats,
      fiber: fiber.trim() === '' ? undefined : fiber,
      sugars: sugars.trim() === '' ? undefined : sugars,
      unitWeightGrams: unitWeightGrams.trim() === '' ? undefined : unitWeightGrams,
      unitLabel: unitLabel.trim() === '' ? undefined : unitLabel,
      ingredientsText: ingredientsText.trim() === '' ? undefined : ingredientsText,
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Revisa los valores nutricionales.');
      return;
    }

    const cleanBarcode = barcode.trim();
    const audit = auditIngredients(parsed.data.ingredientsText, blacklist);
    const newFood: FoodItem = {
      id: `custom-${crypto.randomUUID().slice(0, 8)}`,
      barcode: cleanBarcode.length > 0 ? cleanBarcode : undefined,
      name: parsed.data.name,
      brand: parsed.data.brand,
      aisle: parsed.data.aisle,
      macrosPer100g: {
        calories: Math.round(parsed.data.calories),
        protein: Math.round(parsed.data.protein * 10) / 10,
        carbs: Math.round(parsed.data.carbs * 10) / 10,
        fats: Math.round(parsed.data.fats * 10) / 10,
        fiber: parsed.data.fiber,
        sugars: parsed.data.sugars,
      },
      ingredientsText: parsed.data.ingredientsText,
      auditStatus: audit.auditStatus,
      flaggedIngredients: audit.flaggedIngredients,
      unitWeightGrams: parsed.data.unitWeightGrams,
      unitLabel: parsed.data.unitLabel,
      isFavorite: false,
      isCustom: true,
      updatedAt: new Date().toISOString(),
    };

    setSaving(true);
    try {
      if (useImmediately && onSaveAndUseFood) {
        await onSaveAndUseFood(newFood);
      } else {
        await onSaveFood(newFood);
      }
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo guardar el alimento.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-food-title"
      className="fixed inset-0 z-[60] flex flex-col items-center justify-end overflow-hidden bg-canvas/90 px-2 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-[calc(0.5rem+env(safe-area-inset-bottom)+var(--keyboard-inset,0px))] sm:justify-center"
    >
      <div className="flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-2xl border border-borderSubtle bg-surface text-textPrimary shadow-lg">
        <div className="flex shrink-0 items-center justify-between border-b border-borderSubtle px-4 py-3">
          <div>
            <h2 id="create-food-title" className="text-base font-bold text-textPrimary">
              Crear Alimento en Catálogo
            </h2>
            <p className="text-[11px] text-accentAction">
              OCR Nativo On-Device · Sin Internet ni API Keys
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar creador de alimento"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-borderSubtle bg-elevated text-textMuted hover:text-textPrimary"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="modal-scroll-body flex-1 space-y-3 overflow-y-auto px-4 py-3 pb-6">
          <section className="space-y-2.5 rounded-xl border border-borderSubtle bg-elevated/60 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <ScanText className="h-4 w-4 text-accentPrimary" aria-hidden="true" />
                <span className="text-xs font-bold text-textPrimary">
                  Leer Tabla Nutricional por Foto
                </span>
              </div>
              {onOpenBarcodeScanner && (
                <button
                  type="button"
                  onClick={onOpenBarcodeScanner}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-borderSubtle bg-canvas px-2 text-[11px] font-semibold text-protein"
                >
                  <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                  Barras/QR
                </button>
              )}
            </div>

            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => void handleLabelPhoto(e.target.files?.[0])}
            />
            <input
              ref={uploadInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void handleLabelPhoto(e.target.files?.[0])}
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={scanningLabel}
                onClick={() => cameraInputRef.current?.click()}
                className="cockpit-transition inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-accentPrimary px-3 text-xs font-bold text-canvas hover:brightness-110 disabled:opacity-60"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                {scanningLabel ? 'Leyendo...' : 'Foto Etiqueta'}
              </button>
              <button
                type="button"
                disabled={scanningLabel}
                onClick={() => uploadInputRef.current?.click()}
                className="cockpit-transition inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-borderSubtle bg-canvas px-3 text-xs font-semibold text-textPrimary hover:border-accentPrimary/60 disabled:opacity-60"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                Subir Foto
              </button>
            </div>

            {previewUrl && (
              <img
                src={previewUrl}
                alt="Etiqueta nutricional capturada"
                className="max-h-36 w-full rounded-lg border border-borderSubtle bg-canvas object-contain"
              />
            )}

            {ocrStatus && (
              <p role="status" className="text-[11px] font-medium text-accentAction">
                {ocrStatus}
              </p>
            )}

            {rawOcrText && (
              <details className="rounded-lg border border-borderSubtle bg-canvas p-2 text-[10px] text-textMuted">
                <summary className="cursor-pointer font-semibold text-textPrimary">
                  Ver texto crudo detectado en etiqueta
                </summary>
                <p className="mt-1 whitespace-pre-wrap font-mono leading-relaxed">{rawOcrText}</p>
              </details>
            )}
          </section>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="col-span-2 block">
              <span className="text-xs font-medium text-textMuted">Nombre del alimento</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Salsa de tomate natural"
                required
                className="mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 text-sm text-textPrimary focus:border-accentPrimary focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-textMuted">Marca (opc.)</span>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Ej. Casera / Marca"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 text-sm text-textPrimary focus:border-accentPrimary focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-textMuted">Pasillo</span>
              <select
                value={aisle}
                onChange={(e) => setAisle(e.target.value as AisleCategory)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-2 text-xs text-textPrimary focus:border-accentPrimary focus:outline-none"
              >
                {AISLE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-textMuted">Kcal / 100g</span>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                min="0"
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                placeholder="0"
                required
                className="tabular-nums mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 font-mono text-sm text-textPrimary focus:border-accentPrimary focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-protein">Proteína g / 100g</span>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                min="0"
                value={protein}
                onChange={(e) => setProtein(e.target.value)}
                placeholder="0"
                required
                className="tabular-nums mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 font-mono text-sm text-textPrimary focus:border-accentPrimary focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-carbs">Carbos g / 100g</span>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                min="0"
                value={carbs}
                onChange={(e) => setCarbs(e.target.value)}
                placeholder="0"
                required
                className="tabular-nums mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 font-mono text-sm text-textPrimary focus:border-accentPrimary focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-fats">Grasa g / 100g</span>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                min="0"
                value={fats}
                onChange={(e) => setFats(e.target.value)}
                placeholder="0"
                required
                className="tabular-nums mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 font-mono text-sm text-textPrimary focus:border-accentPrimary focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-textMuted">Fibra g (opc.)</span>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                min="0"
                value={fiber}
                onChange={(e) => setFiber(e.target.value)}
                placeholder="0"
                className="tabular-nums mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 font-mono text-sm text-textPrimary focus:border-accentPrimary focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-textMuted">Medida casera (opc.)</span>
              <input
                type="text"
                value={unitLabel}
                onChange={(e) => setUnitLabel(e.target.value)}
                placeholder="Ej. unidad, rebanada, cda"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 text-xs text-textPrimary focus:border-accentPrimary focus:outline-none"
              />
            </label>

            <label className="col-span-2 block">
              <span className="text-xs font-medium text-textMuted">
                Peso aprox. por unidad/porción g (opc.)
              </span>
              <input
                type="number"
                inputMode="numeric"
                min="1"
                value={unitWeightGrams}
                onChange={(e) => setUnitWeightGrams(e.target.value)}
                placeholder="Ej. 60 g"
                className="tabular-nums mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 font-mono text-sm text-textPrimary focus:border-accentPrimary focus:outline-none"
              />
            </label>

            <label className="col-span-2 block">
              <span className="text-xs font-medium text-textMuted">
                Ingredientes (auditoría toxicológica $0)
              </span>
              <textarea
                rows={2}
                value={ingredientsText}
                onChange={(e) => setIngredientsText(e.target.value)}
                placeholder="Pega o escanea los ingredientes del envase..."
                className="mt-1 w-full rounded-xl border border-borderSubtle bg-canvas p-2.5 text-xs text-textPrimary focus:border-accentPrimary focus:outline-none"
              />
            </label>
          </div>

          {ingredientsText.trim() !== '' && (
            <div
              className={[
                'flex items-start gap-2 rounded-xl border p-2.5 text-xs',
                liveAudit.auditStatus === 'TOXIC'
                  ? 'border-alert/40 bg-elevated text-alert'
                  : liveAudit.auditStatus === 'WARNING'
                    ? 'border-accentPrimary/40 bg-elevated text-accentPrimary'
                    : 'border-accentAction/40 bg-elevated text-accentAction',
              ].join(' ')}
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-bold">Auditoría: {liveAudit.auditStatus}</p>
                {liveAudit.flaggedIngredients.length > 0 && (
                  <p className="mt-0.5 text-[11px] text-textPrimary">
                    Detectados: {liveAudit.flaggedIngredients.join(', ')}
                  </p>
                )}
              </div>
            </div>
          )}

          {errorMsg && (
            <p role="alert" className="text-xs font-medium text-alert">
              {errorMsg}
            </p>
          )}

          <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handlePersist(false)}
              className="cockpit-transition min-h-[44px] rounded-xl border border-borderSubtle bg-elevated px-3 text-xs font-semibold text-textPrimary hover:border-accentPrimary/60 disabled:opacity-60"
            >
              Solo Guardar en Catálogo
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handlePersist(Boolean(onSaveAndUseFood))}
              className="cockpit-transition inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-accentAction px-3 text-xs font-bold text-canvas hover:brightness-110 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {saving ? 'Guardando...' : 'Guardar y Usar Ahora'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
