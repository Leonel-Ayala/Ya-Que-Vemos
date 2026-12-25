import type {
  SeasonWithEpisodes,
  Series,
  SeriesPlatformAvailabilityRow,
} from '../domain/types';
import { getDatabase } from './database';

export interface RemoteSeriesCacheEntry {
  series: Series;
  availability: SeriesPlatformAvailabilityRow[];
}

/**
 * Caches remote catalog search results into SQLite for offline browsing.
 * Never overwrites curated 'seed' rows (preserving Spanish synopses & L1 links).
 */
export async function cacheRemoteSeriesBatch(
  entries: RemoteSeriesCacheEntry[],
  region = 'CL'
): Promise<void> {
  if (entries.length === 0) {
    return;
  }

  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    for (const { series, availability } of entries) {
      const existing = await db.getFirstAsync<{ source: string }>(
        'SELECT source FROM series WHERE id = ? OR normalized_title = ? LIMIT 1;',
        series.id,
        series.normalizedTitle
      );

      if (
        existing &&
        (existing.source === 'seed' ||
          (existing.source === 'tmdb' && series.source === 'tvmaze'))
      ) {
        continue;
      }

      await db.runAsync(
        `INSERT INTO series
         (id, title, normalized_title, genres, total_seasons, synopsis_short, avg_episode_min, poster_url, media_type, source, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           title = excluded.title,
           normalized_title = excluded.normalized_title,
           genres = excluded.genres,
           total_seasons = CASE WHEN excluded.media_type = 'movie' THEN 0 ELSE excluded.total_seasons END,
           synopsis_short = excluded.synopsis_short,
           avg_episode_min = CASE WHEN excluded.media_type = 'movie' THEN excluded.avg_episode_min ELSE series.avg_episode_min END,
           poster_url = COALESCE(excluded.poster_url, series.poster_url),
           media_type = excluded.media_type,
           source = excluded.source,
           updated_at = excluded.updated_at;`,
        series.id,
        series.title,
        series.normalizedTitle,
        series.genres,
        series.totalSeasons,
        series.synopsisShort,
        series.avgEpisodeMin,
        series.posterUrl,
        series.mediaType,
        series.source,
        series.updatedAt
      );

      // Movies have a single synthetic season/episode row so time-filter, detail & watchlist work uniformly offline.
      if (series.mediaType === 'movie') {
        const seasonId = `${series.id}-s0`;
        const episodeId = `${seasonId}-e1`;
        await db.runAsync(
          `INSERT OR REPLACE INTO seasons (id, series_id, season_number, title)
           VALUES (?, ?, 0, 'Película');`,
          seasonId,
          series.id
        );
        await db.runAsync(
          `INSERT OR REPLACE INTO episodes (id, season_id, episode_number, title, duration_min, synopsis)
           VALUES (?, ?, 1, ?, ?, ?);`,
          episodeId,
          seasonId,
          series.title,
          series.avgEpisodeMin > 0 ? series.avgEpisodeMin : 100,
          series.synopsisShort
        );
      }

      await db.runAsync(
        'DELETE FROM series_platform_availability WHERE series_id = ? AND region = ?;',
        series.id,
        region
      );

      for (const a of availability) {
        await db.runAsync(
          `INSERT OR REPLACE INTO series_platform_availability
           (series_id, platform_id, region, is_available, series_deep_url, verified_at)
           VALUES (?, ?, ?, ?, ?, ?);`,
          a.seriesId,
          a.platformId,
          a.region,
          a.isAvailable ? 1 : 0,
          a.seriesDeepUrl,
          a.verifiedAt
        );
      }

      // Clean redundant stale TVmaze or legacy 'tmdb:<id>' rows for the same title
      // (protecting curated 'seed' rows and anything referenced in watchlist_items).
      if (series.source === 'tmdb') {
        await db.runAsync(
          `DELETE FROM series
           WHERE normalized_title = ?
             AND id != ?
             AND source != 'seed'
             AND (
               source = 'tvmaze'
               OR (source = 'tmdb' AND id NOT LIKE 'tmdb:tv:%' AND id NOT LIKE 'tmdb:movie:%')
             )
             AND id NOT IN (SELECT series_id FROM watchlist_items);`,
          series.normalizedTitle,
          series.id
        );
      }
    }
  });
}

/**
 * Caches all fetched seasons and episodes for a remote series in SQLite
 * so subsequent visits work 100% offline.
 */
export async function cacheRemoteSeasonsAndEpisodes(
  seriesId: string,
  bundles: SeasonWithEpisodes[]
): Promise<void> {
  if (bundles.length === 0) {
    return;
  }

  const db = await getDatabase();
  const allEpisodes = bundles.flatMap((b) => b.episodes);
  const avgMin =
    allEpisodes.length > 0
      ? Math.round(
          allEpisodes.reduce((sum, ep) => sum + ep.durationMin, 0) / allEpisodes.length
        )
      : 45;

  await db.withTransactionAsync(async () => {
    for (const { season, episodes } of bundles) {
      await db.runAsync(
        `INSERT OR REPLACE INTO seasons (id, series_id, season_number, title)
         VALUES (?, ?, ?, ?);`,
        season.id,
        season.seriesId,
        season.seasonNumber,
        season.title
      );

      for (const ep of episodes) {
        await db.runAsync(
          `INSERT OR REPLACE INTO episodes (id, season_id, episode_number, title, duration_min, synopsis)
           VALUES (?, ?, ?, ?, ?, ?);`,
          ep.id,
          ep.seasonId,
          ep.episodeNumber,
          ep.title,
          ep.durationMin,
          ep.synopsis
        );
      }
    }

    await db.runAsync(
      `UPDATE series
       SET total_seasons = ?, avg_episode_min = ?, updated_at = ?
       WHERE id = ? AND source != 'seed';`,
      bundles.length,
      avgMin,
      Date.now(),
      seriesId
    );
  });
}
