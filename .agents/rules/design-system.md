---
trigger: model_decision
description: Apply when creating or modifying UI components, CSS, Tailwind config, SVGs, charts, or layout views in GLICO OS to enforce the 60-30-10 OLED dark design system, typography, motion physics, and 375px mobile ergonomics.
---

# Design System Rules (Doc 03 Precedence)

Doc 03 supersedes Doc 01's "Dark Tactical" phrasing. Every UI surface, SVG, chart, and Tailwind utility must obey the **60-30-10 OLED Dark Mode** standard.

## 1. Color Architecture (60-30-10) & Absolute Prohibitions

- **FORBIDDEN:** Pure black (`#000000`, `#000`, `rgb(0,0,0)`) and pure white (`#FFFFFF`, `#fff`, `rgb(255,255,255)`) anywhere in CSS, HTML, SVG, or inline styles. Also avoid pure `#FF0000`.
- **60% Dominant:**
  - `--bg-canvas: #0B0F17` (root canvas & primary nav background)
  - `--bg-surface: #121826` (cards, summary containers, chart panels, list containers)
- **30% Secondary:**
  - `--bg-elevated: #1B2436` (modals, bottom sheets, dropdowns, `:hover` states)
  - `--border-subtle: rgba(148, 163, 184, 0.14)` (1px depth borders & dividers)
  - `--text-primary: #F1F5F9` (headings, primary metrics, food names, main body)
  - `--text-muted: #94A3B8` (units `g`, `kcal`, `mg/dL`, timestamps, helper labels)
- **10% Accent:**
  - `--accent-primary: #F59E0B` (**Ámbar Glucógeno**: active glycemic load, AI scan triggers, active nav state)
  - `--accent-action: #10B981` (**Esmeralda Confirmar**: primary save/confirm CTAs, met targets, safe status)
- **Desaturated Semantic Palette:**
  - Protein (`--semantic-protein`): `#38BDF8`
  - Carbs (`--semantic-carbs`): `#F59E0B`
  - Fats (`--semantic-fats`): `#C084FC`
  - Alert / Critical Additives (`--semantic-alert`): `#FB7185`
- **Glycogen Sponge SVG States (ADR-007):** Depleted/Initial (`<30%`) `#F59E0B`, Optimal/Primed (`30%-85%`) `#38BDF8`, Saturated/Repleted (`>85%`) `#10B981`.

## 2. Accessibility & Typography

- **WCAG 2.1:** Minimum `4.5:1` contrast for standard text/controls; minimum `7.0:1` (AAA) for critical glycemic numbers, carb doses, and food safety alerts.
- **Fonts:** `Plus Jakarta Sans` (headings), `Inter` (UI & body), `JetBrains Mono` (100% of numeric metrics, grams, kcal, percentages, times).
- **Tabular Numerals:** Declare `font-variant-numeric: tabular-nums;` on all numeric displays, tables, counters, and chart labels so digits never jitter horizontally.

## 3. Motion Physics & Mobile Tufte Ergonomics (375x812px)

- **Transitions:** Use `cubic-bezier(0.22, 1, 0.36, 1)` between `180ms` and `280ms`.
- **Reduced Motion:** Always include `@media (prefers-reduced-motion: reduce)` in base CSS to suppress spatial animations and reduce transitions to `0.01ms`.
- **375px Mobile Shell:** `overflow-x-hidden` on root containers, touch targets `>= 44x44px`, fixed bottom navigation bar, and clean 3-state UI coverage per view: **Empty State**, **Skeleton Loading State**, and **Recoverable Error Boundary**.
- **Tufte Charts:** High data-ink ratio (no heavy gridlines/3D shadows), direct labeling in `JetBrains Mono`, compact sparklines (`32px-48px`), target range band `rgba(16, 185, 129, 0.12)`.
