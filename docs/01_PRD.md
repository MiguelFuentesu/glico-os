# GLICO OS v2.0 — Especificación de Producto y Arquitectura Técnica

> **Precedencia Normativa:** En caso de conflicto entre documentos fuente, rige estrictamente **Documento 03 (`03_DESIGN_SECURITY_COMPLIANCE.md`) > Documento 02 (`02_CLINICAL_SPEC.md`) > Documento 01 (`01_PRD.md`)**. Ver [STATE.md](../STATE.md) para las Decisiones Arquitectónicas (ADRs) que resuelven estética (60-30-10 OLED en lugar de "Dark Tactical"), reglas peri-entreno (Doc 02), almacenamiento BYOK exclusivo en `localStorage` (Doc 03) y esquema `FoodItem` corregido.

Especificación de Ingeniería de Producción para Orquestación en Antigravity.

## 1. Resumen Ejecutivo y Visión del Producto

**GLICO OS (v2.0)** es una Progressive Web App (PWA) de grado producción diseñada como un sistema operativo de telemetría metabólica personal, crononutrición peri-entreno de precisión, visión por computadora aplicada a alimentos, auditoría toxicológica de ingredientes y gestión predictiva de inventario doméstico (despensa).

El sistema abandona el paradigma tradicional de los contadores de calorías pasivos para operar como un Cockpit Metabólico en Tiempo Real, optimizando la partición de nutrientes (especialmente la resíntesis y disponibilidad de glucógeno muscular/hepático) en torno a ventanas fisiológicas críticas de entrenamiento de fuerza y resistencia.

### Principios Arquitectónicos Rectores

- **Soberanía de Datos (Local-First):** El 100% de la lógica de negocio, estado de la aplicación y almacenamiento primario reside en el dispositivo del usuario mediante IndexedDB. La aplicación funciona de manera íntegra sin conexión a internet (Offline-First).
- **Despliegue Estático & Zero-Backend:** Diseñada para compilarse como un bundle estático puro y alojarse en un repositorio público de **GitHub Pages** sin requerir servidores intermediarios ni bases de datos centralizadas propietarias.
- **Modelo BYOK (Bring Your Own Key) & BYO-Cloud:** Las capacidades avanzadas de IA generativa (visión artificial y síntesis de recetas) y sincronización en la nube se habilitan mediante credenciales provistas directamente por el usuario en su almacenamiento local (`localStorage`), eliminando costos de infraestructura recurrentes y garantizando privacidad absoluta.

## 2. Arquitectura del Sistema y Stack Tecnológico

### 2.1 Stack Frontend y UI

- **Core Framework:** React 18.3+ con TypeScript 5.x (modo estricto `strict: true`).
- **Build Tool:** Vite 5.x configurado con rutas relativas (`base: './'` en `vite.config.ts`) para compatibilidad total con subdirectorios de GitHub Pages.
- **Estilos y Diseño:** Tailwind CSS v3.4+ con arquitectura *Mobile-First* (viewport base `375px`; sistema visual normativo 60-30-10 OLED definido en `03_DESIGN_SECURITY_COMPLIANCE.md`).
- **Iconografía y Visualización:** `lucide-react` para iconografía técnica y `recharts` para series temporales de telemetría metabólica y correlación de fatiga.

### 2.2 Capacidades PWA (Progressive Web App)

- **Plugin:** `vite-plugin-pwa` utilizando Workbox en modo `generateSW`.
- **Manifest (`manifest.json`):** Configurado con `display: "standalone"`, `orientation: "portrait"`, iconos adaptativos (192x192, 512x512 maskable) y `theme_color` acorde al cockpit.
- **Estrategia de Caché:** *Cache-First* para assets estáticos (JS, CSS, fuentes, SVG) y *Network-First* con fallback a caché para llamadas a APIs externas de catálogo.

### 2.3 Capa de Persistencia y Sincronización

- **Base de Datos Local:** IndexedDB gestionada mediante **Dexie.js** (`dexie` + `dexie-react-hooks`) con versionado explícito de esquema desde `v1`.
- **Portabilidad:** Motor de serialización/deserialización para exportación e importación completa de la base de datos en formato JSON validado mediante esquemas. (Las claves BYOK permanecen exclusivamente en `localStorage` y se excluyen por defecto de las exportaciones `.json`, conforme a Doc 03).
- **Sincronización Opcional (BYO-Supabase):** Cliente `@supabase/supabase-js` instanciado dinámicamente solo si el usuario provee `SUPABASE_URL` y `SUPABASE_ANON_KEY` en el módulo de configuración. Implementa estrategia *Last-Write-Wins* basada en timestamps `updatedAt` (ISO-8601).

