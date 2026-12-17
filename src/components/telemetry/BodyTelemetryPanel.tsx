import { useMemo, useState, type FormEvent } from 'react';
import { Activity, Droplets, Plus, Scale } from 'lucide-react';
import {
  Bar,
  ComposedChart,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts';
import {
  buildFatigueCorrelationSeries,
  computeMovingAverage,
  evaluateClinicalStatus,
} from '../../domain/telemetry';
import { getLocalDateKey } from '../../db/database';
import { bodyMetricFormSchema } from '../../types/schemas';
import type { BodyMetric, DailyLog, MealEntry, UserProfile } from '../../types/core';

interface BodyTelemetryPanelProps {
  profile: UserProfile;
  metrics: BodyMetric[];
  dailyLogs: DailyLog[];
  allMeals: MealEntry[];
  onSaveMetric: (metric: BodyMetric) => Promise<void>;
}

export function BodyTelemetryPanel({
  profile,
  metrics,
  dailyLogs,
  allMeals,
  onSaveMetric,
}: BodyTelemetryPanelProps) {
  const [maWindow, setMaWindow] = useState<7 | 14>(14);
  const [formOpen, setFormOpen] = useState(false);
  const [date, setDate] = useState(getLocalDateKey());
  const [weightKg, setWeightKg] = useState(String(profile.weightKg));
  const [waistCm, setWaistCm] = useState(profile.waistCm ? String(profile.waistCm) : '');
  const [visceralFatLevel, setVisceralFatLevel] = useState(
    profile.visceralFatLevel ? String(profile.visceralFatLevel) : ''
  );
  const [bodyFatPercent, setBodyFatPercent] = useState(
    profile.bodyFatPercent ? String(profile.bodyFatPercent) : ''
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const clinical = useMemo(
    () => evaluateClinicalStatus(metrics, profile),
    [metrics, profile]
  );

  const weightSeries = useMemo(
    () =>
      computeMovingAverage(
        metrics.map((m) => ({ date: m.date, value: m.weightKg })),
        maWindow
      ),
    [metrics, maWindow]
  );

  const waistSparkline = useMemo(
    () =>
      metrics
        .filter((m) => typeof m.waistCm === 'number')
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((m) => ({ date: m.date, waist: m.waistCm as number })),
    [metrics]
  );

  const { series: fatigueSeries, summary: fatigueSummary } = useMemo(
    () => buildFatigueCorrelationSeries(dailyLogs, allMeals),
    [dailyLogs, allMeals]
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const parsed = bodyMetricFormSchema.safeParse({
      date,
      weightKg,
      waistCm: waistCm.trim() === '' ? undefined : waistCm,
      visceralFatLevel: visceralFatLevel.trim() === '' ? undefined : visceralFatLevel,
      bodyFatPercent: bodyFatPercent.trim() === '' ? undefined : bodyFatPercent,
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Datos antropométricos inválidos.');
      return;
    }

    setSaving(true);
    try {
      await onSaveMetric({
        id: `metric-${parsed.data.date}-${crypto.randomUUID().slice(0, 8)}`,
        date: parsed.data.date,
        weightKg: parsed.data.weightKg,
        waistCm: parsed.data.waistCm,
        visceralFatLevel: parsed.data.visceralFatLevel,
        bodyFatPercent: parsed.data.bodyFatPercent,
        updatedAt: new Date().toISOString(),
      });
      setFormOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const latestWeightPoint = weightSeries[weightSeries.length - 1];
  const latestFatigue = fatigueSeries.filter((p) => p.energyScore !== null).slice(-1)[0];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-borderSubtle bg-surface px-4 py-3">
        <div>
          <h2 className="text-sm font-bold text-textPrimary">Jerarquía Clínica (Módulo 6)</h2>
          <p className="text-[11px] text-textMuted">
            Cintura &gt; Grasa Visceral &gt; Energía 1–5 &gt; Peso (MA {maWindow}d)
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFormOpen((prev) => !prev)}
          className="cockpit-transition inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-accentPrimary px-3 text-xs font-bold text-canvas hover:brightness-110"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Medir
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="space-y-3 rounded-2xl border border-accentPrimary/40 bg-surface p-4"
        >
          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="text-xs font-medium text-textMuted">Fecha</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="tabular-nums mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-2.5 font-mono text-xs text-textPrimary"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-textMuted">Peso (kg)</span>
              <input
                type="number"
                step="0.1"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                required
                className="tabular-nums mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-2.5 font-mono text-xs text-textPrimary"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-textMuted">Cintura (cm, opc.)</span>
              <input
                type="number"
                step="0.5"
                value={waistCm}
                onChange={(e) => setWaistCm(e.target.value)}
                placeholder="Ej. 90"
                className="tabular-nums mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-2.5 font-mono text-xs text-textPrimary"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-textMuted">Visceral (1–30, opc.)</span>
              <input
                type="number"
                min="1"
                max="30"
                value={visceralFatLevel}
                onChange={(e) => setVisceralFatLevel(e.target.value)}
                placeholder="1–30"
                className="tabular-nums mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-2.5 font-mono text-xs text-textPrimary"
              />
            </label>
            <label className="col-span-2 block">
              <span className="text-xs font-medium text-textMuted">% Grasa corporal (opc.)</span>
              <input
                type="number"
                step="0.1"
                value={bodyFatPercent}
                onChange={(e) => setBodyFatPercent(e.target.value)}
                placeholder="Para calcular FFM y TMB Katch-McArdle"
                className="tabular-nums mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-2.5 font-mono text-xs text-textPrimary"
              />
            </label>
          </div>

          {errorMsg && (
            <p role="alert" className="text-xs text-alert">
              {errorMsg}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="min-h-[44px] rounded-xl border border-borderSubtle bg-elevated text-xs font-semibold text-textPrimary"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] rounded-xl bg-accentAction text-xs font-bold text-canvas hover:brightness-110"
            >
              {saving ? 'Guardando...' : 'Guardar Medición'}
            </button>
          </div>
        </form>
      )}

      {/* 4-Level Clinical Hierarchy Cards */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl border border-borderSubtle bg-surface p-3.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-accentPrimary">
            1 · Cintura
          </p>
          <p className="tabular-nums mt-1 font-mono text-lg font-bold text-textPrimary">
            {clinical.latestWaistCm !== null ? `${clinical.latestWaistCm} cm` : '—'}
          </p>
          <p className="mt-0.5 text-[11px] text-textMuted">{clinical.waistRiskLabel}</p>
          {clinical.waistDelta14dCm !== null && (
            <p className="tabular-nums mt-1 font-mono text-[11px] text-accentAction">
              Δ14d: {clinical.waistDelta14dCm > 0 ? '+' : ''}
              {clinical.waistDelta14dCm} cm
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-borderSubtle bg-surface p-3.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-protein">
            2 · Grasa Visceral
          </p>
          <p className="tabular-nums mt-1 font-mono text-lg font-bold text-textPrimary">
            {clinical.visceralFatLevel !== null ? `Nivel ${clinical.visceralFatLevel}` : '—'}
          </p>
          <p className="mt-0.5 text-[11px] text-textMuted">{clinical.visceralRiskLabel}</p>
        </div>

        <div className="rounded-2xl border border-borderSubtle bg-surface p-3.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-accentAction">
            3 · Masa Magra (FFM)
          </p>
          <p className="tabular-nums mt-1 font-mono text-lg font-bold text-textPrimary">
            {clinical.ffmKg !== null ? `${clinical.ffmKg} kg` : '—'}
          </p>
          <p className="tabular-nums mt-0.5 font-mono text-[11px] text-textMuted">
            {clinical.tmbKcal !== null ? `TMB: ${clinical.tmbKcal} kcal` : 'Ingresa % grasa'}
          </p>
        </div>

        <div className="rounded-2xl border border-borderSubtle bg-surface p-3.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-fats">
            4 · Peso ({maWindow}d MA)
          </p>
          <p className="tabular-nums mt-1 font-mono text-lg font-bold text-textPrimary">
            {latestWeightPoint
              ? `${latestWeightPoint.movingAverage} kg`
              : clinical.latestWeightKg !== null
                ? `${clinical.latestWeightKg} kg`
                : '—'}
          </p>
          <p className="tabular-nums mt-0.5 font-mono text-[11px] text-textMuted">
            {metrics.length} mediciones
          </p>
        </div>
      </div>

      {/* Waist Sparkline (32-48px Tufte) */}
      {waistSparkline.length >= 2 && (
        <section className="rounded-2xl border border-borderSubtle bg-surface p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-textPrimary">Sparkline Cintura (Meta -0,5 a 1,0 cm / 14d)</span>
            <span className="tabular-nums font-mono font-bold text-accentAction">
              {waistSparkline[waistSparkline.length - 1].waist} cm
            </span>
          </div>
          <div className="mt-2 h-11 w-full">
            <ResponsiveContainer width="100%" height={44}>
              <LineChart data={waistSparkline} margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
                <YAxis domain={['dataMin - 1', 'dataMax + 1']} hide />
                <ReferenceArea y1={0} y2={94} fill="rgba(16, 185, 129, 0.12)" />
                <Line
                  type="monotone"
                  dataKey="waist"
                  stroke="#10B981"
                  strokeWidth={2}
                  dot={{ r: 2.5, fill: '#10B981' }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Peri-Workout Carbs vs Post-Workout Energy Correlation (Tufte 375px) */}
      <section className="space-y-2.5 rounded-2xl border border-borderSubtle bg-surface p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-accentAction" aria-hidden="true" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-textPrimary">
              Carbos Peri-Entreno vs. Energía (1–5)
            </h3>
          </div>
          {latestFatigue && (
            <span className="tabular-nums font-mono text-xs font-bold text-accentAction">
              {latestFatigue.periWorkoutCarbs}g C → {latestFatigue.energyScore}/5
            </span>
          )}
        </div>

        {fatigueSeries.length === 0 ? (
          <p className="py-4 text-center text-xs text-textMuted">
            Registra ingestas peri-entreno y puntúa tu Energía Post-Entreno (1–5) en el Cockpit para visualizar la correlación.
          </p>
        ) : (
          <>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height={176}>
                <ComposedChart
                  data={fatigueSeries.slice(-14)}
                  margin={{ top: 8, right: 6, bottom: 0, left: -18 }}
                >
                  <XAxis
                    dataKey="shortDate"
                    tick={{ fill: '#94A3B8', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                    axisLine={{ stroke: 'rgba(148, 163, 184, 0.14)' }}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="carbs"
                    tick={{ fill: '#F59E0B', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="energy"
                    orientation="right"
                    domain={[1, 5]}
                    ticks={[1, 3, 5]}
                    tick={{ fill: '#10B981', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <ReferenceArea
                    yAxisId="energy"
                    y1={4}
                    y2={5}
                    fill="rgba(16, 185, 129, 0.12)"
                  />
                  <Bar
                    yAxisId="carbs"
                    dataKey="periWorkoutCarbs"
                    fill="#F59E0B"
                    fillOpacity={0.75}
                    radius={[4, 4, 0, 0]}
                    barSize={14}
                    isAnimationActive={false}
                  />
                  <Line
                    yAxisId="energy"
                    type="monotone"
                    dataKey="energyScore"
                    stroke="#10B981"
                    strokeWidth={2.5}
                    dot={{ r: 3.5, fill: '#10B981' }}
                    connectNulls
                    isAnimationActive={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            <div className="tabular-nums flex items-center justify-between border-t border-borderSubtle pt-2 font-mono text-[11px] text-textMuted">
              <span>
                ≥40g peri: {fatigueSummary.avgEnergyHighCarb ?? '—'}/5 ({fatigueSummary.highCarbCount}d)
              </span>
              <span>
                &lt;40g peri: {fatigueSummary.avgEnergyLowCarb ?? '—'}/5 ({fatigueSummary.lowCarbCount}d)
              </span>
            </div>
          </>
        )}
      </section>

      {/* Weight Trend with 14d / 7d Moving Average */}
      <section className="space-y-2.5 rounded-2xl border border-borderSubtle bg-surface p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-protein" aria-hidden="true" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-textPrimary">
              Tendencia Peso (MA {maWindow}d)
            </h3>
          </div>

          <div className="flex gap-1">
            {([14, 7] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setMaWindow(w)}
                className={[
                  'tabular-nums min-h-[36px] rounded-lg border px-2.5 font-mono text-[11px] font-bold',
                  maWindow === w
                    ? 'border-protein bg-protein text-canvas'
                    : 'border-borderSubtle bg-elevated text-textMuted',
                ].join(' ')}
              >
                {w}d
              </button>
            ))}
          </div>
        </div>

        {weightSeries.length < 2 ? (
          <p className="py-4 text-center text-xs text-textMuted">
            Registra al menos 2 mediciones de peso con el botón &ldquo;+ Medir&rdquo; para trazar la media móvil.
          </p>
        ) : (
          <div className="h-40 w-full">
            <ResponsiveContainer width="100%" height={160}>
              <LineChart
                data={weightSeries.slice(-30)}
                margin={{ top: 8, right: 8, bottom: 0, left: -18 }}
              >
                <XAxis
                  dataKey="shortDate"
                  tick={{ fill: '#94A3B8', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: 'rgba(148, 163, 184, 0.14)' }}
                  tickLine={false}
                />
                <YAxis
                  domain={['dataMin - 1', 'dataMax + 1']}
                  tick={{ fill: '#94A3B8', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="#94A3B8"
                  strokeWidth={1.5}
                  dot={{ r: 2, fill: '#94A3B8' }}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="movingAverage"
                  stroke="#38BDF8"
                  strokeWidth={2.5}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="flex items-start gap-2 rounded-xl border border-borderSubtle bg-elevated/50 p-2.5 text-[11px] text-textMuted">
          <Droplets className="mt-0.5 h-3.5 w-3.5 shrink-0 text-protein" aria-hidden="true" />
          <span>
            Nota fisiológica: cada 1 g de glucógeno retiene ~2,7–3,0 g de agua intracelular; la media móvil a 14 días filtra estas fluctuaciones hídricas.
          </span>
        </div>
      </section>
    </div>
  );
}
