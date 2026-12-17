import { useMemo, useState, type FormEvent } from 'react';
import { Globe, Plus, QrCode, Scale, Search, Star, X } from 'lucide-react';
import { OFF_ODBL_ATTRIBUTION } from '../../data/defaultPresets';
import { filterCatalogFoods, resolveSelectedFood } from '../../domain/foodSearch';
import { calculateMacrosForGrams } from '../../domain/macros';
import {
  computeGramsFromPortion,
  convertQuantityBetweenUnits,
  formatPortionFraction,
  getPortionOptionsForFood,
  getPreferredUnitForFood,
  type PortionUnitOption,
} from '../../domain/portions';
import { getCurrentHHMM } from '../../db/database';
import { searchProductsByText } from '../../services/openFoodFacts';
import { mealEntryFormSchema } from '../../types/schemas';
import type { FoodItem, MealEntry, MealWindow, PantryItem } from '../../types/core';

interface MealModalProps {
  isOpen: boolean;
  foods: FoodItem[];
  pantryItems?: PantryItem[];
  blacklist?: string[];
  editingEntry: MealEntry | null;
  initialFoodId?: string;
  onClose: () => void;
  onSaveFoodToCatalog?: (food: FoodItem) => Promise<void>;
  onRequestCreateFood?: (initialQuery: string) => void;
  onRequestBarcodeScanner?: () => void;
  onSave: (payload: {
    id?: string;
    food: FoodItem;
    grams: number;
    window: MealWindow;
    timestamp: string;
    deductFromPantry: boolean;
  }) => Promise<void>;
}

const WINDOW_OPTIONS: Array<{ value: MealWindow; label: string }> = [
  { value: 'BREAKFAST', label: 'Desayuno' },
  { value: 'PRE_WORKOUT', label: 'Pre-Entreno' },
  { value: 'INTRA_WORKOUT', label: 'Intra-Entreno' },
  { value: 'POST_WORKOUT', label: 'Post-Entreno' },
  { value: 'LUNCH', label: 'Almuerzo' },
  { value: 'DINNER', label: 'Cena' },
  { value: 'SNACK', label: 'Snack' },
];

const DEFAULT_GRAM_UNIT: PortionUnitOption = {
  id: 'grams',
  label: 'Gramos (g)',
  shortLabel: 'g',
  gramsPerUnit: 1,
  isGramMode: true,
  quickQuantities: [50, 100, 150, 200],
};

