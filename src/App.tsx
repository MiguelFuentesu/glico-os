import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  db,
  ensureDatabaseSeeded,
  getLocalDateKey,
  getOrCreateDailyLog,
  purgeAllLocalData,
} from './db/database';
import { calculateMacrosForGrams } from './domain/macros';
import { AppShell } from './components/layout/AppShell';
import { type AppTab } from './components/layout/BottomNav';
import { ErrorBoundary } from './components/layout/ErrorBoundary';
import { OnboardingModal } from './components/common/OnboardingModal';
import { MealModal } from './components/meals/MealModal';
import { ByokSettingsModal } from './components/settings/ByokSettingsModal';
import { DEFAULT_BLACKLISTED_INGREDIENTS } from './data/defaultBlacklist';
import { CockpitView } from './views/CockpitView';
import { MealsRegistryView } from './views/MealsRegistryView';
import { PantryPlaceholderView } from './views/PantryPlaceholderView';
import { TelemetryPlaceholderView } from './views/TelemetryPlaceholderView';
import type {
  DayType,
  FoodItem,
  MealEntry,
  MealWindow,
  PeriWorkoutChecklist,
  UserProfile,
} from './types/core';

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('cockpit');
  const [seedReady, setSeedReady] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const [mealModalOpen, setMealModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<MealEntry | null>(null);
  const [quickFoodId, setQuickFoodId] = useState<string | undefined>(undefined);

  const todayKey = getLocalDateKey();

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        await ensureDatabaseSeeded();
        const prof = await db.profile.get('default-user');
        await getOrCreateDailyLog(todayKey, prof?.schedule.workoutDurationMin ?? 69);
        if (active) setSeedReady(true);
      } catch (err) {
        if (active) {
          setDbError(err instanceof Error ? err.message : 'Error inicializando IndexedDB.');
          setSeedReady(true);
        }
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [todayKey]);

  const profile = useLiveQuery(() => db.profile.get('default-user'), []);
  const foods = useLiveQuery(() => db.foods.orderBy('name').toArray(), []) ?? [];
  const dailyLog = useLiveQuery(() => db.dailyLogs.get(todayKey), [todayKey]);
  const meals =
    useLiveQuery(
      () => db.meals.where('date').equals(todayKey).sortBy('timestamp'),
      [todayKey]
    ) ?? [];
  const pantryCount = useLiveQuery(() => db.pantry.count(), []) ?? 0;

  const isLoading = !seedReady || profile === undefined || dailyLog === undefined;

  const handleCompleteOnboarding = async (updated: UserProfile) => {
    await db.profile.put(updated);
    await db.dailyLogs.update(todayKey, {
      workoutDurationMin: updated.schedule.workoutDurationMin,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleChangeDayType = async (nextType: DayType) => {
    await db.dailyLogs.update(todayKey, {
      dayType: nextType,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddSteps = async (delta: number) => {
    if (!dailyLog) return;
    await db.dailyLogs.update(todayKey, {
      stepsCompleted: Math.max(0, dailyLog.stepsCompleted + delta),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddZone2 = async (delta: number) => {
    if (!dailyLog) return;
    await db.dailyLogs.update(todayKey, {
      cardioZone2CompletedMin: Math.max(0, dailyLog.cardioZone2CompletedMin + delta),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleChangeWorkoutTime = async (hhmm: string) => {
    await db.dailyLogs.update(todayKey, {
      actualWorkoutTime: hhmm,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleResetWorkoutTime = async () => {
    await db.dailyLogs.update(todayKey, {
      actualWorkoutTime: undefined,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleToggleChecklist = async (key: keyof PeriWorkoutChecklist) => {
    if (!dailyLog) return;
    await db.dailyLogs.update(todayKey, {
      periWorkoutChecklist: {
        ...dailyLog.periWorkoutChecklist,
        [key]: !dailyLog.periWorkoutChecklist[key],
      },
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSelectEnergyScore = async (score: 1 | 2 | 3 | 4 | 5) => {
    await db.dailyLogs.update(todayKey, {
      postWorkoutEnergyScore: score,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSaveMeal = async (payload: {
    id?: string;
    food: FoodItem;
    grams: number;
    window: MealWindow;
    timestamp: string;
  }) => {
    const calculatedMacros = calculateMacrosForGrams(payload.food.macrosPer100g, payload.grams);
    const nowIso = new Date().toISOString();
    const entry: MealEntry = {
      id: payload.id ?? crypto.randomUUID(),
      date: todayKey,
      foodId: payload.food.id,
      foodName: payload.food.name,
      grams: payload.grams,
      window: payload.window,
      timestamp: payload.timestamp,
      calculatedMacros,
      deductedFromPantry: false,
      updatedAt: nowIso,
    };
    await db.meals.put(entry);
  };

  const handleDeleteMeal = async (id: string) => {
    await db.meals.delete(id);
  };

  const handleToggleFavorite = async (food: FoodItem) => {
    await db.foods.update(food.id, {
      isFavorite: !food.isFavorite,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSaveFoodToCatalog = async (food: FoodItem) => {
    await db.foods.put(food);
  };

  const handleSaveAndLogFood = async (payload: {
    food: FoodItem;
    grams: number;
    window: MealWindow;
    timestamp: string;
  }) => {
    await db.foods.put(payload.food);
    await handleSaveMeal(payload);
  };

  const handleRegisterMeals = async (entries: MealEntry[]) => {
    await db.meals.bulkPut(entries);
  };

  const handleUpdateBlacklist = async (nextList: string[]) => {
    if (!profile) return;
    await db.profile.update(profile.id, {
      blacklistedIngredients: nextList,
      updatedAt: new Date().toISOString(),
    });
  };

  const openNewMealModal = (foodId?: string) => {
    setEditingEntry(null);
    setQuickFoodId(foodId);
    setMealModalOpen(true);
  };

  const openEditMealModal = (entry: MealEntry) => {
    setEditingEntry(entry);
    setQuickFoodId(entry.foodId);
    setMealModalOpen(true);
  };

  const blacklist = profile?.blacklistedIngredients ?? DEFAULT_BLACKLISTED_INGREDIENTS;

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onOpenQuickAdd={() => openNewMealModal()}
      onOpenSettings={() => setSettingsOpen(true)}
      dateLabel={todayKey}
    >
      {profile && !profile.noSaMdAccepted && (
        <OnboardingModal profile={profile} onComplete={handleCompleteOnboarding} />
      )}

      {activeTab === 'cockpit' && (
        <ErrorBoundary moduleName="Cockpit Diario">
          <CockpitView
            isLoading={isLoading}
            error={dbError}
            profile={profile}
            dailyLog={dailyLog}
            meals={meals}
            onChangeDayType={(next) => void handleChangeDayType(next)}
            onAddSteps={(d) => void handleAddSteps(d)}
            onAddZone2={(d) => void handleAddZone2(d)}
            onChangeWorkoutTime={(t) => void handleChangeWorkoutTime(t)}
            onResetWorkoutTime={() => void handleResetWorkoutTime()}
            onToggleChecklist={(k) => void handleToggleChecklist(k)}
            onSelectEnergyScore={(s) => void handleSelectEnergyScore(s)}
            onEditMeal={openEditMealModal}
            onDeleteMeal={(id) => void handleDeleteMeal(id)}
            onOpenNewMeal={() => openNewMealModal()}
          />
        </ErrorBoundary>
      )}

      {activeTab === 'registry' && (
        <ErrorBoundary moduleName="Registro & Catálogo">
          <MealsRegistryView
            isLoading={isLoading}
            error={dbError}
            todayKey={todayKey}
            foods={foods}
            meals={meals}
            blacklist={blacklist}
            onToggleFavorite={(f) => void handleToggleFavorite(f)}
            onQuickLogFood={(f) => openNewMealModal(f.id)}
            onEditMeal={openEditMealModal}
            onDeleteMeal={(id) => void handleDeleteMeal(id)}
            onOpenNewMeal={() => openNewMealModal()}
            onSaveFoodToCatalog={handleSaveFoodToCatalog}
            onSaveAndLogFood={handleSaveAndLogFood}
            onRegisterMeals={handleRegisterMeals}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        </ErrorBoundary>
      )}

      {activeTab === 'pantry' && (
        <ErrorBoundary moduleName="Despensa Viva">
          <PantryPlaceholderView isLoading={isLoading} pantryCount={pantryCount} />
        </ErrorBoundary>
      )}

      {activeTab === 'telemetry' && (
        <ErrorBoundary moduleName="Telemetría & Privacidad">
          <TelemetryPlaceholderView
            isLoading={isLoading}
            profile={profile}
            onPurgeAllData={() => purgeAllLocalData()}
          />
        </ErrorBoundary>
      )}

      {mealModalOpen && (
        <MealModal
          key={editingEntry?.id ?? quickFoodId ?? 'new-meal'}
          isOpen={mealModalOpen}
          foods={foods}
          editingEntry={editingEntry}
          initialFoodId={quickFoodId}
          onClose={() => {
            setMealModalOpen(false);
            setEditingEntry(null);
            setQuickFoodId(undefined);
          }}
          onSave={handleSaveMeal}
        />
      )}

      {settingsOpen && (
        <ByokSettingsModal
          isOpen={settingsOpen}
          blacklist={blacklist}
          onUpdateBlacklist={handleUpdateBlacklist}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </AppShell>
  );
}

export default App;
