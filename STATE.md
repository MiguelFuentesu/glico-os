# STATE.md — Única Fuente de Verdad (GLICO OS v2.0)

**Última actualización:** 2026-12-17
**Repositorio:** `C:\dev\glico-os` (público en GitHub Pages; rama `main`)
**Estado Actual:** **Fase 2: Ojo Biónico (BYOK, Escáner OFF v2, Auditoría Anti-Basura, Visión IA y Voz) — COMPLETADA** (9 archivos / 32 tests PASS, `tsc --noEmit` PASS, `qa:static` PASS, `build` PWA PASS, auditado en navegador; lista para Fase 3).

---

## 1. Roadmap y Estado de Fases

| Fase | Alcance Principal | Estado | Evidencia / Notas |
| :--- | :--- | :--- | :--- |
| **Fase 0** | Ingesta y sanitización de docs (`01`–`03`), Context & Harness (`AGENTS.md`, `.agents/`, `STATE.md`, `scripts/qa-check.mjs`), reconciliación normativa y Plan Fase 1 | **COMPLETADA** | Ver árbol en `C:\dev\glico-os`; MCPs `serena` (`2.1.0`) y `context7` (`4.9.14`) validados vía stdio JSON-RPC |
| **Fase 1** | Scaffolding Vite/React/TS/Tailwind/PWA, CI/CD GitHub Pages, CSP + Tokens 60-30-10, Dexie `v1` + Seed 22 alimentos, Onboarding No-SaMD, Layout 375px, Módulo 1 (Cockpit + Esponja SVG) y Módulo 2 (Crononutrición pura) + Vitest | **COMPLETADA** | `tsc --noEmit` PASS; 16/16 tests iniciales PASS; `qa:static` PASS; build PWA PASS |
| **Fase 2** | Configuración BYOK (`localStorage`), Escáner `html5-qrcode` + Open Food Facts v2 (Zod + ODbL), Auditor Anti-Basura, Modal Opt-In + Gemini 2.5 Flash Vision, Modo Cocina por Voz (`es-CL`/`es-ES`) | **COMPLETADA** | `tsc --noEmit` PASS; `npm test` 9 archivos / 32 tests PASS; `npm run qa:static` PASS (0 violaciones); `npm run build` PASS; auditoría navegador OK (`Voz` `$0` + `Ajustes BYOK` + `Escáner` + `Foto IA`) |
| **Fase 3** | Despensa Viva (descuento transaccional Dexie, alerta `<20%`), Lista de Compras Predictiva por pasillos, Chef Algorítmico "Tetris de Macros" (Gemini Flash + Fallback Heurístico Offline) | **PENDIENTE** | Lista para iniciar |
| **Fase 4** | Telemetría `Recharts` (Tufte 375px, carbos peri-entreno vs. fatiga, media móvil 14 días), exportación `.ics`, Web Notifications, Telegram webhook opcional, Backup/Restore JSON (Zod, sin BYOK), Supabase opcional, Auditoría Final 375px | **PENDIENTE** | Depende de Fase 3 |

---

## 2. Registro de Decisiones Arquitectónicas (ADRs)

Precedencia normativa estricta aplicada en todo el repositorio: **`03_DESIGN_SECURITY_COMPLIANCE.md` > `02_CLINICAL_SPEC.md` > `01_PRD.md`**.

- **ADR-001 — Sistema Visual 60-30-10 OLED (Doc 03 > Doc 01):**
  Se descarta la referencia genérica "Dark Tactical" del Doc 01 en favor de los tokens estrictos del Doc 03: 60% (`--bg-canvas: #0B0F17`, `--bg-surface: #121826`), 30% (`--bg-elevated: #1B2436`, `--border-subtle: rgba(148, 163, 184, 0.14)`, `--text-primary: #F1F5F9`, `--text-muted: #94A3B8`), 10% (`--accent-primary: #F59E0B`, `--accent-action: #10B981`), semánticos desaturados (`#38BDF8`, `#F59E0B`, `#C084FC`, `#FB7185`), cero `#000000`/`#FFFFFF`, WCAG AA `>=4.5:1` / AAA `>=7.0:1`, `Plus Jakarta Sans`/`Inter`/`JetBrains Mono` con `tabular-nums`, `cubic-bezier(0.22, 1, 0.36, 1)` (180–280 ms) + `prefers-reduced-motion` y gráficos Tufte a `375px` (sparklines `32–48px`, banda `rgba(16, 185, 129, 0.12)`).