### 2.4 Integraciones Externas (Gratuitas / BYOK)

- **Escáner de Códigos de Barras:** Librería `html5-qrcode` conectada al stream de cámara trasera (`environment`) + consulta HTTP GET a la API pública de **Open Food Facts** (`https://world.openfoodfacts.org/api/v2/product/{barcode}.json`).
- **Visión Artificial y Chef Algorítmico:** SDK oficial `@google/genai` (o fetch REST directo) consumiendo el modelo `gemini-2.5-flash` utilizando la `GEMINI_API_KEY` almacenada en `localStorage`.
- **Reconocimiento de Voz:** API nativa del navegador `window.SpeechRecognition` / `webkitSpeechRecognition` configurada con prioridad en `es-CL` y fallback a `es-ES`.
- **Sistema de Alertas y Calendario:**
  - Web Notification API nativa.
  - Generador de archivos estándar iCalendar (`.ics`) descargables en un clic para integración con Apple Calendar / Google Calendar.
  - Webhook opcional hacia **Telegram Bot API** (`https://api.telegram.org/bot{TOKEN}/sendMessage`) usando `chat_id` configurado por el usuario.

### 2.5 Pipeline CI/CD (GitHub Actions)

Archivo `.github/workflows/deploy.yml` disparado en cada `push` a la rama `main`:

1. Checkout del código y configuración de Node.js 20 con caché de `npm`.
2. Instalación de dependencias (`npm ci`) y verificación de tipos (`tsc --noEmit`).
3. Compilación de producción (`npm run build`).
4. Publicación de la carpeta `./dist` mediante `actions/upload-pages-artifact` y `actions/deploy-pages`.

## 3. Modelo de Datos (Interfaces TypeScript Core)

El esquema de Dexie.js (`GlicoDatabase`) implementa las siguientes interfaces estrictas en `src/types/core.ts`:

```ts
export type DayType = 'TRAINING' | 'REST';

export type MealWindow =
  | 'BREAKFAST'
  | 'PRE_WORKOUT'
  | 'INTRA_WORKOUT'
  | 'POST_WORKOUT'
  | 'LUNCH'
  | 'DINNER'
  | 'SNACK';

export type AisleCategory =
  | 'CARNICERIA_PESCADERIA'
  | 'LACTEOS_HUEVOS'
  | 'FRUTAS_VERDURAS'
  | 'DESPENSA_SECOS'
  | 'PANADERIA'
  | 'SUPLEMENTOS'
  | 'OTROS';

export interface MacroTargets {
  calories: number;
  protein: number; // gramos
  carbs: number;   // gramos
  fats: number;    // gramos
  stepsTarget: number;
  cardioZone2Minutes: number;
}

export interface UserProfile {
  id: string; // 'default-user'
  name: string;
  weightKg: number;
  heightCm: number;
  targets: {
    TRAINING: MacroTargets;
    REST: MacroTargets;
  };
  schedule: {
    wakeTime: string;           // Default: "09:30"
    defaultWorkoutTime: string; // Default: "13:00"
    workoutDurationMin: number; // Default: 69
    sleepTime: string;          // Default: "00:00"
  };
  blacklistedIngredients: string[]; // Lista negra editable para auditoría
  // Nota ADR-006 (Doc 03 > Doc 01): las claves BYOK residen únicamente en localStorage
  // y NO se persisten en IndexedDB ni se exportan en backups JSON.
  updatedAt: string;
}

export interface FoodItem {
  id: string;
  barcode?: string;
  name: string;
  brand?: string;
  aisle: AisleCategory;
  // Valores nutricionales estrictos por cada 100g o 100ml
  macrosPer100g: {
    calories: number;
    protein: number;
    carbs: number;
    fats: number;
    fiber?: number;
    sugars?: number;
  };
  ingredientsText?: string;
  auditStatus: 'CLEAN' | 'WARNING' | 'TOXIC';
  flaggedIngredients?: string[];
  unitWeightGrams?: number;
  isCustom: boolean;
  updatedAt: string;
}

export interface MealEntry {
  id: string;
  date: string; // Formato YYYY-MM-DD
  foodId: string;
  foodName: string;
  grams: number;
  window: MealWindow;
  timestamp: string; // HH:mm
  // Snapshot calculado al momento del registro para integridad histórica
  calculatedMacros: {
    calories: number;
    protein: number;
    carbs: number;
    fats: number;
  };
  deductedFromPantry: boolean;
  updatedAt: string;
}

export interface DailyLog {
  date: string; // Primary Key: YYYY-MM-DD
  dayType: DayType;
  actualWorkoutTime?: string; // Permite override diario de la hora de entreno
  workoutDurationMin: number;
  stepsCompleted: number;
  cardioZone2CompletedMin: number;
  postWorkoutEnergyScore?: 1 | 2 | 3 | 4 | 5; // Termómetro de fatiga/energía
  notes?: string;
  updatedAt: string;
}

export interface PantryItem {
  id: string;
  foodId: string;
  foodName: string;
  aisle: AisleCategory;
  currentStockGrams: number;
  initialStockGrams: number; // Referencia para calcular porcentaje (<20% alerta)
  lowStockThresholdPercent: number; // Default: 20
  autoAddToShoppingList: boolean;
  updatedAt: string;
}

export interface BodyMetric {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  waistCm?: number;
  visceralFatLevel?: number;
  bodyFatPercent?: number;
  updatedAt: string;
}
```

