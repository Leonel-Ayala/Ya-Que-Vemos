# ADR-06: Autenticación con Supabase, Aislamiento RLS y Sincronización *Offline-First*

- **Estado:** Aceptado (Corte Vertical 5 — `PBI-08`)
- **Fecha:** 2026-12-25
- **Contexto:** Los usuarios necesitan crear cuentas propias y sincronizar su lista `Para Ver`, sus recomendaciones sociales y su tiempo habitual de trayecto (`default_trip_min`) entre múltiples dispositivos, sin comprar ni administrar un servidor propio y sin perder la capacidad *offline-first*.

## Decisión

1. **Supabase Auth (Email + Contraseña) y PostgreSQL administrado (capa gratuita, región `sa-east-1`):**
   - Proyecto `ya-que-vemos` (`id`: `alhsvrorkqbqkfmrdzwd`).
   - La app móvil usa **exclusivamente** `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_...`). Nunca se expone `service_role`.
2. **Aislamiento estricto por usuario mediante Row Level Security (RLS):**
   - Tablas privadas en `public`: `profiles`, `social_recommendations`, `watchlist_items` (PK compuesta `(user_id, id)` en listas).
   - `REVOKE ALL` para `anon` y `public`; `GRANT` explícito a `authenticated`.
   - Políticas separadas para `SELECT`, `INSERT`, `UPDATE` (`USING` + `WITH CHECK`) y `DELETE` usando `TO authenticated` y `(select auth.uid()) = user_id`. Sin funciones `SECURITY DEFINER` en `public`.
3. **Persistencia de sesión y sincronización *offline-first* en SQLite:**
   - La sesión de Supabase Auth se almacena en la tabla local `auth_storage` de `expo-sqlite` (evitando el límite de 2048 bytes de SecureStore en Android y módulos nativos extra).
   - El **modo invitado sin cuenta** sigue funcionando localmente con SQLite.
   - Al **iniciar sesión**, se descargan los registros del `user_id` autenticado y se reemplazan los datos locales de usuario; al **cerrar sesión**, se limpian las filas privadas locales para evitar cualquier cruce de datos en dispositivos compartidos.

## Consecuencias

- **Positivas:** cero costo de servidor inicial, aislamiento garantizado a nivel de motor Postgres (no solo en la app), pruebas inmediatas desde cualquier red (4G/5G/Wi-Fi) y tolerancia a viajes sin conexión.
- **Compromisos:** cuando *Confirm email* está activo en Supabase Auth, se requiere configurar *deep linking* del correo o mantenerlo desactivado temporalmente durante pruebas internas.
