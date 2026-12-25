# PBI-08: Cuentas de Usuario (Supabase Auth), Aislamiento RLS y Sincronización Cloud

## 1. Definición del Ítem
- **ID:** `PBI-08`
- **Título:** Autenticación Email/Contraseña con Supabase, Perfil, Aislamiento RLS y Sincronización *Offline-First*
- **Corte Vertical:** **Corte 5 (Cuentas en la Nube y Sincronización Multidispositivo)**
- **Historia de Usuario (Valor):** *HU-08 — Como usuario que usa la app en distintos dispositivos, quiero crear una cuenta y sincronizar mi lista Para Ver, recomendaciones y tiempo habitual sin que mis datos se mezclen con los de otras cuentas.*
- **Estado Actual:** **Implementado en `feat/pbi-08-auth-supabase-sync` — PR #4 listo para revisión.**

## 2. Alcance
- **Incluye:**
  - Cliente Supabase en `ya-que-vemos-app/src/data/supabaseClient.ts` usando únicamente variables públicas (`EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`).
  - Almacenamiento de sesión en SQLite (`auth_storage`) y gestión global en `src/context/AuthContext.tsx`.
  - Pantalla `app/auth.tsx` (Iniciar sesión / Crear cuenta / Editar nombre / Sincronizar ahora / Cerrar sesión).
  - Reglas puras y tests unitarios (`src/domain/authRules.ts`, `src/domain/syncRules.ts`).
  - Sincronización *offline-first* (`src/data/syncService.ts`) de `profiles.default_trip_min`, `social_recommendations` y `watchlist_items` (con *soft delete* vía `deleted_at`).
  - Limpieza local al cerrar sesión / cambiar de cuenta para evitar cruces en el mismo teléfono.
  - Preservación del modo invitado (offline, sin cuenta obligatoria) e **importación opcional en 1 toque** de guardados locales del invitado al iniciar sesión o crear cuenta (sin duplicados ni inclusión de recomendaciones *seed*).
- **No Incluye:**
  - Inicio de sesión social (Google/Apple OAuth) ni recuperación de contraseña por correo con *deep link* nativo.

## 3. Requisitos y Criterios de Aceptación
- **ADRs Vinculados:** `ADR-04`, `ADR-06`
- **Criterios de Aceptación:**
  - **AC-18 (Auth seguro sin romper modo offline):** *Cuando* el usuario no tiene sesión o no hay conexión, la app sigue funcionando en modo invitado local; *cuando* inicia sesión o se registra con Email/Contraseña válidos, accede a su cuenta sincronizada.
  - **AC-19 (Aislamiento real por usuario):** *Cuando* dos cuentas distintas se crean y guardan elementos en `Para Ver`, `Recomendadas` y `default_trip_min`, RLS en Supabase garantiza que cada usuario solo ve y modifica sus propias filas, y cerrar sesión limpia los datos privados locales.
  - **AC-20 (Sincronización bidireccional):** *Cuando* un usuario autenticado agrega/elimina un elemento o cambia su tiempo habitual en un celular y sincroniza en otro equipo con la misma cuenta, los cambios aparecen reflejados.

## 4. Verificación
- `npm run typecheck`: **0 errores**
- `npm test -- --watchAll=false`: **10 suites / 39 tests passed** (incluye `authRules.test.ts` y `syncRules.test.ts`)
- `npx expo export --platform android`: **OK (`1291` módulos, `3.6 MB` HBC, `31` assets)**
- `node --check bff-proxy/server.mjs; node --check bff-proxy/cloudflare-worker.mjs`: **OK**
- Pendiente: prueba real en dispositivo con 2 cuentas distintas para validar aislamiento RLS y sincronización.
