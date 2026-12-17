# STATE.md — Única Fuente de Verdad (GLICO OS v2.0)

**Última actualización:** 2026-12-17
**Repositorio:** `C:\dev\glico-os` (público: `https://github.com/MiguelFuentesu/glico-os`; rama `main`)
**Estado Actual:** **GLICO OS v2.3.0 (`com.glicoos.app` `versionCode 7` — 100% Sin API Keys) — COMPLETADA** (20 archivos / 79 tests PASS, `tsc --noEmit` PASS, `qa:static` PASS, `build` PWA PASS, `cap sync android` PASS).

---

## 1. Roadmap y Estado de Fases

| Fase | Alcance Principal | Estado | Evidencia / Notas |
| :--- | :--- | :--- | :--- |
| **Fase 0** | Ingesta y sanitización de docs (`01`–`03`), Context & Harness (`AGENTS.md`, `.agents/`, `STATE.md`, `scripts/qa-check.mjs`), reconciliación normativa y Plan Fase 1 | **COMPLETADA** | Ver árbol en `C:\dev\glico-os`; MCPs `serena` (`2.1.0`) y `context7` (`4.9.14`) validados vía stdio JSON-RPC |
| **Fase 1** | Scaffolding Vite/React/TS/Tailwind/PWA, CI/CD GitHub Pages, CSP + Tokens 60-30-10, Dexie `v1` + Seed 22 alimentos, Onboarding No-SaMD, Layout 375px, Módulo 1 (Cockpit + Esponja SVG) y Módulo 2 (Crononutrición pura) + Vitest | **COMPLETADA** | `tsc --noEmit` PASS; 16/16 tests iniciales PASS; `qa:static` PASS; build PWA PASS |
| **Fase 2** | Configuración BYOK (`localStorage`), Escáner `html5-qrcode` + Open Food Facts v2 (Zod + ODbL), Auditor Anti-Basura, Modal Opt-In + Gemini 2.5 Flash Vision, Modo Cocina por Voz (`es-CL`/`es-ES`) | **COMPLETADA** | `tsc --noEmit` PASS; 32/32 tests PASS; `qa:static` PASS; desplegado en GitHub Pages |
| **Fase 3** | Despensa Viva (descuento transaccional Dexie, alerta `<=20%`), Lista de Compras Predictiva por pasillos, Chef Algorítmico "Tetris de Macros" (Gemini Flash + Motor Heurístico Offline `$0`) + Dexie `v2` | **COMPLETADA** | `tsc --noEmit` PASS; 44/44 tests PASS; `qa:static` PASS; auditoría navegador OK |
| **Fase 4** | Telemetría `Recharts` (Tufte 375px, carbos peri-entreno vs. fatiga, media móvil 14 días), exportación `.ics`, Web Notifications, Telegram webhook opcional, Backup/Restore JSON (Zod, sin BYOK), Supabase opcional + **Capacitor Android `.apk` / `.aab`** | **COMPLETADA** | `tsc --noEmit` PASS; `npm test` 17 archivos / 52 tests PASS; `npm run qa:static` PASS (0 violaciones); `npm run build` & `npx cap sync android` PASS; auditoría navegador OK (`Telemetría` + `.ics` + `Recharts` SVG) |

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

- **ADR-010 — Migración Dexie `v1 → v2` (`pantry.foodName`):**
  La auditoría en navegador real de Fase 3 detectó `SchemaError: KeyPath foodName on object store pantry is not indexed` sobre bases `v1` preexistentes. Siguiendo `.agents/skills/dexie-migration/SKILL.md`, se mantuvo intacto `version(1)` y se añadió `version(2)` indexando `foodName` en `pantry` con `.upgrade()` idempotente, verificado mediante test `v1 → v2` en `src/db/pantryTransactions.test.ts` y recarga limpia en navegador.

- **ADR-011 — Empaquetado Formal Android con Capacitor (`com.glicoos.app`):**
  Para cumplir con instalación formal en Android y publicación futura en Google Play Store sin duplicar código base, se integró `@capacitor/android` (`com.glicoos.app`, `webDir: 'dist'`) con permisos nativos (`CAMERA`, `RECORD_AUDIO`, `POST_NOTIFICATIONS`) e íconos OLED en `android/app/src/main/res/mipmap-*`, compilando automáticamente `app-debug.apk` y `app-release.aab` en `.github/workflows/android-apk.yml`.

