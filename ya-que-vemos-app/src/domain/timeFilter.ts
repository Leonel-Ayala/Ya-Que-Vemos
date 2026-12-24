import type { Episode, EpisodeWithFit } from './types';

export const QUICK_TIME_CHIPS = [30, 45, 60, 90] as const;
export const MIN_TRIP_MINUTES = 15;
export const MAX_TRIP_MINUTES = 180;
export const DEFAULT_TRIP_MINUTES = 60;

/**
 * INV-02: An episode fits completely if and only if durationMin <= availableMinutes.
 * Episodes that exceed available time remain in the returned list marked fits: false.
 */
export function classifyEpisodesByTime(
  episodes: Episode[],
  availableMinutes: number
): EpisodeWithFit[] {
  const safeMinutes = Number.isFinite(availableMinutes) ? Math.max(0, availableMinutes) : 0;
  return [...episodes]
    .sort((a, b) => a.episodeNumber - b.episodeNumber)
    .map((episode) => ({
      ...episode,
      fits: episode.durationMin <= safeMinutes,
    }));
}

export function evaluateEpisodeTime(
  durationMin: number,
  availableMinutes: number
): { fits: boolean; label: 'Tu tiempo alcanza' | 'No alcanza tu tiempo' } {
  const safeMinutes = Number.isFinite(availableMinutes) ? Math.max(0, availableMinutes) : 0;
  const fits = durationMin <= safeMinutes;
  return {
    fits,
    label: fits ? 'Tu tiempo alcanza' : 'No alcanza tu tiempo',
  };
}