- **ADR-002 — Ventanas Peri-Entreno y Ciclado Clínico (Doc 02 > Doc 01):**
  Se reemplaza la sugerencia del Doc 01 de proteína magra relevante pre-entreno y carbos intra-entreno por la regla clínica estricta del Doc 02:
  - *Pre-entreno (`T - 60 a 75 min`, default `11:45`):* `40–50 g` carbos alto IG y vaciado rápido, `< 2 g` grasa/fibra, `0–10 g` proteína opcional/mínima + `1.000 mg Na` (`~2,5 g` sal en `400–500 ml` agua).
  - *Intra-entreno (`T` a `T + 69 min`):* `0 g` carbos, `700–1.000 ml` agua + electrolitos sin azúcar.
  - *Post-entreno crítico (`T + duración + 15 a 45 min`, default `14:24`):* `70–80 g` carbos complejos + `50 g` proteína magra + `10–15 g` grasa saludable.
  - *Días de Descanso (`REST`):* Eliminar pre-entreno (`~65 g` menos carbos, `-260 kcal`), subir NEAT a `10.000–12.000` pasos (default `11.000`) con caminatas postprandiales de `15–20 min`.

- **ADR-003 — Corrección del Modelo `FoodItem` (Doc 01 corregido):**
  Se corrige el artefacto `|---|` del snippet TypeScript en el Doc 01 incorporando `flaggedIngredients?: string[];` y `unitWeightGrams?: number;` junto a `auditStatus: 'CLEAN' | 'WARNING' | 'TOXIC';` en `src/types/core.ts` y `docs/01_PRD.md`.

- **ADR-004 — Lista Negra de Ingredientes por Defecto (Doc 01 + Doc 03):**
  Lista negra editable de 14 términos iniciales: `jarabe de maíz de alta fructosa`, `aceite hidrogenado`, `aceite parcialmente hidrogenado`, `aceite de palma`, `maltodextrina`, `glutamato monosódico`, `benzoato de sodio`, `nitrito de sodio`, `tartrazina`, `rojo allura`, `carragenina`, `gelatina`, `aspartamo`, `sucralosa`.

- **ADR-005 — Privacidad de Repositorio Público y Presets Anónimos:**
  Cero PII, cero datos mock en el historial inicial y cero mediciones personales identificables en `docs/`, `README.md`, `src/` o seeds. Los valores del Doc 02 fueron generalizados como criterios clínicos de referencia (cintura `>94 cm` / `>102 cm`, grasa visceral Omron `1–9` / `10–14` / `>=15`, `FFM = peso * (1 - %grasa/100)`, meta cintura `0,5–1,0 cm / 14 días`, retención osmótica `2,7–3,0 g` agua / `1 g` glucógeno, biomarcadores opcionales HOMA-IR `<2,0`, HbA1c `<5,4%`, TG/HDL `<2,0`, GOT/GPT). Presets de fábrica editables en onboarding: `TRAINING` (`1.960 kcal`, `165 g P`, `200 g C`, `55 g G`, `8.500` pasos, `20 min` Z2), `REST` (`1.740 kcal`, `165 g P`, `135 g C`, `60 g G`, `11.000` pasos, `0 min` Z2), horario base `09:30` / `13:00` (`69 min`) / `00:00`.

- **ADR-006 — Separación de Claves BYOK (Doc 03 > Doc 01):**
  Aunque la interfaz `UserProfile` en Doc 01 listaba `integrations`, el Doc 03 exige almacenamiento exclusivo en `localStorage` y exclusión por defecto de exportaciones `.json`. Por tanto, `UserProfile` en Dexie omite secretos BYOK (`geminiApiKey`, `supabaseAnonKey`, `telegramBotToken`, etc.); todas las credenciales BYOK se gestionan únicamente mediante un store dedicado en `localStorage`.

- **ADR-007 — Paleta de la Esponja de Glucógeno SVG (Doc 03 > Doc 01):**
  Se alinea el color del estado "Óptimo / Cebado" a `--semantic-protein` (`#38BDF8`), "Depletado / Carga inicial" a `--accent-primary` (`#F59E0B`) y "Saturado / Supercompensación" a `--accent-action` (`#10B981`), evitando azules cobalto fuera de paleta.

- **ADR-008 — Media Móvil de Peso a 14 Días (Doc 02 > Doc 01):**
  En la jerarquía de métricas (Módulo 6), la tendencia principal de peso usa media móvil a **14 días** (con opción secundaria a 7 días), siguiendo el criterio clínico del Doc 02 sobre fluctuaciones hídricas por glucógeno.

- **ADR-009 — CSP en Hosting Estático GitHub Pages:**
  `index.html` incluirá la etiqueta `<meta http-equiv="Content-Security-Policy">` exacta del Doc 03. Se documenta que los navegadores ignoran `frame-ancestors` dentro de `<meta>` en sitios estáticos sin cabeceras HTTP personalizadas, manteniendo la directiva por trazabilidad normativa y evitando `<iframe>` propios.

---

## 3. Matriz de Cumplimiento QA-01 a QA-08

