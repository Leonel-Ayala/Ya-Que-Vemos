# SPIKE-01: Base Expo Go en Celular Físico y Validación Real de Deep Links

## 1. Definición del Ítem
- **ID:** `SPIKE-01`
- **Título:** Fundación Mobile-First (Expo Go + Tokens v2.0) y Validación Real de *Deep Links*
- **Tipo:** SPIKE Técnico (Investigación / Fundación Arquitectónica)
- **Corte Vertical:** **Corte 1 (MVP E2E)**
- **Historia de Usuario (Valor):** *Como equipo de desarrollo, queremos validar la app en un celular físico con Expo Go y probar redirecciones HTTPS reales hacia las 5 plataformas de streaming para mitigar riesgos técnicos antes de construir las pantallas.*
- **Evidencia y Necesidad:** Derivado de `RES-03` (prueba en celular desde el Día 1) y `ADR-02` (viabilidad real de *deep linking*).
- **Estado Actual:** **Implementado (Corte Vertical 1 — listo para validación en celular físico).** Base Expo SDK 58 + TypeScript + Expo Router + tokens v2.0 + `expo-sqlite` listos; resta ejecutar la prueba manual de *deep links* en tu celular físico con Expo Go.

## 2. Alcance
- **Incluye:**
  - Inicializar proyecto React Native + Expo + TypeScript + Expo Router (sin pantallas definitivas aún).
  - Cargar fuentes `Montserrat` y `Roboto` y definir `theme/tokens.ts` con la paleta exacta de la Guía de Estilo v2.0.
  - Configurar `expo-sqlite` base y verificar arranque en celular físico con **Expo Go** (`npx expo start` / `--tunnel`).
  - Ejecutar pruebas manuales de `Linking.openURL` con URLs HTTPS (Nivel 1/2/3) hacia Netflix, Prime Video, Disney+, Max y Crunchyroll y documentar el comportamiento observado en Android/iOS.
- **No Incluye:**
  - Pantallas completas del flujo (corresponden a `PBI-01`–`PBI-03`).
  - Integración con TMDB API o BFF Proxy (`PBI-06`).
  - Build instalable `.apk`/`.ipa` en EAS (`PBI-07`).

## 3. Requisitos y Aceptación
- **Requisitos Satisfechos:** `RNF-SEC-01`, `RES-02`, `RES-03`
- **Criterios de Aceptación:**
  - **AC-S01 (Expo Go en celular):** *Dado* el proyecto recién inicializado en Windows, *cuando* se ejecuta `npx expo start` (o `--tunnel`) y se escanea el QR con Expo Go, *entonces* la app carga sin errores mostrando las fuentes `Montserrat` y `Roboto` y los colores de `theme/tokens.ts`.
  - **AC-S02 (Matriz de redirección real):** *Dada* una prueba desde el celular físico, *cuando* se invoca `Linking.openURL` para cada una de las 5 plataformas (con y sin app instalada), *entonces* queda documentado qué URL abre la app nativa y cuál degrada al navegador oficial sin errores no controlados.

## 4. Justificación de Priorización
- **Valor:** Desbloquea pruebas continuas en el celular físico durante todo el desarrollo.
- **Aprendizaje:** Confirma en la práctica cómo Android/iOS manejan los Universal Links / App Links de Netflix, Prime Video, Disney+, Max y Crunchyroll desde Expo Go.
- **Riesgo:** Mitiga de inmediato el mayor riesgo técnico del proyecto (enlaces rotos o incapacidad de probar en Windows).
- **Dependencias:** **Dependencia cero.** Pre-requisito directo para `PBI-01`, `PBI-02` y `PBI-03`.
- **Estimación Preliminar:** `0 puntos` (Spike *timeboxed*).
