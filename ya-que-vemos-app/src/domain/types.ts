export type PlatformId =
  | 'netflix'
  | 'prime'
  | 'disney'
  | 'max'
  | 'crunchyroll'
  | 'paramount'
  | 'mercado_play'
  | 'pluto_tv';

export type PlatformTier = 'subscription' | 'free';

export type MediaType = 'series' | 'anime' | 'movie';

export interface Platform {
  id: PlatformId;
  name: string;
  tier: PlatformTier;
  allowedHosts: string[];
  searchUrlTemplate: string;
  sortOrder: number;
}

export interface Series {
  id: string;
  title: string;
  normalizedTitle: string;
  genres: string;
  totalSeasons: number;
  synopsisShort: string;
  avgEpisodeMin: number;
  posterUrl: string | null;
  mediaType: MediaType;
  source: 'seed' | 'tvmaze' | 'tmdb';
  updatedAt: number;
}

export interface SeriesPlatformAvailabilityRow {
  seriesId: string;
  platformId: PlatformId;
  region: string;
  isAvailable: boolean;
  seriesDeepUrl: string | null;
  verifiedAt: number;
}

export interface PlatformAvailabilityItem {
  platform: Platform;
  status: 'available' | 'disabled';
  seriesDeepUrl: string | null;
}

export interface Season {
  id: string;
  seriesId: string;
  seasonNumber: number;
  title: string;
}

export interface Episode {
  id: string;
  seasonId: string;
  episodeNumber: number;
  title: string;
  durationMin: number;
  synopsis: string;
}

export interface SeasonWithEpisodes {
  season: Season;
  episodes: Episode[];
}

export interface EpisodeWithFit extends Episode {
  fits: boolean;
}

export interface EpisodePlatformLinkRow {
  episodeId: string;
  platformId: PlatformId;
  episodeDeepUrl: string | null;
  isVerified: boolean;
}

export interface EpisodeDetailData {
  episode: Episode;
  season: Season;
  series: Series;
  platform: Platform;
  seriesDeepUrl: string | null;
  episodeDeepUrl: string | null;
  isEpisodeUrlVerified: boolean;
}

export interface SeriesSearchResult {
  series: Series;
  platforms: PlatformAvailabilityItem[];
}

export interface SocialRecommendation {
  id: string;
  seriesId: string | null;
  seriesTitle: string;
  genres: string;
  totalSeasons: number;
  avgEpisodeMin: number;
  posterUrl: string | null;
  recommendedBy: string;
  note: string | null;
  createdAt: number;
}

export interface WatchlistItem {
  id: string;
  seriesId: string;
  seriesTitle: string;
  posterUrl: string | null;
  mediaType: MediaType;
  genres: string;
  episodeId: string | null;
  seasonNumber: number | null;
  episodeNumber: number | null;
  episodeTitle: string | null;
  durationMin: number | null;
  platformId: PlatformId | null;
  platformName: string | null;
  savedAt: number;
}

export interface SearchExecutionMeta {
  mode: 'local' | 'tvmaze' | 'tmdb' | 'offline-fallback';
  attribution: string | null;
}

export interface SearchWithMetaResult {
  items: SeriesSearchResult[];
  meta: SearchExecutionMeta;
}

export interface ResolvedDeepLink {
  level: 1 | 2 | 3;
  url: string;
  platformName: string;
  userNotice: string;
}

export interface CatalogRepository {
  getAllPlatforms(): Promise<Platform[]>;
  searchSeries(query: string, region?: string): Promise<SeriesSearchResult[]>;
  getSeriesById(seriesId: string): Promise<Series | null>;
  getSeriesPlatformMatrix(seriesId: string, region?: string): Promise<PlatformAvailabilityItem[]>;
  getFirstSeasonWithEpisodes(seriesId: string): Promise<SeasonWithEpisodes | null>;
  getSeasonsWithEpisodes(seriesId: string): Promise<SeasonWithEpisodes[]>;
  getEpisodeDetail(episodeId: string, platformId: PlatformId, region?: string): Promise<EpisodeDetailData | null>;
  getInitialRecommendations(): Promise<SocialRecommendation[]>;
}
