# `PBI-11`: Mis Plataformas Contratadas (Local + Supabase RLS + Priorización)

- **Tipo:** Feature Slice (Dominio + Persistencia SQLite + Migración Supabase RLS + UI)
- **Esfuerzo estimado:** `3 pts`
- **Estado:** Implementado en rama `feat/pbi-11-mis-plataformas-contratadas` (pendiente de prueba en dispositivo y PR)
- **Requisitos e invariantes vinculados:** `INV-01` (`ADR-05`), `INV-04`, `RNF-OFF-01`, `RNF-SEC-02`, `RNF-USA-01`
- **Rama Git:** `feat/pbi-11-mis-plataformas-contratadas`

---

## 1. Historia de Usuario

> **Como** usuario de **Ya, ¿Qué Vemos?**,
> **quiero** indicar cuáles de las 8 plataformas legales en Chile tengo contratadas (o uso gratis),
> **para** que la app priorice y resalte primero los títulos que puedo ver sin pagar extra, **sin ocultar nunca** las plataformas restantes.

---

## 2. Criterios de Aceptación

- [x] Dominio puro `src/domain/subscribedPlatforms.ts`: validación estricta contra las 8 plataformas legales (`ALL_LEGAL_PLATFORM_IDS`), deduplicación, orden canónico, toggle puro y ordenamiento/filtrado estable de resultados.
- [x] Persistencia local *offline-first* en `expo-sqlite` (`user_preferences` con clave `subscribed_platforms`), limpiándose al cerrar sesión para evitar fuga de datos entre cuentas.
- [x] Migración Supabase `add_subscribed_platforms_to_profiles`: columna `public.profiles.subscribed_platforms text[] NOT NULL DEFAULT '{}'::text[]` con `CHECK` restringiendo únicamente valores legales y máximo 8 elementos, protegida por RLS existente (`TO authenticated`, `(select auth.uid()) = user_id`).
- [x] Sincronización bidireccional en `syncService.ts` y `syncRules.ts` (`syncDownUserData` + `pushProfile`).
- [x] Selector táctil `Mis plataformas contratadas` en `app/watchlist.tsx` con áreas táctiles `≥ 48 dp`, `accessibilityRole="switch"`, botón `Limpiar selección` y mensaje de transparencia sobre `INV-01`.
- [x] En `app/results.tsx`: priorización estable automática de resultados disponibles en tus plataformas, botón toggle `Filtrar por mis plataformas (N)` y resaltado verde menta (`✓ `) en los badges propios.
- [x] En `PlatformSelector.tsx` y `app/series/[id].tsx`: badge `Tuya ✓` en plataformas disponibles y contratadas + resumen `"Disponible en tus plataformas: ..."`, manteniendo **siempre las 8 plataformas visibles** y las no disponibles en estado `disabled` (`INV-01`).
- [x] Pruebas unitarias y de componente (`subscribedPlatforms.test.ts`, `syncRules.test.ts`, `PlatformSelector.test.tsx`).

---

## 3. Verificación Ejecutada

- Supabase MCP `get_advisors(type="security")`: 0 hallazgos en tablas/RLS.
- `npm run typecheck` (`tsc --noEmit`).
- `npm test -- --watchAll=false`.
- `npx expo export --platform android`.
