---
name: session-handoff
description: >-
  Close a work session or development phase cleanly by updating STATE.md (status, ADRs,
  QA-01..QA-08 evidence, blockers, next exact step) and emitting a ready-to-paste resume
  prompt. Do NOT use mid-task before verifications and static checks have completed.
---

# Session & Phase Handoff Checklist

Execute before concluding a session or pausing between phases so the next Antigravity session or subagent can resume with zero lost context.

## Steps

1. **Verify Repository State:**
   - Run `git status` and ensure no `.env*`, secrets, personal PII, or temporary artifacts are staged or untracked outside `.gitignore`.
   - If source code (`src/`) exists, verify latest results of `npx tsc --noEmit`, `npm test`, `npm run qa:static`, and `npm run build`.
2. **Update `STATE.md`:**
   - Update **Estado Actual** and the **Tabla de Fases** (`Fase 0`..`Fase 4`).
   - Append any new **ADRs** made during the session (with rationale and affected files).
   - Update the **Matriz de Cumplimiento QA-01 a QA-08** (`PENDIENTE` / `PASS` / `FAIL`) with exact command/audit evidence—never mark `PASS` without running the check after the final edit.
   - List open blockers, environment caveats (e.g., Windows PowerShell `npm.cmd`), and the **Próximo Paso Exacto**.
   - Refresh the **Bloque de Reanudación** at the bottom of `STATE.md`.
3. **Report Concisely to the User:**
   - Summarize completed files/deliverables with `file:///` links, verification results, and the exact next action or approval gate.
