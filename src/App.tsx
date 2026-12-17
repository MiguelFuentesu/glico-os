import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  db,
  ensureDatabaseSeeded,
  getLocalDateKey,
  getOrCreateDailyLog,
  purgeAllLocalData,
} from './db/database';
import {
  deleteMealWithPantryRestore,
  deletePantryItem,
  loadSuggestedPantryStaples,
  registerRecipeWithPantrySync,
  restockPantryItem,
  saveMealWithPantrySync,
  upsertPantryItem,
} from './db/pantryTransactions';
import { calculateMacrosForGrams } from './domain/macros';
import { AppShell } from './components/layout/AppShell';
import { type AppTab } from './components/layout/BottomNav';
import { ErrorBoundary } from './components/layout/ErrorBoundary';
import { OnboardingModal } from './components/common/OnboardingModal';
import { CreateFoodModal } from './components/meals/CreateFoodModal';
import { MealModal } from './components/meals/MealModal';
import { AppSettingsModal } from './components/settings/AppSettingsModal';
import { computePeriWorkoutPlan } from './domain/crononutrition';
import { isDeviceAlertsEnabled, schedulePlanDeviceNotifications } from './services/alerts';
import {
  hasDeviceStepPermission,
  isDeviceStepSyncSupported,
  syncDeviceSteps,
} from './services/deviceSteps';
import { DEFAULT_BLACKLISTED_INGREDIENTS } from './data/defaultBlacklist';
import { useAndroidBackButton } from './hooks/useAndroidBackButton';
import { useMobileKeyboardFocus } from './hooks/useMobileKeyboardFocus';
import { CockpitView } from './views/CockpitView';
import { MealsRegistryView, type RegistryMode } from './views/MealsRegistryView';
import { PantryView, type PantryTabMode } from './views/PantryView';
import { TelemetryView, type TelemetryTabMode } from './views/TelemetryView';
import type {
  BodyMetric,
  DayType,
  FoodItem,
  MealEntry,
  MealWindow,
  PeriWorkoutChecklist,
  UserProfile,
} from './types/core';

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('cockpit');
  const [registryMode, setRegistryMode] = useState<RegistryMode>('catalog');
  const [pantrySubTab, setPantrySubTab] = useState<PantryTabMode>('inventory');
  const [telemetrySubTab, setTelemetrySubTab] = useState<TelemetryTabMode>('metrics');
  const [seedReady, setSeedReady] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const [mealModalOpen, setMealModalOpen] = useState(false);
  const [createFoodOpen, setCreateFoodOpen] = useState(false);
  const [createFoodInitialName, setCreateFoodInitialName] = useState('');
  const [createFoodInitialBarcode, setCreateFoodInitialBarcode] = useState('');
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
  const sevenDaysAgoKey = (() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return getLocalDateKey(d);
  })();
  const recentMeals =
    useLiveQuery(() => db.meals.where('date').aboveOrEqual(sevenDaysAgoKey).toArray(), [
      sevenDaysAgoKey,
    ]) ?? [];
  const pantry = useLiveQuery(() => db.pantry.orderBy('foodName').toArray(), []) ?? [];
  const metrics = useLiveQuery(() => db.bodyMetrics.orderBy('date').toArray(), []) ?? [];
  const allDailyLogs = useLiveQuery(() => db.dailyLogs.orderBy('date').toArray(), []) ?? [];
  const allMeals = useLiveQuery(() => db.meals.toArray(), []) ?? [];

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

  useEffect(() => {
    if (!seedReady || !isDeviceStepSyncSupported()) return;
    let active = true;
    async function autoSyncSteps() {
      const granted = await hasDeviceStepPermission();
      if (!granted || !active) return;
      const res = await syncDeviceSteps();
      if (!res.ok || !active) return;
      const current = await db.dailyLogs.get(todayKey);
      if (current && res.steps > current.stepsCompleted) {
        await db.dailyLogs.update(todayKey, {
          stepsCompleted: res.steps,
          updatedAt: new Date().toISOString(),
        });
      }
    }
    void autoSyncSteps();
    return () => {
      active = false;
    };
  }, [seedReady, todayKey]);

  const handleSyncDeviceSteps = async (): Promise<{ ok: boolean; message: string }> => {
    const res = await syncDeviceSteps();
    if (!res.ok) {
      return { ok: false, message: res.error };
    }
    if (dailyLog && res.steps > dailyLog.stepsCompleted) {
      await db.dailyLogs.update(todayKey, {
        stepsCompleted: res.steps,
        updatedAt: new Date().toISOString(),
      });
    }
    return { ok: true, message: res.message };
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
    deductFromPantry?: boolean;
  }) => {
    const calculatedMacros = calculateMacrosForGrams(payload.food.macrosPer100g, payload.grams);
    const nowIso = new Date().toISOString();
    const previousEntry = payload.id ? meals.find((m) => m.id === payload.id) ?? null : null;
    const hasPantry = pantry.some((p) => p.foodId === payload.food.id);
    const entry: MealEntry = {
      id: payload.id ?? crypto.randomUUID(),
      date: todayKey,
      foodId: payload.food.id,
      foodName: payload.food.name,
      grams: payload.grams,
      window: payload.window,
      timestamp: payload.timestamp,
      calculatedMacros,
      deductedFromPantry: payload.deductFromPantry ?? hasPantry,
      updatedAt: nowIso,
    };
    await saveMealWithPantrySync({ entry, previousEntry });
  };

  const handleDeleteMeal = async (id: string) => {
    await deleteMealWithPantryRestore(id);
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
    const pantryFoodIds = new Set(pantry.map((p) => p.foodId));
    const synced = entries.map((e) => ({
      ...e,
      deductedFromPantry: pantryFoodIds.has(e.foodId),
    }));
    await registerRecipeWithPantrySync(synced);
  };

  const handleUpdateBlacklist = async (nextList: string[]) => {
    if (!profile) return;
    await db.profile.update(profile.id, {
      blacklistedIngredients: nextList,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSaveBodyMetric = async (metric: BodyMetric) => {
    await db.transaction('rw', db.bodyMetrics, db.profile, async () => {
      await db.bodyMetrics.put(metric);
      if (profile) {
        await db.profile.update(profile.id, {
          weightKg: metric.weightKg,
          waistCm: metric.waistCm ?? profile.waistCm,
          visceralFatLevel: metric.visceralFatLevel ?? profile.visceralFatLevel,
          bodyFatPercent: metric.bodyFatPercent ?? profile.bodyFatPercent,
          updatedAt: metric.updatedAt,
        });
      }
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

  const openCreateFoodModal = (initialQuery = '', initialBarcode = '') => {
    setCreateFoodInitialName(initialQuery);
    setCreateFoodInitialBarcode(initialBarcode);
    setCreateFoodOpen(true);
  };

  const blacklist = profile?.blacklistedIngredients ?? DEFAULT_BLACKLISTED_INGREDIENTS;
  const onboardingRequired = Boolean(profile && !profile.noSaMdAccepted);

  useEffect(() => {
    if (!dailyLog || !profile || !isDeviceAlertsEnabled()) return;
    const plan = computePeriWorkoutPlan({
      dayType: dailyLog.dayType,
      workoutTime: dailyLog.actualWorkoutTime ?? profile.schedule.defaultWorkoutTime,
      workoutDurationMin: dailyLog.workoutDurationMin,
    });
    void schedulePlanDeviceNotifications({ date: todayKey, plan });
  }, [
    todayKey,
    dailyLog?.dayType,
    dailyLog?.actualWorkoutTime,
    dailyLog?.workoutDurationMin,
    profile?.schedule.defaultWorkoutTime,
  ]);

  const hasNonDefaultSubTab =
    (activeTab === 'registry' && registryMode !== 'catalog') ||
    (activeTab === 'pantry' && pantrySubTab !== 'inventory') ||
    (activeTab === 'telemetry' && telemetrySubTab !== 'metrics');

  const closeMealModal = () => {
    setMealModalOpen(false);
    setEditingEntry(null);
    setQuickFoodId(undefined);
  };

  const resetActiveSubTab = () => {
    if (activeTab === 'registry') setRegistryMode('catalog');
    if (activeTab === 'pantry') setPantrySubTab('inventory');
    if (activeTab === 'telemetry') setTelemetrySubTab('metrics');
  };

  const { exitPromptVisible } = useAndroidBackButton({
    onboardingRequired,
    settingsOpen,
    mealModalOpen,
    hasNonDefaultSubTab,
    activeTab,
    onCloseSettings: () => setSettingsOpen(false),
    onCloseMealModal: closeMealModal,
    onResetSubTab: resetActiveSubTab,
    onGoCockpit: () => setActiveTab('cockpit'),
  });

  useMobileKeyboardFocus();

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
            onSyncDeviceSteps={handleSyncDeviceSteps}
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
            mode={registryMode}
            onChangeMode={setRegistryMode}
            onToggleFavorite={(f) => void handleToggleFavorite(f)}
            onQuickLogFood={(f) => openNewMealModal(f.id)}
            onEditMeal={openEditMealModal}
            onDeleteMeal={(id) => void handleDeleteMeal(id)}
            onOpenNewMeal={() => openNewMealModal()}
            onSaveFoodToCatalog={handleSaveFoodToCatalog}
            onSaveAndLogFood={handleSaveAndLogFood}
            onRegisterMeals={handleRegisterMeals}
            onOpenCreateFood={openCreateFoodModal}
          />
        </ErrorBoundary>
      )}

      {activeTab === 'pantry' && (
        <ErrorBoundary moduleName="Despensa Viva">
          <PantryView
            isLoading={isLoading}
            error={dbError}
            todayKey={todayKey}
            profile={profile}
            dailyLog={dailyLog}
            todayMeals={meals}
            recentMeals={recentMeals}
            allMeals={allMeals}
            pantry={pantry}
            foods={foods}
            subTab={pantrySubTab}
            onChangeSubTab={setPantrySubTab}
            onUpsertPantryItem={async (input) => {
              await upsertPantryItem(input);
            }}
            onRestockPantryItem={async (id, added) => {
              await restockPantryItem(id, added);
            }}
            onDeletePantryItem={async (id) => {
              await deletePantryItem(id);
            }}
            onLoadSuggestedStaples={() => loadSuggestedPantryStaples(foods)}
            onRegisterRecipe={(entries) => registerRecipeWithPantrySync(entries)}
          />
        </ErrorBoundary>
      )}

      {activeTab === 'telemetry' && (
        <ErrorBoundary moduleName="Telemetría & Privacidad">
          <TelemetryView
            isLoading={isLoading}
            error={dbError}
            todayKey={todayKey}
            profile={profile}
            todayLog={dailyLog}
            metrics={metrics}
            allDailyLogs={allDailyLogs}
            allMeals={allMeals}
            subTab={telemetrySubTab}
            onChangeSubTab={setTelemetrySubTab}
            onSaveMetric={handleSaveBodyMetric}
            onPurgeAllData={() => purgeAllLocalData()}
          />
        </ErrorBoundary>
      )}

      {mealModalOpen && (
        <MealModal
          key={editingEntry?.id ?? quickFoodId ?? 'new-meal'}
          isOpen={mealModalOpen}
          foods={foods}
          pantryItems={pantry}
          blacklist={blacklist}
          editingEntry={editingEntry}
          initialFoodId={quickFoodId}
          onClose={closeMealModal}
          onSaveFoodToCatalog={handleSaveFoodToCatalog}
          onRequestCreateFood={(q) => openCreateFoodModal(q)}
          onRequestBarcodeScanner={() => {
            closeMealModal();
            setActiveTab('registry');
            setRegistryMode('scanner');
          }}
          onSave={handleSaveMeal}
        />
      )}

      {createFoodOpen && (
        <CreateFoodModal
          isOpen={createFoodOpen}
          initialName={createFoodInitialName}
          initialBarcode={createFoodInitialBarcode}
          blacklist={blacklist}
          onClose={() => setCreateFoodOpen(false)}
          onSaveFood={handleSaveFoodToCatalog}
          onSaveAndUseFood={async (newFood) => {
            await handleSaveFoodToCatalog(newFood);
            setEditingEntry(null);
            setQuickFoodId(newFood.id);
            setMealModalOpen(true);
          }}
          onOpenBarcodeScanner={() => {
            setCreateFoodOpen(false);
            closeMealModal();
            setActiveTab('registry');
            setRegistryMode('scanner');
          }}
        />
      )}

      {settingsOpen && (
        <AppSettingsModal
          isOpen={settingsOpen}
          profile={profile}
          blacklist={blacklist}
          onSaveProfile={handleCompleteOnboarding}
          onUpdateBlacklist={handleUpdateBlacklist}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {exitPromptVisible && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-24 left-1/2 z-50 w-max max-w-[90vw] -translate-x-1/2 rounded-full border border-borderSubtle bg-elevated px-4 py-2 text-xs font-medium text-textPrimary shadow-lg"
        >
          Presiona o desliza atrás otra vez para salir
        </div>
      )}
    </AppShell>
  );
}

export default App;
