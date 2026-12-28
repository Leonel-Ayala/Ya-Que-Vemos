import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import { localStoreRepository } from '../../src/data/localStoreRepository';
import type {
  MediaType,
  PlatformAvailabilityItem,
  PlatformId,
  Series,
} from '../../src/domain/types';
import { colors, fonts, fontSizes, radii, spacing } from '../../src/theme/tokens';

const MEDIA_BADGES: Record<MediaType, { label: string; bg: string }> = {
  series: { label: 'Serie', bg: colors.lightCyan },
  anime: { label: 'Anime', bg: colors.softLilac },
  movie: { label: 'Película', bg: colors.sandYellow },
};

export default function SeriesDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const seriesId = typeof params.id === 'string' ? params.id : '';

  const [series, setSeries] = useState<Series | null>(null);
  const [platforms, setPlatforms] = useState<PlatformAvailabilityItem[]>([]);
  const [subscribedPlatforms, setSubscribedPlatforms] = useState<PlatformId[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      localStoreRepository
        .getSubscribedPlatforms()
        .then((ids) => {
          if (active) setSubscribedPlatforms(ids);
        })
        .catch(() => {
          if (active) setSubscribedPlatforms([]);
        });
      return () => {
        active = false;
      };
    }, [])
  );

  const subscribedSet = useMemo(
    () => new Set<PlatformId>(subscribedPlatforms),
    [subscribedPlatforms]
  );

  const matchingOwnedNames = useMemo(
    () =>
      platforms
        .filter((p) => p.status === 'available' && subscribedSet.has(p.platform.id))
        .map((p) => p.platform.name),
    [platforms, subscribedSet]
  );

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
  const isMovie = series?.mediaType === 'movie';
  const badge = series ? MEDIA_BADGES[series.mediaType] : null;

  return (
    <View style={styles.screen}>
      <AppHeader
        title={isMovie ? 'Ficha de Película' : 'Ficha de Serie'}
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

              {badge ? (
                <View style={[styles.typeBadge, { backgroundColor: badge.bg }]}>
                  <Text style={styles.typeBadgeText}>{badge.label}</Text>
                </View>
              ) : null}

              <Text style={styles.title}>{series.title}</Text>
              <Text style={styles.meta}>{series.genres}</Text>
              <Text style={styles.meta}>
                {isMovie
                  ? `Duración: ${series.avgEpisodeMin} min`
                  : series.source === 'seed' || series.source === 'tmdb'
                    ? `${series.totalSeasons} ${
                        series.totalSeasons === 1 ? 'Temporada' : 'Temporadas'
                      } • ~${series.avgEpisodeMin} min/cap`
                    : `~${series.avgEpisodeMin} min/cap • Fuente: TVmaze`}
              </Text>
              <Text style={styles.synopsis}>{series.synopsisShort}</Text>
            </View>

            <View style={styles.platformsCard}>
              {matchingOwnedNames.length > 0 ? (
                <View style={styles.ownedBanner}>
                  <Text style={styles.ownedBannerText}>
                    {`Disponible en tus plataformas: ${matchingOwnedNames.join(', ')}`}
                  </Text>
                </View>
              ) : null}

              <PlatformSelector
                platforms={platforms}
                onSelect={handleSelectPlatform}
                subscribedPlatformIds={subscribedSet}
              />

              {!hasAnyAvailable ? (
                <Text style={styles.hint}>
                  {series.source === 'tmdb'
                    ? 'Actualmente no figura disponible en estas 8 plataformas en Chile (datos vía TMDB / JustWatch).'
                    : series.source === 'tvmaze'
                      ? 'Disponibilidad en Chile no reportada por TVmaze. Si ya activaste TMDB, verifica que bff-proxy esté corriendo.'
                      : 'No disponible actualmente en estas plataformas en Chile.'}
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
  typeBadge: {
    marginTop: spacing.xs,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.midnightBlue,
    paddingHorizontal: spacing.md,
    paddingVertical: 3,
  },
  typeBadgeText: {
    fontFamily: fonts.label,
    fontSize: 12,
    color: colors.midnightBlue,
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
  ownedBanner: {
    backgroundColor: '#EAFBF1',
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.mintGreen,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  ownedBannerText: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 13,
    color: colors.midnightBlue,
    textAlign: 'center',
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
