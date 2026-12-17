import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChefHat,
  Clock,
  ShoppingBag,
  Store,
  Utensils,
} from 'lucide-react';
import {
  generateHeuristicRecipes,
  type ChefContextWindow,
  type ChefRecipeOption,
  type MacroGap,
} from '../../domain/macroChef';
import {
  analyzeEatingHistory,
  generateFastFoodOptions,
  generateShoppingRecipes,
  type BudgetTier,
  type FastFoodOption,
  type SmartShoppingRecipe,
} from '../../domain/smartChef';
import { calculateMacrosForGrams } from '../../domain/macros';
import { getCurrentHHMM } from '../../db/database';
import type { DayType, FoodItem, MealEntry, MealWindow, PantryItem } from '../../types/core';

interface MacroChefPanelProps {
  todayKey: string;
  dayType: DayType;
  gap: MacroGap;
  todayMeals: MealEntry[];
  allMeals: MealEntry[];
  pantry: PantryItem[];
  foods: FoodItem[];
  onRegisterRecipe: (entries: MealEntry[]) => Promise<void>;
}

type ChefModeTab = 'pantry' | 'buy' | 'fastfood';

const WINDOW_LABELS: Record<MealWindow, string> = {
  BREAKFAST: 'Desayuno',
  PRE_WORKOUT: 'Pre-Entreno',
  INTRA_WORKOUT: 'Intra-Entreno',
  POST_WORKOUT: 'Post-Entreno',
  LUNCH: 'Almuerzo',
  DINNER: 'Cena',
  SNACK: 'Snack',
};

