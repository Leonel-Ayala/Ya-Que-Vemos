# PBI-04: Sección `Recomendadas` Sociales y Alta `+ Añade tu recomendación`

## 1. Definición del Ítem
- **ID:** `PBI-04`
- **Título:** Recomendaciones Sociales (`"Vía..."`) y Formulario de Alta Local
- **Corte Vertical:** **Corte 2 (Capa Social y Guardado Local)**
- **Historia de Usuario (Valor):** *HU-04 — Como usuario que recibe sugerencias de amigos o redes sociales, quiero guardarlas y verlas agrupadas en `Recomendadas` con su origen (`"Vía Fran"`) para no olvidarlas ni perderlas en chats.*
- **Evidencia y Necesidad:** Derivado de Maqueta 1, Guía v2.0 p. 19 y Hallazgo 3 (H2, H10) → Satisface `N-05`.
- **Estado Actual:** **Implementado (Corte Vertical 2 — listo para pruebas en celular).** Alta/eliminación offline-first en SQLite con `AddRecommendationModal` y vinculación automática a carátulas del catálogo.

## 2. Alcance
- **Incluye:**
  - Listado dinámico de `social_recommendations` desde `expo-sqlite` en la pantalla `Inicio`, con subtítulo *"Series que te sugirieron amigos o viste en redes"* y tarjetas con origen (`"Vía Fran"`, `"Vía Fabiola"`, `"Vía Camilo"`).
  - Botón con microcopia explícita **`+ Añade tu recomendación`** que abre modal/pantalla de alta (título, recomendado por, nota opcional).
  - Validación de campos obligatorios, inserción parametrizada en SQLite y eliminación de recomendaciones propias.
  - Al tocar una tarjeta vinculada a una serie del catálogo, navegar directamente a `Resultados`.
- **No Incluye:**
  - Sincronización en la nube o envío de recomendaciones a otros usuarios (cuentas fuera de alcance).

## 3. Requisitos y Aceptación
- **Requisitos Satisfechos:** `RF-10`, `RF-11`, `RNF-SEC-02`, `RNF-OFF-01`
- **Criterios de Aceptación:**
  - **AC-11 (Listado social con contexto):** *Al* abrir `Inicio`, *entonces* se muestra la sección `Recomendadas` con su subtítulo orientador y las tarjetas seed ordenadas por fecha con su etiqueta `"Vía [persona]"`.
  - **AC-12 (Alta persistente offline):** *Cuando* el usuario pulsa `+ Añade tu recomendación`, ingresa `"Severance"` y `"Vía Martín"` y guarda en modo avión, *entonces* la tarjeta aparece inmediatamente y persiste tras cerrar y reabrir la app.

## 4. Justificación de Priorización
- **Valor:** Conecta el origen real del descubrimiento (amigos/redes) con el flujo de decisión por tiempo.
- **Aprendizaje:** Valida la microcopia corregida del Hallazgo 3 (única duda reiterada en la prueba con Francisca C.).
- **Riesgo:** Bajo; se apoya en `expo-sqlite` ya configurado en `PBI-01`.
- **Dependencias:** Requiere `PBI-01`.
- **Estimación Preliminar:** `3 Puntos de Historia`.
