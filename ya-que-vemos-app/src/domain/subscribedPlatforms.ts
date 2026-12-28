import type {
  PlatformAvailabilityItem,
  PlatformId,
  SeriesSearchResult,
} from './types';

export const SUBSCRIBED_PLATFORMS_PREF_KEY = 'subscribed_platforms';

export const ALL_LEGAL_PLATFORM_IDS: readonly PlatformId[] = [
  'netflix',
  'prime',
  'disney',
  'max',
  'crunchyroll',
  'paramount',
  'mercado_play',
  'pluto_tv',
];

const VALID_PLATFORM_ID_SET: ReadonlySet<string> = new Set(ALL_LEGAL_PLATFORM_IDS);
const PLATFORM_ORDER = new Map<PlatformId, number>(
  ALL_LEGAL_PLATFORM_IDS.map((id, index) => [id, index])
);

export function normalizeSubscribedPlatforms(raw: unknown): PlatformId[] {
  let candidate: unknown = raw;

  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) {
      return [];
    }
    try {
      candidate = JSON.parse(trimmed) as unknown;
    } catch {
      return [];
    }
  }

  if (!Array.isArray(candidate)) {
    return [];
  }

  const unique = new Set<PlatformId>();
  for (const item of candidate) {
    if (typeof item === 'string' && VALID_PLATFORM_ID_SET.has(item)) {
      unique.add(item as PlatformId);
    }
  }

  return Array.from(unique).sort(
    (a, b) => (PLATFORM_ORDER.get(a) ?? 99) - (PLATFORM_ORDER.get(b) ?? 99)
  );
}

export function serializeSubscribedPlatforms(ids: PlatformId[]): string {
  return JSON.stringify(normalizeSubscribedPlatforms(ids));
}

export function toggleSubscribedPlatform(
  current: PlatformId[],
  platformId: PlatformId
): PlatformId[] {
  const normalized = normalizeSubscribedPlatforms(current);
  if (!VALID_PLATFORM_ID_SET.has(platformId)) {
    return normalized;
  }
  const exists = normalized.includes(platformId);
  const next = exists
    ? normalized.filter((id) => id !== platformId)
    : [...normalized, platformId];
  return normalizeSubscribedPlatforms(next);
}

export function hasSubscribedAvailability(
  platforms: PlatformAvailabilityItem[],
  subscribedIds: ReadonlySet<PlatformId>
): boolean {
  if (subscribedIds.size === 0) {
    return true;
  }
  return platforms.some(
    (item) => item.status === 'available' && subscribedIds.has(item.platform.id)
  );
}

export function sortResultsBySubscribedPlatforms(
  results: SeriesSearchResult[],
  subscribedIds: ReadonlySet<PlatformId>,
  onlyMine: boolean
): SeriesSearchResult[] {
  if (subscribedIds.size === 0) {
    return results;
  }
  if (onlyMine) {
    return results.filter((entry) =>
      hasSubscribedAvailability(entry.platforms, subscribedIds)
    );
  }
  const matching: SeriesSearchResult[] = [];
  const rest: SeriesSearchResult[] = [];
  for (const entry of results) {
    if (hasSubscribedAvailability(entry.platforms, subscribedIds)) {
      matching.push(entry);
    } else {
      rest.push(entry);
    }
  }
  return [...matching, ...rest];
}
