import { SEED_PLATFORMS } from '../../data/seedData';
import { buildPlatformMatrix } from '../platformAvailability';

describe('buildPlatformMatrix (INV-01 / ADR-05)', () => {
  it('always returns all 8 legal platforms (6 subscription + 2 free) in sort order', () => {
    const result = buildPlatformMatrix(SEED_PLATFORMS, [
      {
        seriesId: 'dark',
        platformId: 'netflix',
        region: 'CL',
        isAvailable: true,
        seriesDeepUrl: 'https://www.netflix.com/title/80100172',
        verifiedAt: 1,
      },
    ]);

    expect(result).toHaveLength(8);
    expect(result.map((item) => item.platform.id)).toEqual([
      'netflix',
      'prime',
      'disney',
      'max',
      'crunchyroll',
      'paramount',
      'mercado_play',
      'pluto_tv',
    ]);
    expect(result.filter((i) => i.platform.tier === 'subscription')).toHaveLength(6);
    expect(result.filter((i) => i.platform.tier === 'free')).toHaveLength(2);
    expect(result[0].status).toBe('available');
    expect(result[0].seriesDeepUrl).toBe('https://www.netflix.com/title/80100172');

    for (const disabledItem of result.slice(1)) {
      expect(disabledItem.status).toBe('disabled');
      expect(disabledItem.seriesDeepUrl).toBeNull();
    }
  });

  it('marks explicitly unavailable rows as disabled', () => {
    const result = buildPlatformMatrix(SEED_PLATFORMS, [
      {
        seriesId: 'dark',
        platformId: 'prime',
        region: 'CL',
        isAvailable: false,
        seriesDeepUrl: 'https://www.primevideo.com/detail?gti=fake',
        verifiedAt: 1,
      },
    ]);

    const prime = result.find((i) => i.platform.id === 'prime');
    expect(prime?.status).toBe('disabled');
    expect(prime?.seriesDeepUrl).toBeNull();
  });
});
