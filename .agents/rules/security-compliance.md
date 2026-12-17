---
trigger: model_decision
description: Apply when writing data schemas, IndexedDB persistence, API clients, import/export, BYOK settings, onboarding, privacy controls, or index.html security headers in GLICO OS.
---

# Security, AppSec & Compliance Rules (Doc 03 Authority)

## 1. Runtime Validation & XSS Prevention

- **Zod Everywhere:** Every external input (Open Food Facts API v2, Gemini JSON outputs, `.json` backup imports, and URL/form payloads) must pass `schema.safeParse(...)` before touching React state or Dexie. Never trust external payloads; coerce numbers safely (`z.coerce.number().min(0).catch(0)`) and verify physiological bounds on AI outputs.
- **XSS Prohibition:** Never use `dangerouslySetInnerHTML`, `.innerHTML`, `eval(`, or `new Function(`. Strip residual HTML tags and control characters from external ingredient/product strings before persisting. Render all external strings as escaped React text nodes.
- **Error Boundaries:** Wrap critical modules (AI Scanner, Charts, Backup Importer, Main Views) in recoverable React Error Boundaries so component failures never blank the app.

## 2. Content Security Policy (`index.html`)

Include this exact restrictive CSP meta tag in `index.html`:
```html
<meta http-equiv="Content-Security-Policy" content="
  default-src 'self';
  script-src 'self';
  style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
  font-src 'self' https://fonts.gstatic.com;
  img-src 'self' data: blob: https://images.openfoodfacts.org;
  connect-src 'self'
    https://world.openfoodfacts.org
    https://generativelanguage.googleapis.com
    https://api.telegram.org
    https://*.supabase.co;
  object-src 'none';
  base-uri 'self';
  frame-ancestors 'none';
">
```

## 3. BYOK Credentials & Storage Separation (ADR-006)

- Store API keys/tokens (`GEMINI_API_KEY`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`) **exclusively in `localStorage`**, never in Dexie `UserProfile` and never in `.json` backup exports.
- Use `type="password"` inputs with explicit user-triggered temporary reveal.
- **Zero Secret Logging:** Never log API keys, `Authorization` headers, or token-bearing URLs via `console.log`, `console.warn`, `console.error`, or `console.info`.

## 4. Dexie Versioning & Data Integrity

- Use explicit `db.version(n).stores({...}).upgrade(tx => {...})` migrations from `v1`. Never alter table schemas/indexes without incrementing `schemaVersion` and writing an idempotent `.upgrade()`.

## 5. Legal & Privacy Compliance (No-SaMD, Ley 21.719 Chile, GDPR Art. 9, ODbL)

- **Mandatory No-SaMD Disclaimer (Onboarding & Settings):** Display verbatim:
  *"Aviso Importante de Uso y Responsabilidad Médica: GLICO OS es una herramienta informativa de registro nutricional y educación metabólica diseñada exclusivamente para fines de bienestar general. Esta aplicación **no constituye un dispositivo médico** y su contenido, estimaciones de carga glucémica o sugerencias generadas por inteligencia artificial **no reemplazan el consejo, diagnóstico ni tratamiento de un médico o profesional de la salud certificado**. Nunca utilice los datos de esta aplicación para determinar dosis de insulina u otros medicamentos. Ante cualquier duda sobre su condición médica o antes de realizar cambios significativos en su dieta, consulte siempre a su equipo médico."*
- **AI Opt-In Modal:** Before the first transmission to Google Gemini API, require explicit user consent explaining what leaves the device and to whom (Google LLC).
- **Atomic Purge ("Eliminar todos mis datos locales"):** With double confirmation, execute: (1) `Dexie.delete()`, (2) `localStorage.clear()` & `sessionStorage.clear()`, (3) `caches.keys()` -> delete all Service Worker caches, (4) clean reload to onboarding.
- **Open Food Facts Attribution (ODbL):** Show *"Datos nutricionales y de ingredientes proporcionados por Open Food Facts, disponibles bajo la licencia Open Database License (ODbL)."* in About/Licenses and scanned product footers.
