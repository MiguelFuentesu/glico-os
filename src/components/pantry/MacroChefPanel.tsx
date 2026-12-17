import { useMemo, useState } from 'react';
import { CheckCircle2, ChefHat, Sparkles } from 'lucide-react';
import { AiConsentModal } from '../bionic/AiConsentModal';
import {
  generateHeuristicRecipes,
  type ChefContextWindow,
  type ChefRecipeOption,
  type MacroGap,
} from '../../domain/macroChef';
import { calculateMacrosForGrams } from '../../domain/macros';
import { getCurrentHHMM } from '../../db/database';
import { grantAiConsent, hasAiConsent, loadByokCredentials } from '../../services/credentials';
import { generateChefRecipesWithGemini } from '../../services/geminiChef';
import type { FoodItem, MealEntry, MealWindow, PantryItem } from '../../types/core';

interface MacroChefPanelProps {
  todayKey: string;
  gap: MacroGap;
  pantry: PantryItem[];
  foods: FoodItem[];
  onRegisterRecipe: (entries: MealEntry[]) => Promise<void>;
  onOpenSettings: () => void;
}

export function MacroChefPanel({
  todayKey,
  gap,
  pantry,
  foods,
  onRegisterRecipe,
  onOpenSettings,
}: MacroChefPanelProps) {
  const [contextWindow, setContextWindow] = useState<ChefContextWindow>('GENERAL');
  const [aiRecipes, setAiRecipes] = useState<ChefRecipeOption[] | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [consentOpen, setConsentOpen] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const geminiKey = loadByokCredentials().geminiApiKey;

  const heuristicRecipes = useMemo(
    () =>
      generateHeuristicRecipes({
        gap,
        pantry,
        foods,
        contextWindow,
      }),
    [gap, pantry, foods, contextWindow]
  );

  const activeRecipes = aiRecipes ?? heuristicRecipes;

  const handleGenerateAi = async (overrideConsent = false) => {
    setAiError(null);
    setSavedNotice(null);
    setLoadingAi(true);
    try {
      const res = await generateChefRecipesWithGemini({
        gap,
        pantry,
        contextWindow,
        apiKey: loadByokCredentials().geminiApiKey,
        consentGranted: overrideConsent || hasAiConsent(),
      });
      if (!res.ok) {
        if (res.requiresConsent) {
          setConsentOpen(true);
          return;
        }
        setAiError(res.error);
        return;
      }
      setAiRecipes(res.recipes);
    } finally {
      setLoadingAi(false);
    }
  };

  const handleApplyRecipe = async (recipe: ChefRecipeOption) => {
    const foodMap = new Map(foods.map((f) => [f.id, f]));
    const pantryFoodIds = new Set(pantry.map((p) => p.foodId));
    const nowIso = new Date().toISOString();
    const hhmm = getCurrentHHMM();
    const targetWindow: MealWindow =
      contextWindow === 'PRE_WORKOUT'
        ? 'PRE_WORKOUT'
        : contextWindow === 'POST_WORKOUT'
          ? 'POST_WORKOUT'
          : 'LUNCH';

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
            protein: Math.round(
              (recipe.macros.protein / Math.max(1, recipe.ingredients.length)) * 10
            ) / 10,
            carbs: Math.round(
              (recipe.macros.carbs / Math.max(1, recipe.ingredients.length)) * 10
            ) / 10,
            fats: Math.round(
              (recipe.macros.fats / Math.max(1, recipe.ingredients.length)) * 10
            ) / 10,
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

  return (
    <div className="space-y-4">
      <section className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ChefHat className="h-4 w-4 text-accentPrimary" aria-hidden="true" />
            <h2 className="text-sm font-bold text-textPrimary">Chef Tetris de Macros</h2>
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
              onClick={() => {
                setContextWindow(ctx.id);
                setAiRecipes(null);
              }}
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

        <div className="flex items-center justify-between gap-2 pt-1">
          {geminiKey ? (
            <button
              type="button"
              disabled={loadingAi || pantry.length === 0}
              onClick={() => void handleGenerateAi()}
              className="cockpit-transition inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-accentPrimary/50 bg-elevated px-3 text-xs font-semibold text-accentPrimary hover:border-accentPrimary disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {loadingAi ? 'Generando con Gemini...' : 'Refinar 2 recetas con Gemini (BYOK)'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenSettings}
              className="min-h-[44px] flex-1 rounded-xl border border-borderSubtle bg-elevated px-3 text-xs font-medium text-textMuted hover:text-textPrimary"
            >
              Modo Offline ($0) activo · Vincular Gemini (opcional)
            </button>
          )}
          {aiRecipes && (
            <button
              type="button"
              onClick={() => setAiRecipes(null)}
              className="min-h-[44px] rounded-xl border border-borderSubtle bg-canvas px-3 text-xs font-semibold text-textMuted"
            >
              Ver Offline
            </button>
          )}
        </div>
      </section>

      {aiError && (
        <div role="alert" className="rounded-2xl border border-alert/40 bg-surface p-3 text-xs text-alert">
          {aiError}
        </div>
      )}

      {loadingAi && (
        <div aria-busy="true" className="h-40 animate-pulse rounded-2xl border border-borderSubtle bg-surface" />
      )}

      {!loadingAi && activeRecipes.length === 0 && (
        <div className="rounded-2xl border border-borderSubtle bg-surface p-5 text-center text-xs text-textMuted">
          {pantry.length === 0
            ? 'Carga ingredientes en tu Despensa Viva para calcular combinaciones exactas.'
            : 'Tus metas de macros ya están cubiertas o no hay stock suficiente para combinar.'}
        </div>
      )}

      {!loadingAi &&
        activeRecipes.map((recipe) => (
          <article
            key={recipe.id}
            className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="rounded-md bg-elevated px-2 py-0.5 text-[10px] font-bold text-accentAction">
                  {recipe.source === 'GEMINI_BYOK' ? 'Gemini BYOK' : 'Heurístico Offline $0'} ·{' '}
                  {recipe.prepMinutes} min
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
              onClick={() => void handleApplyRecipe(recipe)}
              className="cockpit-transition inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-accentAction px-4 text-xs font-bold text-canvas hover:brightness-110"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Registrar Receta y Descontar Despensa
            </button>
          </article>
        ))}

      {savedNotice && (
        <p role="status" className="rounded-xl border border-accentAction/40 bg-surface p-3 text-xs font-semibold text-accentAction">
          {savedNotice}
        </p>
      )}

      <AiConsentModal
        isOpen={consentOpen}
        onCancel={() => setConsentOpen(false)}
        onAccept={() => {
          grantAiConsent();
          setConsentOpen(false);
          void handleGenerateAi(true);
        }}
      />
    </div>
  );
}
