---
trigger: model_decision
description: Apply before creating, editing, seeding, testing, or committing any file in this public GitHub Pages repository to prevent leaking PII, personal measurements, mock history, or secrets.
---

# Public Repository Privacy & Clean Seed Rules

This project is hosted in a **public GitHub Pages repository**. Every file, seed, test fixture, doc, and commit must remain strictly free of PII and secrets.

## 1. Zero PII Policy

- **NEVER** commit real names, email addresses, usernames, medical records, or personally identifiable anthropometric measurements into `docs/`, `README.md`, `src/`, `tests/`, `scripts/`, or `STATE.md`.
- Keep clinical thresholds and formulas strictly generic and educational.

## 2. Anonymous Onboarding & Clean Initial Database

- **No Mock History:** Fresh installs must start with an empty `MealEntry`, `DailyLog`, and `BodyMetric` history (except today's initialized `DailyLog` state once the user completes onboarding).
- **Editable Factory Presets:** `TRAINING` (`1960 kcal / 165P / 200C / 55F`) and `REST` (`1740 kcal / 165P / 135C / 60F`) targets and default schedule (`09:30` wake, `13:00` workout `69 min`, `00:00` sleep) are anonymous factory defaults that the user can edit during onboarding or in Settings.
- **Local User Input:** `name`, `weightKg`, `heightCm`, `waistCm`, `visceralFatLevel`, and `bodyFatPercent` are entered locally by the user on their own device.

## 3. Zero Secrets & Clean Git Hygiene

- Never hardcode API keys, tokens, passwords, or personal Supabase URLs in code, tests, or `.env` files tracked by git.
- Keep `.gitignore` excluding `.env*`, `dist/`, `node_modules/`, `coverage/`, and local logs.
- Run `npm run qa:static` and check `git diff` before committing to ensure zero secrets or accidental personal data are staged.
