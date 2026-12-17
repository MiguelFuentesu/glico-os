import { useMemo, useState } from 'react';
import { Activity, Bell, Database } from 'lucide-react';
import { ViewStateWrapper } from '../components/common/ViewStateWrapper';
import { ErrorBoundary } from '../components/layout/ErrorBoundary';
import { BodyTelemetryPanel } from '../components/telemetry/BodyTelemetryPanel';
import { RemindersPanel } from '../components/telemetry/RemindersPanel';
import { BackupPrivacyPanel } from '../components/telemetry/BackupPrivacyPanel';
import { computePeriWorkoutPlan } from '../domain/crononutrition';
import type { BodyMetric, DailyLog, MealEntry, UserProfile } from '../types/core';

export type TelemetryTabMode = 'metrics' | 'alerts' | 'data';

interface TelemetryViewProps {
  isLoading: boolean;
  error?: string | null;
  todayKey: string;
  profile: UserProfile | undefined;
  todayLog: DailyLog | undefined;
  metrics: BodyMetric[];
  allDailyLogs: DailyLog[];
  allMeals: MealEntry[];
  subTab?: TelemetryTabMode;
  onChangeSubTab?: (tab: TelemetryTabMode) => void;
  onSaveMetric: (metric: BodyMetric) => Promise<void>;
  onPurgeAllData: () => Promise<void>;
  onOpenSettings: () => void;
}

export function TelemetryView({
  isLoading,
  error,
  todayKey,
  profile,
  todayLog,
  metrics,
  allDailyLogs,
  allMeals,
  subTab: controlledSubTab,
  onChangeSubTab,
  onSaveMetric,
  onPurgeAllData,
  onOpenSettings,
}: TelemetryViewProps) {
  const [internalSubTab, setInternalSubTab] = useState<TelemetryTabMode>('metrics');
  const subTab = controlledSubTab ?? internalSubTab;
  const setSubTab = (nextSubTab: TelemetryTabMode) => {
    setInternalSubTab(nextSubTab);
    onChangeSubTab?.(nextSubTab);
  };

  const todayPlan = useMemo(
    () =>
      computePeriWorkoutPlan({
        dayType: todayLog?.dayType ?? 'TRAINING',
        workoutTime:
          todayLog?.actualWorkoutTime ?? profile?.schedule.defaultWorkoutTime ?? '13:00',
        workoutDurationMin:
          todayLog?.workoutDurationMin ?? profile?.schedule.workoutDurationMin ?? 69,
      }),
    [todayLog, profile]
  );

  return (
    <ViewStateWrapper
      isLoading={isLoading}
      error={error}
      isEmpty={!isLoading && !profile}
      emptyTitle="Sin perfil local"
      emptyDescription="Completa el onboarding para habilitar telemetría, alertas y respaldos."
    >
      {profile && (
        <div className="space-y-4">
          <div
            role="tablist"
            aria-label="Secciones de Telemetría y Datos"
            className="grid grid-cols-3 gap-1.5 rounded-2xl border border-borderSubtle bg-surface p-1.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'metrics'}
              onClick={() => setSubTab('metrics')}
              className={[
                'cockpit-transition flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold',
                subTab === 'metrics'
                  ? 'bg-accentPrimary text-canvas'
                  : 'text-textMuted hover:text-textPrimary',
              ].join(' ')}
            >
              <Activity className="h-4 w-4" aria-hidden="true" />
              <span>Métricas</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'alerts'}
              onClick={() => setSubTab('alerts')}
              className={[
                'cockpit-transition flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold',
                subTab === 'alerts'
                  ? 'bg-accentPrimary text-canvas'
                  : 'text-textMuted hover:text-textPrimary',
              ].join(' ')}
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              <span>Alertas</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'data'}
              onClick={() => setSubTab('data')}
              className={[
                'cockpit-transition flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold',
                subTab === 'data'
                  ? 'bg-accentPrimary text-canvas'
                  : 'text-textMuted hover:text-textPrimary',
              ].join(' ')}
            >
              <Database className="h-4 w-4" aria-hidden="true" />
              <span>Datos</span>
            </button>
          </div>

          {subTab === 'metrics' && (
            <ErrorBoundary moduleName="Gráficos Telemetría">
              <BodyTelemetryPanel
                profile={profile}
                metrics={metrics}
                dailyLogs={allDailyLogs}
                allMeals={allMeals}
                onSaveMetric={onSaveMetric}
              />
            </ErrorBoundary>
          )}

          {subTab === 'alerts' && (
            <ErrorBoundary moduleName="Recordatorios & Calendario">
              <RemindersPanel
                todayKey={todayKey}
                plan={todayPlan}
                onOpenSettings={onOpenSettings}
              />
            </ErrorBoundary>
          )}

          {subTab === 'data' && (
            <ErrorBoundary moduleName="Backup, Sync & Legal">
              <BackupPrivacyPanel
                todayKey={todayKey}
                onPurgeAllData={onPurgeAllData}
                onOpenSettings={onOpenSettings}
              />
            </ErrorBoundary>
          )}
        </div>
      )}
    </ViewStateWrapper>
  );
}
