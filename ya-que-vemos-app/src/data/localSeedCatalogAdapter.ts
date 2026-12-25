import { mergeCatalogResults } from '../domain/catalogMappers';
import { normalizeSearchText } from '../domain/normalizeText';
import { buildPlatformMatrix } from '../domain/platformAvailability';
import type {
  CatalogRepository,
  Episode,
  EpisodeDetailData,
  MediaType,
  Platform,
  PlatformAvailabilityItem,
  PlatformId,
  PlatformTier,
  Season,
  SeasonWithEpisodes,
  Series,
  SeriesPlatformAvailabilityRow,
  SeriesSearchResult,
  SocialRecommendation,
} from '../domain/types';
import { getDatabase } from './database';

interface PlatformRow {
  id: string;
  name: string;
  tier: string | null;
  allowed_hosts: string;
  search_url_template: string;
  sort_order: number;
}

interface SeriesRow {
  id: string;
  title: string;
  normalized_title: string;
  genres: string;
  total_seasons: number;
  synopsis_short: string;
  avg_episode_min: number;
  poster_url: string | null;
  media_type: string | null;
  source: 'seed' | 'tvmaze' | 'tmdb';
  updated_at: number;
}

interface AvailabilityRow {
  series_id: string;
  platform_id: string;
  region: string;
  is_available: number;
  series_deep_url: string | null;
  verified_at: number;
}

interface SeasonRow {
  id: string;
  series_id: string;
  season_number: number;
  title: string;
}

interface EpisodeRow {
  id: string;
  season_id: string;
  episode_number: number;
  title: string;
  duration_min: number;
  synopsis: string;
}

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

function mapPlatform(row: PlatformRow): Platform {
  let hosts: string[] = [];
  try {
    const parsed = JSON.parse(row.allowed_hosts);
    if (Array.isArray(parsed)) {
      hosts = parsed.filter((item): item is string => typeof item === 'string');
    }
  } catch {
    hosts = [];
  }
  return {
    id: row.id as PlatformId,
    name: row.name,
    tier: (row.tier === 'free' ? 'free' : 'subscription') as PlatformTier,
    allowedHosts: hosts,
    searchUrlTemplate: row.search_url_template,
    sortOrder: row.sort_order,
  };
}

function mapSeries(row: SeriesRow): Series {
  return {
    id: row.id,
    title: row.title,
    normalizedTitle: row.normalized_title,
    genres: row.genres,
    totalSeasons: row.total_seasons,
    synopsisShort: row.synopsis_short,
    avgEpisodeMin: row.avg_episode_min,
    posterUrl: row.poster_url ?? null,
    mediaType:
      row.media_type === 'movie' || row.media_type === 'anime'
        ? (row.media_type as MediaType)
        : 'series',
    source: row.source,
    updatedAt: row.updated_at,
  };
}

function mapAvailability(row: AvailabilityRow): SeriesPlatformAvailabilityRow {
  return {
    seriesId: row.series_id,
    platformId: row.platform_id as PlatformId,
    region: row.region,
    isAvailable: row.is_available === 1,
    seriesDeepUrl: row.series_deep_url,
    verifiedAt: row.verified_at,
  };
}

function mapSeason(row: SeasonRow): Season {
  return {
    id: row.id,
    seriesId: row.series_id,
    seasonNumber: row.season_number,
    title: row.title,
  };
}

function mapEpisode(row: EpisodeRow): Episode {
  return {
    id: row.id,
    seasonId: row.season_id,
    episodeNumber: row.episode_number,
    title: row.title,
    durationMin: row.duration_min,
    synopsis: row.synopsis,
  };
}

export class LocalSeedCatalogAdapter implements CatalogRepository {
  async getAllPlatforms(): Promise<Platform[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<PlatformRow>(
      'SELECT id, name, tier, allowed_hosts, search_url_template, sort_order FROM platforms ORDER BY sort_order ASC;'
    );
    return rows.map(mapPlatform);
  }

  async searchSeries(query: string, region = 'CL'): Promise<SeriesSearchResult[]> {
    const db = await getDatabase();
    const normalized = normalizeSearchText(query);

    const seriesRows =
      normalized.length === 0
        ? await db.getAllAsync<SeriesRow>(
            'SELECT * FROM series ORDER BY title ASC;'
          )
        : await db.getAllAsync<SeriesRow>(
            'SELECT * FROM series WHERE normalized_title LIKE ? ORDER BY title ASC;',
            `%${normalized}%`
          );

    if (seriesRows.length === 0) {
      return [];
    }

    const platforms = await this.getAllPlatforms();
    const availRows = await db.getAllAsync<AvailabilityRow>(
      'SELECT * FROM series_platform_availability WHERE region = ?;',
      region
    );

    const availBySeries = new Map<string, SeriesPlatformAvailabilityRow[]>();
    for (const row of availRows) {
      const mapped = mapAvailability(row);
      const list = availBySeries.get(mapped.seriesId) ?? [];
      list.push(mapped);
      availBySeries.set(mapped.seriesId, list);
    }

    const mapped = seriesRows.map((row) => {
      const series = mapSeries(row);
      const seriesAvail = availBySeries.get(series.id) ?? [];
      return {
        series,
        platforms: buildPlatformMatrix(platforms, seriesAvail),
      };
    });

    return mergeCatalogResults(mapped, []);
  }

