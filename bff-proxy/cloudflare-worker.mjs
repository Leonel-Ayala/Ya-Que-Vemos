/**
 * Cloudflare Worker variant of the TMDB BFF Proxy (free tier ready).
 * Set secret with: wrangler secret put TMDB_READ_ACCESS_TOKEN
 */
const TMDB_BASE = 'https://api.themoviedb.org/3';
const IMAGE_BASE = 'https://image.tmdb.org/t/p/w342';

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

export default {
  async fetch(request, env) {
    const token = env.TMDB_READ_ACCESS_TOKEN;
    if (!token) {
      return jsonResponse({ error: 'BFF sin TMDB_READ_ACCESS_TOKEN configurado.' }, 500);
    }

    const url = new URL(request.url);
    const defaultRegion = (env.DEFAULT_REGION || 'CL').toUpperCase();

    if (url.pathname === '/health') {
      return jsonResponse({ status: 'ok', provider: 'tmdb-bff-worker', region: defaultRegion });
    }

    try {
      if (url.pathname === '/api/search') {
        const query = (url.searchParams.get('q') || '').trim();
        const region = (url.searchParams.get('region') || defaultRegion).toUpperCase().slice(0, 2);
        if (query.length < 2) {
          return jsonResponse({ error: 'El parámetro q requiere al menos 2 caracteres.' }, 400);
        }

        const searchData = await tmdbFetch(
          `/search/tv?query=${encodeURIComponent(query)}&language=es-CL&include_adult=false&page=1`,
          token
        );
        const topShows = (searchData.results || []).slice(0, 8);

        const results = await Promise.all(
          topShows.map(async (show) => {
            try {
              const [details, providers] = await Promise.all([
                tmdbFetch(`/tv/${show.id}?language=es-CL`, token),
                tmdbFetch(`/tv/${show.id}/watch/providers`, token),
              ]);
              const regionData = (providers.results || {})[region] || {};
              const combinedProviders = [
                ...(regionData.flatrate || []),
                ...(regionData.free || []),
                ...(regionData.ads || []),
              ];
              const providerIds = [...new Set(combinedProviders.map((p) => p.provider_id))];
              const runtimes = details.episode_run_time || [];
              const avgEpisodeMin =
                runtimes.length > 0
                  ? Math.round(runtimes.reduce((a, b) => a + b, 0) / runtimes.length)
                  : 45;

              return {
                tmdbId: show.id,
                title: details.name || show.name,
                genres: (details.genres || []).map((g) => g.name),
                totalSeasons: details.number_of_seasons || 1,
                synopsisShort: (details.overview || show.overview || '').trim(),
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
                synopsisShort: (show.overview || '').trim(),
                avgEpisodeMin: 45,
                posterUrl: show.poster_path ? `${IMAGE_BASE}${show.poster_path}` : null,
                providerIds: [],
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

      return jsonResponse({ error: 'Ruta no encontrada.' }, 404);
    } catch {
      return jsonResponse({ error: 'Error al consultar TMDB.' }, 502);
    }
  },
};