- **ADR-012 — Navegación Nativa Atrás Android (Botones y Gestos) vía `@capacitor/app`:**
  Para responder nativamente tanto a la barra de 3 botones como a los gestos de deslizamiento lateral de Android (`OnBackPressedDispatcher` en Capacitor 6), se integró `@capacitor/app@^6.0.1` sin modificar `enableOnBackInvokedCallback` ni añadir botones "Atrás" redundantes. En `src/domain/navigationBack.ts` y `src/hooks/useAndroidBackButton.ts`, el botón/gesto Atrás resuelve en orden estricto: bloqueo en onboarding No-SaMD (`minimizeApp`), overlays LIFO (`AiConsentModal`), `ByokSettingsModal`, `MealModal`, sub-tabs activos de `Registro`/`Despensa`/`Telemetría`, retorno al tab `Cockpit` y confirmación de doble toque/gesto (`2000 ms`) antes de minimizar la app. Se añadieron `env(safe-area-inset-top/bottom)` en `AppShell`/`BottomNav`, colores OLED en barras del sistema Android (`styles.xml`) y `versionCode 2` / `versionName "2.0.1"` en `android/app/build.gradle`.

- **ADR-013 — Scroll de Modales Móviles y Manejo de Teclado Virtual (`adjustResize` + `VisualViewport`):**
  Para resolver el recorte superior en pantallas móviles pequeñas y la oclusión por teclado virtual en Android: (1) se reemplazó el contenedor `flex items-end overflow-y-auto` por arquitectura `flex-col` + `max-h-full` con cabecera fija (`shrink-0`) y cuerpo scrolleable aislado (`.modal-scroll-body` con `overscroll-behavior: contain`) en `OnboardingModal`, `MealModal`, `ByokSettingsModal` y `AiConsentModal`; (2) se habilitó `android:windowSoftInputMode="adjustResize"` en `AndroidManifest.xml`, `interactive-widget=resizes-content` en `index.html` y `min-h-[100dvh]` en `AppShell`; (3) se incorporó `src/domain/keyboardScroll.ts` y `src/hooks/useMobileKeyboardFocus.ts` para medir `--keyboard-inset` vía `VisualViewport`, ocultar temporalmente `BottomNav` durante la escritura y recentrar el campo activo (`scrollIntoView`) tras la animación del teclado; y (4) se actualizó Android a `versionCode 3` / `versionName "2.0.2"`.

- **ADR-014 — Notificaciones Locales Nativas Android en Reemplazo de Telegram Bot (`@capacitor/local-notifications`):**
  Por feedback de uso real y principio de soberanía local sin dependencias de bots externos, se eliminó la integración de Telegram (`src/services/credentials.ts`, `ByokSettingsModal`, `RemindersPanel` y `api.telegram.org` en CSP de `index.html`) y se integró `@capacitor/local-notifications@^6.0.1` (`channelId: 'glico-peri-workout'`). El módulo `src/domain/notificationSchedule.ts` y `src/services/alerts.ts` programan alertas directamente en el teléfono para ventanas Pre/Intra/Post-Entreno y caminatas NEAT en Descanso, reprogramando automáticamente en `App.tsx` al cambiar la hora de entreno o tipo de día.

- **ADR-015 — Buscador de Alimentos Sin Fallback Erróneo y Creador con Escáner de Etiqueta Nutricional:**
  Se corrigió en `src/domain/foodSearch.ts` y `MealModal.tsx` el fallback hacia `foods[0]` (*Aceite de oliva*) cuando la búsqueda no arrojaba resultados, reemplazando el `<select>` por una lista táctil de coincidencias con prevención de `Enter` accidental en `<input type="search">` y card de vacío con accesos directos a **Escáner Barras/QR**, **Buscar Online** y **Crear Nuevo Alimento**.

