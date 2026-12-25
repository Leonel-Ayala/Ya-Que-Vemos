import {
  classifyEpisodesByTime,
  DEFAULT_TRIP_MINUTES,
  evaluateEpisodeTime,
  MAX_TRIP_MINUTES,
  MIN_TRIP_MINUTES,
  normalizeTripMinutes,
  QUICK_TIME_CHIPS,
} from '../timeFilter';
import type { Episode } from '../types';

const DARK_EPISODES: Episode[] = [
  { id: 'e3', seasonId: 's1', episodeNumber: 3, title: 'Cap 3', durationMin: 70, synopsis: '' },
  { id: 'e1', seasonId: 's1', episodeNumber: 1, title: 'Cap 1', durationMin: 45, synopsis: '' },
  { id: 'e4', seasonId: 's1', episodeNumber: 4, title: 'Cap 4', durationMin: 40, synopsis: '' },
  { id: 'e2', seasonId: 's1', episodeNumber: 2, title: 'Cap 2', durationMin: 50, synopsis: '' },
];

describe('timeFilter (INV-02)', () => {
  it('exposes the 4 approved quick-time chips', () => {
    expect([...QUICK_TIME_CHIPS]).toEqual([30, 45, 60, 90]);
  });

  it('sorts by episode number and includes exact boundary matches (<=)', () => {
    const at45 = classifyEpisodesByTime(DARK_EPISODES, 45);
    expect(at45.map((e) => e.episodeNumber)).toEqual([1, 2, 3, 4]);
    expect(at45.map((e) => e.fits)).toEqual([true, false, false, true]);

    const at60 = classifyEpisodesByTime(DARK_EPISODES, 60);
    expect(at60.map((e) => e.fits)).toEqual([true, true, false, true]);

    const at90 = classifyEpisodesByTime(DARK_EPISODES, 90);
    expect(at90.every((e) => e.fits)).toBe(true);

    const at30 = classifyEpisodesByTime(DARK_EPISODES, 30);
    expect(at30.every((e) => !e.fits)).toBe(true);
    expect(at30).toHaveLength(4);
  });

  it('returns dynamic status labels for episode detail screen', () => {
    expect(evaluateEpisodeTime(50, 60)).toEqual({
      fits: true,
      label: 'Tu tiempo alcanza',
    });
    expect(evaluateEpisodeTime(45, 45)).toEqual({
      fits: true,
      label: 'Tu tiempo alcanza',
    });
    expect(evaluateEpisodeTime(70, 60)).toEqual({
      fits: false,
      label: 'No alcanza tu tiempo',
    });
  });

  it('normalizes and clamps persisted default trip duration safely', () => {
    expect(normalizeTripMinutes(45)).toBe(45);
    expect(normalizeTripMinutes('90')).toBe(90);
    expect(normalizeTripMinutes(45.6)).toBe(46);
    expect(normalizeTripMinutes(5)).toBe(MIN_TRIP_MINUTES);
    expect(normalizeTripMinutes(300)).toBe(MAX_TRIP_MINUTES);
    expect(normalizeTripMinutes(null)).toBe(DEFAULT_TRIP_MINUTES);
    expect(normalizeTripMinutes(undefined)).toBe(DEFAULT_TRIP_MINUTES);
    expect(normalizeTripMinutes('')).toBe(DEFAULT_TRIP_MINUTES);
    expect(normalizeTripMinutes('abc')).toBe(DEFAULT_TRIP_MINUTES);
    expect(normalizeTripMinutes(Number.NaN)).toBe(DEFAULT_TRIP_MINUTES);
  });
});
