# Especificación Técnica: Dirección de Arte, Sistema de Diseño, AppSec, Compliance y QA Gates

Estándar normativo de arquitectura visual, seguridad de la información, cumplimiento regulatorio y control de calidad para el desarrollo de GLICO OS.

## 1. Dirección de Arte y Psicología del Color (Regla 60-30-10)

### 1.1 Principios de Diseño OLED / Dark Mode Nativo

La interfaz de GLICO OS está diseñada bajo una filosofía de ergonomía cognitiva para usuarios que registran datos metabólicos múltiples veces al día, incluyendo condiciones de baja luminosidad.

- **Prohibición de extremos cromáticos absolutos:** Queda estrictamente prohibido el uso de negro puro (`#000000`) y blanco puro (`#FFFFFF`) en superficies o tipografía. El contraste infinito genera el fenómeno óptico de *halación* (sangrado visual de los caracteres claros sobre fondos absolutos), provocando fatiga ocular y astigmatismo inducido en pantallas OLED.
- **Elevación por luminosidad (Depth-by-Luminance):** En ausencia de sombras paralelas tradicionales (que pierden eficacia en entornos oscuros), la jerarquía espacial Z-index se comunica incrementando progresivamente la luminosidad del fondo de cada capa (`#0B0F17` → `#121826` → `#1B2436`), complementado con bordes perimetrales sutiles de 1px.
- **Cumplimiento estricto de accesibilidad WCAG 2.1:**
  - **Nivel AA (Mínimo obligatorio):** Ratio de contraste ≥ `4.5:1` para todo texto estándar, etiquetas de formulario y elementos interactivos.
  - **Nivel AAA (Métricas críticas):** Ratio de contraste ≥ `7.0:1` para valores glucémicos, carga glucémica neta, dosis de carbohidratos y alertas de seguridad alimentaria.

### 1.2 Arquitectura Cromática: Regla 60-30-10 y Tokens CSS

La distribución visual del viewport debe respetar la proporción **60-30-10** para mantener la calma perceptual y dirigir la atención exclusivamente hacia las acciones de registro y decisión metabólica.

| Proporción | Rol Psicológico y Visual | Token CSS | Valor Hex / RGBA | Aplicación en Interfaz |
| :--- | :--- | :--- | :--- | :--- |
| **60% Dominante** | Calma, inmersión y reducción de carga cognitiva | `--bg-canvas` | `#0B0F17` | Lienzo base de la aplicación y fondo de navegación principal. |
| **60% Dominante** | Contención estructural primaria | `--bg-surface` | `#121826` | Tarjetas de resumen diario, contenedores de gráficos y listas de registros. |
| **30% Secundario** | Elevación espacial y jerarquía de interacción | `--bg-elevated` | `#1B2436` | Modales, hojas inferiores (bottom sheets), menús desplegables y estados `:hover`. |
| **30% Secundario** | Delimitación sutil sin ruido visual | `--border-subtle` | `rgba(148, 163, 184, 0.14)` | Divisores internos, bordes de tarjetas y contornos de inputs en reposo. |
| **30% Secundario** | Legibilidad primaria de alta precisión | `--text-primary` | `#F1F5F9` | Títulos, métricas numéricas, nombres de alimentos y texto principal. |
| **30% Secundario** | Jerarquía secundaria y metadatos | `--text-muted` | `#94A3B8` | Unidades de medida (`g`, `kcal`, `mg/dL`), marcas de tiempo y etiquetas auxiliares. |
| **10% Acento** | Foco atencional, energía y decisión metabólica | `--accent-primary` | `#F59E0B` | **Ámbar Glucógeno:** Indicadores de carga glucémica activa, botones de escaneo IA y estados activos de navegación. |
| **10% Acento** | Validación positiva y cierre de flujo | `--accent-action` | `#10B981` | **Esmeralda Confirmar:** CTA primarios de guardado de ingesta, metas cumplidas y estados seguros. |

### 1.3 Paleta Semántica Desaturada (Macronutrientes y Alertas)

Para evitar la vibración cromática sobre fondos azul-pizarra profundos (`#0B0F17` / `#121826`), los colores semánticos utilizan tonos luminosos ligeramente desaturados:

