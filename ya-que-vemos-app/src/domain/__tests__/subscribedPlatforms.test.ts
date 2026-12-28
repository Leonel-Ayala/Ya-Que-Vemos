import { SEED_PLATFORMS } from '../../data/seedData';
import { buildPlatformMatrix } from '../platformAvailability';
import {
  hasSubscribedAvailability,
  normalizeSubscribedPlatforms,
  serializeSubscribedPlatforms,
  sortResultsBySubscribedPlatforms,
  toggleSubscribedPlatform,
} from '../subscribedPlatforms';
import type { PlatformId, SeriesSearchResult } from '../types';

function makeResult(id: string, title: string, availableIds: PlatformId[]): SeriesSearchResult {
  return {
    series: {
      id,
      title,
      normalizedTitle: title.toLowerCase(),
      genres: 'Drama',
      totalSeasons: 1,
      synopsisShort: 'Sinopsis de prueba.',
      avgEpisodeMin: 45,
      posterUrl: null,
      mediaType: 'series',
      source: 'seed',
      updatedAt: 1,
    },
    platforms: buildPlatformMatrix(
      SEED_PLATFORMS,
      availableIds.map((platformId) => ({
        seriesId: id,
        platformId,
        region: 'CL',
        isAvailable: true,
        seriesDeepUrl: null,
        verifiedAt: 1,
      }))
    ),
  };
}

describe('subscribedPlatforms (PBI-11)', () => {
  it('normalizes arrays and JSON strings, deduplicating, sorting canonically and rejecting invalid values', () => {
    expect(
      normalizeSubscribedPlatforms(['pluto_tv', 'netflix', 'cuevana', 'netflix', 'disney'])
    ).toEqual(['netflix', 'disney', 'pluto_tv']);

    expect(
      normalizeSubscribedPlatforms('["max","mercado_play","pirate_site","max"]')
    ).toEqual(['max', 'mercado_play']);

    expect(normalizeSubscribedPlatforms('{invalid-json')).toEqual([]);
    expect(normalizeSubscribedPlatforms(null)).toEqual([]);
    expect(serializeSubscribedPlatforms(['disney', 'netflix'])).toBe(
      '["netflix","disney"]'
    );
  });

  it('toggles platforms purely while keeping canonical ordering', () => {
    const added = toggleSubscribedPlatform(['disney'], 'netflix');
    expect(added).toEqual(['netflix', 'disney']);

    const removed = toggleSubscribedPlatform(added, 'disney');
    expect(removed).toEqual(['netflix']);
  });

  it('checks availability against subscribed platforms', () => {
    const result = makeResult('dark', 'Dark', ['netflix']);

    expect(hasSubscribedAvailability(result.platforms, new Set())).toBe(true);
    expect(hasSubscribedAvailability(result.platforms, new Set(['netflix']))).toBe(true);
    expect(hasSubscribedAvailability(result.platforms, new Set(['prime']))).toBe(false);
  });

  it('prioritizes stably when onlyMine=false and filters strictly when onlyMine=true', () => {
    const results = [
      makeResult('a', 'Solo Prime', ['prime']),
      makeResult('b', 'Solo Max', ['max']),
      makeResult('c', 'Tiene Netflix', ['netflix']),
      makeResult('d', 'Tiene Disney', ['disney']),
    ];

    const subscribed = new Set<PlatformId>(['netflix', 'disney']);

    const prioritized = sortResultsBySubscribedPlatforms(results, subscribed, false);
    expect(prioritized.map((entry) => entry.series.id)).toEqual(['c', 'd', 'a', 'b']);

    const filtered = sortResultsBySubscribedPlatforms(results, subscribed, true);
    expect(filtered.map((entry) => entry.series.id)).toEqual(['c', 'd']);

    const untouched = sortResultsBySubscribedPlatforms(results, new Set(), true);
    expect(untouched.map((entry) => entry.series.id)).toEqual(['a', 'b', 'c', 'd']);
  });
});
