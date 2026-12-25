import type { MediaType, PlatformId, SeriesSearchResult } from './types';

const GENRE_ES_MAP: Record<string, string> = {
  'science-fiction': 'Ciencia Ficción',
  'sci-fi': 'Ciencia Ficción',
  'science fiction': 'Ciencia Ficción',
  crime: 'Crimen',
  comedy: 'Comedia',
  action: 'Acción',
  fantasy: 'Fantasía',
  adventure: 'Aventura',
  horror: 'Terror',
  mystery: 'Misterio',
  supernatural: 'Sobrenatural',
  thriller: 'Thriller',
  drama: 'Drama',
  romance: 'Romance',
  anime: 'Anime',
  animation: 'Animación',
  family: 'Familia',
  history: 'Historia',
  war: 'Bélica',
  sports: 'Deportes',
  music: 'Música',
  western: 'Western',
  medical: 'Médica',
  legal: 'Legal',
  espionage: 'Espionaje',
};

const SOURCE_PRIORITY: Record<'seed' | 'tmdb' | 'tvmaze', number> = {
  seed: 3,
  tmdb: 2,
  tvmaze: 1,
};

/**
 * Strips HTML tags and decodes common HTML entities returned by TVmaze summaries.
 */
export function stripHtmlTags(html: string | null | undefined): string {
  if (!html) {
    return '';
  }
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function translateGenres(genres: string[] | null | undefined): string {
  if (!genres || genres.length === 0) {
    return 'Serie';
  }
  const translated = genres
    .slice(0, 2)
    .map((g) => GENRE_ES_MAP[g.trim().toLowerCase()] ?? g.trim())
    .filter((g) => g.length > 0);
  return translated.length > 0 ? translated.join(' • ') : 'Serie';
}

export function detectMediaTypeFromTvmaze(
  type?: string | null,
  genres?: string[] | null,
  language?: string | null
): MediaType {
  const normalizedGenres = (genres ?? []).map((g) => g.trim().toLowerCase());
  if (normalizedGenres.includes('anime')) {
    return 'anime';
  }
  if (
    type?.toLowerCase() === 'animation' &&
    language?.toLowerCase() === 'japanese'
  ) {
    return 'anime';
  }
  return 'series';
}

export function mapTvmazeChannelToPlatformId(
  channelName: string | null | undefined
): PlatformId | null {
  if (!channelName) {
    return null;
  }
  const n = channelName.toLowerCase();
  // Check specific services before "amazon" so "* Amazon Channel" maps to its true service.
  if (n.includes('netflix')) return 'netflix';
  if (n.includes('disney') || n.includes('star+') || n.includes('hulu')) return 'disney';
  if (n.includes('crunchyroll')) return 'crunchyroll';
  if (n.includes('paramount')) return 'paramount';
  if (n.includes('mercado play') || n.includes('mercado libre')) return 'mercado_play';
  if (n.includes('pluto')) return 'pluto_tv';
  if (n.includes('hbo') || /\bmax\b/.test(n)) return 'max';
  if (n.includes('prime video') || n.includes('amazon')) return 'prime';
  return null;
}

/**
 * Official TMDB watch/provider IDs (including ad-supported & Amazon Channel variants in LATAM/CL).
 */
export function mapTmdbProviderIdToPlatformId(providerId: number): PlatformId | null {
  switch (providerId) {
    case 8:
    case 1796: // Netflix Standard with Ads
      return 'netflix';
    case 119:
    case 9:
    case 10:
    case 2100: // Amazon Prime Video with Ads
      return 'prime';
    case 337:
    case 390:
      return 'disney';
    case 1899:
    case 384:
    case 1825: // Max Amazon Channel
    case 2472: // HBO Max
      return 'max';
    case 283:
    case 1968: // Crunchyroll Amazon Channel
      return 'crunchyroll';
    case 531:
    case 582: // Paramount+ Amazon Channel
    case 1853:
    case 2303:
      return 'paramount';
    case 2064:
      return 'mercado_play';
    case 300:
      return 'pluto_tv';
    default:
      return null;
  }
}

/**
 * Resolves a TMDB provider using known numeric IDs first, falling back to name matching
 * so regional variants ("Netflix Standard with Ads", "Mercado Play", etc.) are caught.
 */
export function mapTmdbProviderToPlatformId(
  providerId: number,
  providerName?: string | null
): PlatformId | null {
  const byId = mapTmdbProviderIdToPlatformId(providerId);
  if (byId) {
    return byId;
  }
  return mapTvmazeChannelToPlatformId(providerName);
}

function countAvailablePlatforms(entry: SeriesSearchResult): number {
  return entry.platforms.filter((p) => p.status === 'available').length;
}

/**
 * Merges local and remote catalog results without duplicates.
 * Key groups 'series' and 'anime' under 'tv' so stale series rows and fresh anime rows
 * for the same show collapse into one entry, while keeping 'movie' distinct.
 * Priority order: seed (Spanish curated + L1 links) > tmdb > tvmaze.
 * For equal priority, the first fresh remote result replaces a stale local cache entry,
 * without letting a lower-ranked duplicate inside remote overwrite it; among duplicate
 * local entries of equal rank, the one with more available platforms (then newer updatedAt) wins.
 */
export function mergeCatalogResults(
  local: SeriesSearchResult[],
  remote: SeriesSearchResult[]
): SeriesSearchResult[] {
  const byKey = new Map<string, { item: SeriesSearchResult; fromRemote: boolean }>();

  const consider = (entry: SeriesSearchResult, fromRemote: boolean) => {
    const bucket = entry.series.mediaType === 'movie' ? 'movie' : 'tv';
    const key = `${bucket}:${entry.series.normalizedTitle}`;
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, { item: entry, fromRemote });
      return;
    }
    const existingRank = SOURCE_PRIORITY[existing.item.series.source];
    const incomingRank = SOURCE_PRIORITY[entry.series.source];
    if (incomingRank > existingRank) {
      byKey.set(key, { item: entry, fromRemote });
      return;
    }
    if (incomingRank < existingRank) {
      return;
    }
    if (fromRemote && !existing.fromRemote) {
      byKey.set(key, { item: entry, fromRemote });
      return;
    }
    if (!fromRemote && !existing.fromRemote) {
      const existingAvail = countAvailablePlatforms(existing.item);
      const incomingAvail = countAvailablePlatforms(entry);
      if (
        incomingAvail > existingAvail ||
        (incomingAvail === existingAvail &&
          entry.series.updatedAt > existing.item.series.updatedAt)
      ) {
        byKey.set(key, { item: entry, fromRemote });
      }
    }
  };

  for (const item of local) consider(item, false);
  for (const item of remote) consider(item, true);

  return [...byKey.values()]
    .map((v) => v.item)
    .sort((a, b) => {
      const rankDiff = SOURCE_PRIORITY[b.series.source] - SOURCE_PRIORITY[a.series.source];
      if (rankDiff !== 0) return rankDiff;
      return a.series.title.localeCompare(b.series.title, 'es');
    });
}
