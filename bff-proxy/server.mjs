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
const MAX_SINGLE_TYPE_RESULTS = 16;
const MAX_BALANCED_PER_TYPE = 8;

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

function normalizeForMatch(text) {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function classifyTvMediaType(details) {
  const genres = details.genres ?? [];
  const isAnimation = genres.some((g) => g.id === 16);
  const origins = details.origin_country ?? [];
  const isJapanese = origins.includes('JP') || details.original_language === 'ja';
  return isAnimation && isJapanese ? 'anime' : 'series';
}

function extractProviders(providersPayload, region) {
  const regionData = (providersPayload?.results ?? {})[region] ?? {};
  const combined = [
    ...(regionData.flatrate ?? []),
    ...(regionData.free ?? []),
    ...(regionData.ads ?? []),
  ];
  const byId = new Map();
  for (const p of combined) {
    if (p && typeof p.provider_id === 'number' && !byId.has(p.provider_id)) {
      byId.set(p.provider_id, {
        id: p.provider_id,
        name: String(p.provider_name ?? ''),
      });
    }
  }
  const providers = [...byId.values()];
  const rawLink = typeof regionData.link === 'string' ? regionData.link.trim() : '';
  const watchLink = rawLink.startsWith('https://www.themoviedb.org/') ? rawLink : null;
  return {
    providers,
    providerIds: providers.map((p) => p.id),
    watchLink,
  };
}

function computeRankScore(item, normQuery) {
  const title = normalizeForMatch(item.name ?? item.title ?? '');
  const titleBonus = title === normQuery ? 80 : title.startsWith(normQuery) ? 35 : 0;
  const votesBonus = Math.log10((item.vote_count ?? 0) + 1) * 15;
  const popularity = item.popularity ?? 0;
  return titleBonus + votesBonus + popularity;
}

function rankSearchCandidates(items, query) {
  const normQuery = normalizeForMatch(query);
  return [...items].sort(
    (a, b) => computeRankScore(b, normQuery) - computeRankScore(a, normQuery)
  );
}

async function handleSearch(query, region, type = 'all') {
  const cacheKey = `search:${type}:${region}:${query.toLowerCase()}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const encoded = encodeURIComponent(query);
  let topItems = [];

  if (type === 'movie') {
    const movieData = await tmdbFetch(
      `/search/movie?query=${encoded}&language=es-CL&include_adult=false&page=1`
    );
    const tagged = (movieData.results ?? []).map((m) => ({ ...m, media_type: 'movie' }));
    topItems = rankSearchCandidates(tagged, query).slice(0, MAX_SINGLE_TYPE_RESULTS);
  } else if (type === 'tv') {
    const tvData = await tmdbFetch(
      `/search/tv?query=${encoded}&language=es-CL&include_adult=false&page=1`
    );
    const tagged = (tvData.results ?? []).map((t) => ({ ...t, media_type: 'tv' }));
    topItems = rankSearchCandidates(tagged, query).slice(0, MAX_SINGLE_TYPE_RESULTS);
  } else {
    const [tvData, movieData] = await Promise.all([
      tmdbFetch(`/search/tv?query=${encoded}&language=es-CL&include_adult=false&page=1`),
      tmdbFetch(`/search/movie?query=${encoded}&language=es-CL&include_adult=false&page=1`),
    ]);
    const tvTagged = (tvData.results ?? []).map((t) => ({ ...t, media_type: 'tv' }));
    const movieTagged = (movieData.results ?? []).map((m) => ({ ...m, media_type: 'movie' }));
    const topTv = rankSearchCandidates(tvTagged, query).slice(0, MAX_BALANCED_PER_TYPE);
    const topMovies = rankSearchCandidates(movieTagged, query).slice(0, MAX_BALANCED_PER_TYPE);
    topItems = rankSearchCandidates([...topTv, ...topMovies], query);
  }

  const enriched = await Promise.all(
    topItems.map(async (item) => {
      const isMovie = item.media_type === 'movie';
      try {
        const [details, providersPayload] = await Promise.all([
          tmdbFetch(`/${isMovie ? 'movie' : 'tv'}/${item.id}?language=es-CL`),
          tmdbFetch(`/${isMovie ? 'movie' : 'tv'}/${item.id}/watch/providers`),
        ]);
        const { providers, providerIds, watchLink } = extractProviders(providersPayload, region);

        if (isMovie) {
          return {
            tmdbId: item.id,
            mediaType: 'movie',
            title: details.title ?? item.title ?? '',
            genres: (details.genres ?? []).map((g) => g.name),
            totalSeasons: 0,
            synopsisShort: details.overview?.trim() || item.overview?.trim() || '',
            avgEpisodeMin: details.runtime && details.runtime > 0 ? details.runtime : 100,
            posterUrl: (details.poster_path ?? item.poster_path)
              ? `${IMAGE_BASE}${details.poster_path ?? item.poster_path}`
              : null,
            providerIds,
            providers,
            watchLink,
          };
        }

        const runtimes = details.episode_run_time ?? [];
        const avgEpisodeMin =
          runtimes.length > 0
            ? Math.round(runtimes.reduce((a, b) => a + b, 0) / runtimes.length)
            : details.last_episode_to_air?.runtime && details.last_episode_to_air.runtime > 0
              ? details.last_episode_to_air.runtime
              : 45;

        return {
          tmdbId: item.id,
          mediaType: classifyTvMediaType(details),
          title: details.name ?? item.name ?? '',
          genres: (details.genres ?? []).map((g) => g.name),
          totalSeasons: details.number_of_seasons ?? 1,
          synopsisShort: details.overview?.trim() || item.overview?.trim() || '',
          avgEpisodeMin,
          posterUrl: (details.poster_path ?? item.poster_path)
            ? `${IMAGE_BASE}${details.poster_path ?? item.poster_path}`
            : null,
          providerIds,
          providers,
          watchLink,
        };
      } catch {
        return {
          tmdbId: item.id,
          mediaType: isMovie ? 'movie' : 'series',
          title: item.title ?? item.name ?? '',
          genres: [],
          totalSeasons: isMovie ? 0 : 1,
          synopsisShort: item.overview?.trim() || '',
          avgEpisodeMin: isMovie ? 100 : 45,
          posterUrl: item.poster_path ? `${IMAGE_BASE}${item.poster_path}` : null,
          providerIds: [],
          providers: [],
          watchLink: null,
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

async function handleMovie(tmdbId) {
  const cacheKey = `movie:${tmdbId}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const details = await tmdbFetch(`/movie/${encodeURIComponent(tmdbId)}?language=es-CL`);
  const payload = {
    tmdbId: details.id,
    title: details.title ?? '',
    durationMin: details.runtime && details.runtime > 0 ? details.runtime : 100,
    synopsis: details.overview?.trim() || '',
  };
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
    sendJson(res, 200, { status: 'ok', provider: 'tmdb-bff-multi', region: DEFAULT_REGION });
    return;
  }

  try {
    if (parsedUrl.pathname === '/api/search') {
      const query = (parsedUrl.searchParams.get('q') ?? '').trim();
      const region = (parsedUrl.searchParams.get('region') ?? DEFAULT_REGION)
        .toUpperCase()
        .slice(0, 2);
      const rawType = (parsedUrl.searchParams.get('type') ?? 'all').toLowerCase();
      const type = rawType === 'tv' || rawType === 'movie' ? rawType : 'all';
      if (query.length < 2) {
        sendJson(res, 400, { error: 'El parámetro q requiere al menos 2 caracteres.' });
        return;
      }
      const data = await handleSearch(query, region, type);
      sendJson(res, 200, data);
      return;
    }

    const seasonMatch = parsedUrl.pathname.match(/^\/api\/series\/(\d+)\/seasons$/);
    if (seasonMatch) {
      const data = await handleSeasons(seasonMatch[1]);
      sendJson(res, 200, data);
      return;
    }

    const movieMatch = parsedUrl.pathname.match(/^\/api\/movie\/(\d+)$/);
    if (movieMatch) {
      const data = await handleMovie(movieMatch[1]);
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
  console.log(
    `[bff-proxy] Multi-contenido escuchando en http://0.0.0.0:${PORT} (región: ${DEFAULT_REGION})`
  );
});
