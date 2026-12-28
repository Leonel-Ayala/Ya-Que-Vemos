# Ya, ¿Qué Vemos? — Aplicación Móvil Mobile-First

**Ya, ¿Qué Vemos?** es una aplicación móvil diseñada para eliminar la fatiga de decisión y optimizar el tiempo de descanso o traslado diario. Centraliza recomendaciones sociales, filtra qué capítulos **caben completos** en el tiempo real disponible del usuario, muestra siempre todas las plataformas de streaming (dejando las no disponibles en estado `disabled`, nunca ocultas) y redirige mediante una cascada segura de *deep linking* al capítulo o ficha oficial de la plataforma correspondiente.

> **Estado actual del proyecto:** **Cortes Verticales 1–5 en `main` (`PBI-01`–`PBI-08`)**, **`PBI-10` en PR #6** (`feat/pbi-10-marca-icono-splash`) y **`PBI-11` (Mis plataformas contratadas)** en rama `feat/pbi-11-mis-plataformas-contratadas` en [`ya-que-vemos-app/`](ya-que-vemos-app/) + [`bff-proxy/`](bff-proxy/) (Cloudflare Workers activo + Supabase Auth/RLS `sa-east-1`). *(La rama `feat/pbi-09-enlaces-directos-plataformas` permanece estacionada esperando API key gratuita de streaming).*

---

## Mapa Documental

| Área | Documento | Contenido |
| --- | --- | --- |
| **Base UX/UI** | [`00-resumen-ux-ui.md`](00-resumen-ux-ui.md) | Síntesis de Guía de Estilo v2.0, Flujo de Maquetas y Evaluación UX/UI (Nielsen + Think Aloud). |
| **Visión y Alcance** | [`producto/vision-alcance.md`](producto/vision-alcance.md) | Problema, visión, público objetivo, inclusiones/exclusiones y criterios de éxito. |
| **Requisitos** | [`producto/requisitos.md`](producto/requisitos.md) | Necesidades (`N-01`–`N-09`), requisitos funcionales (`RF-01`–`RF-16`) y revisión de calidad. |
| **Calidad y Seguridad** | [`producto/calidad-seguridad.md`](producto/calidad-seguridad.md) | Atributos `RNF`, restricciones `RES` y matriz de exposición, privacidad y desarrollo seguro. |
| **Stack Tecnológico** | [`docs/stack-tecnologico.md`](docs/stack-tecnologico.md) | Propuesta Mobile-First, comparativa y guía para probar en celular desde el Día 1 con Expo Go. |
| **Arquitectura** | [`docs/arquitectura.md`](docs/arquitectura.md) | Arquitectura por capas, diagramas Mermaid, modelo de datos, invariantes y registro de ADRs. |
| **ADRs** | [`docs/adr/`](docs/adr/) | Decisiones arquitectónicas clave (`ADR-01` a `ADR-06`), incluyendo *deep linking* y cuentas RLS. |
| **Cortes Verticales** | [`producto/plan-cortes-verticales.md`](producto/plan-cortes-verticales.md) | Plan incremental por *Vertical Slices*, exclusiones justificadas y trazabilidad preliminar. |
| **Product Backlog** | [`producto/backlog/`](producto/backlog/) | `SPIKE-01` y `PBI-01` a `PBI-13` priorizados de extremo a extremo. |

---

## Características Principales del Sistema

- **Búsqueda y sinopsis integradas (`PBI-01`):** ficha breve (2–3 líneas) en `Resultados` para decidir sin salir a buscar en Google.
- **Visibilidad total de plataformas (`ADR-05`, `INV-01`):** *progressive disclosure* en `Resultados` → `Ficha de Serie` (`app/series/[id].tsx`), mostrando siempre las **8 plataformas legales en Chile** (6 de suscripción: **Netflix, Prime Video, Disney+, Max, Crunchyroll, Paramount+** + 2 gratis con anuncios: **Mercado Play, Pluto TV**). Las no disponibles aparecen en estado `disabled` con borde punteado claro (nunca ocultas).
- **Filtro por tiempo real de trayecto (`PBI-02`):** *slider* continuo + chips de selección rápida (`30m`, `45m`, `60m`, `90m`) que clasifican qué capítulos caben completos (Verde Menta `#7DD3A5` + `▶`) frente a los que exceden el tiempo (Rojo Coral `#FF8FA3` + borde punteado).
- **Detalle limpio y *deep linking* seguro (`PBI-03`, `ADR-02`):** etiqueta plana de plataforma (sin apariencia de botón), jerarquía exclusiva del CTA `Reproducir Ahora` en Azul Océano (`#026897`) y redirección segura en cascada de 3 niveles con *allowlist* HTTPS oficial.
- **Recomendaciones sociales y lista `Para Ver` (`PBI-04`, `PBI-05`):** trazabilidad social (*"Vía Fran"*, *"Vía Fabiola"*, *"Vía Camilo"*), alta `+ Añade tu recomendación` y persistencia local *offline-first* en SQLite.
- **Preferencias, accesibilidad y distribución (`PBI-07`):** tiempo habitual de trayecto persistente (`default_trip_min`), áreas táctiles `≥ 48 dp`, *subpath imports* de fuentes (`1236` módulos, `2.8 MB` HBC), permisos Android vacíos (`[]`) y perfil `preview` en [`ya-que-vemos-app/eas.json`](ya-que-vemos-app/eas.json).
- **Cuentas y sincronización cloud (`PBI-08`, `ADR-06`):** autenticación Email/Contraseña con **Supabase Auth** + **RLS** estricto en Postgres (`profiles`, `social_recommendations`, `watchlist_items`), manteniendo el modo invitado *offline-first* en SQLite y limpieza local al cerrar sesión.
- **Mis plataformas contratadas (`PBI-11`, `INV-01`):** selector de plataformas propias en `Para Ver` (persistencia SQLite + `profiles.subscribed_platforms` en Supabase RLS), priorización/filtro en `Resultados` y etiqueta `Tuya ✓` en `Ficha de Serie` manteniendo siempre visibles las 8 plataformas legales.
- **Cero estímulos invasivos (`INV-04`):** sin tráilers con reproducción automática ni audio intrusivo.

