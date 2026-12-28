import {
  buildCloudProfilePayload,
  buildCloudRecommendationPayload,
  buildCloudWatchlistPayload,
  resolveEffectiveSubscribedPlatforms,
  resolveEffectiveTripMinutes,
  sanitizeCloudPosterUrl,
} from '../domain/syncRules';
import { DEFAULT_TRIP_MINUTES } from '../domain/timeFilter';
import type {
  MediaType,
  PlatformId,
  SocialRecommendation,
  WatchlistItem,
} from '../domain/types';
import { localStoreRepository } from './localStoreRepository';
import { getSupabaseClient } from './supabaseClient';

interface ProfileRow {
  user_id: string;
  display_name: string | null;
  default_trip_min: number;
  subscribed_platforms: string[] | null;
}

interface RecommendationRow {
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
}

interface WatchlistRow {
  id: string;
  series_id: string;
  series_title: string;
  poster_url: string | null;
  media_type: string;
  genres: string;
  episode_id: string | null;
  season_number: number | null;
  episode_number: number | null;
  episode_title: string | null;
  duration_min: number | null;
  platform_id: string | null;
  platform_name: string | null;
  saved_at: string;
}

export interface SyncDownSummary {
  displayName: string | null;
  defaultTripMin: number;
  subscribedPlatforms: PlatformId[];
  recommendationsCount: number;
  watchlistCount: number;
}

function toTimestamp(iso: string | null | undefined): number {
  const parsed = iso ? Date.parse(iso) : Number.NaN;
  return Number.isFinite(parsed) ? parsed : Date.now();
}

export async function syncDownUserData(
  userId: string,
  fallbackDisplayName?: string | null
): Promise<SyncDownSummary> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase no está configurado.');
  }

  const [profileRes, recsRes, wlRes] = await Promise.all([
    client
      .from('profiles')
      .select('user_id, display_name, default_trip_min, subscribed_platforms')
      .eq('user_id', userId)
      .maybeSingle(),
    client
      .from('social_recommendations')
      .select(
        'id, series_id, series_title, genres, total_seasons, avg_episode_min, poster_url, recommended_by, note, created_at'
      )
      .eq('user_id', userId)
      .is('deleted_at', null)
      .order('created_at', { ascending: false }),
    client
      .from('watchlist_items')
      .select(
        'id, series_id, series_title, poster_url, media_type, genres, episode_id, season_number, episode_number, episode_title, duration_min, platform_id, platform_name, saved_at'
      )
      .eq('user_id', userId)
      .is('deleted_at', null)
      .order('saved_at', { ascending: false }),
  ]);

  if (profileRes.error) throw profileRes.error;
  if (recsRes.error) throw recsRes.error;
  if (wlRes.error) throw wlRes.error;

  const existingProfile = profileRes.data as ProfileRow | null;
  let displayName = existingProfile?.display_name ?? fallbackDisplayName ?? null;
  let defaultTripMin = DEFAULT_TRIP_MINUTES;
  let subscribedPlatforms: PlatformId[] = [];

  if (!existingProfile) {
    const newProfilePayload = buildCloudProfilePayload(userId, {
      displayName,
      defaultTripMin: DEFAULT_TRIP_MINUTES,
      subscribedPlatforms: [],
    });
    const { error: upsertError } = await client
      .from('profiles')
      .upsert(newProfilePayload, { onConflict: 'user_id' });
    if (upsertError) throw upsertError;
  } else {
    defaultTripMin = resolveEffectiveTripMinutes(
      existingProfile.default_trip_min,
      DEFAULT_TRIP_MINUTES
    );
    subscribedPlatforms = resolveEffectiveSubscribedPlatforms(
      existingProfile.subscribed_platforms
    );
    displayName = existingProfile.display_name;
  }

  const recommendations: SocialRecommendation[] = (
    (recsRes.data ?? []) as RecommendationRow[]
  ).map((row) => ({
    id: row.id,
    seriesId: row.series_id,
    seriesTitle: row.series_title,
    genres: row.genres ?? 'Serie recomendada',
    totalSeasons: row.total_seasons ?? 1,
    avgEpisodeMin: row.avg_episode_min ?? 45,
    posterUrl: sanitizeCloudPosterUrl(row.poster_url),
    recommendedBy: row.recommended_by,
    note: row.note,
    createdAt: toTimestamp(row.created_at),
  }));

  const watchlist: WatchlistItem[] = ((wlRes.data ?? []) as WatchlistRow[]).map(
    (row) => ({
      id: row.id,
      seriesId: row.series_id,
      seriesTitle: row.series_title,
      posterUrl: sanitizeCloudPosterUrl(row.poster_url),
      mediaType:
        row.media_type === 'movie' || row.media_type === 'anime'
          ? (row.media_type as MediaType)
          : 'series',
      genres: row.genres ?? '',
      episodeId: row.episode_id,
      seasonNumber: row.season_number,
      episodeNumber: row.episode_number,
      episodeTitle: row.episode_title,
      durationMin: row.duration_min,
      platformId: row.platform_id as PlatformId | null,
      platformName: row.platform_name,
      savedAt: toTimestamp(row.saved_at),
    })
  );

  await localStoreRepository.replaceLocalUserDataFromCloud({
    userId,
    defaultTripMin,
    subscribedPlatforms,
    recommendations,
    watchlist,
  });

  return {
    displayName,
    defaultTripMin,
    subscribedPlatforms,
    recommendationsCount: recommendations.length,
    watchlistCount: watchlist.length,
  };
}

