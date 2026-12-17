import { useMemo, useState } from 'react';
import { ChefHat, Package, ShoppingCart } from 'lucide-react';
import { ViewStateWrapper } from '../components/common/ViewStateWrapper';
import { ErrorBoundary } from '../components/layout/ErrorBoundary';
import { PantryInventoryPanel } from '../components/pantry/PantryInventoryPanel';
import { ShoppingListPanel } from '../components/pantry/ShoppingListPanel';
import { MacroChefPanel } from '../components/pantry/MacroChefPanel';
import { buildPredictiveShoppingList } from '../domain/pantry';
import { computeMacroGap } from '../domain/macroChef';
import { sumDailyMacros } from '../domain/macros';
import type {
  DailyLog,
  FoodItem,
  MealEntry,
  PantryItem,
  UserProfile,
} from '../types/core';

export type PantryTabMode = 'inventory' | 'shopping' | 'chef';

interface PantryViewProps {
  isLoading: boolean;
  error?: string | null;
  todayKey: string;
  profile: UserProfile | undefined;
  dailyLog: DailyLog | undefined;
  todayMeals: MealEntry[];
  recentMeals: MealEntry[];
  allMeals: MealEntry[];
  pantry: PantryItem[];
  foods: FoodItem[];
  subTab?: PantryTabMode;
  onChangeSubTab?: (tab: PantryTabMode) => void;
  onUpsertPantryItem: (input: {
    food: FoodItem;
    currentStockGrams: number;
    initialStockGrams: number;
    lowStockThresholdPercent: number;
    autoAddToShoppingList: boolean;
  }) => Promise<void>;
  onRestockPantryItem: (pantryItemId: string, addedGrams: number) => Promise<void>;
  onDeletePantryItem: (pantryItemId: string) => Promise<void>;
  onLoadSuggestedStaples: () => Promise<number>;
  onRegisterRecipe: (entries: MealEntry[]) => Promise<void>;
}

export function PantryView({
  isLoading,
  error,
  todayKey,
  profile,
  dailyLog,
  todayMeals,
  recentMeals,
  allMeals,
  pantry,
  foods,
  subTab: controlledSubTab,
  onChangeSubTab,
  onUpsertPantryItem,
  onRestockPantryItem,
  onDeletePantryItem,
  onLoadSuggestedStaples,
  onRegisterRecipe,
}: PantryViewProps) {
  const [internalSubTab, setInternalSubTab] = useState<PantryTabMode>('inventory');
  const subTab = controlledSubTab ?? internalSubTab;
  const setSubTab = (nextSubTab: PantryTabMode) => {
    setInternalSubTab(nextSubTab);
    onChangeSubTab?.(nextSubTab);
  };

  const shoppingGroups = useMemo(
    () => buildPredictiveShoppingList(pantry, recentMeals, 7),
    [pantry, recentMeals]
  );

  const shoppingCount = useMemo(
    () => shoppingGroups.reduce((acc, g) => acc + g.items.length, 0),
    [shoppingGroups]
  );

  const macroGap = useMemo(() => {
    const dayType = dailyLog?.dayType ?? 'TRAINING';
    const targets = profile
      ? dayType === 'TRAINING'
        ? profile.targets.TRAINING
        : profile.targets.REST
      : { calories: 1960, protein: 165, carbs: 200, fats: 55, stepsTarget: 8500, cardioZone2Minutes: 20 };
    const consumed = sumDailyMacros(todayMeals);
    return computeMacroGap(targets, consumed);
  }, [profile, dailyLog?.dayType, todayMeals]);

  return (
    <ViewStateWrapper isLoading={isLoading} error={error}>
      <div className="space-y-4">
        <div
          role="tablist"
          aria-label="Módulos de Despensa y Chef"
          className="grid grid-cols-3 gap-1.5 rounded-2xl border border-borderSubtle bg-surface p-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'inventory'}
            onClick={() => setSubTab('inventory')}
            className={[
              'cockpit-transition flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold',
              subTab === 'inventory'
                ? 'bg-accentPrimary text-canvas'
                : 'text-textMuted hover:text-textPrimary',
            ].join(' ')}
          >
            <Package className="h-4 w-4" aria-hidden="true" />
            <span>Despensa</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'shopping'}
            onClick={() => setSubTab('shopping')}
            className={[
              'cockpit-transition flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold',
              subTab === 'shopping'
                ? 'bg-accentPrimary text-canvas'
                : 'text-textMuted hover:text-textPrimary',
            ].join(' ')}
          >
            <ShoppingCart className="h-4 w-4" aria-hidden="true" />
            <span>Compras</span>
            {shoppingCount > 0 && (
              <span
                className={[
                  'tabular-nums rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold',
                  subTab === 'shopping'
                    ? 'bg-canvas text-accentPrimary'
                    : 'bg-alert text-canvas',
                ].join(' ')}
              >
                {shoppingCount}
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'chef'}
            onClick={() => setSubTab('chef')}
            className={[
              'cockpit-transition flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold',
              subTab === 'chef'
                ? 'bg-accentPrimary text-canvas'
                : 'text-textMuted hover:text-textPrimary',
            ].join(' ')}
          >
            <ChefHat className="h-4 w-4" aria-hidden="true" />
            <span>Chef Tetris</span>
          </button>
        </div>

        {subTab === 'inventory' && (
          <ErrorBoundary moduleName="Despensa Viva">
            <PantryInventoryPanel
              pantry={pantry}
              foods={foods}
              onUpsertItem={onUpsertPantryItem}
              onRestockItem={onRestockPantryItem}
              onDeleteItem={onDeletePantryItem}
              onLoadSuggestedStaples={onLoadSuggestedStaples}
            />
          </ErrorBoundary>
        )}

        {subTab === 'shopping' && (
          <ErrorBoundary moduleName="Lista de Compras Predictiva">
            <ShoppingListPanel
              groups={shoppingGroups}
              onRestockItem={onRestockPantryItem}
            />
          </ErrorBoundary>
        )}

        {subTab === 'chef' && (
          <ErrorBoundary moduleName="Chef Algorítmico Tetris de Macros">
            <MacroChefPanel
              todayKey={todayKey}
              dayType={dailyLog?.dayType ?? 'TRAINING'}
              gap={macroGap}
              todayMeals={todayMeals}
              allMeals={allMeals}
              pantry={pantry}
              foods={foods}
              onRegisterRecipe={onRegisterRecipe}
            />
          </ErrorBoundary>
        )}
      </div>
    </ViewStateWrapper>
  );
}
