import { mergeCatalogResults } from '../domain/catalogMappers';
import { buildPlatformMatrix } from '../domain/platformAvailability';
import type {
  CatalogRepository,
  EpisodeDetailData,
  MediaType,
  Platform,
  PlatformAvailabilityItem,
  PlatformId,
  SearchWithMetaResult,
  SeasonWithEpisodes,
  Series,
  SeriesSearchResult,
  SocialRecommendation,
} from '../domain/types';
import {
  cacheRemoteSeasonsAndEpisodes,
  cacheRemoteSeriesBatch,
  type RemoteSeriesCacheEntry,
} from './cacheWriter';
import { LocalSeedCatalogAdapter } from './localSeedCatalogAdapter';
import {
  fetchTmdbMovieAsSeasonViaBff,
  fetchTmdbSeasonsViaBff,
  isTmdbBffConfigured,
  searchTmdbViaBff,
  type BffSearchType,
} from './tmdbBffCatalogAdapter';
import {
  fetchTvmazeSeasonsWithEpisodes,
  searchTvmaze,
} from './tvmazeCatalogAdapter';

/**
 * Corte Vertical 3 — Hybrid Catalog Repository (Option 3):
 * 1. Local SQLite (curated Spanish seed + previously cached remote series).
 * 2. Live TMDB via secure BFF Proxy when EXPO_PUBLIC_BFF_URL is configured.
 * 3. Live TVmaze public API (no API key needed) as immediate fallback today.
 * 4. Seamless offline fallback to local SQLite in airplane mode / bus rides.
 */
export class HybridCatalogRepository implements CatalogRepository {
  private readonly local = new LocalSeedCatalogAdapter();

  getAllPlatforms(): Promise<Platform[]> {
    return this.local.getAllPlatforms();
  }

  async searchSeries(query: string, region = 'CL'): Promise<SeriesSearchResult[]> {
    const { items } = await this.searchSeriesWithMeta(query, region);
    return items;
  }

  async searchSeriesWithMeta(
    query: string,
    region = 'CL',
    mediaFilter: 'all' | MediaType = 'all'
  ): Promise<SearchWithMetaResult> {
    const trimmed = query.trim();
    const localItems = await this.local.searchSeries(trimmed, region);

    if (trimmed.length < 2) {
      return {
        items: localItems,
        meta: { mode: 'local', attribution: null },
      };
    }

    const platforms = await this.local.getAllPlatforms();

    const toSearchResults = (entries: RemoteSeriesCacheEntry[]): SeriesSearchResult[] =>
      entries.map(({ series, availability }) => ({
        series,
        platforms: buildPlatformMatrix(platforms, availability),
      }));

    // Try TMDB BFF first if configured (excludes stale TVmaze cache entries on fresh TMDB results)
    if (isTmdbBffConfigured()) {
      try {
        const bffType: BffSearchType =
          mediaFilter === 'movie'
            ? 'movie'
            : mediaFilter === 'series' || mediaFilter === 'anime'
              ? 'tv'
              : 'all';
        const remoteEntries = await searchTmdbViaBff(trimmed, region, bffType);
        await cacheRemoteSeriesBatch(remoteEntries, region);
        const nonTvmazeLocal = localItems.filter((item) => item.series.source !== 'tvmaze');
        return {
          items: mergeCatalogResults(nonTvmazeLocal, toSearchResults(remoteEntries)),
          meta: {
            mode: 'tmdb',
            attribution: 'Series, anime y películas vía TMDB • Disponibilidad en Chile vía JustWatch',
          },
        };
      } catch {
        // Fall through cleanly to TVmaze / local cache
      }
    }

    // Immediate live catalog without API key via TVmaze
    try {
      const remoteEntries = await searchTvmaze(trimmed, platforms, region);
      await cacheRemoteSeriesBatch(remoteEntries, region);
      return {
        items: mergeCatalogResults(localItems, toSearchResults(remoteEntries)),
        meta: {
          mode: 'tvmaze',
          attribution:
            'Catálogo ampliado en vivo vía TVmaze (guardado en caché offline)',
        },
      };
    } catch {
      return {
        items: localItems,
        meta: {
          mode: 'offline-fallback',
          attribution: 'Modo sin conexión • Mostrando catálogo local y caché',
        },
      };
    }
  }

  getSeriesById(seriesId: string): Promise<Series | null> {
    return this.local.getSeriesById(seriesId);
  }

  getSeriesPlatformMatrix(
    seriesId: string,
    region = 'CL'
  ): Promise<PlatformAvailabilityItem[]> {
    return this.local.getSeriesPlatformMatrix(seriesId, region);
  }

  async getFirstSeasonWithEpisodes(seriesId: string): Promise<SeasonWithEpisodes | null> {
    const all = await this.getSeasonsWithEpisodes(seriesId);
    return all[0] ?? null;
  }

  async getSeasonsWithEpisodes(seriesId: string): Promise<SeasonWithEpisodes[]> {
    const cached = await this.local.getSeasonsWithEpisodes(seriesId);
    if (cached.length > 0) {
      return cached;
    }

    if (seriesId.startsWith('tvmaze:')) {
      const showId = seriesId.slice('tvmaze:'.length);
      const fetched = await fetchTvmazeSeasonsWithEpisodes(showId, seriesId);
      await cacheRemoteSeasonsAndEpisodes(seriesId, fetched);
      return fetched;
    }

    if (seriesId.startsWith('tmdb:movie:') && isTmdbBffConfigured()) {
      const tmdbId = seriesId.slice('tmdb:movie:'.length);
      const fetched = await fetchTmdbMovieAsSeasonViaBff(tmdbId, seriesId);
      await cacheRemoteSeasonsAndEpisodes(seriesId, fetched);
      return fetched;
    }

    if (seriesId.startsWith('tmdb:tv:') && isTmdbBffConfigured()) {
      const tmdbId = seriesId.slice('tmdb:tv:'.length);
      const fetched = await fetchTmdbSeasonsViaBff(tmdbId, seriesId);
      await cacheRemoteSeasonsAndEpisodes(seriesId, fetched);
      return fetched;
    }

    if (seriesId.startsWith('tmdb:') && isTmdbBffConfigured()) {
      const tmdbId = seriesId.slice('tmdb:'.length);
      const fetched = await fetchTmdbSeasonsViaBff(tmdbId, seriesId);
      await cacheRemoteSeasonsAndEpisodes(seriesId, fetched);
      return fetched;
    }

    return [];
  }

  getEpisodeDetail(
    episodeId: string,
    platformId: PlatformId,
    region = 'CL'
  ): Promise<EpisodeDetailData | null> {
    return this.local.getEpisodeDetail(episodeId, platformId, region);
  }

  getInitialRecommendations(): Promise<SocialRecommendation[]> {
    return this.local.getInitialRecommendations();
  }
}

export const catalogRepository = new HybridCatalogRepository();
