import Slider from '@react-native-community/slider';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppHeader } from '../src/components/AppHeader';
import { EpisodeRow } from '../src/components/EpisodeRow';
import { FeedbackBanner } from '../src/components/FeedbackBanner';
import { SeasonSelector } from '../src/components/SeasonSelector';
import { useAuth } from '../src/context/AuthContext';
import { catalogRepository } from '../src/data/hybridCatalogRepository';
import { localStoreRepository } from '../src/data/localStoreRepository';
import { pushProfile } from '../src/data/syncService';
import {
  classifyEpisodesByTime,
  DEFAULT_TRIP_MINUTES,
  MAX_TRIP_MINUTES,
  MIN_TRIP_MINUTES,
  QUICK_TIME_CHIPS,
} from '../src/domain/timeFilter';
import type {
  EpisodeWithFit,
  Platform,
  PlatformId,
  SeasonWithEpisodes,
  Series,
} from '../src/domain/types';
import {
  colors,
  ergonomics,
  fonts,
  fontSizes,
  platformBrandColors,
  radii,
  spacing,
} from '../src/theme/tokens';

export default function TimeFilterScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ seriesId?: string; platformId?: string }>();
  const seriesId = typeof params.seriesId === 'string' ? params.seriesId : '';
  const platformId = (typeof params.platformId === 'string'
    ? params.platformId
    : 'netflix') as PlatformId;

  const [minutes, setMinutes] = useState<number>(DEFAULT_TRIP_MINUTES);
  const [defaultMinutes, setDefaultMinutes] = useState<number>(DEFAULT_TRIP_MINUTES);
  const [prefBanner, setPrefBanner] = useState<string | null>(null);
  const [series, setSeries] = useState<Series | null>(null);
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [seasons, setSeasons] = useState<SeasonWithEpisodes[]>([]);
  const [selectedSeasonId, setSelectedSeasonId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setLoadError(null);
      try {
        const [seriesData, seasonsData, platforms, savedDefaultMin] =
          await Promise.all([
            catalogRepository.getSeriesById(seriesId),
            catalogRepository.getSeasonsWithEpisodes(seriesId),
            catalogRepository.getAllPlatforms(),
            localStoreRepository.getDefaultTripMinutes(),
          ]);
        if (!mounted) return;
        setSeries(seriesData);
        setSeasons(seasonsData);
        setSelectedSeasonId(seasonsData[0]?.season.id ?? '');
        setPlatform(platforms.find((p) => p.id === platformId) ?? null);
        setDefaultMinutes(savedDefaultMin);
        setMinutes(savedDefaultMin);
      } catch {
        if (mounted) {
          setLoadError(
            'No pudimos descargar los capítulos en este momento. Verifica tu conexión.'
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [seriesId, platformId]);

  const activeSeasonBundle = useMemo(
    () => seasons.find((item) => item.season.id === selectedSeasonId) ?? seasons[0] ?? null,
    [seasons, selectedSeasonId]
  );

  const classified = useMemo(
    () =>
      activeSeasonBundle
        ? classifyEpisodesByTime(activeSeasonBundle.episodes, minutes)
        : [],
    [activeSeasonBundle, minutes]
  );

  const fittingCount = useMemo(
    () => classified.filter((ep) => ep.fits).length,
    [classified]
  );

  const handleSaveDefaultMinutes = async () => {
    const saved = await localStoreRepository.setDefaultTripMinutes(minutes);
    setDefaultMinutes(saved);
    if (user) {
      void pushProfile(user.id, { defaultTripMin: saved });
    }
    setPrefBanner(`Trayecto habitual guardado en ${saved} min`);
  };

  const handleSelectEpisode = (episode: EpisodeWithFit) => {
    router.push({
      pathname: '/episode/[id]',
      params: {
        id: episode.id,
        platformId,
        availableMinutes: String(minutes),
      },
    });
  };

  const brandColor = platform ? platformBrandColors[platform.id] : colors.oceanBlue;
  const isMovie = series?.mediaType === 'movie';

  return (
    <View style={styles.screen}>
      <AppHeader
        title="¿Cuánto Tiempo Tienes?"
        showBack
        onProfilePress={() => router.push('/watchlist')}
      />

      <ScrollView contentContainerStyle={styles.content}>
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="small" color={colors.oceanBlue} />
            <Text style={styles.loadingHint}>Cargando temporadas y capítulos...</Text>
          </View>
        ) : loadError ? (
          <FeedbackBanner variant="coral" message={loadError} />
        ) : !series || !platform || !activeSeasonBundle ? (
          <FeedbackBanner
            variant="coral"
            message="No pudimos cargar los capítulos de esta serie."
            detail="Regresa a Resultados y selecciona una plataforma disponible."
          />
        ) : (
          <>
            <Text style={styles.helperCopy}>
              {isMovie
                ? 'Ajusta el tiempo de tu trayecto para ver si la película cabe completa'
                : 'Ajusta el tiempo de tu trayecto para ver qué capítulos caben completos'}
            </Text>

            <Text style={styles.timeValue}>{`${minutes} Min`}</Text>

            <View style={styles.sliderWrap}>
              <Slider
                value={minutes}
                minimumValue={MIN_TRIP_MINUTES}
                maximumValue={MAX_TRIP_MINUTES}
                step={5}
                minimumTrackTintColor={colors.midnightBlue}
                maximumTrackTintColor={colors.cardBorder}
                thumbTintColor={colors.lightCyan}
                onValueChange={(val) => setMinutes(Math.round(val))}
                accessibilityLabel="Ajustar minutos disponibles de viaje"
                style={styles.slider}
              />
              <View style={styles.sliderBounds}>
                <Text style={styles.boundText}>{`${MIN_TRIP_MINUTES} Min`}</Text>
                <Text style={styles.boundText}>{`${MAX_TRIP_MINUTES} Min`}</Text>
              </View>
            </View>

            <View style={styles.chipsRow}>
              {QUICK_TIME_CHIPS.map((chipMin) => {
                const active = minutes === chipMin;
                return (
                  <Pressable
                    key={chipMin}
                    onPress={() => setMinutes(chipMin)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={`Seleccionar ${chipMin} minutos`}
                    style={({ pressed }) => [
                      styles.chip,
                      active ? styles.chipActive : styles.chipIdle,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        active ? styles.chipTextActive : styles.chipTextIdle,
                      ]}
                    >
                      {`${chipMin} Min`}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.prefWrap}>
              {minutes === defaultMinutes ? (
                <View style={styles.prefSavedBadge}>
                  <Text style={styles.prefSavedText}>
                    {`★ Trayecto habitual guardado (${defaultMinutes} min)`}
                  </Text>
                </View>
              ) : (
                <Pressable
                  onPress={handleSaveDefaultMinutes}
                  accessibilityRole="button"
                  accessibilityLabel={`Guardar ${minutes} minutos como trayecto habitual`}
                  style={({ pressed }) => [
                    styles.prefSaveBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.prefSaveBtnText}>
                    {`Guardar ${minutes} min como trayecto habitual`}
                  </Text>
                </Pressable>
              )}
              {prefBanner ? (
                <FeedbackBanner variant="mint" message={prefBanner} />
              ) : null}
            </View>

            <Text style={styles.contextHeading}>
              <Text style={styles.contextSeries}>{`${series.title} • `}</Text>
              <Text style={{ color: brandColor }}>{platform.name}</Text>
            </Text>

            {!isMovie ? (
              <SeasonSelector
                seasons={seasons}
                selectedSeasonId={activeSeasonBundle.season.id}
                onSelectSeason={setSelectedSeasonId}
              />
            ) : null}

            <View style={styles.listHeader}>
              <Text style={styles.listTitle}>{isMovie ? '¿Te alcanza?' : 'Te alcanzan:'}</Text>
              <Text style={styles.listSummary} accessibilityLiveRegion="polite">
                {isMovie
                  ? classified[0]?.fits
                    ? 'La película cabe completa en tu tiempo'
                    : 'La película excede el tiempo elegido'
                  : `${fittingCount} de ${classified.length} capítulos caben completos`}
              </Text>
            </View>

            <View style={styles.episodesList}>
              {classified.map((episode) => (
                <EpisodeRow
                  key={episode.id}
                  episode={episode}
                  isMovie={isMovie}
                  onPress={handleSelectEpisode}
                />
              ))}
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
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  center: {
    paddingVertical: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  loadingHint: {
    fontFamily: fonts.body,
    fontSize: fontSizes.body - 1,
    color: colors.mutedText,
  },
  helperCopy: {
    fontFamily: fonts.label,
    fontSize: 13,
    lineHeight: 19,
    color: colors.midnightBlue,
    textAlign: 'center',
  },
  timeValue: {
    fontFamily: fonts.display,
    fontSize: 32,
    color: colors.midnightBlue,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  sliderWrap: {
    paddingHorizontal: spacing.xs,
  },
  slider: {
    width: '100%',
    height: 44,
  },
  sliderBounds: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: -spacing.xs,
  },
  boundText: {
    fontFamily: fonts.label,
    fontSize: fontSizes.label,
    color: colors.mutedText,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  chip: {
    flex: 1,
    minHeight: ergonomics.minTouchSize,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  chipActive: {
    backgroundColor: colors.lightCyan,
    borderColor: colors.oceanBlue,
    borderWidth: 1.5,
  },
  chipIdle: {
    backgroundColor: colors.iceWhite,
    borderColor: colors.midnightBlue,
  },
  chipText: {
    fontSize: 13,
  },
  chipTextActive: {
    fontFamily: fonts.titleSemiBold,
    color: colors.midnightBlue,
  },
  chipTextIdle: {
    fontFamily: fonts.titleSemiBold,
    color: colors.midnightBlue,
  },
  contextHeading: {
    fontFamily: fonts.titleBold,
    fontSize: 24,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  contextSeries: {
    color: colors.midnightBlue,
  },
  listHeader: {
    marginTop: spacing.xs,
    alignItems: 'center',
    gap: 2,
  },
  listTitle: {
    fontFamily: fonts.titleBold,
    fontSize: 24,
    color: colors.midnightBlue,
    textAlign: 'center',
  },
  listSummary: {
    fontFamily: fonts.label,
    fontSize: fontSizes.label + 1,
    color: colors.mutedText,
    textAlign: 'center',
  },
  episodesList: {
    gap: spacing.sm,
  },
  pressed: {
    opacity: 0.82,
  },
  prefWrap: {
    gap: spacing.sm,
    alignItems: 'center',
  },
  prefSavedBadge: {
    minHeight: 36,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: colors.iceWhite,
    borderWidth: 1,
    borderColor: colors.mintGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prefSavedText: {
    fontFamily: fonts.label,
    fontSize: fontSizes.label,
    color: colors.midnightBlue,
    textAlign: 'center',
  },
  prefSaveBtn: {
    minHeight: ergonomics.minTouchSize,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    backgroundColor: colors.iceWhite,
    borderWidth: 1,
    borderColor: colors.midnightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prefSaveBtnText: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 13,
    color: colors.midnightBlue,
    textAlign: 'center',
  },
});
