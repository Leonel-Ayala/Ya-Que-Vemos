import type {
  Platform,
  PlatformAvailabilityItem,
  SeriesPlatformAvailabilityRow,
} from './types';

/**
 * INV-01 (ADR-05): Always returns ALL configured streaming platforms in a stable
 * display order. Platforms without the title are marked as 'disabled' — never hidden.
 */
export function buildPlatformMatrix(
  platforms: Platform[],
  availabilityRows: SeriesPlatformAvailabilityRow[]
): PlatformAvailabilityItem[] {
  const byPlatform = new Map<string, SeriesPlatformAvailabilityRow>();
  for (const row of availabilityRows) {
    byPlatform.set(row.platformId, row);
  }

  return [...platforms]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((platform) => {
      const row = byPlatform.get(platform.id);
      if (row && row.isAvailable) {
        return {
          platform,
          status: 'available',
          seriesDeepUrl: row.seriesDeepUrl,
        };
      }
      return {
        platform,
        status: 'disabled',
        seriesDeepUrl: null,
      };
    });
}
