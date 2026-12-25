# Ya, ¿Qué Vemos? — Reglas del Repositorio (`AGENTS.md`)

Este archivo complementa las reglas globales (`~/.gemini/config/AGENTS.md`) y convive con `ya-que-vemos-app/AGENTS.md` (no sobrescribir el bloque gestionado por `@expo/agent-cli`).

## 1. Resumen del Proyecto

Aplicación móvil *Mobile-First* para eliminar la fatiga de decisión al elegir qué ver según el tiempo real disponible de trayecto.

- **App móvil (`ya-que-vemos-app/`):** React Native + Expo SDK 58 + TypeScript + Expo Router + `expo-sqlite` (*offline-first*).
- **Proxy BFF (`bff-proxy/`):** sin dependencias npm (`server.mjs` para desarrollo local y `cloudflare-worker.mjs` para despliegue público gratuito en Cloudflare Workers). Mantiene `TMDB_READ_ACCESS_TOKEN` fuera del cliente móvil.
- **Documentación (`docs/`, `producto/`, `README.md`):** estándar GestiSoft (ADRs, requisitos, plan de cortes verticales y PBIs).

## 2. Invariantes Obligatorias

- **`INV-01` (`ADR-05`) — Visibilidad total de plataformas legales:** siempre mostrar las **8 plataformas legales en Chile (`CL`)**:
  - *Suscripción (6):* `netflix`, `prime`, `disney`, `max`, `crunchyroll`, `paramount`.
  - *Gratis y legal con anuncios (2):* `mercado_play`, `pluto_tv`.
  - Las plataformas no disponibles se muestran en estado `disabled` con borde punteado (nunca ocultas). Prohibido integrar sitios pirata o no oficiales (`RES-01`).
- **`INV-02` — Filtro por tiempo real:** rango `15–180` min con chips rápidos `30 / 45 / 60 / 90` y preferencia persistente `default_trip_min` (fallback `60`). Nunca ocultar capítulos que exceden el tiempo; se marcan visualmente como *"No alcanza tu tiempo"* / coral con borde punteado.
- **`INV-03` (`ADR-02`) — Deep linking seguro:** cascada L1 (capítulo exacto) → L2 (ficha oficial / `watchLink` TMDB) → L3 (búsqueda/home oficial), validando dominios HTTPS permitidos.
- **`INV-04` — Estímulos y jerarquía visual:** sin tráilers en *autoplay* ni audio invasivo. Azul Océano (`#026897`) reservado exclusivamente a Navbar superior, CTA `Reproducir Ahora` y tarjetas `Recomendadas` de Inicio. Usar siempre tokens de `src/theme/tokens.ts`.

## 3. Infraestructura Cloud (sin secretos)

- **Supabase:** proyecto `ya-que-vemos` (`id`: `alhsvrorkqbqkfmrdzwd`, región `sa-east-1` São Paulo).
  - Tablas privadas con RLS estricto (`TO authenticated`, `(select auth.uid()) = user_id`, acceso `anon` revocado): `public.profiles`, `public.social_recommendations`, `public.watchlist_items`.
  - La app móvil solo puede usar `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` en `.env` (gitignored); **nunca** `service_role`.
- **Cloudflare Workers (`bff-proxy/cloudflare-worker.mjs`):** proxy HTTPS público para TMDB con secreto `TMDB_READ_ACCESS_TOKEN` cargado vía `wrangler secret put`.

## 4. Verificación Estándar

Antes de abrir o mergear un PR (por PBI):

```powershell
# En ya-que-vemos-app/
npm run typecheck
npm test -- --watchAll=false
npx expo export --platform android

# En bff-proxy/
node --check server.mjs; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; node --check cloudflare-worker.mjs
```

## 5. Notas de Trabajo para Nuevos Chats

- Al retomar el proyecto en un chat nuevo, leer primero `README.md`, `producto/plan-cortes-verticales.md`, `docs/arquitectura.md` y ejecutar `git log -n 5`.
- **No** usar lectores visuales sobre archivos `.pdf` ni `.pptx` del material UX/UI.
