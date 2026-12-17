---
trigger: model_decision
description: Apply when implementing chrononutrition windows, macro/calorie calculations, glycogen state logic, ingredient blacklists, pantry/macro algorithms, or anthropometric telemetry in GLICO OS.
---

# Clinical & Chrononutrition Engine Rules (Doc 02 Precedence)

Doc 02 clinical physiology supersedes Doc 01 wherever peri-workout nutrient timing or progress metric priority differs. Keep pure domain logic framework-agnostic in `src/domain/`.

## 1. Peri-Workout Nutrition Windows (Training Days)

Compute dynamically from `actualWorkoutTime` (default `13:00`) and `workoutDurationMin` (default `69` min):
- **Pre-Workout (`T - 60 to 75 min`, default `11:45`):**
  - `40–50 g` high-GI fast-emptying carbs, `< 2 g` fat and dietary fiber, `0–10 g` optional/minimal protein.
  - `1.000 mg` sodium (`~2,5 g` salt) in `400–500 ml` water (SGLT1 co-transport & plasma volume).
- **Intra-Workout (`T` to `T + workoutDurationMin`, default `13:00–14:09`):**
  - `0 g` carbs, `0 g` protein, `0 g` fat; `700–1.000 ml` water + sugar-free electrolytes.
- **Post-Workout Critical (`T + workoutDurationMin + 15 to 45 min`, default `14:24`):**
  - `70–80 g` complex carbs + `50 g` lean high-BV protein + `10–15 g` healthy fat (non-insulin-dependent GLUT-4 uptake, cortisol suppression, mTORC1).

## 2. Training vs. Rest Day Cycling & Factory Presets

- **TRAINING defaults:** `1.960 kcal`, `165 g` protein, `200 g` carbs, `55 g` fat, `8.500` steps, `20 min` Zone 2 cardio.
- **REST defaults:** `1.740 kcal`, `165 g` protein, `135 g` carbs (`-65 g` carbs / `-260 kcal` by dropping pre-workout & adjusting post-workout), `60 g` fat, `11.000` steps (target `10.000–12.000` NEAT via `15–20 min` postprandial walks), `0 min` Zone 2.
- **Schedule defaults:** Wake `09:30`, Workout `13:00` (`69 min`), Sleep `00:00`.

## 3. Anthropometrics, Reference Thresholds & Metric Hierarchy

- **FFM Formula:** `FFM = weightKg * (1 - bodyFatPercent / 100)`; TMB (Katch-McArdle) `= 370 + 21.6 * FFM`.
- **Clinical Reference Thresholds (User-entered locally, never hardcoded PII):**
  - Waist circumference: `>94 cm` increased risk, `>102 cm` substantially elevated.
  - Visceral fat (Omron scale): `1–9` normal, `10–14` high, `>=15` very high.
  - Osmotic glycogen hydration: `2.7–3.0 g` water per `1 g` glycogen (explain transient scale increases).
  - Optional lab biomarkers: HOMA-IR `< 2.0`, HbA1c `< 5.4%`, TG/HDL `< 2.0`, GOT/GPT tracking.
- **Progress Hierarchy:** (1) Waist reduction (`0.5–1.0 cm` / 14 days), (2) Visceral fat decrease toward `<9`, (3) Post-workout Energy Score (`1–5`, aiming for sustained `4–5`), (4) Total body weight **14-day moving average** (optional 7-day toggle).

## 4. Food Audit Blacklist & Schema

- **Corrected `FoodItem`:** Include `auditStatus: 'CLEAN' | 'WARNING' | 'TOXIC'`, `flaggedIngredients?: string[]`, and `unitWeightGrams?: number`.
- **Default Editable Blacklist (14 terms):** `jarabe de maíz de alta fructosa`, `aceite hidrogenado`, `aceite parcialmente hidrogenado`, `aceite de palma`, `maltodextrina`, `glutamato monosódico`, `benzoato de sodio`, `nitrito de sodio`, `tartrazina`, `rojo allura`, `carragenina`, `gelatina`, `aspartamo`, `sucralosa`.