  async getSeriesById(seriesId: string): Promise<Series | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<SeriesRow>(
      'SELECT * FROM series WHERE id = ?;',
      seriesId
    );
    return row ? mapSeries(row) : null;
  }

  async getSeriesPlatformMatrix(
    seriesId: string,
    region = 'CL'
  ): Promise<PlatformAvailabilityItem[]> {
    const db = await getDatabase();
    const [platforms, availRows] = await Promise.all([
      this.getAllPlatforms(),
      db.getAllAsync<AvailabilityRow>(
        'SELECT * FROM series_platform_availability WHERE series_id = ? AND region = ?;',
        seriesId,
        region
      ),
    ]);
    return buildPlatformMatrix(platforms, availRows.map(mapAvailability));
  }

  async getFirstSeasonWithEpisodes(seriesId: string): Promise<SeasonWithEpisodes | null> {
    const all = await this.getSeasonsWithEpisodes(seriesId);
    return all[0] ?? null;
  }

  async getSeasonsWithEpisodes(seriesId: string): Promise<SeasonWithEpisodes[]> {
    const db = await getDatabase();
    const seasonRows = await db.getAllAsync<SeasonRow>(
      'SELECT * FROM seasons WHERE series_id = ? ORDER BY season_number ASC;',
      seriesId
    );
    if (seasonRows.length === 0) {
      return [];
    }

    const epRows = await db.getAllAsync<EpisodeRow>(
      `SELECT e.*
       FROM episodes e
       INNER JOIN seasons s ON s.id = e.season_id
       WHERE s.series_id = ?
       ORDER BY s.season_number ASC, e.episode_number ASC;`,
      seriesId
    );

    const bySeason = new Map<string, Episode[]>();
    for (const row of epRows) {
      const list = bySeason.get(row.season_id) ?? [];
      list.push(mapEpisode(row));
      bySeason.set(row.season_id, list);
    }

    return seasonRows.map((row) => ({
      season: mapSeason(row),
      episodes: bySeason.get(row.id) ?? [],
    }));
  }

  async getEpisodeDetail(
    episodeId: string,
    platformId: PlatformId,
    region = 'CL'
  ): Promise<EpisodeDetailData | null> {
    const db = await getDatabase();

    const episodeRow = await db.getFirstAsync<EpisodeRow>(
      'SELECT * FROM episodes WHERE id = ?;',
      episodeId
    );
    if (!episodeRow) {
      return null;
    }

    const seasonRow = await db.getFirstAsync<SeasonRow>(
      'SELECT * FROM seasons WHERE id = ?;',
      episodeRow.season_id
    );
    if (!seasonRow) {
      return null;
    }

    const [seriesRow, platformRow, availRow, epLinkRow] = await Promise.all([
      db.getFirstAsync<SeriesRow>(
        'SELECT * FROM series WHERE id = ?;',
        seasonRow.series_id
      ),
      db.getFirstAsync<PlatformRow>(
        'SELECT id, name, tier, allowed_hosts, search_url_template, sort_order FROM platforms WHERE id = ?;',
        platformId
      ),
      db.getFirstAsync<AvailabilityRow>(
        'SELECT * FROM series_platform_availability WHERE series_id = ? AND platform_id = ? AND region = ?;',
        seasonRow.series_id,
        platformId,
        region
      ),
      db.getFirstAsync<{ episode_deep_url: string | null; is_verified: number }>(
        'SELECT episode_deep_url, is_verified FROM episode_platform_links WHERE episode_id = ? AND platform_id = ?;',
        episodeId,
        platformId
      ),
    ]);

    if (!seriesRow || !platformRow) {
      return null;
    }

    return {
      episode: mapEpisode(episodeRow),
      season: mapSeason(seasonRow),
      series: mapSeries(seriesRow),
      platform: mapPlatform(platformRow),
      seriesDeepUrl: availRow && availRow.is_available === 1 ? availRow.series_deep_url : null,
      episodeDeepUrl: epLinkRow ? epLinkRow.episode_deep_url : null,
      isEpisodeUrlVerified: epLinkRow ? epLinkRow.is_verified === 1 : false,
    };
  }

  async getInitialRecommendations(): Promise<SocialRecommendation[]> {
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
}

export const catalogRepository: CatalogRepository = new LocalSeedCatalogAdapter();
