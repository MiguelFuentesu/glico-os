import { useEffect, useState, type FormEvent } from 'react';
import { ShieldAlert, CheckCircle2 } from 'lucide-react';
import { NO_SAMD_DISCLAIMER } from '../../data/defaultPresets';
import { onboardingProfileSchema } from '../../types/schemas';
import type { UserProfile } from '../../types/core';

interface OnboardingModalProps {
  profile: UserProfile;
  onComplete: (updated: UserProfile) => Promise<void>;
}

export function OnboardingModal({ profile, onComplete }: OnboardingModalProps) {
  const [name, setName] = useState(profile.name);
  const [weightKg, setWeightKg] = useState(String(profile.weightKg));
  const [heightCm, setHeightCm] = useState(String(profile.heightCm));
  const [waistCm, setWaistCm] = useState(profile.waistCm ? String(profile.waistCm) : '');
  const [visceralFatLevel, setVisceralFatLevel] = useState(
    profile.visceralFatLevel ? String(profile.visceralFatLevel) : ''
  );
  const [bodyFatPercent, setBodyFatPercent] = useState(
    profile.bodyFatPercent ? String(profile.bodyFatPercent) : ''
  );
  const [defaultWorkoutTime, setDefaultWorkoutTime] = useState(
    profile.schedule.defaultWorkoutTime
  );
  const [workoutDurationMin, setWorkoutDurationMin] = useState(
    String(profile.schedule.workoutDurationMin)
  );
  const [accepted, setAccepted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const parsed = onboardingProfileSchema.safeParse({
      name,
      weightKg,
      heightCm,
      waistCm: waistCm.trim() === '' ? undefined : waistCm,
      visceralFatLevel: visceralFatLevel.trim() === '' ? undefined : visceralFatLevel,
      bodyFatPercent: bodyFatPercent.trim() === '' ? undefined : bodyFatPercent,
      defaultWorkoutTime,
      workoutDurationMin,
      trainingTargets: profile.targets.TRAINING,
      restTargets: profile.targets.REST,
      noSaMdAccepted: accepted,
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Revisa los datos ingresados.');
      return;
    }

    setSubmitting(true);
    try {
      const nowIso = new Date().toISOString();
      await onComplete({
        ...profile,
        name: parsed.data.name,
        weightKg: parsed.data.weightKg,
        heightCm: parsed.data.heightCm,
        waistCm: parsed.data.waistCm,
        visceralFatLevel: parsed.data.visceralFatLevel,
        bodyFatPercent: parsed.data.bodyFatPercent,
        schedule: {
          ...profile.schedule,
          defaultWorkoutTime: parsed.data.defaultWorkoutTime,
          workoutDurationMin: parsed.data.workoutDurationMin,
        },
        noSaMdAccepted: true,
        noSaMdAcceptedAt: nowIso,
        updatedAt: nowIso,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo guardar la configuración.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-canvas/95 px-3 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-[calc(0.75rem+env(safe-area-inset-bottom)+var(--keyboard-inset,0px))]"
    >
      <div className="flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-2xl border border-borderSubtle bg-surface text-textPrimary shadow-lg">
        <div className="flex shrink-0 items-start gap-3 border-b border-borderSubtle px-5 py-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-elevated text-accentPrimary">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="onboarding-title" className="text-lg font-bold text-textPrimary">
              Configuración Inicial & Aviso Legal
            </h2>
            <p className="mt-0.5 text-xs text-textMuted">
              100% local en tu dispositivo (IndexedDB). Cero servidores externos.
            </p>
          </div>
        </div>

        <div className="modal-scroll-body flex-1 overflow-y-auto px-5 py-4">
          <div className="rounded-xl border border-accentPrimary/35 bg-elevated p-3.5 text-xs leading-relaxed text-textPrimary">
            {NO_SAMD_DISCLAIMER}
          </div>

          <form onSubmit={handleSubmit} className="mt-4 space-y-3 pb-6">
          <div className="grid grid-cols-2 gap-3">
            <label className="col-span-2 block">
              <span className="text-xs font-medium text-textMuted">Alias local</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                maxLength={60}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 text-sm text-textPrimary focus:border-accentPrimary focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-textMuted">Peso (kg)</span>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                required
                className="tabular-nums mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 font-mono text-sm text-textPrimary focus:border-accentPrimary focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-textMuted">Estatura (cm)</span>
              <input
                type="number"
                inputMode="numeric"
                step="1"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                required
                className="tabular-nums mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 font-mono text-sm text-textPrimary focus:border-accentPrimary focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-textMuted">Cintura cm (opc.)</span>
              <input
                type="number"
                inputMode="decimal"
                step="0.5"
                placeholder="Ej. 88"
                value={waistCm}
                onChange={(e) => setWaistCm(e.target.value)}
                className="tabular-nums mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 font-mono text-sm text-textPrimary focus:border-accentPrimary focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-textMuted">% Grasa (opc.)</span>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                placeholder="Ej. 18.0"
                value={bodyFatPercent}
                onChange={(e) => setBodyFatPercent(e.target.value)}
                className="tabular-nums mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 font-mono text-sm text-textPrimary focus:border-accentPrimary focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-textMuted">Grasa visceral (opc.)</span>
              <input
                type="number"
                inputMode="numeric"
                min="1"
                max="30"
                placeholder="1–30"
                value={visceralFatLevel}
                onChange={(e) => setVisceralFatLevel(e.target.value)}
                className="tabular-nums mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 font-mono text-sm text-textPrimary focus:border-accentPrimary focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-textMuted">Hora entreno base</span>
              <input
                type="time"
                value={defaultWorkoutTime}
                onChange={(e) => setDefaultWorkoutTime(e.target.value)}
                required
                className="tabular-nums mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 font-mono text-sm text-textPrimary focus:border-accentPrimary focus:outline-none"
              />
            </label>

            <label className="col-span-2 block">
              <span className="text-xs font-medium text-textMuted">
                Duración sesión base (min) — Presets editables después (Pesas 1.960 / Descanso 1.740 kcal)
              </span>
              <input
                type="number"
                inputMode="numeric"
                min="15"
                max="240"
                value={workoutDurationMin}
                onChange={(e) => setWorkoutDurationMin(e.target.value)}
                required
                className="tabular-nums mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 font-mono text-sm text-textPrimary focus:border-accentPrimary focus:outline-none"
              />
            </label>
          </div>

          <label className="flex min-h-[44px] cursor-pointer items-start gap-2.5 rounded-xl border border-borderSubtle bg-elevated/60 p-3">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 accent-emerald-500"
            />
            <span className="text-xs leading-snug text-textPrimary">
              He leído y acepto el aviso No-SaMD. Entiendo que GLICO OS es una herramienta educativa y de bienestar local-first.
            </span>
          </label>

          {errorMsg && (
            <p role="alert" className="text-xs font-medium text-alert">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="cockpit-transition flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-accentAction px-4 py-3 text-sm font-bold text-canvas hover:brightness-110 disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {submitting ? 'Guardando...' : 'Iniciar Cockpit Local'}
          </button>
        </form>
        </div>
      </div>
    </div>
  );
}
