import { mapTmdbProviderToPlatformId, translateGenres } from '../domain/catalogMappers';
import { normalizeSearchText } from '../domain/normalizeText';
import { isSafePosterUrl } from '../domain/recommendationRules';
import type {
  MediaType,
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

interface BffProvider {
  id: number;
  name?: string;
}

interface BffSearchResponse {
  results: Array<{
    tmdbId: number;
    mediaType?: MediaType;
    title: string;
    genres: string[];
    totalSeasons: number;
    synopsisShort: string;
    avgEpisodeMin: number;
    posterUrl: string | null;
    providerIds: number[];
    providers?: BffProvider[];
    watchLink?: string | null;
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

interface BffMovieResponse {
  tmdbId: number;
  title: string;
  durationMin: number;
  synopsis: string;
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

export type BffSearchType = 'all' | 'tv' | 'movie';

export async function searchTmdbViaBff(
  query: string,
  region = 'CL',
  type: BffSearchType = 'all'
): Promise<RemoteSeriesCacheEntry[]> {
  const base = getBffBaseUrl();
  const url = `${base}/api/search?q=${encodeURIComponent(query.trim())}&region=${encodeURIComponent(region)}&type=${type}`;
  const data = await fetchJsonWithTimeout<BffSearchResponse>(url, 9000);
  const now = Date.now();

  return (data.results ?? []).map((item) => {
    const mediaType: MediaType =
      item.mediaType === 'movie' || item.mediaType === 'anime'
        ? item.mediaType
        : 'series';
    const idPrefix = mediaType === 'movie' ? 'tmdb:movie' : 'tmdb:tv';
    const seriesId = `${idPrefix}:${item.tmdbId}`;

    const series: Series = {
      id: seriesId,
      title: item.title,
      normalizedTitle: normalizeSearchText(item.title),
      genres: translateGenres(item.genres),
      totalSeasons:
        mediaType === 'movie'
          ? 0
          : item.totalSeasons > 0
            ? item.totalSeasons
            : 1,
      synopsisShort:
        item.synopsisShort?.trim() || 'Sin sinopsis disponible en español.',
      avgEpisodeMin:
        item.avgEpisodeMin > 0
          ? item.avgEpisodeMin
          : mediaType === 'movie'
            ? 100
            : 45,
      posterUrl: isSafePosterUrl(item.posterUrl) ? item.posterUrl : null,
      mediaType,
      source: 'tmdb',
      updatedAt: now,
    };

    const providerEntries: BffProvider[] =
      item.providers && item.providers.length > 0
        ? item.providers
        : (item.providerIds ?? []).map((id) => ({ id, name: undefined }));

    const WATCH_LINK_PLATFORMS = new Set(['paramount', 'mercado_play', 'pluto_tv']);
    const safeWatchLink =
      typeof item.watchLink === 'string' &&
      item.watchLink.startsWith('https://www.themoviedb.org/')
        ? item.watchLink
        : null;

    const seenPlatforms = new Set<string>();
    const availability: SeriesPlatformAvailabilityRow[] = [];
    for (const provider of providerEntries) {
      const platformId = mapTmdbProviderToPlatformId(provider.id, provider.name);
      if (platformId && !seenPlatforms.has(platformId)) {
        seenPlatforms.add(platformId);
        availability.push({
          seriesId,
          platformId,
          region,
          isAvailable: true,
          seriesDeepUrl: WATCH_LINK_PLATFORMS.has(platformId) ? safeWatchLink : null,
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
  const data = await fetchJsonWithTimeout<BffSeasonsResponse>(url, 9000);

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

export async function fetchTmdbMovieAsSeasonViaBff(
  tmdbId: string,
  seriesId: string
): Promise<SeasonWithEpisodes[]> {
  const base = getBffBaseUrl();
  const url = `${base}/api/movie/${encodeURIComponent(tmdbId)}`;
  const data = await fetchJsonWithTimeout<BffMovieResponse>(url, 7000);
  const seasonId = `${seriesId}-s0`;

  return [
    {
      season: {
        id: seasonId,
        seriesId,
        seasonNumber: 0,
        title: 'Película',
      },
      episodes: [
        {
          id: `${seasonId}-e1`,
          seasonId,
          episodeNumber: 1,
          title: data.title,
          durationMin: data.durationMin > 0 ? data.durationMin : 100,
          synopsis: data.synopsis?.trim() || 'Sin sinopsis disponible en español.',
        },
      ],
    },
  ];
}
