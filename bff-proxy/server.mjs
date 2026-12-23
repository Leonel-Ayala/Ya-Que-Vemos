import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TMDB_BASE = 'https://api.themoviedb.org/3';
const IMAGE_BASE = 'https://image.tmdb.org/t/p/w342';
const CACHE_TTL_MS = 15 * 60 * 1000;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQ = 60;

// Load .env without external dependencies
function loadEnvFile() {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const value = trimmed.slice(eqIndex + 1).trim();
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

loadEnvFile();

const TOKEN = process.env.TMDB_READ_ACCESS_TOKEN ?? '';
const PORT = Number(process.env.PORT ?? 8787);
const DEFAULT_REGION = process.env.DEFAULT_REGION ?? 'CL';

if (!TOKEN || TOKEN === 'pega_aqui_tu_token_gratuito_de_tmdb') {
  console.error(
    '[bff-proxy] Falta TMDB_READ_ACCESS_TOKEN en bff-proxy/.env. Copia .env.example a .env y pega tu token gratuito de TMDB.'
  );
  process.exit(1);
}

const cache = new Map();
const rateLimits = new Map();

function getCached(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.data;
}

function setCached(key, data) {
  cache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
}

function checkRateLimit(ip) {
  const now = Date.now();
  const entry = rateLimits.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimits.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX_REQ) {
    return false;
  }
  entry.count += 1;
  return true;
}

async function tmdbFetch(endpoint) {
  const res = await fetch(`${TMDB_BASE}${endpoint}`, {
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      Accept: 'application/json',
    },
  });
  if (!res.ok) {
    throw new Error(`TMDB HTTP ${res.status}`);
  }
  return res.json();
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'public, max-age=300',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(JSON.stringify(payload));
}

async function handleSearch(query, region) {
  const cacheKey = `search:${region}:${query.toLowerCase()}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const searchData = await tmdbFetch(
    `/search/tv?query=${encodeURIComponent(query)}&language=es-CL&include_adult=false&page=1`
  );
  const topShows = (searchData.results ?? []).slice(0, 8);

  const enriched = await Promise.all(
    topShows.map(async (show) => {
      try {
        const [details, providers] = await Promise.all([
          tmdbFetch(`/tv/${show.id}?language=es-CL`),
          tmdbFetch(`/tv/${show.id}/watch/providers`),
        ]);
        const regionData = (providers.results ?? {})[region] ?? {};
        const combinedProviders = [
          ...(regionData.flatrate ?? []),
          ...(regionData.free ?? []),
          ...(regionData.ads ?? []),
        ];
        const providerIds = [...new Set(combinedProviders.map((p) => p.provider_id))];
        const runtimes = details.episode_run_time ?? [];
        const avgEpisodeMin =
          runtimes.length > 0
            ? Math.round(runtimes.reduce((a, b) => a + b, 0) / runtimes.length)
            : 45;

        return {
          tmdbId: show.id,
          title: details.name ?? show.name,
          genres: (details.genres ?? []).map((g) => g.name),
          totalSeasons: details.number_of_seasons ?? 1,
          synopsisShort:
            details.overview?.trim() || show.overview?.trim() || '',
          avgEpisodeMin,
          posterUrl: show.poster_path ? `${IMAGE_BASE}${show.poster_path}` : null,
          providerIds,
        };
      } catch {
        return {
          tmdbId: show.id,
          title: show.name,
          genres: [],
          totalSeasons: 1,
          synopsisShort: show.overview?.trim() || '',
          avgEpisodeMin: 45,
          posterUrl: show.poster_path ? `${IMAGE_BASE}${show.poster_path}` : null,
          providerIds: [],
        };
      }
    })
  );

  const payload = { results: enriched, region };
  setCached(cacheKey, payload);
  return payload;
}

async function handleSeasons(tmdbId) {
  const cacheKey = `seasons:${tmdbId}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const details = await tmdbFetch(`/tv/${encodeURIComponent(tmdbId)}?language=es-CL`);
  const validSeasons = (details.seasons ?? []).filter((s) => s.season_number >= 1);

  const seasons = await Promise.all(
    validSeasons.map(async (s) => {
      const seasonData = await tmdbFetch(
        `/tv/${encodeURIComponent(tmdbId)}/season/${s.season_number}?language=es-CL`
      );
      return {
        seasonNumber: s.season_number,
        title: s.name || `Temporada ${s.season_number}`,
        episodes: (seasonData.episodes ?? []).map((ep) => ({
          episodeNumber: ep.episode_number,
          title: ep.name || `Episodio ${ep.episode_number}`,
          durationMin: ep.runtime && ep.runtime > 0 ? ep.runtime : 45,
          synopsis: ep.overview?.trim() || '',
        })),
      };
    })
  );

  const payload = { seasons };
  setCached(cacheKey, payload);
  return payload;
}

const server = http.createServer(async (req, res) => {
  const ip = req.socket.remoteAddress ?? 'unknown';
  if (!checkRateLimit(ip)) {
    sendJson(res, 429, { error: 'Demasiadas solicitudes. Intenta en un minuto.' });
    return;
  }

  const parsedUrl = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);

  if (parsedUrl.pathname === '/health') {
    sendJson(res, 200, { status: 'ok', provider: 'tmdb-bff', region: DEFAULT_REGION });
    return;
  }

  try {
    if (parsedUrl.pathname === '/api/search') {
      const query = (parsedUrl.searchParams.get('q') ?? '').trim();
      const region = (parsedUrl.searchParams.get('region') ?? DEFAULT_REGION)
        .toUpperCase()
        .slice(0, 2);
      if (query.length < 2) {
        sendJson(res, 400, { error: 'El parámetro q requiere al menos 2 caracteres.' });
        return;
      }
      const data = await handleSearch(query, region);
      sendJson(res, 200, data);
      return;
    }

    const seasonMatch = parsedUrl.pathname.match(/^\/api\/series\/(\d+)\/seasons$/);
    if (seasonMatch) {
      const data = await handleSeasons(seasonMatch[1]);
      sendJson(res, 200, data);
      return;
    }

    sendJson(res, 404, { error: 'Ruta no encontrada.' });
  } catch (err) {
    console.error('[bff-proxy] Error:', err instanceof Error ? err.message : 'desconocido');
    sendJson(res, 502, { error: 'Error al consultar el catálogo externo.' });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[bff-proxy] Escuchando en http://0.0.0.0:${PORT} (región por defecto: ${DEFAULT_REGION})`);
});