- **ADR-016 — Arquitectura 100% Cero API Keys (ML Kit OCR Nativo On-Device + Búsqueda Open Food Facts + Ajustes de Perfil/Metas):**
  Para eliminar toda barrera técnica y costo de API Keys externas para usuarios finales, se removieron íntegramente `GEMINI_API_KEY`, `VisionPlatePanel`, `AiConsentModal`, `ByokSettingsModal`, `@supabase/supabase-js` y los dominios `generativelanguage.googleapis.com` / `*.supabase.co` del CSP en `index.html`. En su lugar: (1) se implementó el plugin nativo Android `NutritionOcrPlugin.java` usando Google ML Kit (`com.google.mlkit:text-recognition:16.0.1`) y el parser local `src/domain/nutritionLabelParser.ts` + `src/services/deviceOcr.ts` para leer tablas nutricionales e ingredientes por fotografía 100% offline y gratis (`CreateFoodModal`); (2) se agregó búsqueda gratuita por texto en Open Food Facts (`searchProductsByText` en `src/services/openFoodFacts.ts`) con auditoría anti-basura local y se amplió `DEFAULT_CLEAN_FOODS` de 22 a 40 alimentos cotidianos; (3) se reemplazó la pantalla de ajustes por `AppSettingsModal.tsx` (edición local de Perfil, Horarios, Metas `TRAINING`/`REST` y Lista Negra); y (4) se actualizó Android a `versionCode 5` / `versionName "2.2.0"`.

- **ADR-017 — Sistema de Medidas Caseras y Fracciones con Equivalencia en Gramos:**
  Se incorporó `unitLabel?: string` en `FoodItem` (`src/types/core.ts` / `schemas.ts` / `CreateFoodModal.tsx`) y el motor puro `src/domain/portions.ts` con presets por ítem e inferencia por palabra clave (`Unidad (huevo ~55g)`, `Unidad (manzana ~160g)`, `Unidad (palta ~140g)`, `Scoop`, `Rebanada`, `Lata`, `Pote`, `Cucharada`, `Taza`, `Gramos (g)`). En `MealModal.tsx` el usuario elige cualquier medida y fracciones en 1 toque (`¼`, `½`, `1`, `1½`, `2`) viendo el equivalente aproximado en gramos (`≈ X g`) y macros en vivo; `voiceParser.ts` suma soporte para `medio`/`media`/`cuarto` (*"media manzana y medio huevo"*), con `versionCode 6` / `versionName "2.2.1"`.

- **ADR-018 — OCR Geométrico por Filas, Dictado Nativo Android, Sensor de Pasos Hardware, Recuperación PLU y Chef Tetris Histórico con Presupuesto:**
  Se implementaron 4 capacidades nativas y de producto en `v2.3.0` (`versionCode 7`): (1) `NutritionOcrPlugin.java` reconstruye filas horizontales agrupando líneas ML Kit por centro vertical (`boundingBox`) antes de enviarlas a `nutritionLabelParser.ts` (corrigiendo la detección de porción `(g) 16` e ignorando notas tipo `"con 100 ml de agua"` para normalizar tablas sin columna de 100 g); (2) `NativeSpeechPlugin.java` + `deviceSpeech.ts` habilitan dictado por voz nativo vía `RecognizerIntent` en Android; (3) `DeviceStepsPlugin.java` + `deviceSteps.ts` leen el podómetro hardware (`Sensor.TYPE_STEP_COUNTER`, permiso `ACTIVITY_RECOGNITION`) con línea base diaria en `SharedPreferences` y botón de sincronización en `TelemetryBars`; (4) `barcodeSchema` (`4–14` dígitos) + `BarcodeScannerPanel` consultan primero el catálogo local y ofrecen botón directo a `CreateFoodModal` con el código escaneado si falta en Open Food Facts; y (5) `src/domain/smartChef.ts` + `MacroChefPanel.tsx` analizan lo ingerido hoy, ventanas faltantes e historial de 30 días para proponer recetas con **Despensa**, platos a **Comprar y Cocinar** (delta exacto vs. despensa) y **Comida Rápida / Pedir** en dos niveles (`Económico · Acuenta` vs. `Exclusivo · Jumbo`).

---

## 3. Matriz de Cumplimiento QA-01 a QA-08

