import { normalizeSearchText } from '../domain/normalizeText';
import {
  DEFAULT_TRIP_MIN_PREF_KEY,
  normalizeTripMinutes,
} from '../domain/timeFilter';
import type {
  MediaType,
  PlatformId,
  SocialRecommendation,
  WatchlistItem,
} from '../domain/types';
import { getDatabase } from './database';

interface RecommendationJoinRow {
  id: string;
  series_id: string | null;
  series_title: string;
  genres: string | null;
  total_seasons: number | null;
  avg_episode_min: number | null;
  poster_url: string | null;
  recommended_by: string;
  note: string | null;
  created_at: number;
}

interface WatchlistJoinRow {
  id: string;
  series_id: string;
  series_title: string;
  poster_url: string | null;
  media_type: string | null;
  genres: string;
  episode_id: string | null;
  season_number: number | null;
  episode_number: number | null;
  episode_title: string | null;
  duration_min: number | null;
  platform_id: string | null;
  platform_name: string | null;
  saved_at: number;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
}

export class LocalStoreRepository {
  async listRecommendations(): Promise<SocialRecommendation[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<RecommendationJoinRow>(`
      SELECT
        r.id,
        r.series_id,
        r.series_title,
        s.genres,
        s.total_seasons,
        s.avg_episode_min,
        s.poster_url,
        r.recommended_by,
        r.note,
        r.created_at
      FROM social_recommendations r
      LEFT JOIN series s ON s.id = r.series_id
      ORDER BY r.created_at DESC;
    `);

    return rows.map((row) => ({
      id: row.id,
      seriesId: row.series_id,
      seriesTitle: row.series_title,
      genres: row.genres ?? 'Serie recomendada',
      totalSeasons: row.total_seasons ?? 1,
      avgEpisodeMin: row.avg_episode_min ?? 45,
      posterUrl: row.poster_url ?? null,
      recommendedBy: row.recommended_by,
      note: row.note,
      createdAt: row.created_at,
    }));
  }

  async addRecommendation(input: {
    seriesTitle: string;
    recommendedBy: string;
    note: string | null;
  }): Promise<SocialRecommendation> {
    const db = await getDatabase();
    const normalized = normalizeSearchText(input.seriesTitle);

    const matchedSeries = await db.getFirstAsync<{
      id: string;
      title: string;
      genres: string;
      total_seasons: number;
      avg_episode_min: number;
      poster_url: string | null;
    }>(
      'SELECT id, title, genres, total_seasons, avg_episode_min, poster_url FROM series WHERE normalized_title = ? LIMIT 1;',
      normalized
    );

    const id = makeId('rec');
    const createdAt = Date.now();
    const storedTitle = matchedSeries ? matchedSeries.title : input.seriesTitle;

    await db.runAsync(
      `INSERT INTO social_recommendations
       (id, series_id, series_title, recommended_by, note, created_at)
       VALUES (?, ?, ?, ?, ?, ?);`,
      id,
      matchedSeries ? matchedSeries.id : null,
      storedTitle,
      input.recommendedBy,
      input.note,
      createdAt
    );

    return {
      id,
      seriesId: matchedSeries ? matchedSeries.id : null,
      seriesTitle: storedTitle,
      genres: matchedSeries ? matchedSeries.genres : 'Serie recomendada',
      totalSeasons: matchedSeries ? matchedSeries.total_seasons : 1,
      avgEpisodeMin: matchedSeries ? matchedSeries.avg_episode_min : 45,
      posterUrl: matchedSeries ? matchedSeries.poster_url : null,
      recommendedBy: input.recommendedBy,
      note: input.note,
      createdAt,
    };
  }

  async deleteRecommendation(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM social_recommendations WHERE id = ?;', id);
  }

