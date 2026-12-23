# Arquitectura del Sistema (`docs/arquitectura.md`)

**Producto:** Ya, ¿Qué Vemos?  
**Pila Tecnológica:** React Native + Expo (Managed) + TypeScript + Expo Router + `expo-sqlite` + Jest (con integración futura a TMDB API v3 vía BFF Proxy en Corte 3).

---

## 1. Estilo Arquitectónico y Justificación

**Ya, ¿Qué Vemos?** adopta una **arquitectura móvil por capas con puertos/repositorios y estrategia *offline-first* local**.

- Separa la **lógica de dominio pura** (filtrado por tiempo exacto, matriz de visibilidad de plataformas y resolución segura de *deep links*) de la capa de presentación React Native y de las fuentes de datos.
- Permite que el **Corte Vertical 1** funcione 100 % en local con un *seed* determinístico en SQLite y, en el **Corte Vertical 3**, intercambiar o complementar el origen de catálogo hacia **TMDB API v3 (vía BFF Proxy)** sin reescribir pantallas ni reglas de negocio.
- Evita backend complejo en las primeras iteraciones, minimizando costo operacional, superficie de ataque y latencia en trayectos con señal intermitente.

---

## 2. Diagrama de Capas y Componentes

```mermaid
flowchart TD
    subgraph UI ["Capa Presentación: React Native + Expo Router + Tokens v2.0"]
        S1["Inicio (Búsqueda + Recomendadas)"]
        S2["Resultados (Sinopsis + 5 Plataformas / disabled)"]
        S3["Filtro de Tiempo (Slider + Chips 30/45/60/90m)"]
        S4["Capítulo Al Detalle (CTA Reproducir Ahora + Guardar)"]
        S5["Lista Para Ver / Alta Recomendación (Corte 2)"]
    end

    subgraph Domain ["Capa Dominio Pura (TypeScript sin dependencias UI)"]
        D1["PlatformAvailabilityService (INV-01: siempre 5 plataformas)"]
        D2["TimeFilterEngine (duración <= tiempo)"]
        D3["DeepLinkResolver (Cascada L1/L2/L3 + Allowlist HTTPS)"]
    end

    subgraph Data ["Capa Datos / Repositorios (Puertos y Adaptadores)"]
        R1["CatalogRepository (interface)"]
        R2["LocalSeedCatalogAdapter (Corte 1)"]
        R3["TmdbBffCatalogAdapter (Corte 3)"]
        R4["LocalStoreRepository (expo-sqlite)"]
    end

    subgraph External ["Capa Dispositivo y Servicios Externos"]
        E1[("SQLite Local (offline-first)")]
        E2["BFF Proxy HTTPS (Cloudflare/Vercel - Corte 3)"]
        E3["TMDB API v3 + watch/providers CL"]
        E4["SO Linking (Universal Links / App Links)"]
        E5["Apps Oficiales (Netflix, Prime, Disney+, Max, Crunchyroll)"]
    end

    S1 --> R1
    S1 --> R4
    S2 --> D1
    S2 --> R1
    S3 --> D2
    S4 --> D3
    S4 --> R4
    S5 --> R4

    R1 -.-> R2
    R1 -.-> R3
    R2 --> E1
    R4 --> E1
    R3 --> E2
    E2 --> E3
    D3 --> E4
    E4 --> E5
```

---

## 3. Modelo de Datos (`expo-sqlite` Local)

```mermaid
erDiagram
    PLATFORMS ||--o{ SERIES_PLATFORM_AVAILABILITY : "ofrece"
    SERIES ||--o{ SERIES_PLATFORM_AVAILABILITY : "disponible_en"
    SERIES ||--o{ SEASONS : "contiene"
    SEASONS ||--o{ EPISODES : "incluye"
    EPISODES ||--o{ EPISODE_PLATFORM_LINKS : "enlaza_en"
    PLATFORMS ||--o{ EPISODE_PLATFORM_LINKS : "destino"
    SERIES ||--o{ SOCIAL_RECOMMENDATIONS : "sugerida_como"
    SERIES ||--o{ WATCHLIST_ITEMS : "guardada_en"
    EPISODES ||--o{ WATCHLIST_ITEMS : "cap_opcional"

    PLATFORMS {
        text id PK "netflix | prime | disney | max | crunchyroll"
        text name "Nombre visible"
        text allowed_host "Host HTTPS oficial en allowlist"
        text search_url_template "Template HTTPS de búsqueda (L3)"
        integer sort_order "Orden fijo en pantalla"
    }
    SERIES {
        text id PK "UUID o tmdb:<id>"
        text title "Título principal"
        text normalized_title "Sin tildes/minúsculas para búsqueda"
        text genres "Ej. Ciencia Ficción • Thriller"
        integer total_seasons
        text synopsis_short "Sinopsis breve 2-3 líneas"
        integer avg_episode_min "Duración promedio (min)"
        text source "seed | tmdb"
        integer updated_at "Epoch ms"
    }
    SERIES_PLATFORM_AVAILABILITY {
        text series_id PK, FK
        text platform_id PK, FK
        text region PK "Por defecto CL"
        integer is_available "1=habilitada, 0=disabled"
        text series_deep_url "URL ficha serie (L2, nullable)"
        integer verified_at "Epoch ms"
    }
    SEASONS {
        text id PK
        text series_id FK
        integer season_number
        text title
    }
    EPISODES {
        text id PK
        text season_id FK
        integer episode_number
        text title
        integer duration_min "Duración real exacta en minutos"
        text synopsis "Sinopsis breve del capítulo"
    }
    EPISODE_PLATFORM_LINKS {
        text episode_id PK, FK
        text platform_id PK, FK
        text episode_deep_url "URL exacta capítulo (L1, nullable)"
        integer is_verified "1=verificado manualmente/partner"
    }
    SOCIAL_RECOMMENDATIONS {
        text id PK
        text series_id FK "Nullable si aún no vinculada"
        text series_title
        text recommended_by "Ej. Fran, Fabiola, Camilo"
        text note "Opcional"
        integer created_at "Epoch ms"
    }
    WATCHLIST_ITEMS {
        text id PK
        text series_id FK
        text episode_id FK "Nullable"
        text platform_id FK "Nullable"
        integer saved_at "Epoch ms"
    }
    USER_PREFERENCES {
        text key PK "default_trip_min | region"
        text value "Ej. 60 | CL"
        integer updated_at "Epoch ms"
    }
```