- **Proteínas (`--semantic-protein`):** `#38BDF8` (Azul Cielo) — Transmite estabilidad estructural y saciedad.
- **Carbohidratos (`--semantic-carbs`):** `#F59E0B` (Ámbar Glucógeno) — Vinculado directamente al acento primario para asociar visualmente los hidratos de carbono con la respuesta glucémica.
- **Grasas (`--semantic-fats`):** `#C084FC` (Púrpura Suave) — Diferenciación clara respecto a carbohidratos y proteínas sin recurrir a tonos cálidos agresivos.
- **Alerta / Aditivos Críticos (`--semantic-alert`):** `#FB7185` (Rosa Coral Desaturado) — Señaliza ultra-procesados (NOVA 4), aditivos de riesgo o picos glucémicos proyectados sin generar pánico visual (evitando el rojo puro `#FF0000`).

### 1.4 Tipografía, Física de Interacción y Visualización de Datos

- **Sistema Tipográfico:**
  - **Interfaz y Lectura:** `Plus Jakarta Sans` para encabezados y títulos de sección; `Inter` para cuerpo de texto y controles de interfaz.
  - **Datos Numéricos y Telemetría:** `JetBrains Mono` obligatorio para todas las cifras (gramos, calorías, carga glucémica, porcentajes y horas).
  - **Regla de Alineación Tabular:** Todo contenedor numérico debe declarar `font-variant-numeric: tabular-nums;` en CSS para garantizar que los dígitos tengan idéntico ancho de avance, evitando saltos horizontales durante actualizaciones en tiempo real o animaciones de conteo.
- **Física de Micro-interacciones:**
  - Todas las transiciones de interfaz (apertura de *bottom sheets*, expansión de tarjetas, cambio de pestañas) emplean la curva de aceleración desacelerada `cubic-bezier(0.22, 1, 0.36, 1)` con duraciones entre `180ms` y `280ms`, otorgando una sensación táctil orgánica y precisa.
  - **Accesibilidad Motriz:** Implementación obligatoria de la media query `@media (prefers-reduced-motion: reduce)` que anula desplazamientos espaciales y reduce transiciones a cambios de opacidad instantáneos (`0.01ms`).
- **Principios de Edward Tufte para Gráficos Móviles (Viewport 375px):**
  - **Maximización del Data-Ink Ratio:** Eliminación de líneas de cuadrícula (gridlines) innecesarias, bordes de ejes redundantes, sombras 3D y leyendas repetitivas.
  - **Direct Labeling (Etiquetado Directo):** Los valores críticos (máximos, mínimos y estado actual) se renderizan directamente junto a su punto o barra de datos mediante `JetBrains Mono`, eliminando la necesidad de *tooltips* ocultos que requieren interacción táctil compleja en pantallas de `375px`.
  - **Sparklines y Micro-visualizaciones:** Uso de gráficos de línea continua minimalistas de baja altura (`32px–48px`) con banda de rango objetivo translúcida (`rgba(16, 185, 129, 0.12)`) para contextualizar tendencias sin saturar el viewport móvil.

## 2. Seguridad Aplicada (AppSec) e Integridad de Datos

### 2.1 Validación Estricta en Tiempo de Ejecución (Zod + Error Boundaries)

Ninguna fuente externa o archivo local se considera confiable por defecto. Toda frontera de entrada de datos debe atravesar un esquema de validación estricto con **Zod** antes de tocar el estado de la aplicación o la base de datos local:

- **Open Food Facts API:** Validación de tipos, coerción segura de valores nutricionales (`z.coerce.number().min(0).catch(0)`), normalización de campos ausentes (`nutriments`) y descarte de payloads malformados.
- **Respuestas JSON de Gemini Vision y Chef Algorítmico:** Exigencia de *Structured Outputs* validados contra esquemas Zod estrictos (verificando rangos fisiológicos plausibles, e.g., calorías entre `0` y `5000` por porción, macronutrientes no negativos y estructura válida de ingredientes). Si la IA alucina un formato inválido, el parser captura el error (`safeParse`) y activa un flujo de reintento controlado o edición manual sin colapsar la UI.
- **Importación de Respaldos (`.json`):** Validación exhaustiva de versión de esquema, integridad referencial de registros y sanitización de tipos antes de ejecutar transacciones de escritura en IndexedDB.
- **Aislamiento de Fallos (React Error Boundaries):** Implementación de *Error Boundaries* granulares alrededor de módulos críticos (Escáner IA, Gráficos Analíticos, Importador de Datos) con interfaces de recuperación limpia que permiten reiniciar el componente afectado sin perder el contexto de la sesión.

### 2.2 Prevención de Cross-Site Scripting (XSS)

