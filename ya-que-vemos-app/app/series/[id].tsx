import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppHeader } from '../../src/components/AppHeader';
import { FeedbackBanner } from '../../src/components/FeedbackBanner';
import { PlatformSelector } from '../../src/components/PlatformSelector';
import { SeriesPoster } from '../../src/components/SeriesPoster';
import { catalogRepository } from '../../src/data/hybridCatalogRepository';
import type { PlatformAvailabilityItem, Series } from '../../src/domain/types';
import { colors, fonts, fontSizes, radii, spacing } from '../../src/theme/tokens';

export default function SeriesDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const seriesId = typeof params.id === 'string' ? params.id : '';

  const [series, setSeries] = useState<Series | null>(null);
  const [platforms, setPlatforms] = useState<PlatformAvailabilityItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      try {
        const [seriesData, platformMatrix] = await Promise.all([
          catalogRepository.getSeriesById(seriesId),
          catalogRepository.getSeriesPlatformMatrix(seriesId, 'CL'),
        ]);
        if (!mounted) return;
        setSeries(seriesData);
        setPlatforms(platformMatrix);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [seriesId]);

  const handleSelectPlatform = (item: PlatformAvailabilityItem) => {
    if (!series || item.status === 'disabled') {
      return;
    }
    router.push({
      pathname: '/time-filter',
      params: {
        seriesId: series.id,
        platformId: item.platform.id,
      },
    });
  };

  const hasAnyAvailable = platforms.some((p) => p.status === 'available');

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Ficha de Serie"
        showBack
        onProfilePress={() => router.push('/watchlist')}
      />

      <ScrollView contentContainerStyle={styles.content}>
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="small" color={colors.oceanBlue} />
          </View>
        ) : !series ? (
          <FeedbackBanner
            variant="coral"
            message="No encontramos esta serie en tu catálogo local."
          />
        ) : (
          <>
            <View style={styles.heroCard}>
              <SeriesPoster
                seriesId={series.id}
                title={series.title}
                posterUrl={series.posterUrl}
                size="lg"
              />

              <Text style={styles.title}>{series.title}</Text>
              <Text style={styles.meta}>{series.genres}</Text>
              <Text style={styles.meta}>
                {series.source === 'seed'
                  ? `${series.totalSeasons} ${
                      series.totalSeasons === 1 ? 'Temporada' : 'Temporadas'
                    } • ~${series.avgEpisodeMin} min/cap`
                  : `~${series.avgEpisodeMin} min/cap • Fuente: ${
                      series.source === 'tmdb' ? 'TMDB' : 'TVmaze'
                    }`}
              </Text>
              <Text style={styles.synopsis}>{series.synopsisShort}</Text>
            </View>

            <View style={styles.platformsCard}>
              <PlatformSelector
                platforms={platforms}
                onSelect={handleSelectPlatform}
              />

              {!hasAnyAvailable ? (
                <Text style={styles.hint}>
                  Disponibilidad en Chile no reportada por TVmaze. Activa TMDB en el
                  BFF Proxy para disponibilidad oficial completa en CL (incluyendo
                  Mercado Play y Pluto TV).
                </Text>
              ) : null}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.iceWhite,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  center: {
    paddingVertical: spacing.xl,
    alignItems: 'center',
  },
  heroCard: {
    backgroundColor: colors.iceWhite,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.midnightBlue,
    padding: spacing.lg,
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontFamily: fonts.titleBold,
    fontSize: 24,
    color: colors.oceanBlue,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  meta: {
    fontFamily: fonts.label,
    fontSize: 13,
    color: colors.oceanBlue,
    textAlign: 'center',
  },
  synopsis: {
    fontFamily: fonts.body,
    fontSize: fontSizes.body - 1,
    lineHeight: 21,
    color: colors.midnightBlue,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  platformsCard: {
    backgroundColor: colors.iceWhite,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  hint: {
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
    color: colors.mutedText,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
});