### Reglas del modelo de datos
- **Integridad de plataformas (`platforms`):** la tabla se inicializa con exactamente las 5 plataformas (`netflix`, `prime`, `disney`, `max`, `crunchyroll`) ordenadas por `sort_order`.
- **Cálculo de disponibilidad (`PlatformAvailabilityService`):** hace un `LEFT JOIN` conceptual desde `platforms` hacia `series_platform_availability` (filtrado por `region = 'CL'`). Si no existe fila o `is_available = 0`, el servicio retorna obligatoriamente `status: 'disabled'`.
- **Búsqueda insensible a tildes y mayúsculas:** `normalized_title` se indexa localmente para cumplir `RNF-PERF-01` (`p95 ≤ 150 ms`).
- **Tolerancia a enlaces incompletos:** `series_deep_url` y `episode_deep_url` son *nullable* por diseño; `DeepLinkResolver` desciende automáticamente al siguiente nivel sin fallar.

---

## 4. Invariantes del Sistema

1. **`INV-01` — Visibilidad Total de Plataformas:** en `Resultados`, la cantidad de plataformas renderizadas es siempre igual al total configurado (`5`). Ninguna plataforma no disponible se oculta; se marca con `status: 'disabled'`, borde punteado claro y `accessibilityState={{ disabled: true }}` (`ADR-05`).
2. **`INV-02` — Exactitud del Filtro de Tiempo:** un capítulo se clasifica como *disponible* (`cabe completo`) **si y solo si** `episode.duration_min <= selectedMinutes`. Los capítulos excedidos siguen siendo visibles en Rojo Coral (`#FF8FA3`) con borde punteado para preservar la conciencia del orden de la temporada.
3. **`INV-03` — Redirección Segura por Allowlist:** ninguna URL se pasa a `Linking.openURL` sin verificar: (a) esquema `https:`, (b) host exacto dentro de `platforms.allowed_host`, y (c) codificación segura de query (`encodeURIComponent`) (`ADR-02`).
4. **`INV-04` — Cero Estímulos Invasivos:** ninguna pantalla monta reproductores de video embebidos, tráilers con `autoplay` ni emisión de audio automático.
5. **`INV-05` — Jerarquía Visual y Contraste v2.0:** el relleno sólido Azul Océano (`#026897`) con texto Blanco Hielo (`#EDF8FF`) se reserva exclusivamente a navegación y al CTA primario `Reproducir Ahora`; la etiqueta de plataforma en `Capítulo Al Detalle` es texto/badge plano sin apariencia de botón; todo par texto/fondo cumple WCAG AA (`≥ 4.5:1`).
6. **`INV-06` — Privacidad Mínima y Operación Offline:** la app nunca solicita credenciales de streaming ni permisos invasivos (cámara/GPS/contactos), y mantiene operativos búsqueda local, filtro de tiempo, `Recomendadas` y `Para Ver` en modo avión.

---

## 5. Registro de Decisiones Arquitectónicas (ADR) Vigentes

- [`ADR-01`](adr/ADR-01-stack-mobile-first-expo-rn.md): Stack Mobile-First con React Native, Expo y TypeScript.
- [`ADR-02`](adr/ADR-02-deep-linking-plataformas-streaming.md): Viabilidad técnica y estrategia en cascada para *deep linking* a capítulos exactos.
- [`ADR-03`](adr/ADR-03-fuente-catalogo-y-disponibilidad.md): Fuente de catálogo progresiva (Seed local curado → TMDB API v3 vía BFF Proxy).
- [`ADR-04`](adr/ADR-04-persistencia-local-offline-first.md): Persistencia local *offline-first* con `expo-sqlite`.
- [`ADR-05`](adr/ADR-05-plataformas-siempre-visibles-estado-disabled.md): Visibilidad obligatoria de todas las plataformas en estado `disabled`.

---

## 6. Límites Técnicos Conocidos

- **IDs de episodio cerrados:** no existe una API pública y legal que resuelva automáticamente `(serie, temporada, capítulo)` → URL exacta de reproducción en Netflix, Prime Video, Disney+, Max y Crunchyroll. La mitigación oficial es la cascada de 3 niveles documentada en [`ADR-02`](adr/ADR-02-deep-linking-plataformas-streaming.md).
- **Dependencia regional de catálogos:** la disponibilidad en `watch/providers` varía por país (MVP configurado en `CL`); títulos licenciados pueden cambiar de plataforma con el tiempo.
- **Tokens visuales finos pendientes del `.penpot`:** los espaciados exactos (`px/dp`), radios de borde, sombras, grosor del borde punteado y librería de íconos se ajustarán fino en el **Corte 4** (`PBI-07`) al contrastar directamente con el archivo `.penpot`.