- **Prohibición de inyección HTML:** Queda estrictamente prohibido el uso de `dangerouslySetInnerHTML`, `innerHTML` o evaluadores dinámicos (`eval`, `new Function`) en todo el código fuente.
- **Sanitización de Cadenas Externas:** Los textos provenientes de bases de datos colaborativas (como listas de ingredientes, trazas de alérgenos o nombres comerciales de Open Food Facts) se renderizan exclusivamente como nodos de texto escapados por React y se someten a una limpieza previa de caracteres de control y etiquetas HTML residuales mediante expresiones regulares estrictas antes de su almacenamiento.

### 2.3 Content Security Policy (CSP) Explícita

El archivo `index.html` debe incluir una meta-etiqueta `<meta http-equiv="Content-Security-Policy" ...>` restrictiva que bloquee la exfiltración de datos hacia dominios no autorizados:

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

*Nota operativa:* Cualquier nuevo servicio de sincronización opcional (ej. instancia específica de Supabase) debe declararse explícitamente dentro de la directiva `connect-src`. Adicionalmente, los navegadores ignoran `frame-ancestors` dentro de etiquetas `<meta>` en hosting estático (GitHub Pages), por lo que la directiva se mantiene documentada en la política normativa y se evita cualquier uso de `<iframe>` propio.

### 2.4 Gestión Segura de Claves BYOK (Bring Your Own Key)

GLICO OS opera bajo un modelo donde el usuario aporta sus propias credenciales de API (Gemini API Key, Telegram Bot Token, credenciales de Supabase):

- **Almacenamiento Local Exclusivo:** Las claves se almacenan únicamente en el `localStorage` del navegador del dispositivo cliente. Jamás se transmiten a servidores propietarios de GLICO OS.
- **Exclusión por Defecto en Exportaciones:** El motor de exportación de respaldos (`.json`) omite por diseño cualquier clave de API o token de autenticación, exportando exclusivamente los registros nutricionales, recetas y configuraciones antropométricas.
- **Ofuscación en UI y Cero Telemetría en Consola:** Todos los campos de ingreso de credenciales utilizan `type="password"` con revelado temporal bajo acción explícita del usuario. Está estrictamente prohibido imprimir llaves, cabeceras `Authorization` o parámetros de URL con tokens mediante `console.log`, `console.warn` o `console.error` (los interceptores de red deben enmascarar las credenciales antes de cualquier registro de depuración).

### 2.5 Versionado de Base de Datos en IndexedDB (Dexie.js)

Para garantizar la evolución continua del modelo de datos sin pérdida del historial metabólico del usuario:

- **Control Explícito de `schemaVersion`:** Implementación de migraciones declarativas y secuenciales mediante `db.version(n).stores({...}).upgrade(tx => {...})` en **Dexie.js**.
- **Pruebas de Migración:** Toda modificación en los índices o estructura de tablas exige incrementar la versión del esquema y proveer una función `.upgrade()` idempotente que transforme los registros históricos al nuevo formato sin interrumpir la disponibilidad offline.

## 3. Cumplimiento Legal, Privacidad y Ética (Compliance)

### 3.1 Clasificación No-SaMD (Software as a Medical Device)

GLICO OS se clasifica estrictamente como una **herramienta de bienestar general, educación nutricional y autogestión de hábitos saludables**, quedando excluido de la categoría de Dispositivo Médico como Software (SaMD) según los criterios regulatorios internacionales (IMDRF / FDA / ISP Chile). El sistema no diagnostica patologías, no prescribe tratamientos ni calcula dosis de insulina o fármacos hipoglucemiantes.

Texto Obligatorio de Descargo de Responsabilidad Médica (Onboarding y Ajustes):
"Aviso Importante de Uso y Responsabilidad Médica: GLICO OS es una herramienta informativa de registro nutricional y educación metabólica diseñada exclusivamente para fines de bienestar general. Esta aplicación **no constituye un dispositivo médico** y su contenido, estimaciones de carga glucémica o sugerencias generadas por inteligencia artificial **no reemplazan el consejo, diagnóstico ni tratamiento de un médico o profesional de la salud certificado**. Nunca utilice los datos de esta aplicación para determinar dosis de insulina u otros medicamentos. Ante cualquier duda sobre su condición médica o antes de realizar cambios significativos en su dieta, consulte siempre a su equipo médico."

### 3.2 Protección de Datos Sensibles de Salud (Ley 21.719 de Chile y Estándar GDPR)

Los registros de ingesta alimentaria, parámetros antropométricos y métricas metabólicas constituyen **datos personales sensibles relativos a la salud**, sujetos a protección reforzada bajo la **Ley N° 21.719** (que regula la protección y el tratamiento de los datos personales en Chile) y el **Reglamento General de Protección de Datos (GDPR, Art. 9)**:

