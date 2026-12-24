/**
 * Cloudflare Worker variant of the TMDB Multi-Content BFF Proxy (free tier ready).
 * Supports series, anime, and movies + Chile watch providers (flatrate, free, ads).
 * Set secret with: wrangler secret put TMDB_READ_ACCESS_TOKEN
 */
const TMDB_BASE = 'https://api.themoviedb.org/3';
const IMAGE_BASE = 'https://image.tmdb.org/t/p/w342';
const MAX_SINGLE_TYPE_RESULTS = 16;
const MAX_BALANCED_PER_TYPE = 8;

async function tmdbFetch(endpoint, token) {
  const res = await fetch(`${TMDB_BASE}${endpoint}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
    cf: { cacheTtl: 900, cacheEverything: true },
  });
  if (!res.ok) {
    throw new Error(`TMDB HTTP ${res.status}`);
  }
  return res.json();
}

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function normalizeForMatch(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function classifyTvMediaType(details) {
  const genres = details.genres || [];
  const isAnimation = genres.some((g) => g.id === 16);
  const origins = details.origin_country || [];
  const isJapanese = origins.includes('JP') || details.original_language === 'ja';
  return isAnimation && isJapanese ? 'anime' : 'series';
}

function extractProviders(providersPayload, region) {
  const regionData = (providersPayload?.results || {})[region] || {};
  const combined = [
    ...(regionData.flatrate || []),
    ...(regionData.free || []),
    ...(regionData.ads || []),
  ];
  const byId = new Map();
  for (const p of combined) {
    if (p && typeof p.provider_id === 'number' && !byId.has(p.provider_id)) {
      byId.set(p.provider_id, {
        id: p.provider_id,
        name: String(p.provider_name || ''),
      });
    }
  }
  const providers = [...byId.values()];
  const rawLink = typeof regionData.link === 'string' ? regionData.link.trim() : '';
  const watchLink = rawLink.startsWith('https://www.themoviedb.org/') ? rawLink : null;
  return { providers, providerIds: providers.map((p) => p.id), watchLink };
}

function computeRankScore(item, normQuery) {
  const title = normalizeForMatch(item.name || item.title || '');
  const titleBonus = title === normQuery ? 80 : title.startsWith(normQuery) ? 35 : 0;
  const votesBonus = Math.log10((item.vote_count || 0) + 1) * 15;
  const popularity = item.popularity || 0;
  return titleBonus + votesBonus + popularity;
}

function rankSearchCandidates(items, query) {
  const normQuery = normalizeForMatch(query);
  return [...items].sort(
    (a, b) => computeRankScore(b, normQuery) - computeRankScore(a, normQuery)
  );
}

export default {
  async fetch(request, env) {
    const token = env.TMDB_READ_ACCESS_TOKEN;
    if (!token) {
      return jsonResponse({ error: 'BFF sin TMDB_READ_ACCESS_TOKEN configurado.' }, 500);
    }

    const url = new URL(request.url);
    const defaultRegion = (env.DEFAULT_REGION || 'CL').toUpperCase();

    if (url.pathname === '/health') {
      return jsonResponse({ status: 'ok', provider: 'tmdb-bff-multi-worker', region: defaultRegion });
    }

    try {
      if (url.pathname === '/api/search') {
        const query = (url.searchParams.get('q') || '').trim();
        const region = (url.searchParams.get('region') || defaultRegion).toUpperCase().slice(0, 2);
        const rawType = (url.searchParams.get('type') || 'all').toLowerCase();
        const type = rawType === 'tv' || rawType === 'movie' ? rawType : 'all';
        if (query.length < 2) {
          return jsonResponse({ error: 'El parámetro q requiere al menos 2 caracteres.' }, 400);
        }

        const encoded = encodeURIComponent(query);
        let topItems = [];
        if (type === 'movie') {
          const movieData = await tmdbFetch(
            `/search/movie?query=${encoded}&language=es-CL&include_adult=false&page=1`,
            token
          );
          const tagged = (movieData.results || []).map((m) => ({ ...m, media_type: 'movie' }));
          topItems = rankSearchCandidates(tagged, query).slice(0, MAX_SINGLE_TYPE_RESULTS);
        } else if (type === 'tv') {
          const tvData = await tmdbFetch(
            `/search/tv?query=${encoded}&language=es-CL&include_adult=false&page=1`,
            token
          );
          const tagged = (tvData.results || []).map((t) => ({ ...t, media_type: 'tv' }));
          topItems = rankSearchCandidates(tagged, query).slice(0, MAX_SINGLE_TYPE_RESULTS);
        } else {
          const [tvData, movieData] = await Promise.all([
            tmdbFetch(`/search/tv?query=${encoded}&language=es-CL&include_adult=false&page=1`, token),
            tmdbFetch(`/search/movie?query=${encoded}&language=es-CL&include_adult=false&page=1`, token),
          ]);
          const tvTagged = (tvData.results || []).map((t) => ({ ...t, media_type: 'tv' }));
          const movieTagged = (movieData.results || []).map((m) => ({ ...m, media_type: 'movie' }));
          const topTv = rankSearchCandidates(tvTagged, query).slice(0, MAX_BALANCED_PER_TYPE);
          const topMovies = rankSearchCandidates(movieTagged, query).slice(0, MAX_BALANCED_PER_TYPE);
          topItems = rankSearchCandidates([...topTv, ...topMovies], query);
        }

        const results = await Promise.all(
          topItems.map(async (item) => {
            const isMovie = item.media_type === 'movie';
            try {
              const [details, providersPayload] = await Promise.all([
                tmdbFetch(`/${isMovie ? 'movie' : 'tv'}/${item.id}?language=es-CL`, token),
                tmdbFetch(`/${isMovie ? 'movie' : 'tv'}/${item.id}/watch/providers`, token),
              ]);
              const { providers, providerIds, watchLink } = extractProviders(providersPayload, region);

              if (isMovie) {
                return {
                  tmdbId: item.id,
                  mediaType: 'movie',
                  title: details.title || item.title || '',
                  genres: (details.genres || []).map((g) => g.name),
                  totalSeasons: 0,
                  synopsisShort: (details.overview || item.overview || '').trim(),
                  avgEpisodeMin: details.runtime && details.runtime > 0 ? details.runtime : 100,
                  posterUrl: (details.poster_path || item.poster_path)
                    ? `${IMAGE_BASE}${details.poster_path || item.poster_path}`
                    : null,
                  providerIds,
                  providers,
                  watchLink,
                };
              }

              const runtimes = details.episode_run_time || [];
              const avgEpisodeMin =
                runtimes.length > 0
                  ? Math.round(runtimes.reduce((a, b) => a + b, 0) / runtimes.length)
                  : details.last_episode_to_air?.runtime && details.last_episode_to_air.runtime > 0
                    ? details.last_episode_to_air.runtime
                    : 45;

              return {
                tmdbId: item.id,
                mediaType: classifyTvMediaType(details),
                title: details.name || item.name || '',
                genres: (details.genres || []).map((g) => g.name),
                totalSeasons: details.number_of_seasons || 1,
                synopsisShort: (details.overview || item.overview || '').trim(),
                avgEpisodeMin,
                posterUrl: (details.poster_path || item.poster_path)
                  ? `${IMAGE_BASE}${details.poster_path || item.poster_path}`
                  : null,
                providerIds,
                providers,
                watchLink,
              };
            } catch {
              return {
                tmdbId: item.id,
                mediaType: isMovie ? 'movie' : 'series',
                title: item.title || item.name || '',
                genres: [],
                totalSeasons: isMovie ? 0 : 1,
                synopsisShort: (item.overview || '').trim(),
                avgEpisodeMin: isMovie ? 100 : 45,
                posterUrl: item.poster_path ? `${IMAGE_BASE}${item.poster_path}` : null,
                providerIds: [],
                providers: [],
                watchLink: null,
              };
            }
          })
        );

        return jsonResponse({ results, region });
      }

      const seasonMatch = url.pathname.match(/^\/api\/series\/(\d+)\/seasons$/);
      if (seasonMatch) {
        const tmdbId = seasonMatch[1];
        const details = await tmdbFetch(`/tv/${encodeURIComponent(tmdbId)}?language=es-CL`, token);
        const validSeasons = (details.seasons || []).filter((s) => s.season_number >= 1);

        const seasons = await Promise.all(
          validSeasons.map(async (s) => {
            const seasonData = await tmdbFetch(
              `/tv/${encodeURIComponent(tmdbId)}/season/${s.season_number}?language=es-CL`,
              token
            );
            return {
              seasonNumber: s.season_number,
              title: s.name || `Temporada ${s.season_number}`,
              episodes: (seasonData.episodes || []).map((ep) => ({
                episodeNumber: ep.episode_number,
                title: ep.name || `Episodio ${ep.episode_number}`,
                durationMin: ep.runtime && ep.runtime > 0 ? ep.runtime : 45,
                synopsis: (ep.overview || '').trim(),
              })),
            };
          })
        );

        return jsonResponse({ seasons });
      }

      const movieMatch = url.pathname.match(/^\/api\/movie\/(\d+)$/);
      if (movieMatch) {
        const details = await tmdbFetch(`/movie/${encodeURIComponent(movieMatch[1])}?language=es-CL`, token);
        return jsonResponse({
          tmdbId: details.id,
          title: details.title || '',
          durationMin: details.runtime && details.runtime > 0 ? details.runtime : 100,
          synopsis: (details.overview || '').trim(),
        });
      }

      return jsonResponse({ error: 'Ruta no encontrada.' }, 404);
    } catch {
      return jsonResponse({ error: 'Error al consultar TMDB.' }, 502);
    }
  },
};