### Calibración de Valores Iniciales (Default Seed Profile)

Al inicializar la aplicación por primera vez, Dexie.js inyecta presets anónimos editables de fábrica (sin datos personales identificables ni historial simulado):

| Parámetro Metabólico / Horario | Día de Pesas (`TRAINING`) | Día de Descanso (`REST`) |
| :--- | :--- | :--- |
| **Calorías Objetivo** | 1.960 kcal | 1.740 kcal |
| **Proteínas** | 165 g | 165 g |
| **Carbohidratos** | 200 g | 135 g |
| **Grasas** | 55 g | 60 g |
| **Meta de Pasos Diarios** | 8.500 pasos | 11.000 pasos |
| **Cardio Zona 2** | 20 min | 0 min |
| **Hora de Despertar** | 09:30 | 09:30 |
| **Hora de Entrenamiento** | 13:00 (Duración: 69 min) | N/A |
| **Hora de Dormir** | 00:00 | 00:00 |

## 4. Especificación Funcional de los 6 Módulos

### Módulo 1: Cockpit Diario y "Esponja de Glucógeno" Animada

- **Selector de Estado Diario:** Conmutador instantáneo entre `Día de Pesas` y `Día de Descanso` que recalcula en tiempo real los presupuestos de macros y metas de NEAT/cardio.
- **Componente Visual Central — Esponja de Glucógeno (SVG/Canvas Reactivo):**
  - Representación visual biomimética de una fibra muscular/celda de glucógeno con ondas fluidas animadas mediante `requestAnimationFrame` o interpolación física SVG (respetando `prefers-reduced-motion`).
  - **Estado de Carga:** El nivel de llenado y la densidad cromática responden dinámicamente al porcentaje de carbohidratos consumidos respecto al objetivo diario y a su distribución peri-entreno.
  - **Estados Metabólicos Visuales (reconciliado con paleta Doc 03):** *Depletado / Carga inicial* (<30% carbos, `--accent-primary` `#F59E0B`), *Óptimo / Cebado* (30%–85% concentrado en ventana peri-entreno, `--semantic-protein` `#38BDF8`), y *Saturado / Supercompensación* (>85%–100%, `--accent-action` `#10B981`).
- **Barras de Telemetría Secundaria:** Contadores de precisión (`JetBrains Mono` + `tabular-nums`) con progreso para Proteínas, Grasas, Pasos diarios (input rápido + incremento de +1.000) y Minutos de Zona 2.

### Módulo 2: Crononutrición Dinámica y Recordatorios Contextuales

