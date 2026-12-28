import { normalizeSearchText } from '../domain/normalizeText';
import {
  normalizeSubscribedPlatforms,
  serializeSubscribedPlatforms,
  SUBSCRIBED_PLATFORMS_PREF_KEY,
} from '../domain/subscribedPlatforms';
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
import { SEED_RECOMMENDATIONS, SEED_SERIES } from './seedData';

const ACTIVE_USER_PREF_KEY = 'active_user_id';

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
        COALESCE(s.genres, r.genres) AS genres,
        COALESCE(s.total_seasons, r.total_seasons) AS total_seasons,
        COALESCE(s.avg_episode_min, r.avg_episode_min) AS avg_episode_min,
        COALESCE(s.poster_url, r.poster_url) AS poster_url,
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

    const genres = matchedSeries ? matchedSeries.genres : 'Serie recomendada';
    const totalSeasons = matchedSeries ? matchedSeries.total_seasons : 1;
    const avgEpisodeMin = matchedSeries ? matchedSeries.avg_episode_min : 45;
    const posterUrl = matchedSeries ? matchedSeries.poster_url : null;

    await db.runAsync(
      `INSERT INTO social_recommendations
       (id, series_id, series_title, genres, total_seasons, avg_episode_min, poster_url, recommended_by, note, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      id,
      matchedSeries ? matchedSeries.id : null,
      storedTitle,
      genres,
      totalSeasons,
      avgEpisodeMin,
      posterUrl,
      input.recommendedBy,
      input.note,
      createdAt
    );

    return {
      id,
      seriesId: matchedSeries ? matchedSeries.id : null,
      seriesTitle: storedTitle,
      genres,
      totalSeasons,
      avgEpisodeMin,
      posterUrl,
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

  async getSubscribedPlatforms(): Promise<PlatformId[]> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{ value: string }>(
      'SELECT value FROM user_preferences WHERE key = ?;',
      SUBSCRIBED_PLATFORMS_PREF_KEY
    );
    return normalizeSubscribedPlatforms(row?.value);
  }

  async setSubscribedPlatforms(ids: PlatformId[]): Promise<PlatformId[]> {
    const normalized = normalizeSubscribedPlatforms(ids);
    const db = await getDatabase();
    await db.runAsync(
      `INSERT OR REPLACE INTO user_preferences (key, value, updated_at)
       VALUES (?, ?, ?);`,
      SUBSCRIBED_PLATFORMS_PREF_KEY,
      serializeSubscribedPlatforms(normalized),
      Date.now()
    );
    return normalized;
  }

  async getActiveUserId(): Promise<string | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{ value: string }>(
      'SELECT value FROM user_preferences WHERE key = ?;',
      ACTIVE_USER_PREF_KEY
    );
    return row && row.value.trim().length > 0 ? row.value.trim() : null;
  }

  async setActiveUserId(userId: string | null): Promise<void> {
    const db = await getDatabase();
    if (!userId) {
      await db.runAsync(
        'DELETE FROM user_preferences WHERE key = ?;',
        ACTIVE_USER_PREF_KEY
      );
      return;
    }
    await db.runAsync(
      `INSERT OR REPLACE INTO user_preferences (key, value, updated_at)
       VALUES (?, ?, ?);`,
      ACTIVE_USER_PREF_KEY,
      userId,
      Date.now()
    );
  }

  async getWatchlistItemByEpisode(
    seriesId: string,
    episodeId: string | null
  ): Promise<WatchlistItem | null> {
    const db = await getDatabase();
    const row =
      episodeId === null
        ? await db.getFirstAsync<WatchlistJoinRow>(
            `SELECT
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
             WHERE w.series_id = ? AND w.episode_id IS NULL
             LIMIT 1;`,
            seriesId
          )
        : await db.getFirstAsync<WatchlistJoinRow>(
            `SELECT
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
             WHERE w.series_id = ? AND w.episode_id = ?
             LIMIT 1;`,
            seriesId,
            episodeId
          );

    if (!row) {
      return null;
    }

    return {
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
    };
  }

  /**
   * Replaces private local user tables (watchlist, recommendations, default_trip_min)
   * with data scoped strictly to the authenticated cloud user.
   */
  async replaceLocalUserDataFromCloud(data: {
    userId: string;
    defaultTripMin: number;
    subscribedPlatforms?: PlatformId[];
    recommendations: SocialRecommendation[];
    watchlist: WatchlistItem[];
  }): Promise<void> {
    const db = await getDatabase();
    const safeMinutes = normalizeTripMinutes(data.defaultTripMin);
    const now = Date.now();

    await db.withTransactionAsync(async () => {
      await db.runAsync('DELETE FROM watchlist_items;');
      await db.runAsync('DELETE FROM social_recommendations;');

      for (const item of data.watchlist) {
        const source = item.seriesId.startsWith('tmdb:')
          ? 'tmdb'
          : item.seriesId.startsWith('tvmaze:')
            ? 'tvmaze'
            : 'seed';

        await db.runAsync(
          `INSERT OR IGNORE INTO series
           (id, title, normalized_title, genres, total_seasons, synopsis_short, avg_episode_min, poster_url, media_type, source, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
          item.seriesId,
          item.seriesTitle,
          normalizeSearchText(item.seriesTitle),
          item.genres || 'Serie',
          item.mediaType === 'movie' ? 0 : Math.max(1, item.seasonNumber ?? 1),
          'Sincronizado desde tu cuenta en la nube.',
          item.durationMin && item.durationMin > 0
            ? item.durationMin
            : item.mediaType === 'movie'
              ? 100
              : 45,
          item.posterUrl,
          item.mediaType,
          source,
          now
        );

        if (item.episodeId) {
          const seasonNumber = item.seasonNumber ?? (item.mediaType === 'movie' ? 0 : 1);
          const seasonId = `${item.seriesId}-s${seasonNumber}`;
          const seasonTitle =
            item.mediaType === 'movie' ? 'Película' : `Temporada ${seasonNumber}`;

          await db.runAsync(
            `INSERT OR IGNORE INTO seasons (id, series_id, season_number, title)
             VALUES (?, ?, ?, ?);`,
            seasonId,
            item.seriesId,
            seasonNumber,
            seasonTitle
          );

          await db.runAsync(
            `INSERT OR IGNORE INTO episodes (id, season_id, episode_number, title, duration_min, synopsis)
             VALUES (?, ?, ?, ?, ?, ?);`,
            item.episodeId,
            seasonId,
            item.episodeNumber ?? 1,
            item.episodeTitle || item.seriesTitle,
            item.durationMin && item.durationMin > 0 ? item.durationMin : 45,
            'Sincronizado desde tu cuenta en la nube.'
          );
        }

        await db.runAsync(
          `INSERT OR REPLACE INTO watchlist_items (id, series_id, episode_id, platform_id, saved_at)
           VALUES (?, ?, ?, ?, ?);`,
          item.id,
          item.seriesId,
          item.episodeId,
          item.platformId,
          item.savedAt
        );
      }

      for (const rec of data.recommendations) {
        if (rec.seriesId) {
          const source = rec.seriesId.startsWith('tmdb:')
            ? 'tmdb'
            : rec.seriesId.startsWith('tvmaze:')
              ? 'tvmaze'
              : 'seed';
          await db.runAsync(
            `INSERT OR IGNORE INTO series
             (id, title, normalized_title, genres, total_seasons, synopsis_short, avg_episode_min, poster_url, media_type, source, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'series', ?, ?);`,
            rec.seriesId,
            rec.seriesTitle,
            normalizeSearchText(rec.seriesTitle),
            rec.genres || 'Serie recomendada',
            Math.max(0, rec.totalSeasons ?? 1),
            'Sincronizado desde tu cuenta en la nube.',
            rec.avgEpisodeMin > 0 ? rec.avgEpisodeMin : 45,
            rec.posterUrl,
            source,
            now
          );
        }

        await db.runAsync(
          `INSERT OR REPLACE INTO social_recommendations
           (id, series_id, series_title, genres, total_seasons, avg_episode_min, poster_url, recommended_by, note, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
          rec.id,
          rec.seriesId,
          rec.seriesTitle,
          rec.genres,
          rec.totalSeasons,
          rec.avgEpisodeMin,
          rec.posterUrl,
          rec.recommendedBy,
          rec.note,
          rec.createdAt
        );
      }

      await db.runAsync(
        `INSERT OR REPLACE INTO user_preferences (key, value, updated_at)
         VALUES (?, ?, ?);`,
        DEFAULT_TRIP_MIN_PREF_KEY,
        String(safeMinutes),
        now
      );

      await db.runAsync(
        `INSERT OR REPLACE INTO user_preferences (key, value, updated_at)
         VALUES (?, ?, ?);`,
        SUBSCRIBED_PLATFORMS_PREF_KEY,
        serializeSubscribedPlatforms(data.subscribedPlatforms ?? []),
        now
      );

      await db.runAsync(
        `INSERT OR REPLACE INTO user_preferences (key, value, updated_at)
         VALUES (?, ?, ?);`,
        ACTIVE_USER_PREF_KEY,
        data.userId,
        now
      );
    });
  }

  /**
   * Clears all private rows belonging to a signed-out account and restores
   * the default offline guest seed so data never leaks across users on the same device.
   */
  async resetLocalAccountDataToGuest(): Promise<void> {
    const db = await getDatabase();
    const now = Date.now();

    await db.withTransactionAsync(async () => {
      await db.runAsync('DELETE FROM watchlist_items;');
      await db.runAsync('DELETE FROM social_recommendations;');

      for (const rec of SEED_RECOMMENDATIONS) {
        const series = SEED_SERIES.find((s) => s.id === rec.seriesId);
        if (!series) continue;
        await db.runAsync(
          `INSERT OR IGNORE INTO social_recommendations
           (id, series_id, series_title, genres, total_seasons, avg_episode_min, poster_url, recommended_by, note, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
          rec.id,
          rec.seriesId,
          series.title,
          series.genres,
          series.totalSeasons,
          series.avgEpisodeMin,
          series.posterUrl,
          rec.recommendedBy,
          rec.note,
          rec.createdAt
        );
      }

      await db.runAsync(
        `INSERT OR REPLACE INTO user_preferences (key, value, updated_at)
         VALUES (?, ?, ?);`,
        DEFAULT_TRIP_MIN_PREF_KEY,
        '60',
        now
      );
      await db.runAsync(
        'DELETE FROM user_preferences WHERE key = ?;',
        SUBSCRIBED_PLATFORMS_PREF_KEY
      );
      await db.runAsync(
        'DELETE FROM user_preferences WHERE key = ?;',
        ACTIVE_USER_PREF_KEY
      );
    });
  }
}

export const localStoreRepository = new LocalStoreRepository();
