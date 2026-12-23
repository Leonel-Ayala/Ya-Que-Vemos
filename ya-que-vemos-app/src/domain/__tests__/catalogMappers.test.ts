import { SEED_PLATFORMS } from '../../data/seedData';
import {
  mapTmdbProviderIdToPlatformId,
  mapTvmazeChannelToPlatformId,
  mergeCatalogResults,
  stripHtmlTags,
  translateGenres,
} from '../catalogMappers';
import { buildPlatformMatrix } from '../platformAvailability';
import type { SeriesSearchResult } from '../types';

function makeResult(
  id: string,
  title: string,
  source: 'seed' | 'tvmaze' | 'tmdb'
): SeriesSearchResult {
  return {
    series: {
      id,
      title,
      normalizedTitle: title.toLowerCase(),
      genres: 'Drama',
      totalSeasons: 1,
      synopsisShort: '',
      avgEpisodeMin: 45,
      posterUrl: null,
      source,
      updatedAt: 1,
    },
    platforms: buildPlatformMatrix(SEED_PLATFORMS, []),
  };
}

describe('catalogMappers (Corte Vertical 3)', () => {
  it('strips HTML tags and decodes common entities', () => {
    expect(stripHtmlTags('<p>A &amp; B &quot;test&quot;&nbsp;<b>bold</b></p>')).toBe(
      'A & B "test" bold'
    );
    expect(stripHtmlTags(null)).toBe('');
  });

  it('translates common genres to Spanish and joins with bullet', () => {
    expect(translateGenres(['Science-Fiction', 'Thriller', 'Drama'])).toBe(
      'Ciencia Ficción • Thriller'
    );
    expect(translateGenres([])).toBe('Serie');
  });

  it('maps TVmaze channels to supported PlatformIds', () => {
    expect(mapTvmazeChannelToPlatformId('Netflix')).toBe('netflix');
    expect(mapTvmazeChannelToPlatformId('Amazon Prime Video')).toBe('prime');
    expect(mapTvmazeChannelToPlatformId('Disney+')).toBe('disney');
    expect(mapTvmazeChannelToPlatformId('Hulu')).toBe('disney');
    expect(mapTvmazeChannelToPlatformId('HBO')).toBe('max');
    expect(mapTvmazeChannelToPlatformId('Max')).toBe('max');
    expect(mapTvmazeChannelToPlatformId('Crunchyroll')).toBe('crunchyroll');
    expect(mapTvmazeChannelToPlatformId('Paramount+')).toBe('paramount');
    expect(mapTvmazeChannelToPlatformId('Mercado Play')).toBe('mercado_play');
    expect(mapTvmazeChannelToPlatformId('Pluto TV')).toBe('pluto_tv');
    expect(mapTvmazeChannelToPlatformId('CBS')).toBeNull();
  });

  it('maps official TMDB provider IDs to PlatformIds', () => {
    expect(mapTmdbProviderIdToPlatformId(8)).toBe('netflix');
    expect(mapTmdbProviderIdToPlatformId(119)).toBe('prime');
    expect(mapTmdbProviderIdToPlatformId(337)).toBe('disney');
    expect(mapTmdbProviderIdToPlatformId(1899)).toBe('max');
    expect(mapTmdbProviderIdToPlatformId(384)).toBe('max');
    expect(mapTmdbProviderIdToPlatformId(283)).toBe('crunchyroll');
    expect(mapTmdbProviderIdToPlatformId(531)).toBe('paramount');
    expect(mapTmdbProviderIdToPlatformId(2064)).toBe('mercado_play');
    expect(mapTmdbProviderIdToPlatformId(300)).toBe('pluto_tv');
    expect(mapTmdbProviderIdToPlatformId(99999)).toBeNull();
  });

  it('deduplicates merged results prioritizing seed > tmdb > tvmaze', () => {
    const merged = mergeCatalogResults(
      [makeResult('dark', 'Dark', 'seed')],
      [
        makeResult('tvmaze:17861', 'Dark', 'tvmaze'),
        makeResult('tvmaze:99', 'Fallout', 'tvmaze'),
        makeResult('tmdb:99', 'Fallout', 'tmdb'),
      ]
    );

    expect(merged).toHaveLength(2);
    expect(merged[0].series.id).toBe('dark');
    expect(merged[0].series.source).toBe('seed');
    expect(merged[1].series.id).toBe('tmdb:99');
    expect(merged[1].series.source).toBe('tmdb');
  });
});