export function MacroChefPanel({
  todayKey,
  dayType,
  gap,
  todayMeals,
  allMeals,
  pantry,
  foods,
  onRegisterRecipe,
}: MacroChefPanelProps) {
  const [chefTab, setChefTab] = useState<ChefModeTab>('pantry');
  const [contextWindow, setContextWindow] = useState<ChefContextWindow>('GENERAL');
  const [budgetTier, setBudgetTier] = useState<BudgetTier>('ECONOMIC');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const history = useMemo(
    () =>
      analyzeEatingHistory({
        todayMeals,
        allMeals,
        dayType,
        todayKey,
      }),
    [todayMeals, allMeals, dayType, todayKey]
  );

  const pantryRecipes = useMemo(
    () =>
      generateHeuristicRecipes({
        gap,
        pantry,
        foods,
        contextWindow,
      }),
    [gap, pantry, foods, contextWindow]
  );

  const shoppingRecipes = useMemo(
    () =>
      generateShoppingRecipes({
        gap,
        budgetTier,
        pantry,
        foods,
        history,
        contextWindow,
      }),
    [gap, budgetTier, pantry, foods, history, contextWindow]
  );

  const fastFoodOptions = useMemo(
    () =>
      generateFastFoodOptions({
        gap,
        budgetTier,
        contextWindow,
      }),
    [gap, budgetTier, contextWindow]
  );

  const resolveTargetWindow = (): MealWindow =>
    contextWindow === 'PRE_WORKOUT'
      ? 'PRE_WORKOUT'
      : contextWindow === 'POST_WORKOUT'
        ? 'POST_WORKOUT'
        : history.missingWindows[0] ?? 'LUNCH';

  const handleApplyPantryRecipe = async (recipe: ChefRecipeOption) => {
    const foodMap = new Map(foods.map((f) => [f.id, f]));
    const pantryFoodIds = new Set(pantry.map((p) => p.foodId));
    const nowIso = new Date().toISOString();
    const hhmm = getCurrentHHMM();
    const targetWindow = resolveTargetWindow();

    const entries: MealEntry[] = recipe.ingredients.map((ing) => {
      const matchedFood = ing.foodId
        ? foodMap.get(ing.foodId)
        : foods.find((f) => f.name.toLowerCase() === ing.foodName.toLowerCase());

      const calculatedMacros = matchedFood
        ? calculateMacrosForGrams(matchedFood.macrosPer100g, ing.grams)
        : {
            calories: Math.round(
              recipe.macros.calories / Math.max(1, recipe.ingredients.length)
            ),
            protein:
              Math.round((recipe.macros.protein / Math.max(1, recipe.ingredients.length)) * 10) /
              10,
            carbs:
              Math.round((recipe.macros.carbs / Math.max(1, recipe.ingredients.length)) * 10) / 10,
            fats:
              Math.round((recipe.macros.fats / Math.max(1, recipe.ingredients.length)) * 10) / 10,
          };

      const resolvedFoodId = matchedFood?.id ?? ing.foodId ?? 'custom-chef';
      return {
        id: crypto.randomUUID(),
        date: todayKey,
        foodId: resolvedFoodId,
        foodName: matchedFood?.name ?? ing.foodName,
        grams: ing.grams,
        window: targetWindow,
        timestamp: hhmm,
        calculatedMacros,
        deductedFromPantry: pantryFoodIds.has(resolvedFoodId),
        updatedAt: nowIso,
      };
    });

    await onRegisterRecipe(entries);
    setSavedNotice(`Receta "${recipe.title}" registrada y descontada de tu despensa.`);
  };

  const handleApplyShoppingRecipe = async (recipe: SmartShoppingRecipe) => {
    const foodMap = new Map(foods.map((f) => [f.id, f]));
    const pantryFoodIds = new Set(pantry.map((p) => p.foodId));
    const nowIso = new Date().toISOString();
    const hhmm = getCurrentHHMM();
    const targetWindow = resolveTargetWindow();

    const entries: MealEntry[] = recipe.ingredients.map((ing) => {
      const matched = foodMap.get(ing.foodId);
      const calculatedMacros = matched
        ? calculateMacrosForGrams(matched.macrosPer100g, ing.requiredGrams)
        : {
            calories: Math.round(recipe.macros.calories / Math.max(1, recipe.ingredients.length)),
            protein:
              Math.round((recipe.macros.protein / Math.max(1, recipe.ingredients.length)) * 10) /
              10,
            carbs:
              Math.round((recipe.macros.carbs / Math.max(1, recipe.ingredients.length)) * 10) / 10,
            fats:
              Math.round((recipe.macros.fats / Math.max(1, recipe.ingredients.length)) * 10) / 10,
          };

      return {
        id: crypto.randomUUID(),
        date: todayKey,
        foodId: ing.foodId,
        foodName: ing.foodName,
        grams: ing.requiredGrams,
        window: targetWindow,
        timestamp: hhmm,
        calculatedMacros,
        deductedFromPantry: pantryFoodIds.has(ing.foodId),
        updatedAt: nowIso,
      };
    });

    await onRegisterRecipe(entries);
    setSavedNotice(`"${recipe.title}" registrada en ${WINDOW_LABELS[targetWindow]}.`);
  };

  const handleApplyFastFood = async (option: FastFoodOption) => {
    const nowIso = new Date().toISOString();
    const hhmm = getCurrentHHMM();
    const targetWindow = resolveTargetWindow();
    const entry: MealEntry = {
      id: crypto.randomUUID(),
      date: todayKey,
      foodId: option.id,
      foodName: option.title,
      grams: option.suggestedGrams,
      window: targetWindow,
      timestamp: hhmm,
      calculatedMacros: option.macros,
      deductedFromPantry: false,
      updatedAt: nowIso,
    };
    await onRegisterRecipe([entry]);
    setSavedNotice(`Pedido "${option.title}" registrado en ${WINDOW_LABELS[targetWindow]}.`);
  };

  return (
    <div className="space-y-4">
      <section className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ChefHat className="h-4 w-4 text-accentPrimary" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-bold text-textPrimary">Chef Tetris Inteligente</h2>
              <p className="text-[11px] text-accentAction">
                100% Local (\$0) · Usa tu despensa, historial 30d y presupuesto
              </p>
            </div>
          </div>
          <span className="tabular-nums font-mono text-xs text-textMuted">
            {gap.calories} kcal rest.
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 rounded-xl border border-borderSubtle bg-elevated/60 p-2.5 text-center">
          <div>
            <p className="text-[10px] text-protein">Prot restante</p>
            <p className="tabular-nums font-mono text-xs font-bold text-protein">
              {gap.protein} g
            </p>
          </div>
          <div>
            <p className="text-[10px] text-carbs">Carb restante</p>
            <p className="tabular-nums font-mono text-xs font-bold text-carbs">
              {gap.carbs} g
            </p>
          </div>
          <div>
            <p className="text-[10px] text-fats">Grasa restante</p>
            <p className="tabular-nums font-mono text-xs font-bold text-fats">
              {gap.fats} g
            </p>
          </div>
        </div>

        <div className="space-y-1.5 rounded-xl border border-borderSubtle bg-canvas/70 p-3 text-[11px]">
          <div className="flex items-center gap-1.5 font-semibold text-textPrimary">
            <Clock className="h-3.5 w-3.5 text-accentPrimary" aria-hidden="true" />
            <span>Balance de Hoy & Historial (30 días)</span>
          </div>
          <p className="text-textMuted">
            <strong className="text-textPrimary">Ya comiste hoy:</strong>{' '}
            {history.todayFoodNames.length > 0
              ? history.todayFoodNames.join(', ')
              : 'Aún no registras comidas hoy.'}
          </p>
          <p className="text-textMuted">
            <strong className="text-textPrimary">Comidas que te faltan:</strong>{' '}
            {history.missingWindows.length > 0
              ? history.missingWindows.map((w) => WINDOW_LABELS[w]).join(' · ')
              : 'Ventanas principales cubiertas.'}
          </p>
          {history.daysTracked30d > 0 && (
            <p className="tabular-nums text-textMuted">
              <strong className="text-protein">Tus últimos 30 días ({history.daysTracked30d}d):</strong>{' '}
              promedio {history.avgDailyCalories30d} kcal / {history.avgDailyProtein30d}g P · Frecuentes:{' '}
              {history.topFoodNames.join(', ') || 'Sin patrón aún'}
            </p>
          )}
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { id: 'GENERAL', label: 'General' },
              { id: 'PRE_WORKOUT', label: 'Pre-Entreno' },
              { id: 'POST_WORKOUT', label: 'Post-Entreno' },
            ] as const
          ).map((ctx) => (
            <button
              key={ctx.id}
              type="button"
              onClick={() => setContextWindow(ctx.id)}
              className={[
                'cockpit-transition min-h-[44px] rounded-xl border px-2 text-xs font-bold',
                contextWindow === ctx.id
                  ? 'border-accentPrimary bg-accentPrimary text-canvas'
                  : 'border-borderSubtle bg-elevated text-textMuted hover:text-textPrimary',
              ].join(' ')}
            >
              {ctx.label}
            </button>
          ))}
        </div>

        <div className="space-y-1">
          <span className="text-[11px] font-medium text-textMuted">
            Nivel de Compra / Supermercado
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setBudgetTier('ECONOMIC')}
              className={[
                'cockpit-transition min-h-[44px] rounded-xl border px-2.5 text-left text-xs',
                budgetTier === 'ECONOMIC'
                  ? 'border-accentAction bg-elevated font-bold text-accentAction'
                  : 'border-borderSubtle bg-canvas text-textMuted hover:text-textPrimary',
              ].join(' ')}
            >
              <p>Económico</p>
              <p className="text-[10px] opacity-80">Acuenta / Mayorista</p>
            </button>
            <button
              type="button"
              onClick={() => setBudgetTier('EXCLUSIVE')}
              className={[
                'cockpit-transition min-h-[44px] rounded-xl border px-2.5 text-left text-xs',
                budgetTier === 'EXCLUSIVE'
                  ? 'border-accentPrimary bg-elevated font-bold text-accentPrimary'
                  : 'border-borderSubtle bg-canvas text-textMuted hover:text-textPrimary',
              ].join(' ')}
            >
              <p>Exclusivo</p>
              <p className="text-[10px] opacity-80">Jumbo / Gourmet</p>
            </button>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Opciones del Chef Tetris"
          className="grid grid-cols-3 gap-1.5 rounded-xl border border-borderSubtle bg-canvas p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={chefTab === 'pantry'}
            onClick={() => setChefTab('pantry')}
            className={[
              'cockpit-transition flex min-h-[44px] items-center justify-center gap-1 rounded-lg px-1.5 text-[11px] font-bold',
              chefTab === 'pantry'
                ? 'bg-accentPrimary text-canvas'
                : 'text-textMuted hover:text-textPrimary',
            ].join(' ')}
          >
            <ChefHat className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Despensa</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={chefTab === 'buy'}
            onClick={() => setChefTab('buy')}
            className={[
              'cockpit-transition flex min-h-[44px] items-center justify-center gap-1 rounded-lg px-1.5 text-[11px] font-bold',
              chefTab === 'buy'
                ? 'bg-accentPrimary text-canvas'
                : 'text-textMuted hover:text-textPrimary',
            ].join(' ')}
          >
            <ShoppingBag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Qué Comprar</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={chefTab === 'fastfood'}
            onClick={() => setChefTab('fastfood')}
            className={[
              'cockpit-transition flex min-h-[44px] items-center justify-center gap-1 rounded-lg px-1.5 text-[11px] font-bold',
              chefTab === 'fastfood'
                ? 'bg-accentPrimary text-canvas'
                : 'text-textMuted hover:text-textPrimary',
            ].join(' ')}
          >
            <Store className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Comida Rápida</span>
          </button>
        </div>
      </section>

      {chefTab === 'pantry' && (
        <>
          {pantryRecipes.length === 0 ? (
            <div className="space-y-2 rounded-2xl border border-borderSubtle bg-surface p-5 text-center text-xs text-textMuted">
              <p>
                {pantry.length === 0
                  ? 'No hay stock cargado en tu Despensa Viva todavía.'
                  : 'Tus metas de hoy están cubiertas o no hay stock suficiente para combinar.'}
              </p>
              <button
                type="button"
                onClick={() => setChefTab('buy')}
                className="min-h-[44px] rounded-xl bg-accentPrimary px-4 text-xs font-bold text-canvas"
              >
                Ver Qué Comprar y Preparar Hoy
              </button>
            </div>
          ) : (
            pantryRecipes.map((recipe) => (
              <article
                key={recipe.id}
                className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded-md bg-elevated px-2 py-0.5 text-[10px] font-bold text-accentAction">
                      Con tu Despensa \$0 · {recipe.prepMinutes} min
                    </span>
                    <h3 className="mt-1 text-sm font-bold text-textPrimary">{recipe.title}</h3>
                  </div>
                  <span className="tabular-nums font-mono text-xs font-bold text-textPrimary">
                    {recipe.macros.calories} kcal
                  </span>
                </div>

                <div className="space-y-1 rounded-xl border border-borderSubtle bg-elevated/60 p-3">
                  {recipe.ingredients.map((ing, i) => (
                    <div key={`${ing.foodName}-${i}`} className="flex justify-between text-xs">
                      <span className="text-textPrimary">{ing.foodName}</span>
                      <span className="tabular-nums font-mono font-bold text-accentPrimary">
                        {ing.grams} g
                      </span>
                    </div>
                  ))}
                </div>

                <div className="tabular-nums flex items-center justify-between font-mono text-[11px] text-textMuted">
                  <span>
                    <span className="text-protein">{recipe.macros.protein}P</span> ·{' '}
                    <span className="text-carbs">{recipe.macros.carbs}C</span> ·{' '}
                    <span className="text-fats">{recipe.macros.fats}G</span>
                  </span>
                  <span>
                    Δ ({recipe.marginDelta.protein >= 0 ? '+' : ''}
                    {recipe.marginDelta.protein}P / {recipe.marginDelta.carbs >= 0 ? '+' : ''}
                    {recipe.marginDelta.carbs}C)
                  </span>
                </div>

                <ul className="space-y-1 text-[11px] text-textMuted">
                  {recipe.steps.map((step, i) => (
                    <li key={i}>• {step}</li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => void handleApplyPantryRecipe(recipe)}
                  className="cockpit-transition inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-accentAction px-4 text-xs font-bold text-canvas hover:brightness-110"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Registrar Receta y Descontar Despensa
                </button>
              </article>
            ))
          )}
        </>
      )}

      {chefTab === 'buy' && (
        <>
          {shoppingRecipes.length === 0 ? (
            <div className="rounded-2xl border border-borderSubtle bg-surface p-5 text-center text-xs text-textMuted">
              Tus macronutrientes del día ya están prácticamente cubiertos.
            </div>
          ) : (
            shoppingRecipes.map((recipe) => (
              <article
                key={recipe.id}
                className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded-md bg-elevated px-2 py-0.5 text-[10px] font-bold text-accentPrimary">
                      {recipe.budgetTier === 'ECONOMIC'
                        ? 'Económico · Acuenta'
                        : 'Exclusivo · Jumbo'}{' '}
                      · {recipe.estimatedClpRange} · {recipe.prepMinutes} min
                    </span>
                    <h3 className="mt-1 text-sm font-bold text-textPrimary">{recipe.title}</h3>
                    <p className="text-[11px] text-textMuted">{recipe.subtitle}</p>
                  </div>
                  <span className="tabular-nums shrink-0 font-mono text-xs font-bold text-textPrimary">
                    {recipe.macros.calories} kcal
                  </span>
                </div>

                <p className="rounded-lg border border-borderSubtle bg-canvas px-2.5 py-1.5 text-[11px] text-protein">
                  {recipe.historyNote}
                </p>

                <div className="space-y-1.5 rounded-xl border border-borderSubtle bg-elevated/60 p-3">
                  {recipe.ingredients.map((ing) => (
                    <div
                      key={ing.foodId}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="min-w-0 truncate text-textPrimary">{ing.foodName}</span>
                      <div className="shrink-0 text-right font-mono text-[11px] tabular-nums">
                        <span className="font-bold text-textPrimary">{ing.requiredGrams} g</span>{' '}
                        {ing.toBuyGrams === 0 ? (
                          <span className="text-accentAction">(En casa)</span>
                        ) : (
                          <span className="text-accentPrimary">
                            (Comprar {ing.toBuyGrams} g)
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="tabular-nums font-mono text-[11px] text-textMuted">
                  Aporte total:{' '}
                  <span className="text-protein">{recipe.macros.protein}P</span> ·{' '}
                  <span className="text-carbs">{recipe.macros.carbs}C</span> ·{' '}
                  <span className="text-fats">{recipe.macros.fats}G</span>
                </div>

                <ul className="space-y-1 text-[11px] text-textMuted">
                  {recipe.steps.map((step, i) => (
                    <li key={i}>• {step}</li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => void handleApplyShoppingRecipe(recipe)}
                  className="cockpit-transition inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-accentAction px-4 text-xs font-bold text-canvas hover:brightness-110"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Registrar este Plato en {WINDOW_LABELS[resolveTargetWindow()]}
                </button>
              </article>
            ))
          )}
        </>
      )}

      {chefTab === 'fastfood' && (
        <>
          {fastFoodOptions.length === 0 ? (
            <div className="rounded-2xl border border-borderSubtle bg-surface p-5 text-center text-xs text-textMuted">
              No queda margen calórico significativo para comida rápida hoy.
            </div>
          ) : (
            fastFoodOptions.map((opt) => (
              <article
                key={opt.id}
                className="space-y-2.5 rounded-2xl border border-borderSubtle bg-surface p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-md bg-elevated px-2 py-0.5 text-[10px] font-bold text-protein">
                      <Utensils className="h-3 w-3" aria-hidden="true" />
                      {opt.budgetTier === 'ECONOMIC'
                        ? 'Opción Económica'
                        : 'Opción Exclusiva'}{' '}
                      · {opt.estimatedClpRange}
                    </span>
                    <h3 className="mt-1 text-sm font-bold text-textPrimary">{opt.title}</h3>
                    <p className="text-[11px] text-textMuted">{opt.venueHint}</p>
                  </div>
                  <span className="tabular-nums shrink-0 font-mono text-xs font-bold text-textPrimary">
                    {opt.macros.calories} kcal
                  </span>
                </div>

                <p className="rounded-xl border border-accentPrimary/30 bg-elevated/60 p-2.5 text-[11px] leading-relaxed text-textPrimary">
                  <strong className="text-accentPrimary">Cómo pedirlo:</strong> {opt.orderTip}
                </p>

                <div className="tabular-nums font-mono text-[11px] text-textMuted">
                  Estimado:{' '}
                  <span className="text-protein">{opt.macros.protein}P</span> ·{' '}
                  <span className="text-carbs">{opt.macros.carbs}C</span> ·{' '}
                  <span className="text-fats">{opt.macros.fats}G</span> (~{opt.suggestedGrams} g)
                </div>

                <button
                  type="button"
                  onClick={() => void handleApplyFastFood(opt)}
                  className="cockpit-transition inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-accentAction/50 bg-elevated px-4 text-xs font-bold text-accentAction hover:bg-accentAction hover:text-canvas"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Registrar Pedido en {WINDOW_LABELS[resolveTargetWindow()]}
                </button>
              </article>
            ))
          )}
        </>
      )}

      {savedNotice && (
        <p
          role="status"
          className="rounded-xl border border-accentAction/40 bg-surface p-3 text-xs font-semibold text-accentAction"
        >
          {savedNotice}
        </p>
      )}
    </div>
  );
}