  async listWatchlist(): Promise<WatchlistItem[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<WatchlistJoinRow>(`
      SELECT
        w.id,
        w.series_id,
        s.title AS series_title,
        s.poster_url,
        s.media_type,
        s.genres,
        w.episode_id,
        sn.season_number,
        e.episode_number,
        e.title AS episode_title,
        e.duration_min,
        w.platform_id,
        p.name AS platform_name,
        w.saved_at
      FROM watchlist_items w
      INNER JOIN series s ON s.id = w.series_id
      LEFT JOIN episodes e ON e.id = w.episode_id
      LEFT JOIN seasons sn ON sn.id = e.season_id
      LEFT JOIN platforms p ON p.id = w.platform_id
      ORDER BY w.saved_at DESC;
    `);

    return rows.map((row) => ({
      id: row.id,
      seriesId: row.series_id,
      seriesTitle: row.series_title,
      posterUrl: row.poster_url ?? null,
      mediaType:
        row.media_type === 'movie' || row.media_type === 'anime'
          ? (row.media_type as MediaType)
          : 'series',
      genres: row.genres,
      episodeId: row.episode_id,
      seasonNumber: row.season_number,
      episodeNumber: row.episode_number,
      episodeTitle: row.episode_title,
      durationMin: row.duration_min,
      platformId: row.platform_id as PlatformId | null,
      platformName: row.platform_name,
      savedAt: row.saved_at,
    }));
  }

  async getWatchlistCount(): Promise<number> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM watchlist_items;'
    );
    return row ? row.count : 0;
  }

  async isInWatchlist(seriesId: string, episodeId: string | null): Promise<boolean> {
    const db = await getDatabase();
    const row =
      episodeId === null
        ? await db.getFirstAsync<{ id: string }>(
            'SELECT id FROM watchlist_items WHERE series_id = ? AND episode_id IS NULL LIMIT 1;',
            seriesId
          )
        : await db.getFirstAsync<{ id: string }>(
            'SELECT id FROM watchlist_items WHERE series_id = ? AND episode_id = ? LIMIT 1;',
            seriesId,
            episodeId
          );
    return row !== null;
  }

  async saveToWatchlist(params: {
    seriesId: string;
    episodeId: string | null;
    platformId: PlatformId | null;
  }): Promise<{ alreadySaved: boolean }> {
    const exists = await this.isInWatchlist(params.seriesId, params.episodeId);
    if (exists) {
      return { alreadySaved: true };
    }
    const db = await getDatabase();
    await db.runAsync(
      `INSERT INTO watchlist_items (id, series_id, episode_id, platform_id, saved_at)
       VALUES (?, ?, ?, ?, ?);`,
      makeId('wl'),
      params.seriesId,
      params.episodeId,
      params.platformId,
      Date.now()
    );
    return { alreadySaved: false };
  }

  async removeFromWatchlist(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM watchlist_items WHERE id = ?;', id);
  }

  async removeWatchlistByEpisode(
    seriesId: string,
    episodeId: string | null
  ): Promise<void> {
    const db = await getDatabase();
    if (episodeId === null) {
      await db.runAsync(
        'DELETE FROM watchlist_items WHERE series_id = ? AND episode_id IS NULL;',
        seriesId
      );
    } else {
      await db.runAsync(
        'DELETE FROM watchlist_items WHERE series_id = ? AND episode_id = ?;',
        seriesId,
        episodeId
      );
    }
  }

  async getDefaultTripMinutes(): Promise<number> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{ value: string }>(
      'SELECT value FROM user_preferences WHERE key = ?;',
      DEFAULT_TRIP_MIN_PREF_KEY
    );
    return normalizeTripMinutes(row?.value);
  }

  async setDefaultTripMinutes(minutes: number): Promise<number> {
    const normalized = normalizeTripMinutes(minutes);
    const db = await getDatabase();
    await db.runAsync(
      `INSERT OR REPLACE INTO user_preferences (key, value, updated_at)
       VALUES (?, ?, ?);`,
      DEFAULT_TRIP_MIN_PREF_KEY,
      String(normalized),
      Date.now()
    );
    return normalized;
  }
}

export const localStoreRepository = new LocalStoreRepository();
