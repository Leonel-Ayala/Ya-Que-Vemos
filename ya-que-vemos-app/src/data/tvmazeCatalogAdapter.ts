import {
  detectMediaTypeFromTvmaze,
  mapTvmazeChannelToPlatformId,
  stripHtmlTags,
  translateGenres,
} from '../domain/catalogMappers';
import { isAllowedHttpsUrl } from '../domain/deepLinkResolver';
import { normalizeSearchText } from '../domain/normalizeText';
import { isSafePosterUrl } from '../domain/recommendationRules';
import type {
  Episode,
  Platform,
  SeasonWithEpisodes,
  Series,
  SeriesPlatformAvailabilityRow,
} from '../domain/types';
import type { RemoteSeriesCacheEntry } from './cacheWriter';

const TVMAZE_BASE = 'https://api.tvmaze.com';

interface TvmazeSearchItem {
  show: {
    id: number;
    name: string;
    type?: string | null;
    language?: string | null;
    genres?: string[];
    summary?: string | null;
    averageRuntime?: number | null;
    runtime?: number | null;
    officialSite?: string | null;
    image?: { medium?: string | null; original?: string | null } | null;
    webChannel?: { name?: string | null } | null;
    network?: { name?: string | null } | null;
  };
}

interface TvmazeEpisode {
  id: number;
  season: number;
  number: number | null;
  name: string;
  runtime: number | null;
  summary: string | null;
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
      throw new Error(`TVmaze HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function searchTvmaze(
  query: string,
  platforms: Platform[],
  region = 'CL'
): Promise<RemoteSeriesCacheEntry[]> {
  const url = `${TVMAZE_BASE}/search/shows?q=${encodeURIComponent(query.trim())}`;
  const data = await fetchJsonWithTimeout<TvmazeSearchItem[]>(url, 5500);
  const now = Date.now();
  const platformById = new Map(platforms.map((p) => [p.id, p]));

  return data.slice(0, 12).map(({ show }) => {
    const seriesId = `tvmaze:${show.id}`;
    const rawPoster = show.image?.medium ?? show.image?.original ?? null;
    const posterUrl = isSafePosterUrl(rawPoster) ? rawPoster : null;
    const cleanSummary = stripHtmlTags(show.summary);
    const avgMin = show.averageRuntime ?? show.runtime ?? 45;

    const series: Series = {
      id: seriesId,
      title: show.name,
      normalizedTitle: normalizeSearchText(show.name),
      genres: translateGenres(show.genres),
      totalSeasons: 1, // Refined once episodes are fetched
      synopsisShort:
        cleanSummary.length > 0
          ? cleanSummary
          : 'Sin sinopsis disponible. Toca una plataforma para ver sus temporadas y capítulos.',
      avgEpisodeMin: avgMin > 0 ? avgMin : 45,
      posterUrl,
      mediaType: detectMediaTypeFromTvmaze(show.type, show.genres, show.language),
      source: 'tvmaze',
      updatedAt: now,
    };

    const availability: SeriesPlatformAvailabilityRow[] = [];
    const matchedPlatformId =
      mapTvmazeChannelToPlatformId(show.webChannel?.name) ??
      mapTvmazeChannelToPlatformId(show.network?.name);

    if (matchedPlatformId) {
      const targetPlatform = platformById.get(matchedPlatformId);
      const validOfficialUrl =
        targetPlatform &&
        show.officialSite &&
        isAllowedHttpsUrl(show.officialSite, targetPlatform.allowedHosts)
          ? show.officialSite
          : null;

      availability.push({
        seriesId,
        platformId: matchedPlatformId,
        region,
        isAvailable: true,
        seriesDeepUrl: validOfficialUrl,
        verifiedAt: now,
      });
    }

    return { series, availability };
  });
}

export async function fetchTvmazeSeasonsWithEpisodes(
  tvmazeShowId: string,
  seriesId: string
): Promise<SeasonWithEpisodes[]> {
  const url = `${TVMAZE_BASE}/shows/${encodeURIComponent(tvmazeShowId)}/episodes`;
  const rawEpisodes = await fetchJsonWithTimeout<TvmazeEpisode[]>(url, 7000);

  const bySeason = new Map<number, Episode[]>();
  for (const ep of rawEpisodes) {
    if (!ep.season || ep.season < 1 || !ep.number || ep.number < 1) {
      continue;
    }
    const seasonId = `${seriesId}-s${ep.season}`;
    const list = bySeason.get(ep.season) ?? [];
    const cleanSummary = stripHtmlTags(ep.summary);
    list.push({
      id: `${seasonId}-e${ep.number}`,
      seasonId,
      episodeNumber: ep.number,
      title: ep.name?.trim() || `Episodio ${ep.number}`,
      durationMin: ep.runtime && ep.runtime > 0 ? ep.runtime : 45,
      synopsis:
        cleanSummary.length > 0
          ? cleanSummary
          : `Temporada ${ep.season}, capítulo ${ep.number}.`,
    });
    bySeason.set(ep.season, list);
  }

  return [...bySeason.entries()]
    .sort(([a], [b]) => a - b)
    .map(([seasonNumber, episodes]) => ({
      season: {
        id: `${seriesId}-s${seasonNumber}`,
        seriesId,
        seasonNumber,
        title: `Temporada ${seasonNumber}`,
      },
      episodes: episodes.sort((a, b) => a.episodeNumber - b.episodeNumber),
    }));
}