| Gate | Categoría | Estado | Evidencia / Método de Verificación |
| :--- | :--- | :--- | :--- |
| **QA-01** | Integridad de Tipos (`tsc --noEmit`) | `PASS` | `npx tsc --noEmit` salió con código `0` (strict: true, sin `any`/`@ts-ignore`) |
| **QA-02** | Sistema Visual 60-30-10 (sin `#000000`/`#FFFFFF`) | `PASS` | `npm run qa:static` (0 violaciones en `index.html`/`src/`); captura visual confirmada (`#0B0F17`, `#121826`, `#1B2436`, `#F59E0B`, `#38BDF8`, `#C084FC`, `#10B981`). Nota: en el CSS compilado solo aparece `--tw-ring-offset-color: #fff` propio de Tailwind preflight; `getComputedStyle` en navegador no ejecutable en sandbox |
| **QA-03** | Accesibilidad WCAG (AA/AAA + `prefers-reduced-motion`) | `PASS` | `@media (prefers-reduced-motion: reduce)` en `src/index.css`; `#F1F5F9` sobre `#0B0F17`/`#121826` y `text-canvas` (`#0B0F17`) sobre CTAs `#F59E0B`/`#10B981` |
| **QA-04** | Tipografía Tabular (`JetBrains Mono` + `tabular-nums`) | `PASS` | `npm run qa:static` verificó `tabular-nums` en `src/index.css`; 26 elementos `.tabular-nums` detectados en Cockpit DOM |
| **QA-05** | Seguridad AppSec (Zod `safeParse` + Error Boundaries + sin XSS) | `PASS` | `schemas.test.ts` (5), `openFoodFacts.test.ts` (3), `geminiVision.test.ts` (3) con payloads corruptos/XSS/alucinados; `x-goog-api-key` en header (no en URL); `ErrorBoundary` por vista y sub-módulo; `qa:static` 0 sinks XSS |
| **QA-06** | Privacidad & BYOK (cero claves en consola/exportación/repo) | `PASS` | `credentials.test.ts` (2) + `ByokSettingsModal` (`type="password"`); modal `AiConsentModal` opt-in; 0 PII / 0 secretos en repo (`Select-String` 0 matches); Dexie `UserProfile` sin secretos |
| **QA-07** | Resiliencia de UI (Empty + Skeleton + Error Boundary) | `PASS` | `ViewStateWrapper` + `ErrorBoundary` en las 4 vistas y en Escáner, Foto IA y Voz (estados vacío, carga, red offline y reintento manual) |
| **QA-08** | Ergonomía Móvil (`375x812px`, `overflow-x`, tap `>=44px`, Tufte) | `PASS (con nota de entorno)` | 5 botones `BottomNav` (`52x48` a `91x52.5 px`) y 4 tabs `Registro` (`96x44 px`) cumplen `>=44x44px`; `mainMaxChildWidth: 416`, `overflowChildrenOutsideMain: []`. Limitación de `webview_browser`: panel exterior a `1108px` con `main` en `448px` (`max-w-md`) y sin `page.evaluate()` |

---

## 4. Bloqueos Abiertos y Notas de Entorno

- **Bloqueos abiertos:** Ninguno técnico. Fase 2 completada y lista para iniciar **Fase 3** tras aprobación del usuario.
- **Nota de entorno local (Windows PowerShell):** `ExecutionPolicy` para `CurrentUser` configurada en `RemoteSigned` (`npm` y `npx` funcionan directamente; Node local `v26.2.0`; CI en GitHub Actions usará Ubuntu + Node 20). En `src/test/setup.ts` se incluye polyfill seguro de `localStorage` cuando Node 26 no recibe `--localstorage-file`.
- **MCPs & Herramientas Locales (\$0):** `uv` (`0.13.17`), `serena-agent` (`2.1.0` inicializado con backend `LSP`, contexto `antigravity` y `--project-from-cwd`), y `context7` (`cmd.exe /c npx -y @upstash/context7-mcp@latest`, `4.9.14`) validados vía handshake stdio JSON-RPC en `~/.gemini/config/mcp_config.json` (respaldo en `mcp_config.json.bak`).

---

## 5. Próximo Paso Exacto

Iniciar **Fase 3: Despensa Viva, Lista de Compras Predictiva y Chef Algorítmico "Tetris de Macros"**:
1. Transacción Dexie.js para descuento automático en `PantryItem` al registrar `MealEntry` con `deductedFromPantry: true` (y UI de gestión de inventario en gramos).
2. Alerta de stock crítico (`<= 20%`) y promoción automática a **Lista de Compras Predictiva** agrupada por `AisleCategory` con reposición semanal.
3. **Chef Algorítmico "Tetris de Macros"**: cálculo de brecha restante (`remainingProtein`, `remainingCarbs`, `remainingFats`) + contexto peri-entreno, generador **heurístico determinista offline (\$0)** + opción **Gemini 2.5 Flash (BYOK con opt-in)**.

---

## 6. Bloque de Reanudación de Sesión

```text
Lee @STATE.md, @AGENTS.md, @docs/01_PRD.md y @docs/03_DESIGN_SECURITY_COMPLIANCE.md en C:\dev\glico-os.
Las Fases 1 y 2 están completadas y validadas (32/32 tests, tsc, qa:static, build PWA).
Planifica e implementa la Fase 3 (Despensa Viva transaccional, Lista de Compras Predictiva por pasillos y Chef Algorítmico Tetris de Macros con Fallback Heurístico Offline + Gemini Flash BYOK), verificando QA-01..QA-08 al cierre.
```