export function MealModal({
  isOpen,
  foods,
  pantryItems = [],
  blacklist = [],
  editingEntry,
  initialFoodId,
  onClose,
  onSaveFoodToCatalog,
  onRequestCreateFood,
  onRequestBarcodeScanner,
  onSave,
}: MealModalProps) {
  const initialFood =
    foods.find((f) => f.id === (editingEntry?.foodId ?? initialFoodId)) ?? foods[0];
  const initialPreferredUnit =
    !editingEntry && initialFood ? getPreferredUnitForFood(initialFood) : DEFAULT_GRAM_UNIT;

  const [search, setSearch] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [foodId, setFoodId] = useState(initialFood?.id ?? '');
  const [unitId, setUnitId] = useState<string>(initialPreferredUnit.id);
  const [quantity, setQuantity] = useState<string>(
    editingEntry
      ? String(editingEntry.grams)
      : initialPreferredUnit.isGramMode
        ? '150'
        : '1'
  );
  const [windowValue, setWindowValue] = useState<MealWindow>(
    editingEntry?.window ?? 'PRE_WORKOUT'
  );
  const [timestamp, setTimestamp] = useState(editingEntry?.timestamp ?? getCurrentHHMM());
  const [deductEnabled, setDeductEnabled] = useState<boolean>(
    editingEntry ? editingEntry.deductedFromPantry : true
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [offSearching, setOffSearching] = useState(false);
  const [offError, setOffError] = useState<string | null>(null);
  const [offResults, setOffResults] = useState<FoodItem[]>([]);

  const filteredFoods = useMemo(
    () => filterCatalogFoods(foods, { query: search, onlyFavorites }),
    [foods, search, onlyFavorites]
  );

  const selectedFood = useMemo(
    () => resolveSelectedFood(filteredFoods, foodId),
    [filteredFoods, foodId]
  );

  const portionOptions = useMemo(
    () => (selectedFood ? getPortionOptionsForFood(selectedFood) : [DEFAULT_GRAM_UNIT]),
    [selectedFood]
  );

  const activeUnit = useMemo(
    () => portionOptions.find((opt) => opt.id === unitId) ?? portionOptions[0] ?? DEFAULT_GRAM_UNIT,
    [portionOptions, unitId]
  );

  const effectiveGrams = useMemo(() => {
    const parsedQty = Number(quantity.replace(',', '.'));
    return computeGramsFromPortion(parsedQty, activeUnit.gramsPerUnit);
  }, [quantity, activeUnit.gramsPerUnit]);

  const matchingPantryItem = useMemo(
    () => (selectedFood ? pantryItems.find((p) => p.foodId === selectedFood.id) ?? null : null),
    [pantryItems, selectedFood]
  );

  const previewMacros = useMemo(() => {
    if (!selectedFood || effectiveGrams <= 0) return null;
    return calculateMacrosForGrams(selectedFood.macrosPer100g, effectiveGrams);
  }, [selectedFood, effectiveGrams]);

  if (!isOpen) return null;

  const trimmedQuery = search.trim();

  const applyFoodSelection = (food: FoodItem) => {
    setFoodId(food.id);
    if (!editingEntry) {
      const pref = getPreferredUnitForFood(food);
      setUnitId(pref.id);
      setQuantity(pref.isGramMode ? '150' : '1');
    }
  };

  const handleSelectUnit = (nextUnit: PortionUnitOption) => {
    const parsedQty = Number(quantity.replace(',', '.'));
    const converted = convertQuantityBetweenUnits(parsedQty, activeUnit, nextUnit);
    setUnitId(nextUnit.id);
    setQuantity(String(converted));
  };

  const handleOnlineSearch = async () => {
    setOffError(null);
    setOffResults([]);
    setOffSearching(true);
    try {
      const res = await searchProductsByText(trimmedQuery, blacklist);
      if (!res.ok) {
        setOffError(res.error);
        return;
      }
      if (res.items.length === 0) {
        setOffError(
          `Sin resultados online para "${trimmedQuery}". Usa Foto Etiqueta o ingreso manual.`
        );
        return;
      }
      setOffResults(res.items.map((item) => item.food));
    } finally {
      setOffSearching(false);
    }
  };

  const handleSelectOnlineFood = async (food: FoodItem) => {
    if (onSaveFoodToCatalog) {
      await onSaveFoodToCatalog(food);
    }
    setOffResults([]);
    setSearch('');
    applyFoodSelection(food);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!selectedFood) {
      setErrorMsg(
        'Ningún alimento coincide con tu búsqueda. Búscalo gratis en Open Food Facts, escanea su etiqueta o créalo.'
      );
      return;
    }

    const parsed = mealEntryFormSchema.safeParse({
      foodId: selectedFood.id,
      grams: effectiveGrams,
      window: windowValue,
      timestamp,
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Revisa los datos de la ingesta.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        id: editingEntry?.id,
        food: selectedFood,
        grams: parsed.data.grams,
        window: parsed.data.window,
        timestamp: parsed.data.timestamp,
        deductFromPantry: Boolean(matchingPantryItem) && deductEnabled,
      });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al guardar comida.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="meal-modal-title"
      className="fixed inset-0 z-50 flex flex-col items-center justify-end overflow-hidden bg-canvas/85 px-2 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-[calc(0.5rem+env(safe-area-inset-bottom)+var(--keyboard-inset,0px))] sm:justify-center"
    >
      <div className="flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-2xl border border-borderSubtle bg-surface text-textPrimary">
        <div className="flex shrink-0 items-center justify-between border-b border-borderSubtle px-4 py-3">
          <h2 id="meal-modal-title" className="text-base font-bold text-textPrimary">
            {editingEntry ? 'Editar Ingesta' : 'Registrar Ingesta'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-borderSubtle bg-elevated text-textMuted hover:text-textPrimary"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="modal-scroll-body flex-1 overflow-y-auto px-4 py-3">
          <form onSubmit={handleSubmit} className="space-y-3 pb-6">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-textMuted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  enterKeyHint="search"
                  placeholder="Buscar alimento en catálogo..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setOffResults([]);
                    setOffError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      e.currentTarget.blur();
                    }
                  }}
                  className="min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas pl-9 pr-3 text-sm text-textPrimary placeholder:text-textMuted focus:border-accentPrimary focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() => setOnlyFavorites((prev) => !prev)}
                aria-pressed={onlyFavorites}
                aria-label="Filtrar favoritos"
                className={[
                  'cockpit-transition flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border px-3',
                  onlyFavorites
                    ? 'border-accentPrimary bg-accentPrimary text-canvas'
                    : 'border-borderSubtle bg-elevated text-textMuted',
                ].join(' ')}
              >
                <Star className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {onRequestBarcodeScanner && (
                <button
                  type="button"
                  onClick={onRequestBarcodeScanner}
                  className="cockpit-transition inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl border border-borderSubtle bg-elevated px-2 text-[11px] font-semibold text-protein hover:border-protein/60"
                >
                  <QrCode className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Barras / QR</span>
                </button>
              )}
              <button
                type="button"
                disabled={offSearching || trimmedQuery.length < 2}
                onClick={() => void handleOnlineSearch()}
                className="cockpit-transition inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl border border-borderSubtle bg-elevated px-2 text-[11px] font-semibold text-accentPrimary hover:border-accentPrimary/60 disabled:opacity-50"
              >
                <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{offSearching ? 'Buscando...' : 'Buscar Online'}</span>
              </button>
              {onRequestCreateFood && (
                <button
                  type="button"
                  onClick={() => onRequestCreateFood(trimmedQuery)}
                  className="cockpit-transition inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl border border-accentAction/40 bg-elevated px-2 text-[11px] font-semibold text-accentAction hover:border-accentAction"
                >
                  <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Crear / Etiqueta</span>
                </button>
              )}
            </div>

            {offError && (
              <p className="rounded-xl border border-borderSubtle bg-elevated/70 p-2.5 text-[11px] text-textMuted">
                {offError}
              </p>
            )}

            {offResults.length > 0 && (
              <div className="space-y-2 rounded-xl border border-protein/40 bg-elevated/60 p-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-protein">
                    Open Food Facts ({offResults.length})
                  </span>
                  <span className="text-[10px] text-textMuted">Toca para agregar y usar</span>
                </div>
                <div className="max-h-40 space-y-1.5 overflow-y-auto">
                  {offResults.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => void handleSelectOnlineFood(item)}
                      className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg border border-borderSubtle bg-canvas px-2.5 py-2 text-left hover:border-protein"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-textPrimary">
                          {item.name} {item.brand ? `· ${item.brand}` : ''}
                        </p>
                        <p className="tabular-nums font-mono text-[10px] text-textMuted">
                          100g: {item.macrosPer100g.calories} kcal · {item.macrosPer100g.protein}P{' '}
                          {item.macrosPer100g.carbs}C {item.macrosPer100g.fats}G
                        </p>
                      </div>
                      <span
                        className={[
                          'shrink-0 rounded-md bg-elevated px-1.5 py-0.5 text-[10px] font-bold',
                          item.auditStatus === 'TOXIC'
                            ? 'text-alert'
                            : item.auditStatus === 'WARNING'
                              ? 'text-accentPrimary'
                              : 'text-accentAction',
                        ].join(' ')}
                      >
                        {item.auditStatus}
                      </span>
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-textMuted">{OFF_ODBL_ATTRIBUTION}</p>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-textMuted">
                  Coincidencias locales ({filteredFoods.length})
                </span>
                {selectedFood && (
                  <span className="truncate pl-2 text-xs font-semibold text-accentPrimary">
                    {selectedFood.name}
                  </span>
                )}
              </div>

              {filteredFoods.length === 0 ? (
                <div className="space-y-2.5 rounded-xl border border-accentPrimary/35 bg-elevated/70 p-3.5 text-center">
                  <p className="text-xs font-semibold text-textPrimary">
                    No encontramos{' '}
                    {trimmedQuery ? `"${trimmedQuery}"` : 'ese alimento'} en tu catálogo local.
                  </p>
                  <p className="text-[11px] text-textMuted">
                    Búscalo gratis en Open Food Facts (sin API Keys), escanea su etiqueta nutricional o créalo manualmente.
                  </p>
                  <div className="grid grid-cols-1 gap-2 pt-1">
                    {trimmedQuery.length >= 2 && (
                      <button
                        type="button"
                        disabled={offSearching}
                        onClick={() => void handleOnlineSearch()}
                        className="cockpit-transition inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-accentPrimary px-3 text-xs font-bold text-canvas hover:brightness-110 disabled:opacity-60"
                      >
                        <Globe className="h-4 w-4" aria-hidden="true" />
                        {offSearching
                          ? 'Buscando en Open Food Facts...'
                          : `Buscar "${trimmedQuery}" Online (Gratis)`}
                      </button>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                      {onRequestCreateFood && (
                        <button
                          type="button"
                          onClick={() => onRequestCreateFood(trimmedQuery)}
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-accentAction/40 bg-canvas px-2 text-xs font-semibold text-accentAction"
                        >
                          <Plus className="h-4 w-4" aria-hidden="true" />
                          Crear / Etiqueta
                        </button>
                      )}
                      {onRequestBarcodeScanner && (
                        <button
                          type="button"
                          onClick={onRequestBarcodeScanner}
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-borderSubtle bg-canvas px-2 text-xs font-semibold text-protein"
                        >
                          <QrCode className="h-4 w-4" aria-hidden="true" />
                          Código Barras/QR
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  role="listbox"
                  aria-label="Alimentos coincidentes"
                  className="max-h-36 space-y-1.5 overflow-y-auto rounded-xl border border-borderSubtle bg-canvas p-1.5"
                >
                  {filteredFoods.map((food) => {
                    const active = selectedFood?.id === food.id;
                    return (
                      <button
                        key={food.id}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => applyFoodSelection(food)}
                        className={[
                          'cockpit-transition flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left',
                          active
                            ? 'border-accentPrimary bg-elevated text-textPrimary'
                            : 'border-transparent bg-surface/60 text-textMuted hover:bg-elevated/60 hover:text-textPrimary',
                        ].join(' ')}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-textPrimary">
                            {food.isFavorite ? '★ ' : ''}
                            {food.name}
                          </p>
                          <p className="tabular-nums font-mono text-[10px] text-textMuted">
                            100g: {food.macrosPer100g.calories} kcal ·{' '}
                            <span className="text-protein">{food.macrosPer100g.protein}P</span>{' '}
                            <span className="text-carbs">{food.macrosPer100g.carbs}C</span>{' '}
                            <span className="text-fats">{food.macrosPer100g.fats}G</span>
                          </p>
                        </div>
                        {active && (
                          <span className="shrink-0 rounded-md bg-accentPrimary px-1.5 py-0.5 text-[10px] font-bold text-canvas">
                            Activo
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {selectedFood && (
              <div className="space-y-2 rounded-xl border border-borderSubtle bg-elevated/40 p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-textMuted">
                    <Scale className="h-3.5 w-3.5 text-accentPrimary" aria-hidden="true" />
                    Medida / Porción
                  </span>
                  {!activeUnit.isGramMode && effectiveGrams > 0 && (
                    <span className="tabular-nums font-mono text-xs font-bold text-accentPrimary">
                      ≈ {effectiveGrams} g (aprox.)
                    </span>
                  )}
                </div>

                <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                  {portionOptions.map((opt) => {
                    const selected = activeUnit.id === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectUnit(opt)}
                        className={[
                          'cockpit-transition min-h-[40px] shrink-0 rounded-lg border px-2.5 text-[11px] font-semibold',
                          selected
                            ? 'border-accentPrimary bg-accentPrimary text-canvas'
                            : 'border-borderSubtle bg-canvas text-textMuted hover:text-textPrimary',
                        ].join(' ')}
                      >
                        {opt.label}
                        {!opt.isGramMode && (
                          <span className="ml-1 font-mono opacity-80">
                            (~{opt.gramsPerUnit}g)
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {activeUnit.quickQuantities.map((presetQty) => (
                    <button
                      key={presetQty}
                      type="button"
                      onClick={() => setQuantity(String(presetQty))}
                      className={[
                        'cockpit-transition tabular-nums min-h-[38px] flex-1 rounded-lg border px-2 font-mono text-xs font-bold',
                        Number(quantity.replace(',', '.')) === presetQty
                          ? 'border-accentAction bg-accentAction text-canvas'
                          : 'border-borderSubtle bg-canvas text-textPrimary hover:border-accentAction/60',
                      ].join(' ')}
                    >
                      {activeUnit.isGramMode
                        ? `${presetQty} g`
                        : `${formatPortionFraction(presetQty)} ${activeUnit.shortLabel}`}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-textMuted">
                  {activeUnit.isGramMode
                    ? 'Gramos (g)'
                    : `Cantidad (${activeUnit.shortLabel})`}
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  step="any"
                  min={activeUnit.isGramMode ? '1' : '0.1'}
                  max="3000"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  required
                  className="tabular-nums mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 font-mono text-sm text-textPrimary focus:border-accentPrimary focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-textMuted">Hora</span>
                <input
                  type="time"
                  value={timestamp}
                  onChange={(e) => setTimestamp(e.target.value)}
                  required
                  className="tabular-nums mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 font-mono text-sm text-textPrimary focus:border-accentPrimary focus:outline-none"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-xs font-medium text-textMuted">Ventana Crononutricional</span>
              <select
                value={windowValue}
                onChange={(e) => setWindowValue(e.target.value as MealWindow)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 text-sm text-textPrimary focus:border-accentPrimary focus:outline-none"
              >
                {WINDOW_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            {previewMacros && (
              <div className="space-y-1.5 rounded-xl border border-borderSubtle bg-elevated/70 p-2.5">
                {!activeUnit.isGramMode && (
                  <p className="text-center font-mono text-[10px] text-textMuted tabular-nums">
                    Cálculo sobre {effectiveGrams} g aproximados ({selectedFood?.name})
                  </p>
                )}
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div>
                    <p className="text-[10px] text-textMuted">Kcal</p>
                    <p className="tabular-nums font-mono text-xs font-bold text-textPrimary">
                      {previewMacros.calories}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-protein">Prot</p>
                    <p className="tabular-nums font-mono text-xs font-bold text-protein">
                      {previewMacros.protein}g
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-carbs">Carb</p>
                    <p className="tabular-nums font-mono text-xs font-bold text-carbs">
                      {previewMacros.carbs}g
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-fats">Grasa</p>
                    <p className="tabular-nums font-mono text-xs font-bold text-fats">
                      {previewMacros.fats}g
                    </p>
                  </div>
                </div>
              </div>
            )}

            {matchingPantryItem && (
              <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-2 rounded-xl border border-borderSubtle bg-elevated/60 px-3 py-2">
                <span className="text-xs text-textPrimary">
                  Descontar de Despensa{' '}
                  <span className="tabular-nums font-mono text-textMuted">
                    (disp. {matchingPantryItem.currentStockGrams} g)
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={deductEnabled}
                  onChange={(e) => setDeductEnabled(e.target.checked)}
                  className="h-5 w-5 accent-emerald-500"
                />
              </label>
            )}

            {errorMsg && (
              <p role="alert" className="text-xs font-medium text-alert">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={saving || !selectedFood || effectiveGrams <= 0}
              className="cockpit-transition min-h-[48px] w-full rounded-xl bg-accentAction px-4 py-3 text-sm font-bold text-canvas hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? 'Guardando...' : editingEntry ? 'Actualizar Ingesta' : 'Confirmar Ingesta'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
