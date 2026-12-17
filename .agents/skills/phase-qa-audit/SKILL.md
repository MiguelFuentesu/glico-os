---
name: phase-qa-audit
description: >-
  Run deterministic QA-01 through QA-08 verification gates for GLICO OS (typecheck, Vitest,
  static QA check, production build, CSP/Zod/60-30-10/375px mobile audit, and read-only
  review separation). Use at phase closure or before release. Do NOT use for writing new
  feature code or implementing application modules.
---

# Phase QA Audit Runbook (QA-01 to QA-08)

Execute all checks inside `C:\dev\glico-os` before marking any phase complete in `STATE.md`.

## 1. Automated Gate Commands

Run in order (on Windows PowerShell, use `npm.cmd` / `npx.cmd` if `.ps1` scripts are blocked):
1. **QA-01 (Type Integrity):** `npx tsc --noEmit` — zero TypeScript errors, zero unjustified `any` or `@ts-ignore`.
2. **QA-05 / Domain Logic (Unit Tests):** `npm test` — all Vitest specs pass (chrononutrition windows, macro math, Zod boundary failure cases, 22-food seed).
3. **QA-02 / QA-04 / QA-05 / QA-06 (Static Harness):** `npm run qa:static` — runs `node scripts/qa-check.mjs` verifying CSP in `index.html`, `tabular-nums` in CSS, zero `#000000`/`#FFFFFF`, zero XSS sinks (`dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function`), zero hardcoded API keys, and zero secret console logs.
4. **Build & PWA Bundle:** `npm run build` — clean Vite + `vite-plugin-pwa` build to `dist/`.

## 2. Structural & Compliance Verification

- **QA-03 (WCAG & Reduced Motion):** Confirm `@media (prefers-reduced-motion: reduce)` exists in base CSS, critical metrics use `#F1F5F9` (`>= 7.0:1` on `#0B0F17`/`#121826`), and standard labels maintain `>= 4.5:1`.
- **QA-05 (Zod Boundaries):** Verify every external API client and JSON importer uses `safeParse`, never raw `JSON.parse` without validation, and components are wrapped in recoverable Error Boundaries.
- **QA-06 (BYOK & Export Privacy):** Verify BYOK inputs use `type="password"`, keys reside only in `localStorage`, and JSON backup export omits all API keys/tokens.
- **QA-07 (3 UI States):** Verify every route/view renders Empty State, Skeleton Loading State, and Error Boundary recovery UI.
- **QA-08 (Mobile 375x812px):** Launch `npm run preview` and inspect at strict `375x812px` viewport (via Playwright or browser subagent):
  - `document.documentElement.scrollWidth <= 375` (zero horizontal overflow).
  - Interactive buttons/nav items have hit targets `>= 44x44px`.
  - No pure `#000000`/`#FFFFFF` computed colors in the DOM.

## 3. Independent Review Separation

When a read-only `research` subagent is available, invoke it after automated checks pass to perform a read-only audit of `src/` against `QA-01`..`QA-08` and `docs/03_DESIGN_SECURITY_COMPLIANCE.md` without modifying files. Record exact command outputs and pass/fail evidence in `STATE.md`.
