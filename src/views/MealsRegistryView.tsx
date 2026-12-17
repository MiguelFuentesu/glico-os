import { useMemo, useState } from 'react';
import { BookOpen, Globe, Mic, Plus, QrCode, Search, Star } from 'lucide-react';
import { ViewStateWrapper } from '../components/common/ViewStateWrapper';
import { ErrorBoundary } from '../components/layout/ErrorBoundary';
import { MealList } from '../components/meals/MealList';
import { BarcodeScannerPanel } from '../components/bionic/BarcodeScannerPanel';
import { VoiceKitchenPanel } from '../components/bionic/VoiceKitchenPanel';
import { OFF_ODBL_ATTRIBUTION } from '../data/defaultPresets';
import { filterCatalogFoods } from '../domain/foodSearch';
import { searchProductsByText } from '../services/openFoodFacts';
import type { AisleCategory, FoodItem, MealEntry, MealWindow } from '../types/core';

export type RegistryMode = 'catalog' | 'scanner' | 'voice';

interface MealsRegistryViewProps {
  isLoading: boolean;
  error?: string | null;
  todayKey: string;
  foods: FoodItem[];
  meals: MealEntry[];
  blacklist: string[];
  mode?: RegistryMode;
  onChangeMode?: (mode: RegistryMode) => void;
  onToggleFavorite: (food: FoodItem) => void;
  onQuickLogFood: (food: FoodItem) => void;
  onEditMeal: (entry: MealEntry) => void;
  onDeleteMeal: (id: string) => void;
  onOpenNewMeal: () => void;
  onSaveFoodToCatalog: (food: FoodItem) => Promise<void>;
  onSaveAndLogFood: (payload: {
    food: FoodItem;
    grams: number;
    window: MealWindow;
    timestamp: string;
  }) => Promise<void>;
  onRegisterMeals: (entries: MealEntry[]) => Promise<void>;
  onOpenCreateFood: (initialName?: string, initialBarcode?: string) => void;
}

const AISLE_LABELS: Record<AisleCategory | 'ALL', string> = {
  ALL: 'Todos',
  CARNICERIA_PESCADERIA: 'Carnes/Pescado',
  LACTEOS_HUEVOS: 'Lácteos/Huevos',
  FRUTAS_VERDURAS: 'Frutas/Verduras',
  DESPENSA_SECOS: 'Despensa Secos',
  PANADERIA: 'Panadería',
  SUPLEMENTOS: 'Suplementos',
  OTROS: 'Otros',
};