- **Motor de Ventanas Fisiológicas:** Calcula automáticamente las ventanas horarias críticas basándose en `actualWorkoutTime` (por defecto `13:00`) y `workoutDurationMin` (`69 min`), aplicando las prescripciones clínicas de `02_CLINICAL_SPEC.md`:
  - **Ventana Pre-Entreno (`T - 60 a 75 min`, default `11:45`):** 40–50 g de carbohidratos de alto IG y vaciado rápido, `< 2 g` de grasa/fibra, `0–10 g` de proteína opcional/mínima + `1.000 mg Na` (~2,5 g sal en 400–500 ml agua).
  - **Ventana Intra-Entreno (`T` a `T + 69 min` -> `13:00 - 14:09`):** `0 g` carbos, 700–1.000 ml agua + electrolitos sin azúcar.
  - **Ventana Post-Entreno Crítica (`T + duración + 15 a 45 min`, default `14:24`):** 70–80 g de carbohidratos complejos + 50 g proteína magra + 10–15 g grasa saludable (captación GLUT-4 independiente de insulina).
- **Reprogramación Dinámica:** Si el usuario modifica la hora de entrenamiento en el cockpit (ej. mueve el entreno de `13:00` a `17:30`), el motor recalcula instantáneamente todas las ventanas del día, reasigna las alertas pendientes y actualiza las recomendaciones del Chef Algorítmico.
- **Despacho de Alertas:** Botón de exportación rápida de la línea de tiempo del día a archivo `.ics`, notificaciones locales mediante Web Notification API y envío opcional de recordatorios al chat de Telegram configurado.

### Módulo 3: Ojo Biónico (Visión Artificial, Escáner y Voz)

- **Escáner de Códigos de Barras (`html5-qrcode`):** Lectura en tiempo real vía cámara móvil. Consulta `Open Food Facts API v2`, extrae tabla nutricional por 100g e ingredientes, y guarda el producto en la base local `FoodItem`.
- **Auditor Anti-Basura (Toxicología Alimentaria):**
  - Analiza el campo `ingredientsText` contra una lista negra configurable por el usuario (por defecto incluye 14 compuestos: *jarabe de maíz de alta fructosa, aceite hidrogenado, aceite parcialmente hidrogenado, aceite de palma, maltodextrina, glutamato monosódico, benzoato de sodio, nitrito de sodio, tartrazina, rojo allura, carragenina, gelatina, aspartamo, sucralosa*).
  - Emite un veredicto inmediato: `CLEAN` (Aprobado), `WARNING` (Aditivos menores) o `TOXIC` (Bloqueo recomendado con detalle exacto de los compuestos detectados).
- **Reconocimiento de Platos por Foto (Gemini Vision):**
  - Captura o subida de imagen comprimida en cliente (`canvas` max 1024px, JPEG 0.8).
  - Prompt estructurado enviado a `gemini-2.5-flash` solicitando respuesta estricta en JSON validado por Zod con: lista de ingredientes detectados, estimación de gramaje por ingrediente, desglose de macros y nivel de confianza. Permite ajustar los gramos antes de confirmar el registro.
- **Dictado por Voz "Modo Cocina" (Web Speech API):**
  - Interfaz manos libres de alto contraste. El usuario dicta frases naturales en español (ej. *"Registra doscientos gramos de pechuga de pollo cocida y ciento cincuenta de arroz blanco en el almuerzo"*).
  - Un parser híbrido (Regex local + fallback a Gemini Flash si hay API Key) extrae cantidades, alimentos y ventana horaria para registro en un toque.

### Módulo 4: Despensa Viva y Lista de Compras Predictiva

- **Descuento Automático en Tiempo Real:** Cada vez que se registra un `MealEntry` con `deductedFromPantry: true`, el sistema busca coincidencia en `PantryItem` y descuenta exactamente los gramos consumidos (`currentStockGrams - grams`).
- **Sistema de Alerta Temprana (<20% Stock):** Cuando `currentStockGrams / initialStockGrams <= 0.20`, el ítem entra en estado crítico y se promueve automáticamente a la Lista de Compras Predictiva.
- **Lista de Compras Inteligente por Pasillos:** Agrupa los ítems faltantes según su `AisleCategory` (Carnicería/Pescadería, Lácteos/Huevos, Frutas/Verduras, Despensa Secos, Panadería, Suplementos), calculando la cantidad sugerida de reposición para cubrir 7 días según el promedio histórico de consumo del usuario.

### Módulo 5: Chef Algorítmico "Tetris de Macros"

