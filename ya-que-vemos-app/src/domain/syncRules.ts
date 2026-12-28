import { isSafePosterUrl } from './recommendationRules';
import { normalizeSubscribedPlatforms } from './subscribedPlatforms';
import { DEFAULT_TRIP_MINUTES, normalizeTripMinutes } from './timeFilter';
import type { MediaType, PlatformId, SocialRecommendation, WatchlistItem } from './types';

const VALID_PLATFORM_IDS = new Set<PlatformId>([
  'netflix',
  'prime',
  'disney',
  'max',
  'crunchyroll',
  'paramount',
  'mercado_play',
  'pluto_tv',
]);

const VALID_MEDIA_TYPES = new Set<MediaType>(['series', 'anime', 'movie']);

export interface CloudProfilePayload {
  user_id: string;
  display_name?: string | null;
  default_trip_min?: number;
  subscribed_platforms?: PlatformId[];
  updated_at: string;
}

export interface CloudRecommendationPayload {
  user_id: string;
  id: string;
  series_id: string | null;
  series_title: string;
  genres: string | null;
  total_seasons: number | null;
  avg_episode_min: number | null;
  poster_url: string | null;
  recommended_by: string;
  note: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: null;
}

export interface CloudWatchlistPayload {
  user_id: string;
  id: string;
  series_id: string;
  series_title: string;
  poster_url: string | null;
  media_type: MediaType;
  genres: string;
  episode_id: string | null;
  season_number: number | null;
  episode_number: number | null;
  episode_title: string | null;
  duration_min: number | null;
  platform_id: PlatformId | null;
  platform_name: string | null;
  saved_at: string;
  deleted_at: null;
}

export function resolveEffectiveTripMinutes(
  cloudMinutes: unknown,
  fallback: number = DEFAULT_TRIP_MINUTES
): number {
  if (cloudMinutes === null || cloudMinutes === undefined || typeof cloudMinutes === 'boolean') {
    return normalizeTripMinutes(fallback);
  }
  if (typeof cloudMinutes === 'string' && cloudMinutes.trim().length === 0) {
    return normalizeTripMinutes(fallback);
  }
  const parsed = Number(cloudMinutes);
  if (!Number.isFinite(parsed)) {
    return normalizeTripMinutes(fallback);
  }
  return normalizeTripMinutes(parsed);
}

export function resolveEffectiveSubscribedPlatforms(
  cloudPlatforms: unknown
): PlatformId[] {
  return normalizeSubscribedPlatforms(cloudPlatforms);
}

export function sanitizeCloudPosterUrl(url: string | null | undefined): string | null {
  return isSafePosterUrl(url) ? (url ?? null) : null;
}

export function shouldResetLocalOnAccountChange(
  previousUserId: string | null,
  nextUserId: string | null
): boolean {
  return previousUserId !== null && previousUserId !== nextUserId;
}

function clampString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function buildCloudProfilePayload(
  userId: string,
  input: {
    displayName?: string | null;
    defaultTripMin?: number;
    subscribedPlatforms?: PlatformId[];
  }
): CloudProfilePayload {
  const payload: CloudProfilePayload = {
    user_id: userId,
    updated_at: new Date().toISOString(),
  };
  if (input.displayName !== undefined) {
    const trimmed = (input.displayName ?? '').trim();
    payload.display_name = trimmed.length > 0 ? trimmed.slice(0, 60) : null;
  }
  if (input.defaultTripMin !== undefined) {
    payload.default_trip_min = normalizeTripMinutes(input.defaultTripMin);
  }
  if (input.subscribedPlatforms !== undefined) {
    payload.subscribed_platforms = normalizeSubscribedPlatforms(
      input.subscribedPlatforms
    );
  }
  return payload;
}

export function buildCloudRecommendationPayload(
  userId: string,
  rec: SocialRecommendation
): CloudRecommendationPayload {
  const nowIso = new Date().toISOString();
  const safeNote = rec.note ? clampString(rec.note, 160) : null;
  return {
    user_id: userId,
    id: rec.id,
    series_id: rec.seriesId,
    series_title: clampString(rec.seriesTitle, 100) || 'Sin título',
    genres: rec.genres?.trim() || null,
    total_seasons:
      Number.isFinite(rec.totalSeasons) && rec.totalSeasons >= 0
        ? Math.round(rec.totalSeasons)
        : null,
    avg_episode_min:
      Number.isFinite(rec.avgEpisodeMin) && rec.avgEpisodeMin > 0
        ? Math.round(rec.avgEpisodeMin)
        : null,
    poster_url: sanitizeCloudPosterUrl(rec.posterUrl),
    recommended_by: clampString(rec.recommendedBy, 40) || 'Anónimo',
    note: safeNote && safeNote.length > 0 ? safeNote : null,
    created_at: new Date(rec.createdAt || Date.now()).toISOString(),
    updated_at: nowIso,
    deleted_at: null,
  };
}

export function buildCloudWatchlistPayload(
  userId: string,
  item: WatchlistItem
): CloudWatchlistPayload {
  const mediaType: MediaType = VALID_MEDIA_TYPES.has(item.mediaType)
    ? item.mediaType
    : 'series';
  const platformId: PlatformId | null =
    item.platformId && VALID_PLATFORM_IDS.has(item.platformId)
      ? item.platformId
      : null;

  return {
    user_id: userId,
    id: item.id,
    series_id: item.seriesId,
    series_title: clampString(item.seriesTitle, 140) || 'Sin título',
    poster_url: sanitizeCloudPosterUrl(item.posterUrl),
    media_type: mediaType,
    genres: item.genres ?? '',
    episode_id: item.episodeId,
    season_number:
      item.seasonNumber !== null && item.seasonNumber >= 0
        ? Math.round(item.seasonNumber)
        : null,
    episode_number:
      item.episodeNumber !== null && item.episodeNumber >= 1
        ? Math.round(item.episodeNumber)
        : null,
    episode_title: item.episodeTitle,
    duration_min:
      item.durationMin !== null && item.durationMin > 0
        ? Math.round(item.durationMin)
        : null,
    platform_id: platformId,
    platform_name: item.platformName,
    saved_at: new Date(item.savedAt || Date.now()).toISOString(),
    deleted_at: null,
  };
}

export interface GuestImportCandidates {
  recommendations: SocialRecommendation[];
  watchlist: WatchlistItem[];
}

/**
 * Selects only user-created guest rows (excluding initial seed recommendations)
 * to offer an optional one-tap import after signing in or signing up.
 */
export function extractGuestImportCandidates(
  recommendations: SocialRecommendation[],
  watchlist: WatchlistItem[],
  seedRecommendationIds: ReadonlySet<string>
): GuestImportCandidates {
  return {
    recommendations: recommendations.filter((rec) => !seedRecommendationIds.has(rec.id)),
    watchlist: [...watchlist],
  };
}

/**
 * Skips guest watchlist items already present in the signed-in cloud account
 * (matched by seriesId + episodeId).
 */
export function filterNonDuplicateWatchlistImports(
  guestItems: WatchlistItem[],
  existingCloudItems: WatchlistItem[]
): WatchlistItem[] {
  const existingKeys = new Set(
    existingCloudItems.map((item) => `${item.seriesId}::${item.episodeId ?? 'SERIES'}`)
  );
  return guestItems.filter(
    (item) => !existingKeys.has(`${item.seriesId}::${item.episodeId ?? 'SERIES'}`)
  );
}
