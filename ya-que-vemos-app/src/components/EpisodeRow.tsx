import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { EpisodeWithFit } from '../domain/types';
import { colors, ergonomics, fonts, fontSizes, radii, spacing } from '../theme/tokens';

interface EpisodeRowProps {
  episode: EpisodeWithFit;
  isMovie?: boolean;
  onPress: (episode: EpisodeWithFit) => void;
}

/**
 * Penpot-faithful "Boton Capitulo y Duración":
 * - Fits available time: Mint Green (#7DD3A5), solid border #033349, play indicator (▶).
 * - Exceeds available time: Coral (#FF8FA3), dashed border #033349, no ▶.
 */
export function EpisodeRow({ episode, isMovie = false, onPress }: EpisodeRowProps) {
  const label = isMovie
    ? `Película • ${episode.durationMin} min`
    : `Cap ${episode.episodeNumber} • ${episode.durationMin} min`;
  const a11yStatus = episode.fits ? 'cabe completo en tu tiempo' : 'excede tu tiempo disponible';

  return (
    <Pressable
      onPress={() => onPress(episode)}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${episode.title}, ${a11yStatus}`}
      testID={`episode-${episode.id}`}
      style={({ pressed }) => [
        styles.row,
        episode.fits ? styles.rowFits : styles.rowExceeds,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.left}>
        <View style={styles.titleRow}>
          {episode.fits ? <Text style={styles.playIcon}>{'▶'}</Text> : null}
          <Text style={styles.metaText}>{label}</Text>
        </View>
        <Text style={styles.episodeTitle} numberOfLines={1}>
          {episode.title}
        </Text>
      </View>

      <Text style={styles.chevron}>{'›'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: ergonomics.minTouchSize + 10,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  rowFits: {
    backgroundColor: colors.mintGreen,
    borderWidth: 1,
    borderColor: colors.midnightBlue,
  },
  rowExceeds: {
    backgroundColor: colors.coralRed,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.midnightBlue,
  },
  pressed: {
    opacity: 0.85,
  },
  left: {
    flex: 1,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  playIcon: {
    fontSize: 13,
    color: colors.midnightBlue,
  },
  metaText: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 16,
    color: colors.midnightBlue,
  },
  episodeTitle: {
    fontFamily: fonts.label,
    fontSize: fontSizes.label + 1,
    color: colors.midnightBlue,
    opacity: 0.9,
  },
  chevron: {
    fontFamily: fonts.titleBold,
    fontSize: 22,
    color: colors.midnightBlue,
    lineHeight: 24,
  },
});
