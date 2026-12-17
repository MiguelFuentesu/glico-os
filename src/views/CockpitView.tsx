import { useMemo } from 'react';
import { DayTypeToggle } from '../components/cockpit/DayTypeToggle';
import { GlycogenSpongeSvg } from '../components/cockpit/GlycogenSpongeSvg';
import { TelemetryBars } from '../components/cockpit/TelemetryBars';
import { WorkoutTimeControl } from '../components/chrononutrition/WorkoutTimeControl';
import { PeriWorkoutTimeline } from '../components/chrononutrition/PeriWorkoutTimeline';
import { PostWorkoutEnergyPicker } from '../components/chrononutrition/PostWorkoutEnergyPicker';
import { MealList } from '../components/meals/MealList';
import { ViewStateWrapper } from '../components/common/ViewStateWrapper';
import { computePeriWorkoutPlan } from '../domain/crononutrition';
import {
  evaluateGlycogenSponge,
  sumDailyMacros,
  sumPeriWorkoutCarbs,
} from '../domain/macros';
import type {
  DailyLog,
  DayType,
  MealEntry,
  PeriWorkoutChecklist,
  UserProfile,
} from '../types/core';

interface CockpitViewProps {
  isLoading: boolean;
  error?: string | null;
  profile: UserProfile | undefined;
  dailyLog: DailyLog | undefined;
  meals: MealEntry[];
  onChangeDayType: (next: DayType) => void;
  onAddSteps: (delta: number) => void;
  onSyncDeviceSteps?: () => Promise<{ ok: boolean; message: string }>;
  onAddZone2: (delta: number) => void;
  onChangeWorkoutTime: (hhmm: string) => void;
  onResetWorkoutTime: () => void;
  onToggleChecklist: (key: keyof PeriWorkoutChecklist) => void;
  onSelectEnergyScore: (score: 1 | 2 | 3 | 4 | 5) => void;
  onEditMeal: (entry: MealEntry) => void;
  onDeleteMeal: (id: string) => void;
  onOpenNewMeal: () => void;
}

export function CockpitView({
  isLoading,
  error,
  profile,
  dailyLog,
  meals,
  onChangeDayType,
  onAddSteps,
  onSyncDeviceSteps,
  onAddZone2,
  onChangeWorkoutTime,
  onResetWorkoutTime,
  onToggleChecklist,
  onSelectEnergyScore,
  onEditMeal,
  onDeleteMeal,
  onOpenNewMeal,
}: CockpitViewProps) {
  const dayType: DayType = dailyLog?.dayType ?? 'TRAINING';
  const activeWorkoutTime =
    dailyLog?.actualWorkoutTime ?? profile?.schedule.defaultWorkoutTime ?? '13:00';
  const workoutDurationMin =
    dailyLog?.workoutDurationMin ?? profile?.schedule.workoutDurationMin ?? 69;

  const activeTargets = useMemo(() => {
    if (!profile) return null;
    return dayType === 'TRAINING' ? profile.targets.TRAINING : profile.targets.REST;
  }, [profile, dayType]);

  const consumed = useMemo(() => sumDailyMacros(meals), [meals]);
  const periCarbs = useMemo(() => sumPeriWorkoutCarbs(meals), [meals]);

  const spongeStatus = useMemo(
    () =>
      evaluateGlycogenSponge(
        consumed.carbs,
        activeTargets?.carbs ?? 200,
        periCarbs
      ),
    [consumed.carbs, activeTargets?.carbs, periCarbs]
  );

  const chronoPlan = useMemo(
    () =>
      computePeriWorkoutPlan({
        dayType,
        workoutTime: activeWorkoutTime,
        workoutDurationMin,
      }),
    [dayType, activeWorkoutTime, workoutDurationMin]
  );

  const isEmpty = !isLoading && (!profile || !dailyLog || !activeTargets);

  return (
    <ViewStateWrapper
      isLoading={isLoading}
      error={error}
      isEmpty={isEmpty}
      emptyTitle="Cockpit sin inicializar"
      emptyDescription="Completa la configuración inicial para activar tus metas metabólicas."
    >
      {profile && dailyLog && activeTargets && (
        <div className="space-y-4">
          <DayTypeToggle dayType={dayType} onChange={onChangeDayType} />

          <GlycogenSpongeSvg
            status={spongeStatus}
            consumedCarbs={consumed.carbs}
            targetCarbs={activeTargets.carbs}
          />

          <TelemetryBars
            consumed={consumed}
            targets={activeTargets}
            stepsCompleted={dailyLog.stepsCompleted}
            cardioZone2CompletedMin={dailyLog.cardioZone2CompletedMin}
            onAddSteps={onAddSteps}
            onSyncDeviceSteps={onSyncDeviceSteps}
            onAddZone2={onAddZone2}
          />

          <WorkoutTimeControl
            dayType={dayType}
            activeWorkoutTime={activeWorkoutTime}
            defaultWorkoutTime={profile.schedule.defaultWorkoutTime}
            isOverridden={
              Boolean(dailyLog.actualWorkoutTime) &&
              dailyLog.actualWorkoutTime !== profile.schedule.defaultWorkoutTime
            }
            onChangeTime={onChangeWorkoutTime}
            onResetTime={onResetWorkoutTime}
          />

          <PeriWorkoutTimeline
            plan={chronoPlan}
            checklist={dailyLog.periWorkoutChecklist}
            onToggleChecklist={onToggleChecklist}
          />

          <PostWorkoutEnergyPicker
            dayType={dayType}
            score={dailyLog.postWorkoutEnergyScore}
            onSelect={onSelectEnergyScore}
          />

          <section aria-label="Ingestas de hoy" className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-textPrimary">Ingestas de Hoy</h2>
              <span className="tabular-nums font-mono text-xs text-textMuted">
                {meals.length} {meals.length === 1 ? 'registro' : 'registros'}
              </span>
            </div>
            <MealList
              entries={meals}
              onEdit={onEditMeal}
              onDelete={onDeleteMeal}
              onAddNew={onOpenNewMeal}
            />
          </section>
        </div>
      )}
    </ViewStateWrapper>
  );
}
