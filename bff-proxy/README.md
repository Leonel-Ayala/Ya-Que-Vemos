# BFF Proxy Seguro para TMDB (`bff-proxy/`)

Este proxy liviano (sin dependencias npm) protege tu token de **TMDB API v3** para que **nunca** se incruste dentro de la app móvil (`RNF-SEC-02`), y entrega:

- Títulos y sinopsis en **español (`es-CL`)**.
- Disponibilidad real en **Chile (`CL`)** (datos de JustWatch vía TMDB `/watch/providers`).
- Caché en memoria (15 min) y *rate limiting* (60 req/min por IP).

> **No es obligatorio para usar la app hoy:** si `EXPO_PUBLIC_BFF_URL` queda vacío, **Ya, ¿Qué Vemos?** usa automáticamente **TVmaze en vivo** (sin API key) + tu *seed* curado en SQLite.

---

## Cómo activar TMDB en 2 minutos (local en Windows)

1. Crea una cuenta gratuita en https://www.themoviedb.org/signup (no pide tarjeta).
2. Ve a **Configuración → API** y copia tu **Token de acceso de lectura (API Read Access Token)**.
3. En `bff-proxy/`, copia `.env.example` a `.env` y pega el token:
   ```powershell
   cd "c:\Users\leone\Desktop\Ya,¿Que Vemos\bff-proxy"
   copy .env.example .env
   ```
4. Levanta el proxy (requiere Node 18+; tienes Node 24):
   ```powershell
   node server.mjs
   ```
5. En `ya-que-vemos-app/`, copia `.env.example` a `.env` y apunta a la IP local de tu PC (la misma que muestra Expo):
   ```env
   EXPO_PUBLIC_BFF_URL=http://172.20.10.2:8787
   ```
6. Reinicia `npx expo start -c` para que la app detecte `EXPO_PUBLIC_BFF_URL`.

## Opción gratuita en la nube (Cloudflare Workers)

También se incluye [`cloudflare-worker.mjs`](cloudflare-worker.mjs) listo para desplegar en la capa gratuita de Cloudflare Workers guardando el secreto con `wrangler secret put TMDB_READ_ACCESS_TOKEN`.
