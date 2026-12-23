import { mapTmdbProviderIdToPlatformId, translateGenres } from '../domain/catalogMappers';
import { normalizeSearchText } from '../domain/normalizeText';
import { isSafePosterUrl } from '../domain/recommendationRules';
import type {
  SeasonWithEpisodes,
  Series,
  SeriesPlatformAvailabilityRow,
} from '../domain/types';
import type { RemoteSeriesCacheEntry } from './cacheWriter';

/**
 * Connects to the self-hosted BFF Proxy (bff-proxy/server.mjs or Cloudflare Worker).
 * No TMDB API key or token is ever shipped inside the mobile client (RNF-SEC-02).
 */
function getBffBaseUrl(): string {
  const raw = process.env.EXPO_PUBLIC_BFF_URL ?? '';
  return raw.trim().replace(/\/+$/, '');
}

export function isTmdbBffConfigured(): boolean {
  const base = getBffBaseUrl();
  return base.startsWith('https://') || base.startsWith('http://');
}

interface BffSearchResponse {
  results: Array<{
    tmdbId: number;
    title: string;
    genres: string[];
    totalSeasons: number;
    synopsisShort: string;
    avgEpisodeMin: number;
    posterUrl: string | null;
    providerIds: number[];
  }>;
}

interface BffSeasonsResponse {
  seasons: Array<{
    seasonNumber: number;
    title: string;
    episodes: Array<{
      episodeNumber: number;
      title: string;
      durationMin: number;
      synopsis: string;
    }>;
  }>;
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs: number): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`BFF HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function searchTmdbViaBff(
  query: string,
  region = 'CL'
): Promise<RemoteSeriesCacheEntry[]> {
  const base = getBffBaseUrl();
  const url = `${base}/api/search?q=${encodeURIComponent(query.trim())}&region=${encodeURIComponent(region)}`;
  const data = await fetchJsonWithTimeout<BffSearchResponse>(url, 6000);
  const now = Date.now();

  return (data.results ?? []).map((item) => {
    const seriesId = `tmdb:${item.tmdbId}`;
    const series: Series = {
      id: seriesId,
      title: item.title,
      normalizedTitle: normalizeSearchText(item.title),
      genres: translateGenres(item.genres),
      totalSeasons: item.totalSeasons > 0 ? item.totalSeasons : 1,
      synopsisShort:
        item.synopsisShort?.trim() ||
        'Sin sinopsis disponible en español.',
      avgEpisodeMin: item.avgEpisodeMin > 0 ? item.avgEpisodeMin : 45,
      posterUrl: isSafePosterUrl(item.posterUrl) ? item.posterUrl : null,
      source: 'tmdb',
      updatedAt: now,
    };

    const seenPlatforms = new Set<string>();
    const availability: SeriesPlatformAvailabilityRow[] = [];
    for (const providerId of item.providerIds ?? []) {
      const platformId = mapTmdbProviderIdToPlatformId(providerId);
      if (platformId && !seenPlatforms.has(platformId)) {
        seenPlatforms.add(platformId);
        availability.push({
          seriesId,
          platformId,
          region,
          isAvailable: true,
          seriesDeepUrl: null,
          verifiedAt: now,
        });
      }
    }

    return { series, availability };
  });
}

export async function fetchTmdbSeasonsViaBff(
  tmdbId: string,
  seriesId: string
): Promise<SeasonWithEpisodes[]> {
  const base = getBffBaseUrl();
  const url = `${base}/api/series/${encodeURIComponent(tmdbId)}/seasons`;
  const data = await fetchJsonWithTimeout<BffSeasonsResponse>(url, 8000);

  return (data.seasons ?? []).map((s) => {
    const seasonId = `${seriesId}-s${s.seasonNumber}`;
    return {
      season: {
        id: seasonId,
        seriesId,
        seasonNumber: s.seasonNumber,
        title: s.title || `Temporada ${s.seasonNumber}`,
      },
      episodes: (s.episodes ?? []).map((ep) => ({
        id: `${seasonId}-e${ep.episodeNumber}`,
        seasonId,
        episodeNumber: ep.episodeNumber,
        title: ep.title || `Episodio ${ep.episodeNumber}`,
        durationMin: ep.durationMin > 0 ? ep.durationMin : 45,
        synopsis:
          ep.synopsis?.trim() ||
          `Temporada ${s.seasonNumber}, capítulo ${ep.episodeNumber}.`,
      })),
    };
  });
}
