import * as SQLite from 'expo-sqlite';
import {
  SEED_AVAILABILITY,
  SEED_EPISODE_LINKS,
  SEED_EPISODES,
  SEED_PLATFORMS,
  SEED_RECOMMENDATIONS,
  SEED_SEASONS,
  SEED_SERIES,
} from './seedData';

const DB_NAME = 'ya_que_vemos.db';
const CURRENT_SEED_VERSION = '6';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function initializeSchema(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS platforms (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      tier TEXT NOT NULL DEFAULT 'subscription',
      allowed_hosts TEXT NOT NULL,
      search_url_template TEXT NOT NULL,
      sort_order INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS series (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      normalized_title TEXT NOT NULL,
      genres TEXT NOT NULL,
      total_seasons INTEGER NOT NULL,
      synopsis_short TEXT NOT NULL,
      avg_episode_min INTEGER NOT NULL,
      poster_url TEXT,
      media_type TEXT NOT NULL DEFAULT 'series',
      source TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_series_normalized_title
      ON series (normalized_title);

    CREATE TABLE IF NOT EXISTS series_platform_availability (
      series_id TEXT NOT NULL,
      platform_id TEXT NOT NULL,
      region TEXT NOT NULL,
      is_available INTEGER NOT NULL,
      series_deep_url TEXT,
      verified_at INTEGER NOT NULL,
      PRIMARY KEY (series_id, platform_id, region),
      FOREIGN KEY (series_id) REFERENCES series(id) ON DELETE CASCADE,
      FOREIGN KEY (platform_id) REFERENCES platforms(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS seasons (
      id TEXT PRIMARY KEY NOT NULL,
      series_id TEXT NOT NULL,
      season_number INTEGER NOT NULL,
      title TEXT NOT NULL,
      FOREIGN KEY (series_id) REFERENCES series(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS episodes (
      id TEXT PRIMARY KEY NOT NULL,
      season_id TEXT NOT NULL,
      episode_number INTEGER NOT NULL,
      title TEXT NOT NULL,
      duration_min INTEGER NOT NULL,
      synopsis TEXT NOT NULL,
      FOREIGN KEY (season_id) REFERENCES seasons(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS episode_platform_links (
      episode_id TEXT NOT NULL,
      platform_id TEXT NOT NULL,
      episode_deep_url TEXT,
      is_verified INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (episode_id, platform_id),
      FOREIGN KEY (episode_id) REFERENCES episodes(id) ON DELETE CASCADE,
      FOREIGN KEY (platform_id) REFERENCES platforms(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS social_recommendations (
      id TEXT PRIMARY KEY NOT NULL,
      series_id TEXT,
      series_title TEXT NOT NULL,
      recommended_by TEXT NOT NULL,
      note TEXT,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (series_id) REFERENCES series(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS watchlist_items (
      id TEXT PRIMARY KEY NOT NULL,
      series_id TEXT NOT NULL,
      episode_id TEXT,
      platform_id TEXT,
      saved_at INTEGER NOT NULL,
      FOREIGN KEY (series_id) REFERENCES series(id) ON DELETE CASCADE,
      FOREIGN KEY (episode_id) REFERENCES episodes(id) ON DELETE SET NULL,
      FOREIGN KEY (platform_id) REFERENCES platforms(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS user_preferences (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS auth_storage (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `);

  // Safe migration for existing local databases created before poster_url existed
  const cols = await db.getAllAsync<{ name: string }>('PRAGMA table_info(series);');
  const hasPosterUrl = cols.some((c) => c.name === 'poster_url');
  if (!hasPosterUrl) {
    await db.execAsync('ALTER TABLE series ADD COLUMN poster_url TEXT;');
  }
  const hasMediaType = cols.some((c) => c.name === 'media_type');
  if (!hasMediaType) {
    await db.execAsync("ALTER TABLE series ADD COLUMN media_type TEXT NOT NULL DEFAULT 'series';");
  }

  // Safe migration for platforms.tier
  const platformCols = await db.getAllAsync<{ name: string }>('PRAGMA table_info(platforms);');
  const hasTier = platformCols.some((c) => c.name === 'tier');
  if (!hasTier) {
    await db.execAsync("ALTER TABLE platforms ADD COLUMN tier TEXT NOT NULL DEFAULT 'subscription';");
  }

  // Safe migration for synced metadata columns on social_recommendations (PBI-08)
  const recCols = await db.getAllAsync<{ name: string }>(
    'PRAGMA table_info(social_recommendations);'
  );
  const recColNames = new Set(recCols.map((c) => c.name));
  if (!recColNames.has('genres')) {
    await db.execAsync('ALTER TABLE social_recommendations ADD COLUMN genres TEXT;');
  }
  if (!recColNames.has('total_seasons')) {
    await db.execAsync('ALTER TABLE social_recommendations ADD COLUMN total_seasons INTEGER;');
  }
  if (!recColNames.has('avg_episode_min')) {
    await db.execAsync('ALTER TABLE social_recommendations ADD COLUMN avg_episode_min INTEGER;');
  }
  if (!recColNames.has('poster_url')) {
    await db.execAsync('ALTER TABLE social_recommendations ADD COLUMN poster_url TEXT;');
  }

  // Idempotent cleanup of stale TVmaze or legacy 'tmdb:<digits>' rows when a modern
  // 'tmdb:tv:*' / 'tmdb:movie:*' counterpart exists for the same normalized_title.
  await db.execAsync(`
    DELETE FROM series
    WHERE source != 'seed'
      AND (
        source = 'tvmaze'
        OR (source = 'tmdb' AND id NOT LIKE 'tmdb:tv:%' AND id NOT LIKE 'tmdb:movie:%')
      )
      AND id NOT IN (SELECT series_id FROM watchlist_items)
      AND EXISTS (
        SELECT 1 FROM series modern
        WHERE modern.normalized_title = series.normalized_title
          AND modern.source = 'tmdb'
          AND (modern.id LIKE 'tmdb:tv:%' OR modern.id LIKE 'tmdb:movie:%')
      );
  `);
}

async function seedDatabaseIfNeeded(db: SQLite.SQLiteDatabase): Promise<void> {
  const versionRow = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM user_preferences WHERE key = ?;',
    'seed_version'
  );
  if (versionRow && versionRow.value === CURRENT_SEED_VERSION) {
    return;
  }

  await db.withTransactionAsync(async () => {
    for (const p of SEED_PLATFORMS) {
      await db.runAsync(
        `INSERT OR REPLACE INTO platforms (id, name, tier, allowed_hosts, search_url_template, sort_order)
         VALUES (?, ?, ?, ?, ?, ?);`,
        p.id,
        p.name,
        p.tier,
        JSON.stringify(p.allowedHosts),
        p.searchUrlTemplate,
        p.sortOrder
      );
    }

    for (const s of SEED_SERIES) {
      await db.runAsync(
        `INSERT OR REPLACE INTO series
         (id, title, normalized_title, genres, total_seasons, synopsis_short, avg_episode_min, poster_url, media_type, source, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        s.id,
        s.title,
        s.normalizedTitle,
        s.genres,
        s.totalSeasons,
        s.synopsisShort,
        s.avgEpisodeMin,
        s.posterUrl,
        s.mediaType,
        s.source,
        s.updatedAt
      );
    }

    for (const a of SEED_AVAILABILITY) {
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

    for (const season of SEED_SEASONS) {
      await db.runAsync(
        `INSERT OR REPLACE INTO seasons (id, series_id, season_number, title)
         VALUES (?, ?, ?, ?);`,
        season.id,
        season.seriesId,
        season.seasonNumber,
        season.title
      );
    }

    for (const ep of SEED_EPISODES) {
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

    for (const link of SEED_EPISODE_LINKS) {
      await db.runAsync(
        `INSERT OR REPLACE INTO episode_platform_links
         (episode_id, platform_id, episode_deep_url, is_verified)
         VALUES (?, ?, ?, ?);`,
        link.episodeId,
        link.platformId,
        link.episodeDeepUrl,
        link.isVerified ? 1 : 0
      );
    }

    for (const rec of SEED_RECOMMENDATIONS) {
      const series = SEED_SERIES.find((s) => s.id === rec.seriesId);
      if (!series) continue;
      await db.runAsync(
        `INSERT OR IGNORE INTO social_recommendations
         (id, series_id, series_title, recommended_by, note, created_at)
         VALUES (?, ?, ?, ?, ?, ?);`,
        rec.id,
        rec.seriesId,
        series.title,
        rec.recommendedBy,
        rec.note,
        rec.createdAt
      );
    }

    await db.runAsync(
      `INSERT OR REPLACE INTO user_preferences (key, value, updated_at)
       VALUES (?, ?, ?);`,
      'seed_version',
      CURRENT_SEED_VERSION,
      Date.now()
    );
  });
}

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await initializeSchema(db);
      await seedDatabaseIfNeeded(db);
      return db;
    })();
  }
  return dbPromise;
}
