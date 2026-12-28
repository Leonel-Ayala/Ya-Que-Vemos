# Plan de Cortes Verticales y Product Backlog (`producto/plan-cortes-verticales.md`)

Este documento organiza la implementación de **Ya, ¿Qué Vemos?** por **Cortes Verticales (*Vertical Slices*)**: cada corte entrega funcionalidad real de extremo a extremo (UI móvil + lógica de dominio + datos + pruebas), evitando construir capas aisladas que no se puedan probar en el celular.

---

## 1. Objetivo del Primer Corte Vertical (MVP E2E)

**Hipótesis de valor y aprendizaje:** comprobar en un celular físico que un usuario puede pasar de buscar una serie a identificar en qué plataformas está (viendo también las no disponibles en estado `disabled`), filtrar qué capítulos **caben completos** en su trayecto real, revisar el detalle del episodio y abrir la plataforma oficial mediante una redirección segura en cascada, **todo con una sola mano, alto contraste y sin tráilers automáticos**.

### Alcance del Corte Vertical 1 (`13 pts` + `SPIKE-01`)

| Orden | Ítem | Tipo | Puntos | Resultado E2E demostrable en el celular |
| --- | --- | --- | --- | --- |
| 0 | [`SPIKE-01`](backlog/SPIKE-01.md) | Spike Técnico | `0 pts` | App Expo Go corriendo en tu celular + tokens/fuentes Guía v2.0 + prueba real de `Linking.openURL` en las 5 plataformas. |
| 1 | [`PBI-01`](backlog/PBI-01.md) | Feature Slice | `5 pts` | `Inicio` (búsqueda) → `Resultados` con sinopsis breve y las **5 plataformas siempre visibles** (habilitadas + `disabled`). |
| 2 | [`PBI-02`](backlog/PBI-02.md) | Feature Slice | `5 pts` | `¿Cuánto Tiempo Tienes?` con *slider* + chips (`30m`, `45m`, `60m`, `90m`), contexto persistente y lista `Te alcanzan:`. |
| 3 | [`PBI-03`](backlog/PBI-03.md) | Feature Slice | `3 pts` | `Capítulo Al Detalle` con etiqueta plana de plataforma, indicador dinámico de tiempo y `Reproducir Ahora` vía `DeepLinkResolver` (L1→L2→L3). |

---

## 2. Hoja de Ruta Completa (Cortes Verticales 1–5 y Evolución)

