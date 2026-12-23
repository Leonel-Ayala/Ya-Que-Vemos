import type { PlatformId, SeriesSearchResult } from './types';

const GENRE_ES_MAP: Record<string, string> = {
  'science-fiction': 'Ciencia Ficción',
  'sci-fi': 'Ciencia Ficción',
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

export function mapTvmazeChannelToPlatformId(
  channelName: string | null | undefined
): PlatformId | null {
  if (!channelName) {
    return null;
  }
  const n = channelName.toLowerCase();
  if (n.includes('netflix')) return 'netflix';
  if (n.includes('prime video') || n.includes('amazon')) return 'prime';
  if (n.includes('disney') || n.includes('star+') || n.includes('hulu')) return 'disney';
  if (n.includes('max') || n.includes('hbo')) return 'max';
  if (n.includes('crunchyroll')) return 'crunchyroll';
  if (n.includes('paramount')) return 'paramount';
  if (n.includes('mercado play')) return 'mercado_play';
  if (n.includes('pluto')) return 'pluto_tv';
  return null;
}

/**
 * Official TMDB watch/provider IDs (flatrate in Chile / LATAM).
 */
export function mapTmdbProviderIdToPlatformId(providerId: number): PlatformId | null {
  switch (providerId) {
    case 8:
      return 'netflix';
    case 119:
      return 'prime';
    case 337:
      return 'disney';
    case 1899:
    case 384:
      return 'max';
    case 283:
      return 'crunchyroll';
    case 531:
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
 * Merges local and remote catalog results without duplicates (by normalizedTitle).
 * Priority order: seed (Spanish curated + L1 links) > tmdb > tvmaze.
 */
export function mergeCatalogResults(
  local: SeriesSearchResult[],
  remote: SeriesSearchResult[]
): SeriesSearchResult[] {
  const byTitle = new Map<string, SeriesSearchResult>();

  const consider = (entry: SeriesSearchResult) => {
    const key = entry.series.normalizedTitle;
    const existing = byTitle.get(key);
    if (!existing) {
      byTitle.set(key, entry);
      return;
    }
    const existingRank = SOURCE_PRIORITY[existing.series.source];
    const incomingRank = SOURCE_PRIORITY[entry.series.source];
    if (incomingRank > existingRank) {
      byTitle.set(key, entry);
    }
  };

  for (const item of local) consider(item);
  for (const item of remote) consider(item);

  return [...byTitle.values()].sort((a, b) => {
    const rankDiff = SOURCE_PRIORITY[b.series.source] - SOURCE_PRIORITY[a.series.source];
    if (rankDiff !== 0) return rankDiff;
    return a.series.title.localeCompare(b.series.title, 'es');
  });
}
