# PBI-05: Guardado en Lista `Para Ver` y Persistencia Local

## 1. Definición del Ítem
- **ID:** `PBI-05`
- **Título:** Lista Personal `Para Ver` (`Guardar`) Offline-First
- **Corte Vertical:** **Corte 2 (Capa Social y Guardado Local)**
- **Historia de Usuario (Valor):** *HU-05 — Como usuario que descubre un capítulo que no alcanza a ver hoy, quiero guardarlo en `Para Ver` para retomarlo fácilmente en mi próximo trayecto incluso sin señal.*
- **Evidencia y Necesidad:** Derivado de Maqueta 4 y Guía v2.0 p. 8 (`"Serie guardada en Para Ver"`) → Satisface `N-06`.
- **Estado Actual:** **Implementado (Corte Vertical 2 — listo para pruebas en celular).** Guardado idempotente en `watchlist_items`, alerta `"Serie guardada en Para Ver"` y pantalla dedicada `app/watchlist.tsx`.

## 2. Alcance
- **Incluye:**
  - Conexión real del botón secundario `Guardar` en `Capítulo Al Detalle` (manteniendo menor peso visual que `Reproducir Ahora`).
  - Persistencia en tabla `watchlist_items` de `expo-sqlite` (evitando duplicados por `(series_id, episode_id)`).
  - Toast/banner en Verde Menta (`#7DD3A5`) con texto Azul Medianoche (`#033349`): **`"Serie guardada en Para Ver"`**.
  - Vista/acceso para consultar ítems guardados y quitarlos de la lista, navegando directo a su detalle.
- **No Incluye:**
  - Sincronización entre dispositivos o notificaciones *push*.

## 3. Requisitos y Aceptación
- **Requisitos Satisfechos:** `RF-12`, `RNF-SEC-02`, `RNF-OFF-01`
- **Criterios de Aceptación:**
  - **AC-13 (Guardado idempotente offline):** *Cuando* el usuario pulsa `Guardar` en `Capítulo Al Detalle`, *entonces* se almacena en `watchlist_items`, aparece `"Serie guardada en Para Ver"` en Verde Menta, el botón refleja estado `"Guardado"` sin duplicar registros y el ítem permanece accesible al reiniciar en modo avión.

## 4. Justificación de Priorización
- **Valor:** Retiene al usuario cuando su trayecto actual es más corto que el capítulo encontrado.
- **Aprendizaje:** Permite medir si los usuarios alternan entre `Reproducir Ahora` y `Guardar` sin confusión jerárquica.
- **Riesgo:** Bajo; reutiliza la base `expo-sqlite` existente.
- **Dependencias:** Requiere `PBI-03`.
- **Estimación Preliminar:** `3 Puntos de Historia`.