- **Cálculo de Brecha Metabólica:** Resta los macros consumidos en el día de los objetivos vigentes (`MacroTargets`), determinando el presupuesto exacto restante (`remainingProtein`, `remainingCarbs`, `remainingFats`) y el contexto horario (ej. si falta poco para entrenar, prioriza carbos limpios y baja grasa).
- **Generación con IA (`gemini-2.5-flash`):** Cruza los macros restantes con el inventario disponible en la **Despensa Viva** (`currentStockGrams > 0`) para generar 2 opciones de recetas rápidas (<15 minutos de preparación) con gramajes exactos que encajen con margen de error ±5g en los macros faltantes.
- **Motor Heurístico Offline (Fallback Determinista):** Si no hay conexión a internet o no se ha configurado una API Key de Gemini, un algoritmo local determinista combina una fuente proteica disponible en despensa + una fuente de carbohidratos + ajuste de grasas saludables para cuadrar los macros restantes matemáticamente.

### Módulo 6: Telemetría Corporal y Correlación de Fatiga

- **Termómetro de Energía Post-Entreno:** Al finalizar la ventana de entrenamiento, el cockpit habilita un selector rápido de 1 a 5 (1 = Fatiga extrema / SNC deprimido, 5 = Rendimiento máximo / Pump y fuerza óptimos).
- **Motor de Correlación:** Gráfico combinado en `Recharts` que cruza en el eje temporal:
  - Gramos de carbohidratos consumidos en las ventanas Pre + Intra entreno.
  - Puntuación de energía post-entreno (1–5).
  - Volumen de pasos y cumplimiento calórico.
  - Permite identificar visualmente el umbral mínimo de glucógeno peri-entreno necesario para evitar caídas de rendimiento.
- **Evolución Antropométrica:** Registro periódico y gráficos de tendencia de Peso Corporal (kg), Perímetro de Cintura (cm) y Grasa Visceral, priorizando tendencia con media móvil a 14 días (Doc 02 > Doc 01; toggle opcional 7 días) para filtrar fluctuaciones hídricas.

## 5. Seed Inicial de Alimentos Limpios

La base de datos se inicializa con el siguiente catálogo curado de 22 alimentos reales, verificados como `CLEAN` y calibrados por cada 100 gramos de producto:

| Alimento Base | Pasillo | Kcal | Proteínas (g) | Carbos (g) | Grasas (g) |
| :--- | :--- | ---: | ---: | ---: | ---: |
| Pechuga de pollo (cruda) | Carnicería/Pescadería | 120 | 22.5 | 0.0 | 2.6 |
| Pechuga de pollo (cocida/plancha) | Carnicería/Pescadería | 165 | 31.0 | 0.0 | 3.6 |
| Posta rosada / negra magra (cruda) | Carnicería/Pescadería | 132 | 22.0 | 0.0 | 4.5 |
| Carne molida vacuno 4% grasa | Carnicería/Pescadería | 137 | 21.4 | 0.0 | 5.0 |
| Atún al agua (escurrido) | Despensa Secos | 116 | 25.5 | 0.0 | 0.8 |
| Salmón fresco (crudo) | Carnicería/Pescadería | 208 | 20.4 | 0.0 | 13.4 |
| Huevo entero fresco | Lácteos/Huevos | 143 | 12.6 | 0.7 | 9.5 |
| Claras de huevo pasteurizadas | Lácteos/Huevos | 52 | 10.9 | 0.7 | 0.2 |
| Yogur proteico natural (sin gelatina) | Lácteos/Huevos | 62 | 10.0 | 3.8 | 0.4 |
| Proteína Whey Isolate (polvo) | Suplementos | 375 | 85.0 | 2.5 | 1.5 |
| Plátano maduro (sin cáscara) | Frutas/Verduras | 89 | 1.1 | 22.8 | 0.3 |
| Miel de abeja pura | Despensa Secos | 304 | 0.3 | 82.4 | 0.0 |
| Tortitas de arroz inflado | Despensa Secos | 387 | 8.2 | 81.5 | 2.8 |
| Crema de arroz (harina fina) | Despensa Secos | 366 | 6.0 | 80.0 | 1.4 |
| Arroz blanco (crudo) | Despensa Secos | 365 | 7.1 | 80.0 | 0.7 |
| Arroz blanco (cocido) | Despensa Secos | 130 | 2.7 | 28.2 | 0.3 |
| Papa blanca/amarilla (cocida) | Frutas/Verduras | 87 | 1.9 | 20.1 | 0.1 |
| Camote / Batata (cocido) | Frutas/Verduras | 90 | 2.0 | 20.7 | 0.1 |
| Avena tradicional en hojuelas | Despensa Secos | 389 | 16.9 | 66.3 | 6.9 |
| Pan de masa madre artesanal | Panadería | 250 | 9.0 | 48.0 | 1.2 |
| Palta / Aguacate Hass | Frutas/Verduras | 160 | 2.0 | 8.5 | 14.7 |
| Aceite de oliva extra virgen | Despensa Secos | 884 | 0.0 | 0.0 | 100.0 |