| Corte | Nombre | Ítems | Esfuerzo | Incremento de Valor |
| --- | --- | --- | --- | --- |
| **Corte 1 (MVP E2E)** | *Flujo Central de Decisión y Redirección* | `SPIKE-01`, `PBI-01`, `PBI-02`, `PBI-03` | `13 pts` | Flujo completo real en celular usando *seed* curado en SQLite (`offline-first`). |
| **Corte 2** | *Capa Social y Guardado Local* | `PBI-04`, `PBI-05` | `6 pts` | `Recomendadas` sociales (*"Vía..."*) + `+ Añade tu recomendación` + lista `Para Ver` persistida en SQLite. |
| **Corte 3** | *Catálogo Vivo y Multi-Temporada* | `PBI-06` | `5 pts` | Búsqueda viva vía **TMDB API v3 + BFF Proxy** (`watch/providers` en `CL`, sin API keys en app) + selector de temporadas. |
| **Corte 4** | *Pulido Visual, Accesibilidad y Distribución* | `PBI-07` | `3 pts` | Ajuste fino con `.penpot`, tiempo por defecto configurable, auditoría a11y/contraste y build instalable EAS (`preview`). |
| **Corte 5** | *Cuentas en la Nube y Sincronización RLS* | `PBI-08` | `5 pts` | Auth Email/Contraseña con Supabase (`sa-east-1`), aislamiento RLS por usuario y sincronización *offline-first* de `Para Ver`, `Recomendadas` y `default_trip_min`. |
| **Evolución Deep Links** | *Enlaces Directos Nivel 2 Automáticos* | `PBI-09` | `3 pts` | *(Rama estacionada)* Resolución automática de fichas oficiales por país (`CL`) en `bff-proxy` (TMDB + Wikidata + Streaming Availability API). |
| **Evolución Marca** | *Identidad Visual, Ícono Oficial y Splash* | `PBI-10` | `2 pts` | *(PR #6)* Assets nativos iOS/Android/Web derivados del isotipo oficial (`#026897`), splash screen y `BrandMark` en `Inicio` y `Tu Cuenta`. |
| **Evolución Personal** | *Mis Plataformas Contratadas* | `PBI-11` | `3 pts` | *(Rama actual)* Selector de las 8 plataformas legales (SQLite + `profiles.subscribed_platforms` en Supabase RLS), resaltado `Tuya ✓` en `Ficha de Serie` y priorización/filtro en `Resultados` (`INV-01`). |
| **Evolución Progreso** | *Capítulos Vistos y Siguiente Sugerido* | `PBI-12` | `3 pts` | *(Pendiente)* Marcado `"Visto ✓"` por capítulo en SQLite + `public.watched_episodes` en Supabase RLS y detección automática del próximo capítulo (`INV-02`). |
| **Evolución Social** | *Compartir por WhatsApp / Redes* | `PBI-13` | `2 pts` | *(Pendiente)* Botón nativo `Compartir` (`Share.share`) en `Ficha de Serie` y `Capítulo Al Detalle` con mensaje formateado listo para enviar. |

**Total estimado del backlog (`PBI-01`–`PBI-13`):** `45 Puntos de Historia` + `SPIKE-01` (*timeboxed*).

---

## 3. Exclusiones Justificadas del Corte Vertical 1

| Ítem Excluido del Corte 1 | Corte Asignado | Justificación | Impacto en la Validación del Corte 1 |
| --- | --- | --- | --- |
| **`PBI-04`: `Recomendadas` sociales y alta manual** | Corte 2 | Permite concentrar el primer esfuerzo en resolver la búsqueda, la matriz de plataformas y el motor de tiempo. | La pantalla `Inicio` ya muestra la barra de búsqueda y tarjetas de ejemplo (lectura) si se desea navegar rápido hacia *Dark*. |
| **`PBI-05`: Lista `Para Ver` (`Guardar`)** | Corte 2 | No bloquea la hipótesis principal (elegir capítulo que cabe y abrirlo en streaming). | El botón secundario `Guardar` se reserva con menor peso visual (cumpliendo la jerarquía de Maqueta 4) o muestra `"Disponible en Corte 2"` / estado pendiente. |
| **`PBI-06`: Catálogo vivo TMDB + BFF Proxy** | Corte 3 | Introducir red externa, despliegue de proxy y caché desde el inicio retrasaría el flujo E2E y dificultaría pruebas offline. | Se usa el *seed* local curado en `expo-sqlite` bajo la interfaz `CatalogRepository` (`ADR-03`). |
| **`PBI-07`: Ajuste fino `.penpot` y EAS Build** | Corte 4 | Expo Go cubre pruebas reales desde el Día 1 y la Guía v2.0 ya define paleta, tipografías y reglas DO/DON'T. | Ninguno para validar usabilidad funcional y *deep linking*. |

---

## 4. Trazabilidad Preliminar (`Corte → PBI → RF/RNF → ADR`)

| Corte | Ítem | Requisitos Satisfechos | ADRs Vinculados |
| --- | --- | --- | --- |
| Corte 1 | `SPIKE-01` | `RNF-SEC-01`, `RES-03` | `ADR-01`, `ADR-02` |
| Corte 1 | `PBI-01` | `RF-01`, `RF-02`, `RF-03`, `RF-04`, `RF-05`, `RNF-PERF-01`, `RNF-ACC-01`, `RNF-OFF-01` | `ADR-03`, `ADR-04`, `ADR-05` |
| Corte 1 | `PBI-02` | `RF-06`, `RF-07`, `RNF-PERF-01`, `RNF-USA-01`, `RNF-ACC-01` | `ADR-04` |
| Corte 1 | `PBI-03` | `RF-08`, `RF-09`, `RNF-SEC-01`, `RNF-USA-02`, `RNF-ACC-01` | `ADR-02` |
| Corte 2 | `PBI-04` | `RF-10`, `RF-11`, `RNF-SEC-02`, `RNF-OFF-01` | `ADR-04` |
| Corte 2 | `PBI-05` | `RF-12`, `RNF-SEC-02`, `RNF-OFF-01` | `ADR-04` |
| Corte 3 | `PBI-06` | `RF-01`–`RF-07`, `RNF-SEC-02`, `RNF-PERF-01` | `ADR-03` |
| Corte 4 | `PBI-07` | `RNF-ACC-01`, `RNF-USA-01`, `RNF-PRIV-01`, `RES-02` | `ADR-01` |
| Corte 5 | `PBI-08` | `RF-13`, `RF-10`–`RF-12`, `RNF-SEC-02`, `RNF-OFF-01`, `RNF-PRIV-01` | `ADR-04`, `ADR-06` |
| Deep Links | `PBI-09` | `RF-09`, `RNF-SEC-01`, `INV-03` | `ADR-02` |
| Marca | `PBI-10` | `RNF-USA-01`, `RNF-PRIV-01`, `INV-04` | `ADR-01` |
| Mis Plataformas | `PBI-11` | `RF-14`, `INV-01`, `INV-04`, `RNF-OFF-01`, `RNF-SEC-02` | `ADR-04`, `ADR-05`, `ADR-06` |
| Progreso | `PBI-12` | `RF-15`, `INV-02`, `INV-04`, `RNF-OFF-01`, `RNF-SEC-02` | `ADR-04`, `ADR-06` |
| Compartir | `PBI-13` | `RF-16`, `INV-04`, `RNF-USA-01`, `RNF-PRIV-01` | `ADR-01` |