---

## Pila Tecnológica Mobile-First

- **Framework:** React Native + Expo (Managed Workflow) + TypeScript + Expo Router
- **Estilos y Tipografía:** `StyleSheet` nativo + tokens centralizados de Guía de Estilo v2.0 (`@expo-google-fonts/montserrat`, `@expo-google-fonts/roboto`)
- **Persistencia Local:** `expo-sqlite` (*offline-first* para trayectos sin señal)
- **Catálogo Externo (Corte 3):** TMDB API v3 (`watch/providers` región `CL`) consumida vía **BFF / API Proxy** (sin API keys en la app móvil)
- **Pruebas:** Jest + `@testing-library/react-native`

---

## Estructura Documental del Repositorio

```text
Ya,¿Que Vemos/
├── 00-resumen-ux-ui.md               # Síntesis UX/UI (base del proyecto)
├── README.md                         # Este documento
├── docs/
│   ├── stack-tecnologico.md          # Stack Mobile-First y pruebas en celular
│   ├── arquitectura.md               # Arquitectura, modelo de datos e invariantes
│   └── adr/
│       ├── ADR-01-stack-mobile-first-expo-rn.md
│       ├── ADR-02-deep-linking-plataformas-streaming.md
│       ├── ADR-03-fuente-catalogo-y-disponibilidad.md
│       ├── ADR-04-persistencia-local-offline-first.md
│       └── ADR-05-plataformas-siempre-visibles-estado-disabled.md
├── producto/
│   ├── vision-alcance.md             # Visión, problema, alcance y criterios de éxito
│   ├── requisitos.md                 # Necesidades (N-01..N-09) y RF-01 a RF-16
│   ├── calidad-seguridad.md          # RNF, restricciones y matriz de privacidad/seguridad
│   ├── plan-cortes-verticales.md     # Cortes Verticales 1–5 y evolución
│   └── backlog/
│       ├── SPIKE-01.md               # Expo Go en celular + validación real deep links
│       ├── PBI-01.md                 # Búsqueda y plataformas (habilitadas + disabled)
│       ├── PBI-02.md                 # Filtro de capítulos por tiempo real
│       ├── PBI-03.md                 # Detalle de capítulo y redirección segura
│       ├── PBI-04.md                 # Recomendadas sociales y alta manual
│       ├── PBI-05.md                 # Lista Para Ver y persistencia local
│       ├── PBI-06.md                 # Catálogo vivo (TMDB vía BFF) y multi-temporada
│       ├── PBI-07.md                 # Preferencias, ajuste fino .penpot, a11y y build EAS
│       ├── PBI-08.md                 # Cuentas Supabase Auth + RLS + sincronización cloud
│       ├── PBI-09.md                 # (En pausa) Enlaces directos L2 por país (en rama feat/pbi-09)
│       ├── PBI-10.md                 # (PR #6) Identidad de marca, ícono oficial, splash y mini-logo
│       ├── PBI-11.md                 # (Rama actual) Mis plataformas contratadas y priorización
│       ├── PBI-12.md                 # (Pendiente) Progreso: capítulos vistos y siguiente sugerido
│       └── PBI-13.md                 # (Pendiente) Compartir por WhatsApp / redes (Share nativo)
└── ya-que-vemos-app/                 # App móvil (Expo SDK 58 + TypeScript + Expo Router)
    ├── app/                          # Pantallas: index, results, series/[id], time-filter, watchlist, episode/[id]
    └── src/
        ├── theme/tokens.ts           # Paleta y tipografías Guía de Estilo v2.0 + Penpot
        ├── domain/                   # Lógica pura TS + tests Jest
        ├── data/                     # SQLite offline-first + seed + TVmaze + adaptador TMDB BFF
        └── components/               # Componentes UI reutilizables + tests RNTL
└── bff-proxy/                        # Proxy seguro opcional para TMDB (Node 24 y Cloudflare Worker)
```

---

## Prueba en Celular desde el Día 1

1. Instala **Expo Go** en Android (Play Store) o iOS (App Store).
2. Abre PowerShell en la carpeta de la app y levanta el servidor:
   ```powershell
   cd "c:\Users\leone\Desktop\Ya,¿Que Vemos\ya-que-vemos-app"
   npx expo start
   ```
   *(Si tu Wi-Fi bloquea conexiones LAN, usa `npx expo start --tunnel`).*
3. Escanea el código QR con **Expo Go** (Android) o la cámara (iOS) para abrir la app con *Fast Refresh*.
4. Comandos de verificación automatizada y build instalable:
   ```powershell
   npm run typecheck                             # tsc --noEmit
   npm test -- --watchAll=false                  # Jest (11 suites / 46 tests)
   npx eas-cli build --profile preview --platform android   # APK interno (opcional)
   ```

*(Detalle completo en [`docs/stack-tecnologico.md`](docs/stack-tecnologico.md)).*