- **Arquitectura Local-First / Zero-Knowledge:** Por diseño (*Privacy by Design*), el 100% del historial del usuario reside localmente en su dispositivo (IndexedDB). El equipo desarrollador no posee acceso técnico, servidores centrales ni capacidad de lectura sobre los datos personales o de salud de los usuarios.
- **Consentimiento Informado Explícito para Procesamiento IA:** Antes de transmitir por primera vez una fotografía de alimentos o descripción textual hacia la API externa de Google Gemini, la aplicación debe presentar un modal de consentimiento granular e informado explicando qué datos salen del dispositivo, hacia qué proveedor se envían (Google LLC bajo los términos de su API) y solicitando aceptación explícita (`opt-in`).
- **Ejecución Efectiva del Derecho al Olvido (Supresión Total):** La sección de Privacidad y Seguridad debe incluir un control destructivo claramente identificado bajo la etiqueta **"Eliminar todos mis datos locales"**. Tras una doble confirmación de seguridad, esta acción debe ejecutar una purga atómica e irreversible que incluya:
  1. Eliminación completa de la base de datos en IndexedDB (`Dexie.delete()`).
  2. Limpieza integral de `localStorage` y `sessionStorage` (`clear()`).
  3. Invalidación y borrado de todos los registros en la Cache API del Service Worker (`caches.keys()` -> `caches.delete()`).
  4. Recarga limpia de la aplicación hacia el estado inicial de onboarding.

### 3.3 Atribución de Licencias de Terceros

En cumplimiento con las obligaciones de atribución de datos abiertos:

- **Open Food Facts:** La pantalla de "Acerca de / Licencias" y el pie de ficha de los productos escaneados mediante código de barras deben incluir la atribución explícita: *"Datos nutricionales y de ingredientes proporcionados por Open Food Facts, disponibles bajo la licencia Open Database License (ODbL)."*

## 4. Checklist de Aceptación y QA Gates por Fase

Ninguna fase o incremento funcional en el entorno de desarrollo **Antigravity** podrá marcarse como completada hasta verificar y aprobar la totalidad de los siguientes criterios de control de calidad (QA Gates):

| ID Gate | Categoría | Criterio de Verificación Obligatorio | Método de Auditoría |
| :--- | :--- | :--- | :--- |
| **QA-01** | Integridad de Tipos | Compilación estricta de TypeScript (`tsc --noEmit`) sin errores ni uso injustificado de `any` o `@ts-ignore`. | Ejecución en terminal CI/CD antes del merge. |
| **QA-02** | Sistema Visual | Cumplimiento estricto de la regla cromática **60-30-10**; ausencia total de `#000000` y `#FFFFFF` puros en el DOM renderizado. | Inspección de estilos computados y auditoría de tokens CSS. |
| **QA-03** | Accesibilidad WCAG | Contraste mínimo `4.5:1` en textos generales y `7.0:1` en métricas críticas; soporte funcional para `prefers-reduced-motion`. | Auditoría automatizada (Axe/Lighthouse) + verificación manual. |
| **QA-04** | Tipografía Tabular | Aplicación verificada de `JetBrains Mono` y `font-variant-numeric: tabular-nums` en el 100% de contadores, tablas y gráficos. | Inspección visual de alineación vertical en valores dinámicos. |
| **QA-05** | Seguridad AppSec | Toda respuesta de API externa (Open Food Facts, Gemini) e importación `.json` pasa por validación estricta **Zod** con manejo de fallos vía *Error Boundaries*. | Pruebas unitarias con payloads corruptos, nulos y maliciosos. |
| **QA-06** | Privacidad & BYOK | Cero exposición de API Keys en consola (`console.*`) y exclusión verificada de credenciales en archivos `.json` exportados. | Revisión de logs de consola e inspección del archivo exportado. |
| **QA-07** | Resiliencia de UI | Implementación completa de los 3 estados de interfaz en cada vista: **Estado Vacío (Empty State)**, **Estado de Carga (Skeleton)** y **Estado de Error Recuperable**. | Simulación de red offline, latencia alta y bases de datos vacías. |
| **QA-08** | Ergonomía Móvil | Auditoría visual y táctil en viewport estricto **`375x812px`** (iPhone SE / Mini): cero desbordamiento horizontal (`overflow-x`), áreas táctiles ≥ `44x44px` y gráficos legibles bajo principios de Tufte. | Prueba en modo responsivo del navegador a `375x812px`. |
