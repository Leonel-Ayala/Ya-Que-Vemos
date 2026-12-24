import type { MediaType, Platform, ResolvedDeepLink } from './types';

export class UnsafeDeepLinkError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UnsafeDeepLinkError';
  }
}

export interface ResolveDeepLinkParams {
  platform: Platform;
  seriesTitle: string;
  seasonNumber: number;
  episodeNumber: number;
  mediaType?: MediaType;
  episodeDeepUrl?: string | null;
  isEpisodeUrlVerified?: boolean;
  seriesDeepUrl?: string | null;
}

/**
 * INV-03 (RNF-SEC-01): Strict HTTPS + exact hostname allowlist check.
 * Rejects http:, javascript:, file:, intent:, data:, and unauthorized hosts.
 */
export function isAllowedHttpsUrl(rawUrl: string, allowedHosts: string[]): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return false;
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return false;
  }

  if (parsed.protocol !== 'https:') {
    return false;
  }

  const normalizedHost = parsed.hostname.toLowerCase();
  const allowedSet = new Set(allowedHosts.map((h) => h.toLowerCase()));
  return allowedSet.has(normalizedHost);
}

/**
 * ADR-02: 3-level safe deep-linking cascade using HTTPS Universal Links / App Links.
 * - Level 1: Verified exact episode URL (if available & allowlisted)
 * - Level 2: Official series URL (if available & allowlisted)
 * - Level 3: Official platform HTTPS search URL with sanitized title query
 */
export function resolveDeepLink(params: ResolveDeepLinkParams): ResolvedDeepLink {
  const {
    platform,
    seriesTitle,
    seasonNumber,
    episodeNumber,
    mediaType = 'series',
    episodeDeepUrl,
    isEpisodeUrlVerified = false,
    seriesDeepUrl,
  } = params;

  const isMovie = mediaType === 'movie';
  const epTag = `T${seasonNumber} Cap. ${episodeNumber}`;

  // Level 1: Exact verified episode deep link
  if (
    isEpisodeUrlVerified &&
    episodeDeepUrl &&
    isAllowedHttpsUrl(episodeDeepUrl, platform.allowedHosts)
  ) {
    return {
      level: 1,
      url: episodeDeepUrl.trim(),
      platformName: platform.name,
      userNotice: isMovie
        ? `Abriendo ${seriesTitle} en ${platform.name}...`
        : `Abriendo ${seriesTitle} (${epTag}) en ${platform.name}...`,
    };
  }

  // Level 2: Official series/movie page
  if (seriesDeepUrl && isAllowedHttpsUrl(seriesDeepUrl, platform.allowedHosts)) {
    return {
      level: 2,
      url: seriesDeepUrl.trim(),
      platformName: platform.name,
      userNotice: isMovie
        ? `Abriendo ficha de ${seriesTitle} en ${platform.name}...`
        : `Abriendo ficha de ${seriesTitle} en ${platform.name} · Selecciona ${epTag}`,
    };
  }

  // Level 3: Safe official search fallback
  const sanitizedQuery = encodeURIComponent(seriesTitle.trim().slice(0, 120));
  const searchUrl = platform.searchUrlTemplate.replace('{query}', sanitizedQuery);

  if (!isAllowedHttpsUrl(searchUrl, platform.allowedHosts)) {
    throw new UnsafeDeepLinkError(
      `La URL de búsqueda para ${platform.name} no pasó la validación de seguridad.`
    );
  }

  return {
    level: 3,
    url: searchUrl,
    platformName: platform.name,
    userNotice: isMovie
      ? `Buscando la película ${seriesTitle} en ${platform.name}...`
      : `Buscando ${seriesTitle} en ${platform.name} · Elige ${epTag}`,
  };
}
