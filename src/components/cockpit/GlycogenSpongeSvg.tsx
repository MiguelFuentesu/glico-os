import type { GlycogenSpongeStatus } from '../../domain/macros';

interface GlycogenSpongeSvgProps {
  status: GlycogenSpongeStatus;
  consumedCarbs: number;
  targetCarbs: number;
}

export function GlycogenSpongeSvg({
  status,
  consumedCarbs,
  targetCarbs,
}: GlycogenSpongeSvgProps) {
  // SVG height is 140px; fill translates vertically from 130 (0%) up to 10 (100%)
  const translateY = 122 - (status.clampedPercent / 100) * 112;

  return (
    <section
      aria-label="Estado de Esponja de Glucógeno"
      className="rounded-2xl border border-borderSubtle bg-surface p-4"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-textMuted">
            Esponja de Glucógeno
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="tabular-nums font-mono text-3xl font-bold text-textPrimary">
              {status.percent.toFixed(0)}%
            </span>
            <span className="tabular-nums font-mono text-xs text-textMuted">
              {consumedCarbs.toFixed(0)} / {targetCarbs} g C
            </span>
          </div>
          <p
            className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-borderSubtle bg-elevated px-2.5 py-0.5 text-xs font-semibold"
            style={{ color: status.colorHex }}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: status.colorHex }}
              aria-hidden="true"
            />
            {status.label}
          </p>
          <p className="mt-2 text-xs text-textMuted">
            Peri-entreno:{' '}
            <span className="tabular-nums font-mono font-semibold text-textPrimary">
              {status.periWorkoutCarbsGrams.toFixed(1)} g
            </span>
          </p>
        </div>

        <div className="shrink-0">
          <svg
            viewBox="0 0 120 140"
            className="h-32 w-28"
            role="img"
            aria-label={`Nivel de glucógeno ${status.percent.toFixed(0)}% (${status.label})`}
          >
            <defs>
              <clipPath id="glycogen-cell-clip">
                <rect x="14" y="10" width="92" height="120" rx="28" />
              </clipPath>
            </defs>

            <rect
              x="14"
              y="10"
              width="92"
              height="120"
              rx="28"
              fill="#1B2436"
              stroke="rgba(148, 163, 184, 0.24)"
              strokeWidth="2"
            />

            <g clipPath="url(#glycogen-cell-clip)">
              <g
                className="sponge-wave"
                style={{ transform: `translateY(${translateY}px)` }}
              >
                <path
                  className="animate-glico-wave"
                  d="M0 10 Q 30 0 60 10 T 120 10 T 180 10 T 240 10 L 240 150 L 0 150 Z"
                  fill={status.colorHex}
                  fillOpacity="0.28"
                />
                <path
                  className="animate-glico-wave"
                  d="M0 14 Q 30 22 60 14 T 120 14 T 180 14 T 240 14 L 240 150 L 0 150 Z"
                  fill={status.colorHex}
                  fillOpacity="0.72"
                />
              </g>

              {/* Biomimetic myofibril striations */}
              <line x1="24" y1="36" x2="96" y2="36" stroke="#0B0F17" strokeOpacity="0.22" strokeWidth="1" />
              <line x1="24" y1="68" x2="96" y2="68" stroke="#0B0F17" strokeOpacity="0.22" strokeWidth="1" />
              <line x1="24" y1="100" x2="96" y2="100" stroke="#0B0F17" strokeOpacity="0.22" strokeWidth="1" />
            </g>

            <rect
              x="14"
              y="10"
              width="92"
              height="120"
              rx="28"
              fill="none"
              stroke={status.colorHex}
              strokeOpacity="0.55"
              strokeWidth="2"
            />
          </svg>
        </div>
      </div>
    </section>
  );
}
