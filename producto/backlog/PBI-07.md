# PBI-07: Preferencias, Ajuste Fino `.penpot`, Accesibilidad y Build EAS

## 1. Definición del Ítem
- **ID:** `PBI-07`
- **Título:** Preferencias de Trayecto, Fidelidad Visual `.penpot`, Auditoría A11y y Build Instalable (`preview`)
- **Corte Vertical:** **Corte 4 (Pulido Visual, Accesibilidad y Distribución)**
- **Historia de Usuario (Valor):** *HU-07 — Como usuario frecuente, quiero que la app recuerde mi tiempo habitual de viaje y cuente con acabados visuales fieles, accesibilidad verificada y un instalable directo para pruebas externas.*
- **Evidencia y Necesidad:** Cierra los pendientes visuales de `00-resumen-ux-ui.md` §3 y la distribución fuera de Expo Go (`stack-tecnologico.md` §3).
- **Estado Actual:** **Pendiente de aprobación.**

## 2. Alcance
- **Incluye:**
  - Persistencia de `default_trip_min` en `user_preferences` (`expo-sqlite`) para preseleccionar el tiempo habitual del usuario (ej. `60m`).
  - Ajuste fino de espaciados (`dp`), radios de borde, sombras, grosor del borde punteado e iconografía contrastando con el archivo `.penpot`.
  - Auditoría de accesibilidad (tamaños táctiles `≥ 48 dp`, contraste WCAG AA `≥ 4.5:1`, `accessibilityLabel`/`accessibilityState` y soporte de fuente escalada).
  - Configuración de `eas.json` (`profile: preview`) para generar un `.apk` instalable de pruebas externas (opcionalmente añadiendo `<queries>` en `AndroidManifest.xml` para Android 11+).
- **No Incluye:**
  - Publicación en tiendas oficiales (Google Play / App Store) con firma comercial.

## 3. Requisitos y Aceptación
- **Requisitos Satisfechos:** `RNF-ACC-01`, `RNF-USA-01`, `RNF-PRIV-01`, `RES-02`
- **Criterios de Aceptación:**
  - **AC-16 (Preferencia persistente):** *Cuando* el usuario define su trayecto habitual en `45m` y reinicia la app, *entonces* `¿Cuánto Tiempo Tienes?` inicia preseleccionado en `45m`.
  - **AC-17 (Auditoría visual y de permisos):** *La* auditoría confirma cumplimiento de los pares de contraste de Guía v2.0, ausencia de permisos invasivos y generación exitosa del build `preview` en EAS.

## 4. Justificación de Priorización
- **Valor:** Pulido final y facilidad de distribución a evaluadores externos sin depender de Expo Go.
- **Aprendizaje:** Permite repetir pruebas *Think Aloud* con usuarios reales sobre un instalable independiente.
- **Riesgo:** Bajo; se ejecuta cuando el flujo funcional y el catálogo vivo ya están estables.
- **Dependencias:** Requiere Cortes 1–3 estabilizados y revisión de tokens exactos en `.penpot`.
- **Estimación Preliminar:** `3 Puntos de Historia`.
