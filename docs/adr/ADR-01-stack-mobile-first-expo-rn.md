# ADR-01: Stack Mobile-First con React Native, Expo y TypeScript

- **Estado:** Propuesto (pendiente de aprobación — 2026-12-22)
- **Contexto:** **Ya, ¿Qué Vemos?** es una aplicación 100 % móvil pensada para usarse con una sola mano en traslados en bus (`RES-03`). El equipo trabaja en **Windows** y necesita instalar, visualizar y probar la app en su **celular físico desde el Día 1**, además de abrir apps nativas de streaming mediante *deep links* reales.
- **Alternativas evaluadas:**
  - *PWA (Web móvil):* fácil de abrir por URL, pero débil en redirecciones app-to-app y almacenamiento *offline-first* confiable en iOS.
  - *Flutter:* buen rendimiento nativo, pero añade curva de Dart y desde Windows no permite probar en iOS sin macOS ni compilación local.
  - *React Native CLI puro:* requiere Android Studio, Gradle y configuración nativa desde el inicio, ralentizando la entrega del Corte Vertical 1.
  - *React Native + Expo (Managed Workflow) + TypeScript:* permite ejecutar `npx expo start` / `--tunnel`, escanear el QR con **Expo Go** (Android e iOS) y usar `expo-sqlite`, `expo-router` y `Linking` nativo sin fricción.
- **Decisión:** Adoptar **React Native + Expo (Managed Workflow) + TypeScript (`strict: true`) + Expo Router** como stack móvil principal, reservando *EAS Build / Development Build* únicamente para cuando se requieran permisos o configuración nativa fuera de Expo Go (`Corte 4`).
- **Consecuencias:**
  - *Positivas:* pruebas reales en celular en minutos desde Windows; *Fast Refresh*; reaprovechamiento de conocimientos de React/TS; *deep links* y SQLite nativos desde el Corte 1.
  - *Negativas / Trade-offs:* en Expo Go sobre Android 11+ no se puede personalizar `<queries>` en `AndroidManifest.xml` para `Linking.canOpenURL`, por lo que `ADR-02` prioriza `Linking.openURL` con Universal Links / App Links HTTPS.
- **Evidencia / Verificación prevista:** `SPIKE-01` (arranque en celular físico vía Expo Go + fuentes `Montserrat`/`Roboto` + prueba de `Linking.openURL`).