## 6. Plan de Ejecución por Fases (Milestones para Antigravity)

El desarrollo debe ejecutarse de forma incremental, validando compilación limpia (`tsc --noEmit && npm run build`) al cierre de cada fase:

### Fase 1: Fundación, Diseño Cockpit, Persistencia y Crononutrición

- **Entregables:**
  - Inicialización del proyecto Vite + React 18 + TS + Tailwind CSS + `vite-plugin-pwa`.
  - Implementación completa de `src/db/database.ts` con Dexie.js (`v1`), interfaces core y carga automática del Seed de 22 alimentos + perfil anónimo calibrado + onboarding No-SaMD.
  - Construcción del Layout *Mobile-First* (`375x812px`) con navegación inferior táctil de 5 accesos y sistema de diseño 60-30-10 OLED.
  - Desarrollo del **Módulo 1** (Cockpit Diario, conmutador Pesas/Descanso, componente SVG animado de la **Esponja de Glucógeno** y registro CRUD manual de comidas + favoritos).
  - Desarrollo del **Módulo 2** (Motor de Crononutrición Dinámica con recálculo horario en tiempo real, checklist peri-entreno y selector de Energía Post-Entreno 1–5).
  - Configuración del workflow CI/CD en `.github/workflows/deploy.yml`.

### Fase 2: Ojo Biónico (Escáner, Auditoría, Visión IA y Voz)

- **Entregables:**
  - Pantalla de Configuración BYOK para gestión segura en `localStorage` de `GEMINI_API_KEY`, credenciales opcionales de Supabase/Telegram y edición de la lista negra de ingredientes.
  - Integración de `html5-qrcode` con vista de cámara y cliente HTTP para **Open Food Facts API v2** (con atribución ODbL y validación Zod).
  - Motor de **Auditoría Anti-Basura** con resaltado visual de aditivos prohibidos.
  - Modal de consentimiento explícito (`opt-in`) e integración con **Gemini 2.5 Flash Vision** para análisis fotográfico de platos y parseo Zod de respuesta estructurada.
  - Implementación de **Modo Cocina por Voz** utilizando Web Speech API (`es-CL` / `es-ES`).

### Fase 3: Despensa Viva, Lista Predictiva y Chef Algorítmico

- **Entregables:**
  - Lógica transaccional en Dexie.js para descuento automático de inventario al registrar comidas.
  - Interfaz de **Despensa Viva** con indicadores visuales de nivel de stock y disparador automático de alertas bajo el umbral del 20%.
  - Vista de **Lista de Compras Predictiva** agrupada por pasillos de supermercado con cálculo de reposición semanal.
  - Desarrollo del **Chef Algorítmico "Tetris de Macros"**: integración con Gemini Flash para generación de recetas con stock disponible + implementación del **Motor Heurístico Offline** de respaldo determinista.

### Fase 4: Telemetría Recharts, Recordatorios y Auditoría Final

- **Entregables:**
  - Desarrollo del **Módulo 6**: gráficos interactivos en `Recharts` (bajo principios de Tufte para 375px) cruzando carga de carbos peri-entreno vs. fatiga, además de tendencias de peso (media móvil 14 días) y cintura.
  - Generador de archivos `.ics` descargables para ventanas peri-entreno, notificaciones Web Push locales y conector webhook opcional a Telegram Bot API.
  - Módulo de Backup/Restore (Exportación e Importación JSON íntegra de Dexie.js validada con Zod y sin credenciales BYOK) y sincronización opcional con Supabase.
  - **Auditoría Final Mobile-First (`375x812px`):** Verificación de ausencia de desbordamientos horizontales, contraste WCAG, tiempos de respuesta offline del Service Worker y validación de despliegue en GitHub Pages.
