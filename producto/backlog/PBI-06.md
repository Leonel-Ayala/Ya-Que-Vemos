# PBI-06: Catálogo Vivo (TMDB vía BFF Proxy) y Selector Multi-Temporada

## 1. Definición del Ítem
- **ID:** `PBI-06`
- **Título:** Integración de Catálogo Remoto (TMDB API v3 vía BFF Proxy, región `CL`) y Multi-Temporada
- **Corte Vertical:** **Corte 3 (Catálogo Vivo y Multi-Temporada)**
- **Historia de Usuario (Valor):** *HU-06 — Como usuario, quiero buscar cualquier serie real (no solo las precargadas) y cambiar entre sus temporadas para verificar disponibilidad en Chile (`CL`) y duración real de sus capítulos.*
- **Evidencia y Necesidad:** Evolución natural de `N-01`, `N-02`, `N-03` y `ADR-03` sin comprometer secretos (`RNF-SEC-02`).
- **Estado Actual:** **Implementado (Corte Vertical 3 — arquitectura híbrida Opción 3).** TVmaze en vivo funcionando hoy sin API key + caché SQLite offline-first + `bff-proxy/` (`server.mjs` y `cloudflare-worker.mjs`) listo para activar TMDB en español y `CL` cuando se agregue el token gratuito.

## 2. Alcance
- **Incluye:**
  - BFF Proxy liviano (Cloudflare Workers / Vercel Edge) que guarda la API key de TMDB como secreto de servidor, aplica caché y *rate limiting*, y expone endpoints mínimos para búsqueda, temporadas/episodios y `watch/providers` filtrado a `CL`.
  - Adaptador `TmdbBffCatalogAdapter` implementando `CatalogRepository`, con caché en `expo-sqlite` para seguir operando offline sobre series ya consultadas.
  - Atribución visible a TMDB y JustWatch según sus términos de uso.
  - Selector de temporada en `¿Cuánto Tiempo Tienes?` para consultar T1, T2, …, Tn.
- **No Incluye:**
  - *Scraping* de plataformas para obtener IDs de episodio (`RES-01`). En títulos sin `episode_deep_url` curado, `DeepLinkResolver` usa automáticamente Nivel 2/3 (`ADR-02`).

## 3. Requisitos y Aceptación
- **Requisitos Satisfechos:** `RF-01`–`RF-07`, `RNF-SEC-02`, `RNF-PERF-01`
- **Criterios de Aceptación:**
  - **AC-14 (Cero llaves en el cliente):** *Al* inspeccionar el bundle móvil y el repositorio, *entonces* no existe ninguna API key de TMDB hardcodeada; todas las peticiones pasan por HTTPS hacia el BFF Proxy.
  - **AC-15 (Resiliencia y multi-temporada):** *Cuando* el usuario busca una serie real y cambia a `Temporada 2`, *entonces* se muestran las 5 plataformas (no disponibles en `disabled`), se recalculan duraciones reales y si se pierde conexión se usa el caché local o mensaje claro de red.

## 4. Justificación de Priorización
- **Valor:** Pasa de un *seed* curado a un catálogo prácticamente ilimitado en Chile (`CL`).
- **Aprendizaje:** Valida latencia real del BFF, cobertura de `runtime` de episodios y calidad de `watch/providers` en `CL`.
- **Riesgo:** Aísla el riesgo de red y secretos en un corte posterior, sin frenar el MVP.
- **Dependencias:** Requiere `PBI-01`, `PBI-02`, `PBI-03` y cuenta/API key gratuita de TMDB.
- **Estimación Preliminar:** `5 Puntos de Historia`.
