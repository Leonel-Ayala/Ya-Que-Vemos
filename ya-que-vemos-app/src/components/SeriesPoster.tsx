import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { SERIES_POSTER_STYLES } from '../data/seedData';
import { isSafePosterUrl } from '../domain/recommendationRules';
import { fonts } from '../theme/tokens';

interface SeriesPosterProps {
  seriesId: string | null;
  title: string;
  posterUrl?: string | null;
  size?: 'sm' | 'lg';
}

/**
 * Renders the real series poster over HTTPS when available and online,
 * with seamless offline-first fallback to the stylized monogram card.
 */
export function SeriesPoster({
  seriesId,
  title,
  posterUrl,
  size = 'sm',
}: SeriesPosterProps) {
  const [imageError, setImageError] = useState(false);

  const palette = (seriesId && SERIES_POSTER_STYLES[seriesId]) || {
    bg: '#163A5F',
    accent: '#94EBFF',
    textColor: '#EDF8FF',
    monogram: title.slice(0, 2).toUpperCase(),
    subtitle: 'SERIE',
  };

  const isLarge = size === 'lg';
  const showImage = isSafePosterUrl(posterUrl) && !imageError;

  return (
    <View
      accessible={false}
      style={[
        styles.poster,
        isLarge ? styles.posterLarge : styles.posterSmall,
        { backgroundColor: palette.bg },
      ]}
    >
      <View
        style={[
          styles.accentBar,
          isLarge ? styles.accentBarLarge : styles.accentBarSmall,
          { backgroundColor: palette.accent },
        ]}
      />
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[
          styles.monogram,
          isLarge ? styles.monogramLarge : styles.monogramSmall,
          { color: palette.textColor },
        ]}
      >
        {palette.monogram}
      </Text>
      <Text
        numberOfLines={1}
        style={[
          styles.subtitle,
          isLarge ? styles.subtitleLarge : styles.subtitleSmall,
          { color: palette.accent },
        ]}
      >
        {palette.subtitle}
      </Text>

      {showImage ? (
        <Image
          source={{ uri: posterUrl }}
          resizeMode="cover"
          onError={() => setImageError(true)}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  poster: {
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    padding: 6,
    borderWidth: 1,
    borderColor: 'rgba(237, 248, 255, 0.25)',
  },
  posterSmall: {
    width: 78,
    height: 108,
    gap: 4,
  },
  posterLarge: {
    width: 170,
    height: 236,
    gap: 8,
    padding: 12,
  },
  accentBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  accentBarSmall: {
    height: 5,
  },
  accentBarLarge: {
    height: 8,
  },
  monogram: {
    fontFamily: fonts.titleBold,
    letterSpacing: 1,
    textAlign: 'center',
  },
  monogramSmall: {
    fontSize: 18,
  },
  monogramLarge: {
    fontSize: 34,
  },
  subtitle: {
    fontFamily: fonts.label,
    letterSpacing: 1.5,
    textAlign: 'center',
  },
  subtitleSmall: {
    fontSize: 9,
  },
  subtitleLarge: {
    fontSize: 12,
  },
});
