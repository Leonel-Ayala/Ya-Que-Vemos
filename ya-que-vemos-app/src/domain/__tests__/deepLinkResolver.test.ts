import { SEED_PLATFORMS } from '../../data/seedData';
import {
  isAllowedHttpsUrl,
  resolveDeepLink,
  UnsafeDeepLinkError,
} from '../deepLinkResolver';
import type { Platform } from '../types';

const netflix = SEED_PLATFORMS.find((p) => p.id === 'netflix')!;
const prime = SEED_PLATFORMS.find((p) => p.id === 'prime')!;

describe('deepLinkResolver (ADR-02 / INV-03 / RNF-SEC-01)', () => {
  it('resolves Level 1 when verified episode deep link is allowlisted', () => {
    const resolved = resolveDeepLink({
      platform: netflix,
      seriesTitle: 'Dark',
      seasonNumber: 1,
      episodeNumber: 1,
      episodeDeepUrl: 'https://www.netflix.com/watch/80114790',
      isEpisodeUrlVerified: true,
      seriesDeepUrl: 'https://www.netflix.com/title/80100172',
    });

    expect(resolved.level).toBe(1);
    expect(resolved.url).toBe('https://www.netflix.com/watch/80114790');
  });

  it('falls back to Level 2 when episode link is unverified or missing', () => {
    const resolved = resolveDeepLink({
      platform: netflix,
      seriesTitle: 'Dark',
      seasonNumber: 1,
      episodeNumber: 2,
      episodeDeepUrl: 'https://www.netflix.com/watch/80114791',
      isEpisodeUrlVerified: false,
      seriesDeepUrl: 'https://www.netflix.com/title/80100172',
    });

    expect(resolved.level).toBe(2);
    expect(resolved.url).toBe('https://www.netflix.com/title/80100172');
    expect(resolved.userNotice).toContain('T1 Cap. 2');
  });

  it('falls back to Level 3 sanitized official search URL when no L1/L2 exists', () => {
    const resolved = resolveDeepLink({
      platform: prime,
      seriesTitle: '¿Qué & Más?',
      seasonNumber: 1,
      episodeNumber: 3,
      seriesDeepUrl: null,
    });

    expect(resolved.level).toBe(3);
    expect(resolved.url).toBe(
      `https://www.primevideo.com/search/ref=atv_nb_sr?phrase=${encodeURIComponent('¿Qué & Más?')}`
    );
  });

  it('ignores malicious L1/L2 URLs and falls back safely to L3', () => {
    const resolved = resolveDeepLink({
      platform: netflix,
      seriesTitle: 'Dark',
      seasonNumber: 1,
      episodeNumber: 1,
      episodeDeepUrl: 'javascript:alert(1)',
      isEpisodeUrlVerified: true,
      seriesDeepUrl: 'https://evil-phishing.example/watch/123',
    });

    expect(resolved.level).toBe(3);
    expect(resolved.url).toBe('https://www.netflix.com/search?q=Dark');
  });

  it('rejects non-HTTPS schemes and lookalike hosts in allowlist check', () => {
    expect(isAllowedHttpsUrl('http://www.netflix.com/watch/1', netflix.allowedHosts)).toBe(false);
    expect(isAllowedHttpsUrl('javascript:alert(1)', netflix.allowedHosts)).toBe(false);
    expect(isAllowedHttpsUrl('file:///etc/passwd', netflix.allowedHosts)).toBe(false);
    expect(isAllowedHttpsUrl('intent://netflix.com', netflix.allowedHosts)).toBe(false);
    expect(isAllowedHttpsUrl('https://www.netflix.com.evil.com/watch/1', netflix.allowedHosts)).toBe(false);
    expect(isAllowedHttpsUrl('https://www.netflix.com/watch/80114790', netflix.allowedHosts)).toBe(true);
  });

  it('uses movie-friendly notice copy without season/episode tags for movies', () => {
    const resolved = resolveDeepLink({
      platform: netflix,
      seriesTitle: 'El viaje de Chihiro',
      seasonNumber: 0,
      episodeNumber: 1,
      mediaType: 'movie',
      seriesDeepUrl: 'https://www.netflix.com/title/60023642',
    });

    expect(resolved.level).toBe(2);
    expect(resolved.userNotice).toBe('Abriendo ficha de El viaje de Chihiro en Netflix...');
    expect(resolved.userNotice).not.toContain('T0');
  });

  it('resolves official TMDB/JustWatch CL watchLink as Level 2 for Mercado Play, Pluto TV and Paramount+', () => {
    const watchLink = 'https://www.themoviedb.org/movie/12345-demo/watch?locale=CL';
    for (const id of ['mercado_play', 'pluto_tv', 'paramount'] as const) {
      const p = SEED_PLATFORMS.find((item) => item.id === id)!;
      const resolved = resolveDeepLink({
        platform: p,
        seriesTitle: 'Transformers',
        seasonNumber: 0,
        episodeNumber: 1,
        mediaType: 'movie',
        seriesDeepUrl: watchLink,
      });
      expect(resolved.level).toBe(2);
      expect(resolved.url).toBe(watchLink);
      expect(resolved.userNotice).toContain('TMDB / JustWatch');
    }
  });

  it('uses helpful Level 3 notice when a platform search URL has no {query} placeholder', () => {
    const mercadoPlay = SEED_PLATFORMS.find((item) => item.id === 'mercado_play')!;
    const plutoTv = SEED_PLATFORMS.find((item) => item.id === 'pluto_tv')!;

    const r1 = resolveDeepLink({
      platform: mercadoPlay,
      seriesTitle: 'Naruto',
      seasonNumber: 1,
      episodeNumber: 1,
    });
    expect(r1.level).toBe(3);
    expect(r1.url).toBe('https://play.mercadolibre.cl/');
    expect(r1.userNotice).toContain('Busca "Naruto"');

    const r2 = resolveDeepLink({
      platform: plutoTv,
      seriesTitle: 'Naruto',
      seasonNumber: 1,
      episodeNumber: 1,
    });
    expect(r2.level).toBe(3);
    expect(r2.url).toBe('https://pluto.tv/latam/search');
  });

  it('throws UnsafeDeepLinkError if platform search template itself is not allowlisted', () => {
    const badPlatform: Platform = {
      ...netflix,
      searchUrlTemplate: 'http://evil.example/?q={query}',
    };

    expect(() =>
      resolveDeepLink({
        platform: badPlatform,
        seriesTitle: 'Dark',
        seasonNumber: 1,
        episodeNumber: 1,
      })
    ).toThrow(UnsafeDeepLinkError);
  });
});
