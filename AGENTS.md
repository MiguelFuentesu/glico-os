# GLICO OS v2.0 — Engineering & Context Contract

GLICO OS v2.0 is a **Local-First / Offline-First** personal metabolic telemetry, peri-workout chrononutrition, food audit, BYOK vision/recipe, and predictive pantry Progressive Web App (PWA) deployed statically to a public **GitHub Pages** repository.

## Normative Hierarchy (Strict Precedence)

When requirements across source specifications conflict, apply this strict precedence order:
1. `@docs/03_DESIGN_SECURITY_COMPLIANCE.md` (Highest authority: visual 60-30-10 OLED tokens, typography, Tufte mobile rules, AppSec, Zod, CSP, BYOK, Ley 21.719 / GDPR, No-SaMD, QA Gates).
2. `@docs/02_CLINICAL_SPEC.md` (Peri-workout nutrition timing/dosing, sodium/SGLT1, training vs. rest cycling, FFM/TMB, clinical thresholds, metric hierarchy).
3. `@docs/01_PRD.md` (Architecture, data models, 22-food seed, 6-module functional spec, delivery phases).

Active reconciliations and architectural decisions are tracked in `@STATE.md`.

## Target Tech Stack

- **Core:** React `18.3+`, TypeScript `5.x` (`strict: true`), Vite `5.x` (`base: './'` for GitHub Pages compatibility).
- **UI & Visualization:** Tailwind CSS `v3.4+` (Mobile-First `375x812px`), `lucide-react`, `recharts`.
- **PWA:** `vite-plugin-pwa` (Workbox `generateSW`, `standalone`, `portrait`).
- **Local Persistence & Validation:** `dexie` + `dexie-react-hooks` (IndexedDB with explicit `schemaVersion`), `zod` (mandatory runtime validation at all external/import boundaries).
- **Testing & QA:** `vitest` (+ `fake-indexeddb`, `@testing-library/react`, `jsdom`), static QA harness (`scripts/qa-check.mjs`).
- **Phase 2–4 Integrations (Optional / BYOK):** `html5-qrcode`, Open Food Facts API v2 (ODbL), `@google/genai` (`gemini-2.5-flash` via client `GEMINI_API_KEY` in `localStorage`), Web Speech API (`es-CL` / `es-ES`), `@supabase/supabase-js` (optional BYO-Cloud), Telegram Bot API webhook (optional), `.ics` export + Web Notification API.

## Canonical Commands

Run inside `C:\dev\glico-os`:
- Typecheck: `npx tsc --noEmit`
- Unit tests: `npm test`
- Static QA gate: `npm run qa:static`
- Production build: `npm run build`

*Environment note:* Local Windows PowerShell uses `RemoteSigned` (`CurrentUser`) so `npm`/`npx` run directly (`npm.cmd`/`npx.cmd` remain valid fallbacks); CI runs Linux Node 20. Optional global MCP helpers configured: `serena` (LSP symbol navigation) and `context7` (version-exact docs).

## Repository Map

- `docs/` — Consolidated, privacy-sanitized normative specifications (`01_PRD.md`, `02_CLINICAL_SPEC.md`, `03_DESIGN_SECURITY_COMPLIANCE.md`).
- `.agents/rules/` — Flat, model-triggered governance rules (`design-system.md`, `security-compliance.md`, `clinical-engine.md`, `public-repo-privacy.md`).
- `.agents/skills/` — Reusable Antigravity procedures (`phase-qa-audit`, `dexie-migration`, `session-handoff`).
- `scripts/` — Static QA & verification scripts (`qa-check.mjs`).
- `.github/workflows/` — GitHub Pages CI/CD pipeline (`deploy.yml`, Phase 1).
- `src/` — Application source code (created from Phase 1 onward):
  - `src/types/` — Core TypeScript interfaces (`core.ts`) and Zod boundary schemas.
  - `src/domain/` — Pure, framework-agnostic clinical & chrononutrition logic (e.g. `crononutrition.ts`, `macros.ts`).
  - `src/db/` — Dexie.js database instance, schema versions, migrations, and seeding.
  - `src/data/` — Curated anonymous factory presets and the 22-item `CLEAN` food seed.
  - `src/components/` & `src/views/` — 60-30-10 OLED Mobile-First UI, Error Boundaries, Skeletons, Empty States.
- `STATE.md` — Single Source of Truth for phase status, ADRs, QA-01..QA-08 matrix, blockers, and session handoff.

## Continuity Protocol

1. **Session Start:** Always read `@STATE.md` first to inspect current phase, open blockers, ADRs, and QA gate status before proposing or writing changes.
2. **During Execution:** Respect the normative hierarchy (`Doc 03 > Doc 02 > Doc 01`) and run `npx tsc --noEmit`, `npm test`, `npm run qa:static`, and `npm run build` at phase/task milestones.
3. **Session / Phase Close:** Update `@STATE.md` (phase status, ADRs, QA-01..QA-08 evidence, blockers, next exact step, and resume prompt) using the `session-handoff` skill.
