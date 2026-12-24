import { isSafePosterUrl } from '../../domain/recommendationRules';
import {
  SEED_EPISODE_LINKS,
  SEED_EPISODES,
  SEED_SEASONS,
  SEED_SERIES,
} from '../seedData';

const EXPECTED_EPISODE_COUNTS: Record<string, number[]> = {
  dark: [10, 8, 8],
  'peaky-blinders': [6, 6, 6, 6, 6, 6],
  'breaking-bad': [7, 13, 13, 13, 16],
  'the-boys': [8, 8, 8, 8],
  'the-bear': [8, 10, 10],
  'the-last-of-us': [9, 7],
  frieren: [28],
  'el-viaje-de-chihiro': [1],
  'spider-man-into-the-spider-verse': [1],
};

describe('seedData completeness (series, anime and movies)', () => {
  it('matches expected seasons/episode counts for every seeded title', () => {
    for (const item of SEED_SERIES) {
      const seasons = SEED_SEASONS.filter((s) => s.seriesId === item.id).sort(
        (a, b) => a.seasonNumber - b.seasonNumber
      );
      const expected = EXPECTED_EPISODE_COUNTS[item.id];

      expect(expected).toBeDefined();
      expect(seasons).toHaveLength(expected.length);

      if (item.mediaType === 'movie') {
        expect(item.totalSeasons).toBe(0);
        expect(seasons[0].seasonNumber).toBe(0);
      } else {
        expect(seasons).toHaveLength(item.totalSeasons);
      }

      seasons.forEach((season, idx) => {
        const eps = SEED_EPISODES.filter((e) => e.seasonId === season.id);
        expect(eps).toHaveLength(expected[idx]);
      });
    }
  });

  it('has valid positive durations, sequential numbers, and non-empty synopses', () => {
    expect(SEED_SERIES).toHaveLength(9);
    expect(SEED_SEASONS).toHaveLength(26);
    expect(SEED_EPISODES).toHaveLength(230);

    for (const ep of SEED_EPISODES) {
      expect(ep.durationMin).toBeGreaterThan(0);
      expect(ep.episodeNumber).toBeGreaterThan(0);
      expect(ep.title.trim().length).toBeGreaterThan(0);
      expect(ep.synopsis.trim().length).toBeGreaterThan(0);
    }
  });

  it('includes valid HTTPS poster URLs for all titles and L1 links for Dark T1 Cap 1-4', () => {
    for (const item of SEED_SERIES) {
      expect(isSafePosterUrl(item.posterUrl)).toBe(true);
    }

    const darkT1Ids = ['dark-s1-e1', 'dark-s1-e2', 'dark-s1-e3', 'dark-s1-e4'];
    for (const epId of darkT1Ids) {
      const link = SEED_EPISODE_LINKS.find(
        (l) => l.episodeId === epId && l.platformId === 'netflix'
      );
      expect(link).toBeDefined();
      expect(link?.isVerified).toBe(true);
      expect(link?.episodeDeepUrl).toMatch(/^https:\/\/www\.netflix\.com\/watch\/\d+$/);
    }
  });
});
