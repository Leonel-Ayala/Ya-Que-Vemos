# PBI-01: Búsqueda de Series y Matriz Completa de Plataformas (`disabled`)

## 1. Definición del Ítem
- **ID:** `PBI-01`
- **Título:** Búsqueda de Series, Sinopsis Integrada y Visibilidad Total de Plataformas
- **Corte Vertical:** **Corte 1 (MVP E2E)**
- **Historia de Usuario (Valor):** *HU-01 — Como usuario en un traslado acotado, quiero buscar una serie, leer su sinopsis breve y ver todas las plataformas de streaming (indicando cuáles no la tienen en estado `disabled`) para decidir dónde verla sin salir de la app.*
- **Evidencia y Necesidad:** Derivado de Maquetas 1–2 y Hallazgo 4 (H4, H6) → Satisface `N-01` y `N-02`.
- **Estado Actual:** **Implementado (Corte Vertical 1 — listo para pruebas en celular).** Verificado con `tsc --noEmit` y tests unitarios/componente en Jest.

## 2. Alcance
- **Incluye:**
  - Esquema `expo-sqlite` (`platforms`, `series`, `series_platform_availability`, `seasons`, `episodes`, `episode_platform_links`) + `seed` curado con al menos 6–8 series reales (incluyendo *Dark*, *Peaky Blinders*, *Breaking Bad* y títulos distribuidos entre las 5 plataformas en `CL`).
  - Puerto `CatalogRepository` y adaptador `LocalSeedCatalogAdapter`.
  - Servicio puro `PlatformAvailabilityService` que garantiza retornar siempre las 5 plataformas (`INV-01`).
  - Pantalla `Inicio` (encabezado + barra `"Ya, ¿qué buscamos?..."`) y pantalla `Resultados` (`< Volver`, input editable, ficha con sinopsis de 2–3 líneas y bloque `Disponible En :`).
  - Estado vacío `"No se hallaron coincidencias..."` en Rojo Coral (sin fondo completo coral en tarjeta).
  - Tests unitarios (búsqueda sin tildes + `PlatformAvailabilityService`) y test de componente de estado `disabled`.
- **No Incluye:**
  - Formulario de alta de recomendaciones sociales (`PBI-04`).
  - Lista `Para Ver` (`PBI-05`).
  - Consulta a TMDB API en vivo (`PBI-06`).

## 3. Requisitos y Aceptación
- **Requisitos Satisfechos:** `RF-01`, `RF-02`, `RF-03`, `RF-04`, `RF-05`, `RNF-PERF-01`, `RNF-ACC-01`, `RNF-OFF-01`
- **Criterios de Aceptación:**
  - **AC-01 (Búsqueda insensible a tildes):** *Dado* el *seed* local cargado, *cuando* el usuario busca `"dark"` o `"peaky"`, *entonces* la pantalla `Resultados` muestra la ficha coincidente en `≤ 150 ms` (local) sin requerir conexión a internet.
  - **AC-02 (Estado vacío):** *Dado* un término sin coincidencias (ej. `"zzzz"`), *cuando* ejecuta la búsqueda, *entonces* se muestra `"No se hallaron coincidencias..."` y el usuario puede editar el texto para reintentar.
  - **AC-03 (Sinopsis integrada):** *Dada* una serie encontrada (ej. *Dark*), *cuando* se renderiza `Resultados`, *entonces* exhibe título, géneros, cantidad de temporadas y sinopsis breve de 2–3 líneas sobre fondo Blanco Hielo (`#EDF8FF`) con texto Azul Medianoche (`#033349`).
  - **AC-04 (Siempre 5 plataformas — `INV-01`):** *Dada* cualquier serie en `Resultados`, *cuando* se renderiza `Disponible En :`, *entonces* aparecen las **5** plataformas (Netflix, Prime Video, Disney+, Max, Crunchyroll); las no disponibles se muestran atenuadas con borde punteado claro y `accessibilityState={{ disabled: true }}`.
  - **AC-05 (Bloqueo de interacción `disabled`):** *Dada* una plataforma marcada `disabled` (ej. `Prime Video` en *Dark*), *cuando* el usuario la toca, *entonces* no ocurre navegación ni error; *cuando* toca una habilitada (ej. `Netflix`), *entonces* navega a `¿Cuánto Tiempo Tienes?` pasando `seriesId` y `platformId`.

## 4. Justificación de Priorización
- **Valor:** Materializa el primer tramo del flujo y la regla diferencial de visibilidad total de plataformas.
- **Aprendizaje:** Valida la legibilidad de las 5 plataformas en pantallas móviles reales (habilitadas vs. `disabled`).
- **Riesgo:** Establece el contrato `CatalogRepository` y el esquema SQLite sobre los que descansan todos los PBIs posteriores.
- **Dependencias:** Requiere `SPIKE-01`. Es pre-requisito para `PBI-02`.
- **Estimación Preliminar:** `5 Puntos de Historia`.
