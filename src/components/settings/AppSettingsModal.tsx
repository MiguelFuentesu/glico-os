import { useState, type FormEvent } from 'react';
import { CheckCircle2, Plus, RotateCcw, ShieldAlert, SlidersHorizontal, X } from 'lucide-react';
import { DEFAULT_BLACKLISTED_INGREDIENTS } from '../../data/defaultBlacklist';
import { DEFAULT_REST_TARGETS, DEFAULT_TRAINING_TARGETS } from '../../data/defaultPresets';
import { useRegisterBackOverlay } from '../../hooks/useAndroidBackButton';
import { profileSettingsFormSchema, sanitizeExternalText } from '../../types/schemas';
import type { UserProfile } from '../../types/core';

interface AppSettingsModalProps {
  isOpen: boolean;
  profile: UserProfile | undefined;
  blacklist: string[];
  onSaveProfile: (updated: UserProfile) => Promise<void>;
  onUpdateBlacklist: (nextList: string[]) => Promise<void>;
  onClose: () => void;
}

type SettingsTab = 'profile' | 'blacklist';

export function AppSettingsModal({
  isOpen,
  profile,
  blacklist,
  onSaveProfile,
  onUpdateBlacklist,
  onClose,
}: AppSettingsModalProps) {
  useRegisterBackOverlay(isOpen, onClose);

  const [tab, setTab] = useState<SettingsTab>('profile');

  const [name, setName] = useState(profile?.name ?? 'Atleta Local');
  const [weightKg, setWeightKg] = useState(String(profile?.weightKg ?? 75));
  const [heightCm, setHeightCm] = useState(String(profile?.heightCm ?? 175));
  const [waistCm, setWaistCm] = useState(profile?.waistCm ? String(profile.waistCm) : '');
  const [bodyFatPercent, setBodyFatPercent] = useState(
    profile?.bodyFatPercent ? String(profile.bodyFatPercent) : ''
  );
  const [visceralFatLevel, setVisceralFatLevel] = useState(
    profile?.visceralFatLevel ? String(profile.visceralFatLevel) : ''
  );
  const [wakeTime, setWakeTime] = useState(profile?.schedule.wakeTime ?? '09:30');
  const [defaultWorkoutTime, setDefaultWorkoutTime] = useState(
    profile?.schedule.defaultWorkoutTime ?? '13:00'
  );
  const [workoutDurationMin, setWorkoutDurationMin] = useState(
    String(profile?.schedule.workoutDurationMin ?? 69)
  );
  const [sleepTime, setSleepTime] = useState(profile?.schedule.sleepTime ?? '00:00');

  const tr = profile?.targets.TRAINING ?? DEFAULT_TRAINING_TARGETS;
  const rs = profile?.targets.REST ?? DEFAULT_REST_TARGETS;

  const [trCal, setTrCal] = useState(String(tr.calories));
  const [trProt, setTrProt] = useState(String(tr.protein));
  const [trCarbs, setTrCarbs] = useState(String(tr.carbs));
  const [trFats, setTrFats] = useState(String(tr.fats));
  const [trSteps, setTrSteps] = useState(String(tr.stepsTarget));
  const [trZ2, setTrZ2] = useState(String(tr.cardioZone2Minutes));

  const [rsCal, setRsCal] = useState(String(rs.calories));
  const [rsProt, setRsProt] = useState(String(rs.protein));
  const [rsCarbs, setRsCarbs] = useState(String(rs.carbs));
  const [rsFats, setRsFats] = useState(String(rs.fats));
  const [rsSteps, setRsSteps] = useState(String(rs.stepsTarget));
  const [rsZ2, setRsZ2] = useState(String(rs.cardioZone2Minutes));

  const [newTerm, setNewTerm] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleSaveProfileForm = async (e: FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setErrorMsg(null);
    setStatusMsg(null);

    const parsed = profileSettingsFormSchema.safeParse({
      name,
      weightKg,
      heightCm,
      waistCm: waistCm.trim() === '' ? undefined : waistCm,
      visceralFatLevel: visceralFatLevel.trim() === '' ? undefined : visceralFatLevel,
      bodyFatPercent: bodyFatPercent.trim() === '' ? undefined : bodyFatPercent,
      wakeTime,
      defaultWorkoutTime,
      workoutDurationMin,
      sleepTime,
      trainingTargets: {
        calories: trCal,
        protein: trProt,
        carbs: trCarbs,
        fats: trFats,
        stepsTarget: trSteps,
        cardioZone2Minutes: trZ2,
      },
      restTargets: {
        calories: rsCal,
        protein: rsProt,
        carbs: rsCarbs,
        fats: rsFats,
        stepsTarget: rsSteps,
        cardioZone2Minutes: rsZ2,
      },
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Revisa los valores ingresados.');
      return;
    }

    setSaving(true);
    try {
      const nowIso = new Date().toISOString();
      await onSaveProfile({
        ...profile,
        name: parsed.data.name,
        weightKg: parsed.data.weightKg,
        heightCm: parsed.data.heightCm,
        waistCm: parsed.data.waistCm,
        visceralFatLevel: parsed.data.visceralFatLevel,
        bodyFatPercent: parsed.data.bodyFatPercent,
        targets: {
          TRAINING: parsed.data.trainingTargets,
          REST: parsed.data.restTargets,
        },
        schedule: {
          wakeTime: parsed.data.wakeTime,
          defaultWorkoutTime: parsed.data.defaultWorkoutTime,
          workoutDurationMin: parsed.data.workoutDurationMin,
          sleepTime: parsed.data.sleepTime,
        },
        updatedAt: nowIso,
      });
      setStatusMsg('Perfil, horarios y metas actualizados localmente.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo guardar la configuración.');
    } finally {
      setSaving(false);
    }
  };

  const handleRestorePresetTargets = () => {
    setTrCal(String(DEFAULT_TRAINING_TARGETS.calories));
    setTrProt(String(DEFAULT_TRAINING_TARGETS.protein));
    setTrCarbs(String(DEFAULT_TRAINING_TARGETS.carbs));
    setTrFats(String(DEFAULT_TRAINING_TARGETS.fats));
    setTrSteps(String(DEFAULT_TRAINING_TARGETS.stepsTarget));
    setTrZ2(String(DEFAULT_TRAINING_TARGETS.cardioZone2Minutes));
    setRsCal(String(DEFAULT_REST_TARGETS.calories));
    setRsProt(String(DEFAULT_REST_TARGETS.protein));
    setRsCarbs(String(DEFAULT_REST_TARGETS.carbs));
    setRsFats(String(DEFAULT_REST_TARGETS.fats));
    setRsSteps(String(DEFAULT_REST_TARGETS.stepsTarget));
    setRsZ2(String(DEFAULT_REST_TARGETS.cardioZone2Minutes));
    setStatusMsg('Metas restauradas a valores de fábrica (presiona Guardar para confirmar).');
  };

  const handleAddBlacklistTerm = async () => {
    const clean = sanitizeExternalText(newTerm).toLowerCase();
    if (!clean) return;
    if (blacklist.some((item) => item.toLowerCase() === clean)) {
      setNewTerm('');
      return;
    }
    await onUpdateBlacklist([...blacklist, clean]);
    setNewTerm('');
    setStatusMsg(`Agregado "${clean}" a la lista negra local.`);
  };

  const handleRemoveBlacklistTerm = async (term: string) => {
    await onUpdateBlacklist(blacklist.filter((item) => item !== term));
  };

  const handleRestoreDefaultBlacklist = async () => {
    await onUpdateBlacklist([...DEFAULT_BLACKLISTED_INGREDIENTS]);
    setStatusMsg('Lista negra restaurada a los 14 compuestos de fábrica.');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-settings-title"
      className="fixed inset-0 z-[65] flex flex-col items-center justify-end overflow-hidden bg-canvas/90 px-2 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-[calc(0.5rem+env(safe-area-inset-bottom)+var(--keyboard-inset,0px))] sm:justify-center"
    >
      <div className="flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-2xl border border-borderSubtle bg-surface text-textPrimary shadow-lg">
        <div className="flex shrink-0 items-center justify-between border-b border-borderSubtle px-4 py-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-5 w-5 text-accentPrimary" aria-hidden="true" />
            <div>
              <h2 id="app-settings-title" className="text-base font-bold text-textPrimary">
                Ajustes de GLICO OS
              </h2>
              <p className="text-[11px] text-textMuted">
                100% en tu dispositivo · Cero API Keys requeridas
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ajustes"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-borderSubtle bg-elevated text-textMuted hover:text-textPrimary"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="shrink-0 px-4 pt-3">
          <div
            role="tablist"
            aria-label="Secciones de ajustes"
            className="grid grid-cols-2 gap-1.5 rounded-xl border border-borderSubtle bg-canvas p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'profile'}
              onClick={() => setTab('profile')}
              className={[
                'cockpit-transition min-h-[44px] rounded-lg text-xs font-bold',
                tab === 'profile'
                  ? 'bg-accentPrimary text-canvas'
                  : 'text-textMuted hover:text-textPrimary',
              ].join(' ')}
            >
              Perfil & Metas
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'blacklist'}
              onClick={() => setTab('blacklist')}
              className={[
                'cockpit-transition min-h-[44px] rounded-lg text-xs font-bold',
                tab === 'blacklist'
                  ? 'bg-accentPrimary text-canvas'
                  : 'text-textMuted hover:text-textPrimary',
              ].join(' ')}
            >
              Lista Negra ({blacklist.length})
            </button>
          </div>
        </div>

        <div className="modal-scroll-body flex-1 overflow-y-auto px-4 py-4 pb-6">
          {tab === 'profile' && (
            <form onSubmit={(e) => void handleSaveProfileForm(e)} className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5">
                <label className="col-span-2 block">
                  <span className="text-xs font-medium text-textMuted">Alias local</span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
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
                    className="tabular-nums mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 font-mono text-sm text-textPrimary focus:border-accentPrimary focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-textMuted">Estatura (cm)</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    className="tabular-nums mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 font-mono text-sm text-textPrimary focus:border-accentPrimary focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-textMuted">Cintura cm (opc.)</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.5"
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
                    value={visceralFatLevel}
                    onChange={(e) => setVisceralFatLevel(e.target.value)}
                    className="tabular-nums mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 font-mono text-sm text-textPrimary focus:border-accentPrimary focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-textMuted">Duración entreno (min)</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="15"
                    max="240"
                    value={workoutDurationMin}
                    onChange={(e) => setWorkoutDurationMin(e.target.value)}
                    className="tabular-nums mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 font-mono text-sm text-textPrimary focus:border-accentPrimary focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-textMuted">Despertar</span>
                  <input
                    type="time"
                    value={wakeTime}
                    onChange={(e) => setWakeTime(e.target.value)}
                    className="tabular-nums mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 font-mono text-sm text-textPrimary focus:border-accentPrimary focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-textMuted">Entreno base</span>
                  <input
                    type="time"
                    value={defaultWorkoutTime}
                    onChange={(e) => setDefaultWorkoutTime(e.target.value)}
                    className="tabular-nums mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 font-mono text-sm text-textPrimary focus:border-accentPrimary focus:outline-none"
                  />
                </label>

                <label className="col-span-2 block">
                  <span className="text-xs font-medium text-textMuted">Hora dormir</span>
                  <input
                    type="time"
                    value={sleepTime}
                    onChange={(e) => setSleepTime(e.target.value)}
                    className="tabular-nums mt-1 min-h-[44px] w-full rounded-xl border border-borderSubtle bg-canvas px-3 font-mono text-sm text-textPrimary focus:border-accentPrimary focus:outline-none"
                  />
                </label>
              </div>

              <div className="space-y-2.5 rounded-xl border border-borderSubtle bg-elevated/50 p-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-accentPrimary">
                    Metas Día de Pesas (TRAINING)
                  </h3>
                  <button
                    type="button"
                    onClick={handleRestorePresetTargets}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-borderSubtle bg-canvas px-2 text-[11px] font-semibold text-textMuted hover:text-textPrimary"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    Fábrica
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <label className="block">
                    <span className="text-[11px] text-textMuted">Kcal</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      value={trCal}
                      onChange={(e) => setTrCal(e.target.value)}
                      className="tabular-nums mt-0.5 min-h-[40px] w-full rounded-lg border border-borderSubtle bg-canvas px-2 font-mono text-xs text-textPrimary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-protein">Prot (g)</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      value={trProt}
                      onChange={(e) => setTrProt(e.target.value)}
                      className="tabular-nums mt-0.5 min-h-[40px] w-full rounded-lg border border-borderSubtle bg-canvas px-2 font-mono text-xs text-textPrimary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-carbs">Carb (g)</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      value={trCarbs}
                      onChange={(e) => setTrCarbs(e.target.value)}
                      className="tabular-nums mt-0.5 min-h-[40px] w-full rounded-lg border border-borderSubtle bg-canvas px-2 font-mono text-xs text-textPrimary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-fats">Grasa (g)</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      value={trFats}
                      onChange={(e) => setTrFats(e.target.value)}
                      className="tabular-nums mt-0.5 min-h-[40px] w-full rounded-lg border border-borderSubtle bg-canvas px-2 font-mono text-xs text-textPrimary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-textMuted">Pasos</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      value={trSteps}
                      onChange={(e) => setTrSteps(e.target.value)}
                      className="tabular-nums mt-0.5 min-h-[40px] w-full rounded-lg border border-borderSubtle bg-canvas px-2 font-mono text-xs text-textPrimary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-textMuted">Zona 2 (m)</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      value={trZ2}
                      onChange={(e) => setTrZ2(e.target.value)}
                      className="tabular-nums mt-0.5 min-h-[40px] w-full rounded-lg border border-borderSubtle bg-canvas px-2 font-mono text-xs text-textPrimary"
                    />
                  </label>
                </div>
              </div>

              <div className="space-y-2.5 rounded-xl border border-borderSubtle bg-elevated/50 p-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-protein">
                  Metas Día de Descanso (REST)
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  <label className="block">
                    <span className="text-[11px] text-textMuted">Kcal</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      value={rsCal}
                      onChange={(e) => setRsCal(e.target.value)}
                      className="tabular-nums mt-0.5 min-h-[40px] w-full rounded-lg border border-borderSubtle bg-canvas px-2 font-mono text-xs text-textPrimary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-protein">Prot (g)</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      value={rsProt}
                      onChange={(e) => setRsProt(e.target.value)}
                      className="tabular-nums mt-0.5 min-h-[40px] w-full rounded-lg border border-borderSubtle bg-canvas px-2 font-mono text-xs text-textPrimary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-carbs">Carb (g)</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      value={rsCarbs}
                      onChange={(e) => setRsCarbs(e.target.value)}
                      className="tabular-nums mt-0.5 min-h-[40px] w-full rounded-lg border border-borderSubtle bg-canvas px-2 font-mono text-xs text-textPrimary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-fats">Grasa (g)</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      value={rsFats}
                      onChange={(e) => setRsFats(e.target.value)}
                      className="tabular-nums mt-0.5 min-h-[40px] w-full rounded-lg border border-borderSubtle bg-canvas px-2 font-mono text-xs text-textPrimary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-textMuted">Pasos NEAT</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      value={rsSteps}
                      onChange={(e) => setRsSteps(e.target.value)}
                      className="tabular-nums mt-0.5 min-h-[40px] w-full rounded-lg border border-borderSubtle bg-canvas px-2 font-mono text-xs text-textPrimary"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-textMuted">Zona 2 (m)</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      value={rsZ2}
                      onChange={(e) => setRsZ2(e.target.value)}
                      className="tabular-nums mt-0.5 min-h-[40px] w-full rounded-lg border border-borderSubtle bg-canvas px-2 font-mono text-xs text-textPrimary"
                    />
                  </label>
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="cockpit-transition inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-accentAction px-4 text-sm font-bold text-canvas hover:brightness-110 disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {saving ? 'Guardando...' : 'Guardar Perfil y Metas'}
              </button>
            </form>
          )}

          {tab === 'blacklist' && (
            <section className="space-y-3">
              <div className="flex items-start gap-2 rounded-xl border border-accentAction/30 bg-elevated/60 p-3 text-xs text-textPrimary">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-accentAction" aria-hidden="true" />
                <span>
                  El auditor anti-basura revisa los ingredientes <strong>100% en tu dispositivo</strong>{' '}
                  y marca cualquier término de esta lista como <strong className="text-alert">TOXIC</strong>.
                </span>
              </div>

              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-textMuted">
                  Ingredientes bloqueados ({blacklist.length})
                </h3>
                <button
                  type="button"
                  onClick={() => void handleRestoreDefaultBlacklist()}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-borderSubtle bg-elevated px-2.5 text-[11px] font-semibold text-textMuted hover:text-textPrimary"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Restaurar 14
                </button>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newTerm}
                  onChange={(e) => setNewTerm(e.target.value)}
                  placeholder="Ej. aceite de soya"
                  className="min-h-[44px] flex-1 rounded-xl border border-borderSubtle bg-canvas px-3 text-xs text-textPrimary placeholder:text-textMuted focus:border-accentPrimary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void handleAddBlacklistTerm()}
                  aria-label="Agregar ingrediente a lista negra"
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-accentPrimary text-canvas hover:brightness-110"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {blacklist.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => void handleRemoveBlacklistTerm(term)}
                    aria-label={`Quitar ${term}`}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-alert/35 bg-elevated px-2.5 py-1 text-[11px] text-textPrimary hover:border-alert"
                  >
                    <span>{term}</span>
                    <X className="h-3 w-3 text-alert" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </section>
          )}

          {errorMsg && (
            <p role="alert" className="mt-3 text-xs font-medium text-alert">
              {errorMsg}
            </p>
          )}
          {statusMsg && (
            <p role="status" className="mt-3 text-xs font-medium text-accentAction">
              {statusMsg}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
