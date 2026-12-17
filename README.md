# GLICO OS v2.0

Progressive Web App (**Local-First / Offline-First**) de telemetría metabólica personal, crononutrición peri-entreno, escáner/auditoría toxicológica de alimentos y visión artificial opcional (**BYOK**), diseñada bajo estética clínica **60-30-10 OLED** y arquitectura Mobile-First (`375x812px`).

## Instalación en Celular (Android / iOS)

1. Abre la URL desplegada en GitHub Pages desde **Chrome (Android)** o **Safari (iOS)**.
2. En Android: abre el menú `⋮` → **"Instalar aplicación"** (genera un WebAPK nativo en pantalla de inicio).
3. En iOS: pulsa **Compartir** → **"Agregar a inicio"**.

## Modelo de Costo ($0) y Privacidad (Zero-Knowledge)

- **100% Local-First:** Todos tus registros, catálogo e historial viven únicamente en IndexedDB (`Dexie.js`) dentro de tu dispositivo.
- **Funciones a $0 (0 tokens IA):** Cockpit Diario, Esponja de Glucógeno, Motor de Crononutrición Dinámica, Escáner de Códigos de Barras (`html5-qrcode` + Open Food Facts API v2), Auditor Anti-Basura (14 compuestos editables) y Modo Cocina por Voz (`Web Speech API` + parser local en español).
- **BYOK Opcional (`localStorage` exclusivo):** Solo el análisis de platos por foto utiliza `GEMINI_API_KEY` provista por el usuario en su navegador (previo consentimiento explícito `opt-in`). Las claves nunca se almacenan en IndexedDB ni se exportan en respaldos `.json`.

## Desarrollo Local

```bash
npm install
npx tsc --noEmit
npm test
npm run qa:static
npm run build
```

## Aviso Legal (No-SaMD) y Licencias

- **No-SaMD:** GLICO OS es una herramienta informativa de bienestar general y educación nutricional. No constituye un dispositivo médico y no reemplaza el consejo, diagnóstico ni tratamiento de un profesional de la salud certificado.
- **Open Food Facts:** Datos nutricionales y de ingredientes proporcionados por Open Food Facts bajo la licencia Open Database License (**ODbL**).
