import { SEED_PLATFORMS } from '../../data/seedData';
import {
  detectMediaTypeFromTvmaze,
  mapTmdbProviderIdToPlatformId,
  mapTmdbProviderToPlatformId,
  mapTvmazeChannelToPlatformId,
  mergeCatalogResults,
  stripHtmlTags,
  translateGenres,
} from '../catalogMappers';
import { buildPlatformMatrix } from '../platformAvailability';
import type { MediaType, SeriesSearchResult } from '../types';

function makeResult(
  id: string,
  title: string,
  source: 'seed' | 'tvmaze' | 'tmdb',
  mediaType: MediaType = 'series'
): SeriesSearchResult {
  return {
    series: {
      id,
      title,
      normalizedTitle: title.toLowerCase(),
      genres: 'Drama',
      totalSeasons: mediaType === 'movie' ? 0 : 1,
      synopsisShort: '',
      avgEpisodeMin: mediaType === 'movie' ? 120 : 45,
      posterUrl: null,
      mediaType,
      source,
      updatedAt: 1,
    },
    platforms: buildPlatformMatrix(SEED_PLATFORMS, []),
  };
}

describe('catalogMappers (Multi-content + Robust CL Providers)', () => {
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
    expect(translateGenres(['Animation', 'Fantasy'])).toBe('Animación • Fantasía');
    expect(translateGenres([])).toBe('Serie');
  });

  it('detects anime vs series from TVmaze metadata', () => {
    expect(detectMediaTypeFromTvmaze('Animation', ['Anime', 'Action'], 'Japanese')).toBe('anime');
    expect(detectMediaTypeFromTvmaze('Animation', ['Fantasy'], 'Japanese')).toBe('anime');
    expect(detectMediaTypeFromTvmaze('Scripted', ['Drama'], 'English')).toBe('series');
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

  it('maps official & variant TMDB provider IDs and falls back to provider name', () => {
    expect(mapTmdbProviderIdToPlatformId(8)).toBe('netflix');
    expect(mapTmdbProviderIdToPlatformId(1796)).toBe('netflix');
    expect(mapTmdbProviderIdToPlatformId(119)).toBe('prime');
    expect(mapTmdbProviderIdToPlatformId(2100)).toBe('prime');
    expect(mapTmdbProviderIdToPlatformId(337)).toBe('disney');
    expect(mapTmdbProviderIdToPlatformId(1899)).toBe('max');
    expect(mapTmdbProviderIdToPlatformId(384)).toBe('max');
    expect(mapTmdbProviderIdToPlatformId(1825)).toBe('max');
    expect(mapTmdbProviderIdToPlatformId(283)).toBe('crunchyroll');
    expect(mapTmdbProviderIdToPlatformId(1968)).toBe('crunchyroll');
    expect(mapTmdbProviderIdToPlatformId(531)).toBe('paramount');
    expect(mapTmdbProviderIdToPlatformId(582)).toBe('paramount');
    expect(mapTmdbProviderIdToPlatformId(2064)).toBe('mercado_play');
    expect(mapTmdbProviderIdToPlatformId(300)).toBe('pluto_tv');
    expect(mapTmdbProviderIdToPlatformId(99999)).toBeNull();

    // Name fallback catches unknown regional variant IDs
    expect(mapTmdbProviderToPlatformId(99901, 'Netflix Standard with Ads')).toBe('netflix');
    expect(mapTmdbProviderToPlatformId(99902, 'Max Amazon Channel')).toBe('max');
    expect(mapTmdbProviderToPlatformId(99903, 'Mercado Play')).toBe('mercado_play');
    expect(mapTmdbProviderToPlatformId(99904, 'Pluto TV')).toBe('pluto_tv');
    expect(mapTmdbProviderToPlatformId(99905, 'Canal Desconocido')).toBeNull();
    expect(mapTmdbProviderToPlatformId(99906, 'Mercado Libre')).toBe('mercado_play');
  });

  it('deduplicates merged results by (mediaType, normalizedTitle) prioritizing seed > tmdb > tvmaze', () => {
    const merged = mergeCatalogResults(
      [makeResult('dark', 'Dark', 'seed', 'series')],
      [
        makeResult('tvmaze:17861', 'Dark', 'tvmaze', 'series'),
        makeResult('tmdb:movie:500', 'Dark', 'tmdb', 'movie'),
        makeResult('tvmaze:99', 'Fallout', 'tvmaze', 'series'),
        makeResult('tmdb:tv:99', 'Fallout', 'tmdb', 'series'),
      ]
    );

    expect(merged).toHaveLength(3);
    expect(merged[0].series.id).toBe('dark');
    expect(merged[0].series.source).toBe('seed');
    expect(merged.some((m) => m.series.id === 'tmdb:movie:500')).toBe(true);
    expect(merged.some((m) => m.series.id === 'tmdb:tv:99')).toBe(true);
  });

  it('replaces stale local results with the first fresh remote match of equal rank without overwriting seed or first remote duplicate', () => {
    const staleLocal = makeResult('tmdb:movie:240', 'El Padrino II', 'tmdb', 'movie');
    const freshRemoteWithProvider: SeriesSearchResult = {
      ...makeResult('tmdb:movie:240', 'El Padrino II', 'tmdb', 'movie'),
      platforms: buildPlatformMatrix(SEED_PLATFORMS, [
        {
          seriesId: 'tmdb:movie:240',
          platformId: 'mercado_play',
          region: 'CL',
          isAvailable: true,
          seriesDeepUrl: null,
          verifiedAt: 2,
        },
      ]),
    };
    const secondRemoteDuplicate = makeResult(
      'tmdb:movie:9999',
      'El Padrino II',
      'tmdb',
      'movie'
    );
    const localSeed = makeResult('dark', 'Dark', 'seed', 'series');
    const remoteTmdbDark = makeResult('tmdb:tv:70523', 'Dark', 'tmdb', 'series');
    const remoteTvmazeDark = makeResult('tvmaze:17861', 'Dark', 'tvmaze', 'series');

    const merged = mergeCatalogResults(
      [staleLocal, localSeed],
      [freshRemoteWithProvider, secondRemoteDuplicate, remoteTmdbDark, remoteTvmazeDark]
    );

    expect(merged).toHaveLength(2);
    const padrino = merged.find((m) => m.series.title === 'El Padrino II');
    expect(padrino?.series.id).toBe('tmdb:movie:240');
    expect(
      padrino?.platforms.find((p) => p.platform.id === 'mercado_play')?.status
    ).toBe('available');

    const dark = merged.find((m) => m.series.title === 'Dark');
    expect(dark?.series.id).toBe('dark');
    expect(dark?.series.source).toBe('seed');
  });

  it('deduplicates series vs anime under tv bucket, prefers richer local duplicate, and keeps movie separate', () => {
    const staleLegacyTmdbSeries = makeResult('tmdb:123', 'Dragon Ball Super', 'tmdb', 'series');
    const freshTmdbAnime: SeriesSearchResult = {
      ...makeResult('tmdb:tv:62715', 'Dragon Ball Super', 'tmdb', 'anime'),
      platforms: buildPlatformMatrix(SEED_PLATFORMS, [
        {
          seriesId: 'tmdb:tv:62715',
          platformId: 'crunchyroll',
          region: 'CL',
          isAvailable: true,
          seriesDeepUrl: null,
          verifiedAt: 2,
        },
      ]),
    };
    const movieSameTitle = makeResult('tmdb:movie:999', 'Dragon Ball Super', 'tmdb', 'movie');

    const mergedRemote = mergeCatalogResults(
      [staleLegacyTmdbSeries],
      [freshTmdbAnime, movieSameTitle]
    );
    expect(mergedRemote).toHaveLength(2);
    const tvEntry = mergedRemote.find((m) => m.series.mediaType !== 'movie');
    expect(tvEntry?.series.id).toBe('tmdb:tv:62715');
    expect(tvEntry?.series.mediaType).toBe('anime');
    expect(mergedRemote.some((m) => m.series.id === 'tmdb:movie:999')).toBe(true);

    // Among two local duplicates of the same source, keep the one with available platforms
    const mergedLocalOnly = mergeCatalogResults(
      [staleLegacyTmdbSeries, freshTmdbAnime],
      []
    );
    expect(mergedLocalOnly).toHaveLength(1);
    expect(mergedLocalOnly[0].series.id).toBe('tmdb:tv:62715');
    expect(
      mergedLocalOnly[0].platforms.find((p) => p.platform.id === 'crunchyroll')?.status
    ).toBe('available');
  });
});