export function MealsRegistryView({
  isLoading,
  error,
  todayKey,
  foods,
  meals,
  blacklist,
  mode: controlledMode,
  onChangeMode,
  onToggleFavorite,
  onQuickLogFood,
  onEditMeal,
  onDeleteMeal,
  onOpenNewMeal,
  onSaveFoodToCatalog,
  onSaveAndLogFood,
  onRegisterMeals,
  onOpenCreateFood,
}: MealsRegistryViewProps) {
  const [internalMode, setInternalMode] = useState<RegistryMode>('catalog');
  const mode = controlledMode ?? internalMode;
  const setMode = (nextMode: RegistryMode) => {
    setInternalMode(nextMode);
    onChangeMode?.(nextMode);
  };
  const [query, setQuery] = useState('');
  const [aisleFilter, setAisleFilter] = useState<AisleCategory | 'ALL'>('ALL');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const [offSearching, setOffSearching] = useState(false);
  const [offError, setOffError] = useState<string | null>(null);
  const [offResults, setOffResults] = useState<FoodItem[]>([]);

  const filteredFoods = useMemo(
    () =>
      filterCatalogFoods(foods, {
        query,
        aisle: aisleFilter,
        onlyFavorites,
      }),
    [foods, query, aisleFilter, onlyFavorites]
  );

  const modeButtons: Array<{ id: RegistryMode; label: string; Icon: typeof BookOpen }> = [
    { id: 'catalog', label: 'Catálogo', Icon: BookOpen },
    { id: 'scanner', label: 'Escáner', Icon: QrCode },
    { id: 'voice', label: 'Voz', Icon: Mic },
  ];

  const handleOnlineSearch = async () => {
    setOffError(null);
    setOffResults([]);
    setOffSearching(true);
    try {
      const res = await searchProductsByText(query, blacklist);
      if (!res.ok) {
        setOffError(res.error);
        return;
      }
      if (res.items.length === 0) {
        setOffError(
          `Sin coincidencias online para "${query.trim()}". Crea el alimento con Foto de Etiqueta.`
        );
        return;
      }
      setOffResults(res.items.map((item) => item.food));
    } finally {
      setOffSearching(false);
    }
  };

  return (
    <ViewStateWrapper
      isLoading={isLoading}
      error={error}
      isEmpty={!isLoading && foods.length === 0}
      emptyTitle="Catálogo de alimentos vacío"
      emptyDescription="No se encontraron alimentos limpios cargados en IndexedDB."
    >
      <div className="space-y-4">
        <div
          role="tablist"
          aria-label="Modos de registro Ojo Biónico"
          className="grid grid-cols-3 gap-1.5 rounded-2xl border border-borderSubtle bg-surface p-1.5"
        >
          {modeButtons.map(({ id, label, Icon }) => {
            const active = mode === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMode(id)}
                className={[
                  'cockpit-transition flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-bold',
                  active
                    ? 'bg-accentPrimary text-canvas'
                    : 'text-textMuted hover:text-textPrimary',
                ].join(' ')}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {mode === 'scanner' && (
          <ErrorBoundary moduleName="Escáner & Auditoría">
            <BarcodeScannerPanel
              foods={foods}
              blacklist={blacklist}
              onSaveFoodToCatalog={onSaveFoodToCatalog}
              onSaveAndLogFood={onSaveAndLogFood}
              onCreateFromBarcode={(code) => onOpenCreateFood('', code)}
            />
          </ErrorBoundary>
        )}

        {mode === 'voice' && (
          <ErrorBoundary moduleName="Modo Cocina por Voz">
            <VoiceKitchenPanel
              todayKey={todayKey}
              foods={foods}
              onRegisterMeals={onRegisterMeals}
            />
          </ErrorBoundary>
        )}

        {mode === 'catalog' && (
          <>
            <section aria-label="Registro de ingestas de hoy" className="space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-textPrimary">Registro Diario</h2>
                <button
                  type="button"
                  onClick={onOpenNewMeal}
                  className="cockpit-transition inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-accentPrimary px-3 text-xs font-bold text-canvas hover:brightness-110"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Nueva Ingesta
                </button>
              </div>
              <MealList
                entries={meals}
                onEdit={onEditMeal}
                onDelete={onDeleteMeal}
                onAddNew={onOpenNewMeal}
              />
            </section>

            <section aria-label="Catálogo de alimentos limpios" className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-textPrimary">Catálogo Base Limpio</h2>
                  <span className="tabular-nums font-mono text-xs text-accentAction">
                    {filteredFoods.length} / {foods.length} ítems
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenCreateFood(query.trim())}
                  className="cockpit-transition inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-accentAction/40 bg-elevated px-3 text-xs font-bold text-accentAction hover:border-accentAction"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Nuevo / Etiqueta
                </button>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-textMuted"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    placeholder="Buscar alimento..."
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setOffResults([]);
                      setOffError(null);
                    }}
                    className="min-h-[44px] w-full rounded-xl border border-borderSubtle bg-surface pl-9 pr-3 text-sm text-textPrimary placeholder:text-textMuted focus:border-accentPrimary focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setOnlyFavorites((prev) => !prev)}
                  aria-pressed={onlyFavorites}
                  aria-label="Solo favoritos"
                  className={[
                    'cockpit-transition flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border',
                    onlyFavorites
                      ? 'border-accentPrimary bg-accentPrimary text-canvas'
                      : 'border-borderSubtle bg-surface text-textMuted',
                  ].join(' ')}
                >
                  <Star className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {(Object.keys(AISLE_LABELS) as Array<AisleCategory | 'ALL'>).map((aisle) => (
                  <button
                    key={aisle}
                    type="button"
                    onClick={() => setAisleFilter(aisle)}
                    className={[
                      'cockpit-transition min-h-[44px] shrink-0 rounded-xl border px-3 text-xs font-semibold',
                      aisleFilter === aisle
                        ? 'border-accentPrimary bg-accentPrimary text-canvas'
                        : 'border-borderSubtle bg-surface text-textMuted hover:text-textPrimary',
                    ].join(' ')}
                  >
                    {AISLE_LABELS[aisle]}
                  </button>
                ))}
              </div>

              {query.trim().length >= 2 && (
                <button
                  type="button"
                  disabled={offSearching}
                  onClick={() => void handleOnlineSearch()}
                  className="cockpit-transition inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-borderSubtle bg-surface px-3 text-xs font-semibold text-protein hover:border-protein/60 disabled:opacity-60"
                >
                  <Globe className="h-4 w-4" aria-hidden="true" />
                  {offSearching
                    ? 'Buscando en Open Food Facts...'
                    : `Buscar "${query.trim()}" en Open Food Facts (Gratis)`}
                </button>
              )}

              {offError && (
                <p className="rounded-xl border border-borderSubtle bg-surface p-3 text-xs text-textMuted">
                  {offError}
                </p>
              )}

              {offResults.length > 0 && (
                <div className="space-y-2 rounded-2xl border border-protein/40 bg-surface p-3">
                  <p className="text-xs font-bold text-protein">
                    Resultados Open Food Facts ({offResults.length})
                  </p>
                  <div className="space-y-1.5">
                    {offResults.map((food) => (
                      <div
                        key={food.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-borderSubtle bg-canvas px-3 py-2"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-textPrimary">
                            {food.name} {food.brand ? `· ${food.brand}` : ''}
                          </p>
                          <p className="tabular-nums font-mono text-[10px] text-textMuted">
                            100g: {food.macrosPer100g.calories} kcal · {food.macrosPer100g.protein}P{' '}
                            {food.macrosPer100g.carbs}C {food.macrosPer100g.fats}G ·{' '}
                            <span
                              className={
                                food.auditStatus === 'TOXIC'
                                  ? 'text-alert'
                                  : food.auditStatus === 'WARNING'
                                    ? 'text-accentPrimary'
                                    : 'text-accentAction'
                              }
                            >
                              {food.auditStatus}
                            </span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            void onSaveFoodToCatalog(food);
                            setOffResults([]);
                          }}
                          className="min-h-[44px] shrink-0 rounded-xl bg-accentAction px-3 text-xs font-bold text-canvas"
                        >
                          Agregar
                        </button>
                      </div>
                    ))}
                  </div>
                  <p className="text-[10px] text-textMuted">{OFF_ODBL_ATTRIBUTION}</p>
                </div>
              )}

              {filteredFoods.length === 0 ? (
                <div className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-5 text-center">
                  <p className="text-xs font-semibold text-textPrimary">
                    Ningún alimento coincide localmente con{' '}
                    {query.trim() ? `"${query.trim()}"` : 'el filtro actual'}.
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => onOpenCreateFood(query.trim())}
                      className="cockpit-transition inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-accentPrimary px-3 text-xs font-bold text-canvas hover:brightness-110"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Crear {query.trim() ? `"${query.trim()}"` : 'Alimento'} (Etiqueta/Manual)
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode('scanner')}
                      className="cockpit-transition inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated px-3 text-xs font-semibold text-protein hover:border-protein/60"
                    >
                      <QrCode className="h-4 w-4" aria-hidden="true" />
                      Ir a Escáner Barras/QR
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredFoods.map((food) => (
                    <article
                      key={food.id}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-borderSubtle bg-surface px-3.5 py-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={[
                              'rounded-md bg-elevated px-1.5 py-0.5 text-[10px] font-semibold',
                              food.auditStatus === 'TOXIC'
                                ? 'text-alert'
                                : food.auditStatus === 'WARNING'
                                  ? 'text-accentPrimary'
                                  : 'text-accentAction',
                            ].join(' ')}
                          >
                            {food.auditStatus}
                          </span>
                          <span className="truncate text-[11px] text-textMuted">
                            {AISLE_LABELS[food.aisle]}
                          </span>
                        </div>
                        <h3 className="mt-0.5 truncate text-sm font-semibold text-textPrimary">
                          {food.name}
                        </h3>
                        <p className="tabular-nums mt-0.5 font-mono text-[11px] text-textMuted">
                          100g: {food.macrosPer100g.calories} kcal ·{' '}
                          <span className="text-protein">{food.macrosPer100g.protein}P</span>{' '}
                          <span className="text-carbs">{food.macrosPer100g.carbs}C</span>{' '}
                          <span className="text-fats">{food.macrosPer100g.fats}G</span>
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(food)}
                          aria-pressed={Boolean(food.isFavorite)}
                          aria-label={`Favorito ${food.name}`}
                          className={[
                            'cockpit-transition flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-borderSubtle bg-elevated',
                            food.isFavorite ? 'text-accentPrimary' : 'text-textMuted',
                          ].join(' ')}
                        >
                          <Star
                            className="h-4 w-4"
                            fill={food.isFavorite ? 'currentColor' : 'none'}
                            aria-hidden="true"
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => onQuickLogFood(food)}
                          aria-label={`Registrar ${food.name}`}
                          className="cockpit-transition flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-accentAction text-canvas hover:brightness-110"
                        >
                          <Plus className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </ViewStateWrapper>
  );
}
