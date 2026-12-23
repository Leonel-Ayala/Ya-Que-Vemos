# ADR-03: Fuente de Catálogo y Disponibilidad Progresiva (Seed Local → TMDB vía BFF)

- **Estado:** Propuesto (pendiente de aprobación — 2026-12-22)
- **Contexto:** La app necesita metadatos de series (título, géneros, temporadas, sinopsis breve, duración exacta de cada capítulo) y disponibilidad por plataforma en Chile (`CL`). Depender de una API externa desde el primer día bloquearía el avance del flujo principal, agregaría gestión de secretos y dificultaría pruebas offline en bus.
- **Alternativas evaluadas:**
  - *Llamar a TMDB API directamente desde la app móvil:* expone la API key dentro del bundle compilado, violando `RNF-SEC-02`.
  - *Solo datos estáticos para siempre:* impide buscar series fuera de la lista curada.
  - *Puerto `CatalogRepository` con evolución en dos etapas (Seed Local → TMDB vía BFF Proxy):* desacopla la UI de la fuente de datos y protege credenciales.
- **Decisión:** Definir la interfaz **`CatalogRepository`**:
  - **Corte Vertical 1:** usar `LocalSeedCatalogAdapter` respaldado por SQLite con un *seed* curado y realista (incluyendo *Dark*, *Peaky Blinders*, *Breaking Bad* y títulos adicionales repartidos entre las 5 plataformas en `CL`, con sinopsis breves y duraciones exactas de episodios).
  - **Corte Vertical 3 (Híbrido — implementado):** `HybridCatalogRepository` consulta primero SQLite local (`seed` curado en español y caché offline), usa **`TmdbBffCatalogAdapter`** cuando `EXPO_PUBLIC_BFF_URL` está configurado (`bff-proxy/server.mjs` o `cloudflare-worker.mjs` con API key solo en servidor y `watch/providers` en `CL`), y utiliza **`TvmazeCatalogAdapter`** (sin API key) como catálogo vivo inmediato mientras no se active TMDB.
- **Consecuencias:**
  - *Positivas:* el Corte 1 se demuestra en días y funciona 100 % sin conexión; cero exposición de llaves en el cliente; transición limpia a catálogo real sin reescribir pantallas ni dominio.
  - *Negativas:* en el Corte 1 el usuario solo encuentra los títulos incluidos en el *seed* curado (mitigado documentándolo claramente y manteniendo `"No se hallaron coincidencias..."`).
- **Evidencia / Verificación prevista:** contrato común `CatalogRepository`, tests del adaptador local (`PBI-01`) y verificación del BFF sin llaves en el repositorio (`PBI-06`).