export async function pushProfile(
  userId: string,
  input: {
    displayName?: string | null;
    defaultTripMin?: number;
    subscribedPlatforms?: PlatformId[];
  }
): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;
  try {
    const payload = buildCloudProfilePayload(userId, input);
    const { error } = await client
      .from('profiles')
      .upsert(payload, { onConflict: 'user_id' });
    return !error;
  } catch {
    return false;
  }
}

export async function pushRecommendation(
  userId: string,
  rec: SocialRecommendation
): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;
  try {
    const payload = buildCloudRecommendationPayload(userId, rec);
    const { error } = await client
      .from('social_recommendations')
      .upsert(payload, { onConflict: 'user_id,id' });
    return !error;
  } catch {
    return false;
  }
}

export async function softDeleteRecommendation(
  userId: string,
  id: string
): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;
  try {
    const nowIso = new Date().toISOString();
    const { error } = await client
      .from('social_recommendations')
      .update({ deleted_at: nowIso, updated_at: nowIso })
      .eq('user_id', userId)
      .eq('id', id);
    return !error;
  } catch {
    return false;
  }
}

export async function pushWatchlistItem(
  userId: string,
  item: WatchlistItem
): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;
  try {
    const payload = buildCloudWatchlistPayload(userId, item);
    const { error } = await client
      .from('watchlist_items')
      .upsert(payload, { onConflict: 'user_id,id' });
    return !error;
  } catch {
    return false;
  }
}

export async function softDeleteWatchlistItem(
  userId: string,
  id: string
): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;
  try {
    const nowIso = new Date().toISOString();
    const { error } = await client
      .from('watchlist_items')
      .update({ deleted_at: nowIso })
      .eq('user_id', userId)
      .eq('id', id);
    return !error;
  } catch {
    return false;
  }
}

export async function softDeleteWatchlistByEpisode(
  userId: string,
  seriesId: string,
  episodeId: string | null
): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;
  try {
    const nowIso = new Date().toISOString();
    let query = client
      .from('watchlist_items')
      .update({ deleted_at: nowIso })
      .eq('user_id', userId)
      .eq('series_id', seriesId)
      .is('deleted_at', null);

    query =
      episodeId === null
        ? query.is('episode_id', null)
        : query.eq('episode_id', episodeId);

    const { error } = await query;
    return !error;
  } catch {
    return false;
  }
}