| Gate | Categoría | Estado | Evidencia / Método de Verificación |
| :--- | :--- | :--- | :--- |
| **QA-01** | Integridad de Tipos (`tsc --noEmit`) | `PASS` | `npx tsc --noEmit` salió con código `0` (strict: true, sin `any`/`@ts-ignore`) |
| **QA-02** | Sistema Visual 60-30-10 (sin `#000000`/`#FFFFFF`) | `PASS` | `npm run qa:static` (0 violaciones en `index.html`/`src/`); `ic_launcher_background.xml` corregido a `#0B0F17`; colores Tufte/Recharts alineados (`#F59E0B`, `#10B981`, `#38BDF8`, `#94A3B8`, `rgba(16, 185, 129, 0.12)`) |
| **QA-03** | Accesibilidad WCAG (AA/AAA + `prefers-reduced-motion`) | `PASS` | `@media (prefers-reduced-motion: reduce)` en `src/index.css`; `#F1F5F9` sobre `#0B0F17`/`#121826` y `text-canvas` (`#0B0F17`) sobre CTAs `#F59E0B`/`#10B981` |
| **QA-04** | Tipografía Tabular (`JetBrains Mono` + `tabular-nums`) | `PASS` | `npm run qa:static` verificó `tabular-nums` en `src/index.css`; ejes Recharts en `JetBrains Mono`; métricas clínicas con `tabular-nums` |
| **QA-05** | Seguridad AppSec (Zod `safeParse` + Error Boundaries + sin XSS) | `PASS` | 20 archivos / 79 tests Vitest PASS (`smartChef`, `portions`, `nutritionLabelParser`, `foodSearch`, `notificationSchedule`, `openFoodFacts`, `keyboardScroll`, `navigationBack`, `telemetry`, etc.); `ErrorBoundary` por vista y sub-panel; `qa:static` 0 sinks XSS |
| **QA-06** | Privacidad & Cero Secretos (cero claves/tokens en consola/exportación/repo) | `PASS` | `backup.test.ts` verifica exportación/importación íntegra sin secretos; `0` API keys requeridas en toda la app; `0` PII en código/docs |
| **QA-07** | Resiliencia de UI (Empty + Skeleton + Error Boundary) | `PASS` | `ViewStateWrapper` + `ErrorBoundary` en las 4 vistas y en `Métricas`, `Alertas` y `Datos` |
| **QA-08** | Ergonomía Móvil (`375x812px`, `overflow-x`, tap `>=44px`, Tufte) | `PASS (con nota de entorno)` | `BottomNav` (`>=44px`), `.ics` Cockpit (`66.41x44 px`), 3 tabs `Telemetría` (`100.67x44 px`), botones `Alertas` (`309x44 px`) y `Datos` (`187x44 px`); gráfico Recharts SVG (`294x176 px`) en `375x812`. Limitación `webview_browser`: panel exterior a `1108px` y sin `page.evaluate()` |

---

## 4. Bloqueos Abiertos y Notas de Entorno

- **Bloqueos abiertos:** Ninguno. Los 6 módulos de GLICO OS v2.0 + empaquetado Capacitor Android están completados. Para publicar el `.aab` en Google Play Store solo se requiere crear el keystore de firma propio del desarrollador y cuenta de Google Play Console.
- **Nota de entorno local (Windows PowerShell):** `ExecutionPolicy` para `CurrentUser` configurada en `RemoteSigned`; Node local `v26.2.0`; CI en GitHub Actions usa Ubuntu + Node 20 + Java 17 (Temurin) para Android Gradle.

---

## 5. Próximo Paso Exacto

- Instalar `GLICO-OS-v2.0.apk` desde GitHub Releases (`v2.0-android`) en tu teléfono Android.
- *(Opcional futuro)* Generar keystore de firma (`keytool`) y configurar Secrets en GitHub (`ANDROID_KEYSTORE_BASE64`, etc.) si deseas firmar automáticamente el `.aab` para Google Play Console.

---

## 6. Bloque de Reanudación de Sesión

```text
Lee @STATE.md, @AGENTS.md y @docs/03_DESIGN_SECURITY_COMPLIANCE.md en C:\dev\glico-os.
GLICO OS v2.3.0 (com.glicoos.app versionCode 7, 100% Cero API Keys con OCR Geométrico ML Kit, Dictado Android, Sensor de Pasos Hardware, PLU/Etiquetas y Chef Tetris Histórico Acuenta/Jumbo) está completado y validado (79/79 tests, tsc, qa:static, build PWA, cap sync android).
Si el usuario solicita mejoras futuras (firma fija con keystore para Play Store/OTA, Health Connect multi-fuente o biomarcadores bioquímicos), parte desde este estado validado.
```
