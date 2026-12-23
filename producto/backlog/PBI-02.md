# PBI-02: Filtro de Capítulos por Tiempo Real de Trayecto

## 1. Definición del Ítem
- **ID:** `PBI-02`
- **Título:** Filtro de Capítulos por Tiempo Real (*Slider* + Chips Rápidos)
- **Corte Vertical:** **Corte 1 (MVP E2E)**
- **Historia de Usuario (Valor):** *HU-02 — Como usuario con tiempo acotado en bus, quiero ajustar los minutos disponibles con una sola mano usando un slider o chips rápidos para ver inmediatamente qué capítulos caben completos en mi viaje.*
- **Evidencia y Necesidad:** Derivado de Maqueta 3, Guía v2.0 p. 19 y Hallazgo 2 (H1, H6, H7, H10) → Satisface `N-03`.
- **Estado Actual:** **Implementado (Corte Vertical 1 — listo para pruebas en celular).** Verificado con `tsc --noEmit` y tests unitarios de `TimeFilterEngine`.

## 2. Alcance
- **Incluye:**
  - Servicio puro `TimeFilterEngine` (`fits: episode.duration_min <= selectedMinutes`).
  - Pantalla `¿Cuánto Tiempo Tienes?` con `< Volver`, contexto persistente (`Serie • Plataforma`, `Temporada 1`) y subtítulo guía (*"Ajusta el tiempo de tu trayecto para ver qué capítulos caben completos"*).
  - Control compuesto: *slider* continuo (ej. `15`–`120` min) + **4 chips rápidos** (`30m`, `45m`, `60m`, `90m`) sincronizados bidireccionalmente y con área táctil `≥ 48 dp`.
  - Lista clicable `Te alcanzan:` mostrando **todos** los capítulos de la temporada con codificación semántica clara:
    - Cabe completo: Verde Menta (`#7DD3A5`) + indicador `▶` + texto Azul Medianoche (`#033349`).
    - Excede tiempo: Rojo Coral (`#FF8FA3`) + **borde punteado** + sin `▶`.
  - Tests unitarios de `TimeFilterEngine` (casos borde: `duration === selectedMinutes`, `0` capítulos que caben, todos caben).
- **No Incluye:**
  - Selector multi-temporada (`PBI-06`).
  - Persistencia de tiempo de trayecto por defecto entre sesiones (`PBI-07`).

## 3. Requisitos y Aceptación
- **Requisitos Satisfechos:** `RF-06`, `RF-07`, `RNF-PERF-01`, `RNF-USA-01`, `RNF-ACC-01`
- **Criterios de Aceptación:**
  - **AC-06 (Sincronización *slider* ↔ chips):** *Dada* la vista `¿Cuánto Tiempo Tienes?` para *Dark • Netflix*, *cuando* el usuario pulsa el chip `60m` (o mueve el *slider* a `60`), *entonces* el indicador muestra `60 Min`, el chip `60m` queda visualmente activo y el contexto `Dark • Netflix` permanece visible.
  - **AC-07 (Clasificación exacta — `INV-02`):** *Dados* los capítulos `Cap 1 (45m)`, `Cap 2 (50m)`, `Cap 3 (70m)` y `Cap 4 (40m)`, *cuando* el tiempo seleccionado es `60m`, *entonces* `Cap 1`, `Cap 2` y `Cap 4` se muestran disponibles (Verde Menta + `▶`) y `Cap 3` permanece visible en Rojo Coral con borde punteado y sin `▶`; *cuando* cambia a `45m`, *entonces* `Cap 1` (`45 <= 45`) y `Cap 4` caben completos y `Cap 2` pasa a no disponible.

## 4. Justificación de Priorización
- **Valor:** Es la **propuesta de valor diferencial** central de **Ya, ¿Qué Vemos?** (eliminar fatiga de decisión según minutos reales).
- **Aprendizaje:** Valida la ergonomía de *slider* + chips con una sola mano en un celular real.
- **Riesgo:** Garantiza que no haya errores de cálculo borde (`<=` vs `<`) gracias a tests unitarios puros.
- **Dependencias:** Requiere `PBI-01`. Es pre-requisito para `PBI-03`.
- **Estimación Preliminar:** `5 Puntos de Historia`.
