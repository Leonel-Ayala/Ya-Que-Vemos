import {
  buildCloudProfilePayload,
  buildCloudRecommendationPayload,
  buildCloudWatchlistPayload,
  extractGuestImportCandidates,
  filterNonDuplicateWatchlistImports,
  resolveEffectiveSubscribedPlatforms,
  resolveEffectiveTripMinutes,
  sanitizeCloudPosterUrl,
  shouldResetLocalOnAccountChange,
} from '../syncRules';

describe('syncRules (PBI-08)', () => {
  it('resolves effective trip minutes safely with fallback', () => {
    expect(resolveEffectiveTripMinutes(45, 60)).toBe(45);
    expect(resolveEffectiveTripMinutes(300, 60)).toBe(180);
    expect(resolveEffectiveTripMinutes(null, 90)).toBe(90);
    expect(resolveEffectiveTripMinutes('invalid', 30)).toBe(30);
  });

  it('allows only HTTPS poster URLs from cloud payloads', () => {
    expect(sanitizeCloudPosterUrl('https://image.tmdb.org/t/p/w342/abc.jpg')).toBe(
      'https://image.tmdb.org/t/p/w342/abc.jpg'
    );
    expect(sanitizeCloudPosterUrl('http://insecure.example/poster.jpg')).toBeNull();
    expect(sanitizeCloudPosterUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeCloudPosterUrl(null)).toBeNull();
  });

  it('detects when local account data must be reset on account switch or sign-out', () => {
    expect(shouldResetLocalOnAccountChange('user-a', 'user-b')).toBe(true);
    expect(shouldResetLocalOnAccountChange('user-a', null)).toBe(true);
    expect(shouldResetLocalOnAccountChange('user-a', 'user-a')).toBe(false);
    expect(shouldResetLocalOnAccountChange(null, 'user-a')).toBe(false);
    expect(shouldResetLocalOnAccountChange(null, null)).toBe(false);
  });

  it('builds constraint-safe payloads for Supabase tables', () => {
    const profile = buildCloudProfilePayload('u-1', {
      displayName: '  ' + 'x'.repeat(80),
      defaultTripMin: 5,
    });
    expect(profile.user_id).toBe('u-1');
    expect(profile.display_name).toHaveLength(60);
    expect(profile.default_trip_min).toBe(15);

    const rec = buildCloudRecommendationPayload('u-1', {
      id: 'rec-1',
      seriesId: 'dark',
      seriesTitle: 'T'.repeat(130),
      genres: 'Drama',
      totalSeasons: 3,
      avgEpisodeMin: 50,
      posterUrl: 'http://bad-url.example/a.jpg',
      recommendedBy: 'R'.repeat(60),
      note: 'N'.repeat(200),
      createdAt: 1700000000000,
    });
    expect(rec.series_title).toHaveLength(100);
    expect(rec.recommended_by).toHaveLength(40);
    expect(rec.note).toHaveLength(160);
    expect(rec.poster_url).toBeNull();
    expect(rec.deleted_at).toBeNull();

    const wl = buildCloudWatchlistPayload('u-1', {
      id: 'wl-1',
      seriesId: 'tmdb:movie:240',
      seriesTitle: 'El Padrino II',
      posterUrl: 'https://image.tmdb.org/t/p/w342/p.jpg',
      mediaType: 'movie',
      genres: 'Crimen',
      episodeId: 'tmdb:movie:240-s0-e1',
      seasonNumber: 0,
      episodeNumber: 1,
      episodeTitle: 'El Padrino II',
      durationMin: 202,
      platformId: 'mercado_play',
      platformName: 'Mercado Play',
      savedAt: 1700000000000,
    });
    expect(wl.media_type).toBe('movie');
    expect(wl.platform_id).toBe('mercado_play');
    expect(wl.poster_url).toBe('https://image.tmdb.org/t/p/w342/p.jpg');
    expect(wl.deleted_at).toBeNull();
  });

  it('resolves and serializes subscribed platforms safely in profile payloads', () => {
    const profile = buildCloudProfilePayload('u-1', {
      subscribedPlatforms: ['disney', 'netflix', 'disney'],
    });
    expect(profile.subscribed_platforms).toEqual(['netflix', 'disney']);

    expect(
      resolveEffectiveSubscribedPlatforms(['mercado_play', 'invalid_site', 'netflix'])
    ).toEqual(['netflix', 'mercado_play']);
    expect(resolveEffectiveSubscribedPlatforms(null)).toEqual([]);
  });

  it('extracts only user-created guest items and skips duplicate cloud watchlist entries', () => {
    const candidates = extractGuestImportCandidates(
      [
        {
          id: 'rec-1',
          seriesId: 'dark',
          seriesTitle: 'Dark',
          genres: 'Sci-Fi',
          totalSeasons: 3,
          avgEpisodeMin: 50,
          posterUrl: null,
          recommendedBy: 'Fran',
          note: null,
          createdAt: 1,
        },
        {
          id: 'rec-custom-99',
          seriesId: 'tmdb:tv:123',
          seriesTitle: 'Severance',
          genres: 'Thriller',
          totalSeasons: 2,
          avgEpisodeMin: 50,
          posterUrl: null,
          recommendedBy: 'Camila',
          note: 'Buenísima',
          createdAt: 2,
        },
      ],
      [
        {
          id: 'wl-guest-1',
          seriesId: 'dark',
          seriesTitle: 'Dark',
          posterUrl: null,
          mediaType: 'series',
          genres: 'Sci-Fi',
          episodeId: 'dark-s1-e1',
          seasonNumber: 1,
          episodeNumber: 1,
          episodeTitle: 'Secretos',
          durationMin: 51,
          platformId: 'netflix',
          platformName: 'Netflix',
          savedAt: 1,
        },
        {
          id: 'wl-guest-2',
          seriesId: 'tmdb:movie:240',
          seriesTitle: 'El Padrino II',
          posterUrl: null,
          mediaType: 'movie',
          genres: 'Crimen',
          episodeId: 'tmdb:movie:240-s0-e1',
          seasonNumber: 0,
          episodeNumber: 1,
          episodeTitle: 'El Padrino II',
          durationMin: 202,
          platformId: 'mercado_play',
          platformName: 'Mercado Play',
          savedAt: 2,
        },
      ],
      new Set(['rec-1', 'rec-2', 'rec-3'])
    );

    expect(candidates.recommendations.map((r) => r.id)).toEqual(['rec-custom-99']);
    expect(candidates.watchlist).toHaveLength(2);

    const unique = filterNonDuplicateWatchlistImports(candidates.watchlist, [
      {
        ...candidates.watchlist[0],
        id: 'wl-cloud-1',
      },
    ]);
    expect(unique.map((item) => item.id)).toEqual(['wl-guest-2']);
  });
});
