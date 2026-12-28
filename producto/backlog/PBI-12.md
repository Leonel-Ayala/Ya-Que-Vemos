# `PBI-12`: Progreso de Series ("Capítulos vistos")

- **Tipo:** Feature Slice (Dominio + Persistencia SQLite + Supabase RLS + UI)
- **Esfuerzo estimado:** `3 pts`
- **Estado:** `Pendiente` *(planificado — numeración actualizada para no colisionar con `PBI-10` Identidad de Marca ni `PBI-11` Mis Plataformas)*
- **Requisitos e invariantes vinculados:** `RF-15`, `INV-02`, `INV-04`, `RNF-OFF-01`, `RNF-SEC-02`, `RNF-USA-01`
- **ADRs vinculados:** `ADR-04`, `ADR-06`
- **Rama Git prevista:** `feat/pbi-12-capitulos-vistos`

---

## 1. Historia de Usuario

> **Como** usuario de **Ya, ¿Qué Vemos?**,
> **quiero** marcar los capítulos que ya vi en una serie y ver automáticamente cuál me toca a continuación,
> **para** no perder el hilo ni repetir episodios en mi próximo trayecto, tanto sin conexión como sincronizado entre dispositivos.

---

## 2. Alcance Técnico Previsto

- **Dominio puro (`src/domain/watchedProgress.ts`):** cálculo puro del próximo capítulo no visto por temporada/serie, porcentaje de avance y normalización de IDs.
- **SQLite local (*offline-first*):** nueva tabla `watched_episodes (episode_id TEXT PRIMARY KEY, series_id TEXT NOT NULL, watched_at INTEGER NOT NULL)`.
- **Supabase Postgres (migración con RLS estricto):** tabla `public.watched_episodes` con políticas `TO authenticated` y predicado `(select auth.uid()) = user_id` (`USING` y `WITH CHECK` en `UPDATE`), acceso `anon` revocado y columna `deleted_at` para borrado lógico multi-dispositivo.
- **Sincronización (`syncService.ts` / `localStoreRepository.ts`):** limpieza local al cerrar sesión para evitar fuga de datos entre cuentas y sincronización bidireccional automática.
- **UI:**
  - En `¿Cuánto Tiempo Tienes?` (`app/time-filter.tsx`): etiqueta `"Visto ✓"` en episodios ya completados (sin ocultarlos — `INV-02`) y destacado `"Siguiente capítulo"` sobre el próximo episodio no visto que cabe en el tiempo elegido.
  - En `Capítulo Al Detalle` (`app/episode/[id].tsx`): botón secundario `Marcar como visto` / `Visto ✓` (`≥ 48 dp`), sin competir visualmente con `Reproducir Ahora` (`INV-04`).

---

## 3. Criterios de Aceptación Verificables

- **`AC-PBI12-01`:** Desde `Capítulo Al Detalle`, el usuario puede marcar y desmarcar un episodio como `"Visto ✓"` en un toque (`≥ 48 dp`), actualizando su estado de inmediato en SQLite incluso sin conexión.
- **`AC-PBI12-02`:** En `¿Cuánto Tiempo Tienes?`, los episodios marcados aparecen identificados como `"Visto ✓"` y **siguen siendo visibles** junto al resto de la temporada (`INV-02`).
- **`AC-PBI12-03`:** La app identifica y destaca automáticamente el **siguiente capítulo no visto** de la serie para retomar rápido en el próximo trayecto.
- **`AC-PBI12-04`:** Con sesión iniciada en Supabase, el progreso se sincroniza en `public.watched_episodes` protegido por RLS estricto (aislamiento total entre usuarios, `anon` revocado y `0` alertas en `get_advisors`).
- **`AC-PBI12-05`:** Al cerrar sesión o cambiar de cuenta en el mismo celular, el progreso local privado se limpia para evitar filtración de datos entre usuarios.
- **`AC-PBI12-06`:** La jerarquía visual respeta `INV-04`: `Reproducir Ahora` se mantiene como único CTA en Azul Océano (`#026897`).
