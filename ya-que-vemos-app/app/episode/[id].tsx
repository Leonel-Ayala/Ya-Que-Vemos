import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppHeader } from '../../src/components/AppHeader';
import { FeedbackBanner, type BannerVariant } from '../../src/components/FeedbackBanner';
import { RedirectModal } from '../../src/components/RedirectModal';
import { SeriesPoster } from '../../src/components/SeriesPoster';
import { useAuth } from '../../src/context/AuthContext';
import { catalogRepository } from '../../src/data/hybridCatalogRepository';
import { localStoreRepository } from '../../src/data/localStoreRepository';
import {
  pushWatchlistItem,
  softDeleteWatchlistByEpisode,
} from '../../src/data/syncService';
import { resolveDeepLink, UnsafeDeepLinkError } from '../../src/domain/deepLinkResolver';
import { DEFAULT_TRIP_MINUTES, evaluateEpisodeTime } from '../../src/domain/timeFilter';
import type { EpisodeDetailData, PlatformId, ResolvedDeepLink } from '../../src/domain/types';
import {
  colors,
  ergonomics,
  fonts,
  fontSizes,
  platformBrandColors,
  radii,
  spacing,
} from '../../src/theme/tokens';

interface NoticeState {
  variant: BannerVariant;
  message: string;
  detail?: string;
}

export default function EpisodeDetailScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const params = useLocalSearchParams<{
    id?: string;
    platformId?: string;
    availableMinutes?: string;
  }>();

  const episodeId = typeof params.id === 'string' ? params.id : '';
  const platformId = (typeof params.platformId === 'string'
    ? params.platformId
    : 'netflix') as PlatformId;
  const parsedMinutes = Number(params.availableMinutes);
  const hasExplicitMinutes = Number.isFinite(parsedMinutes) && parsedMinutes > 0;
  const [availableMinutes, setAvailableMinutes] = useState<number>(
    hasExplicitMinutes ? parsedMinutes : DEFAULT_TRIP_MINUTES
  );

  const [detail, setDetail] = useState<EpisodeDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const [pendingRedirect, setPendingRedirect] = useState<ResolvedDeepLink | null>(null);
  const [redirectModalOpen, setRedirectModalOpen] = useState(false);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    Promise.all([
      catalogRepository.getEpisodeDetail(episodeId, platformId, 'CL'),
      hasExplicitMinutes
        ? Promise.resolve(parsedMinutes)
        : localStoreRepository.getDefaultTripMinutes(),
    ])
      .then(async ([data, resolvedMinutes]) => {
        if (!mounted) return;
        setAvailableMinutes(resolvedMinutes);
        setDetail(data);
        if (data) {
          const saved = await localStoreRepository.isInWatchlist(
            data.series.id,
            data.episode.id
          );
          if (mounted) setIsSaved(saved);
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [episodeId, platformId, hasExplicitMinutes, parsedMinutes]);

  const openResolvedUrl = async (resolved: ResolvedDeepLink) => {
    try {
      await Linking.openURL(resolved.url);
    } catch {
      setRedirectModalOpen(false);
      setNotice({
        variant: 'sand',
        message: `No se pudo abrir ${resolved.platformName} en este dispositivo`,
        detail: 'Verifica tu conexión o si tienes instalada la app oficial o un navegador.',
      });
    }
  };

  const handlePlayNow = async () => {
    if (!detail) return;

    try {
      const resolved = resolveDeepLink({
        platform: detail.platform,
        seriesTitle: detail.series.title,
        seasonNumber: detail.season.seasonNumber,
        episodeNumber: detail.episode.episodeNumber,
        mediaType: detail.series.mediaType,
        episodeDeepUrl: detail.episodeDeepUrl,
        isEpisodeUrlVerified: detail.isEpisodeUrlVerified,
        seriesDeepUrl: detail.seriesDeepUrl,
      });

      setNotice(null);
      setPendingRedirect(resolved);
      setRedirectModalOpen(true);
      await openResolvedUrl(resolved);
    } catch (err) {
      if (err instanceof UnsafeDeepLinkError) {
        setNotice({
          variant: 'coral',
          message: 'Enlace bloqueado por seguridad',
          detail: err.message,
        });
      }
    }
  };

  const handleToggleSave = async () => {
    if (!detail) return;

    try {
      if (isSaved) {
        await localStoreRepository.removeWatchlistByEpisode(
          detail.series.id,
          detail.episode.id
        );
        if (user) {
          void softDeleteWatchlistByEpisode(user.id, detail.series.id, detail.episode.id);
        }
        setIsSaved(false);
        setNotice({
          variant: 'lilac',
          message: 'Quitado de Para Ver',
        });
        return;
      }

      await localStoreRepository.saveToWatchlist({
        seriesId: detail.series.id,
        episodeId: detail.episode.id,
        platformId: detail.platform.id,
      });
      if (user) {
        const savedItem = await localStoreRepository.getWatchlistItemByEpisode(
          detail.series.id,
          detail.episode.id
        );
        if (savedItem) {
          void pushWatchlistItem(user.id, savedItem);
        }
      }
      setIsSaved(true);
      setNotice({
        variant: 'mint',
        message: 'Serie guardada en Para Ver',
        detail: 'Puedes verla sin conexión desde Para Ver en el menú superior.',
      });
    } catch {
      setNotice({
        variant: 'coral',
        message: 'No pudimos guardar el capítulo en este dispositivo.',
      });
    }
  };

  const timeStatus = detail
    ? evaluateEpisodeTime(detail.episode.durationMin, availableMinutes)
    : null;

  const brandColor = detail ? platformBrandColors[detail.platform.id] : colors.oceanBlue;

  const isMovie = detail?.series.mediaType === 'movie';
  const isTmdbWatchRedirect =
    pendingRedirect?.level === 2 &&
    pendingRedirect.url.startsWith('https://www.themoviedb.org/');
  const levelDescription =
    pendingRedirect?.level === 1
      ? isMovie
        ? 'Nivel 1 • Enlace directo a la película'
        : 'Nivel 1 • Enlace directo al capítulo'
      : pendingRedirect?.level === 2
        ? isTmdbWatchRedirect
          ? 'Nivel 2 • Enlace oficial vía TMDB / JustWatch (CL)'
          : 'Nivel 2 • Ficha oficial del título'
        : 'Nivel 3 • Acceso oficial (usa "Copiar título" si aplica)';

  return (
    <View style={styles.screen}>
      <AppHeader
        title={isMovie ? 'Película Al Detalle' : 'Capítulo Al Detalle'}
        showBack
        onProfilePress={() => router.push('/watchlist')}
      />

      <ScrollView contentContainerStyle={styles.content}>
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="small" color={colors.oceanBlue} />
          </View>
        ) : !detail || !timeStatus ? (
          <FeedbackBanner
            variant="coral"
            message="No se encontró el capítulo solicitado."
          />
        ) : (
          <>
            <View style={styles.card}>
              <SeriesPoster
                seriesId={detail.series.id}
                title={detail.series.title}
                posterUrl={detail.series.posterUrl}
                size="lg"
              />

              <Text style={styles.seriesTitle}>{detail.series.title}</Text>
              <Text style={styles.genres}>{detail.series.genres}</Text>

              <Text style={styles.episodeMeta}>
                {isMovie
                  ? 'Película completa'
                  : `${detail.season.title} • Cap ${detail.episode.episodeNumber}`}
              </Text>

              {/* Flat non-interactive platform label (Hallazgo 5 / H5) */}
              <Text style={[styles.platformLabelFlat, { color: brandColor }]}>
                {detail.platform.name}
              </Text>

              <Text style={styles.durationText}>
                {`${detail.episode.durationMin} Minutos`}
              </Text>

              {!isMovie ? (
                <Text style={styles.episodeName}>{detail.episode.title}</Text>
              ) : null}
              <Text style={styles.synopsis}>{detail.episode.synopsis}</Text>
            </View>

            <View style={styles.timeStatusWrap}>
              <Text
                style={[
                  styles.timeStatusHeading,
                  !timeStatus.fits && styles.timeStatusExceeds,
                ]}
              >
                {timeStatus.label}
              </Text>
              <Text style={styles.timeStatusSub}>
                {`Tiempo elegido: ${availableMinutes} min`}
              </Text>
            </View>

            {notice ? (
              <FeedbackBanner
                variant={notice.variant}
                message={notice.message}
                detail={notice.detail}
              />
            ) : null}

            <View style={styles.actions}>
              {/* Exclusive solid Ocean Blue CTA (Guía v2.0 p. 18 & Hallazgo 1) */}
              <Pressable
                onPress={handlePlayNow}
                accessibilityRole="button"
                accessibilityLabel={`Reproducir ahora en ${detail.platform.name}`}
                style={({ pressed }) => [styles.primaryCta, pressed && styles.pressed]}
              >
                <Text style={styles.primaryCtaText}>Reproducir Ahora</Text>
              </Pressable>

              {/* Secondary pill matching Penpot: Cyan Claro (#94EBFF) with #033349 border */}
              <Pressable
                onPress={handleToggleSave}
                accessibilityRole="button"
                accessibilityLabel={
                  isSaved ? 'Quitar de Para Ver' : 'Guardar serie en Para Ver'
                }
                style={({ pressed }) => [
                  styles.secondaryBtn,
                  isSaved && styles.secondaryBtnSaved,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.secondaryBtnText}>
                  {isSaved ? 'Guardado en Para Ver ✓' : 'Guardar'}
                </Text>
              </Pressable>
            </View>

            <RedirectModal
              visible={redirectModalOpen && pendingRedirect !== null}
              platformName={detail.platform.name}
              platformColor={brandColor}
              seriesTitle={detail.series.title}
              seasonTitle={isMovie ? 'Película' : detail.season.title}
              episodeLabel={
                isMovie
                  ? `Película completa - ${detail.episode.durationMin} Min`
                  : `Cap ${detail.episode.episodeNumber} - ${detail.episode.durationMin} Min`
              }
              levelDescription={levelDescription}
              onClose={() => setRedirectModalOpen(false)}
              onReopen={
                pendingRedirect ? () => openResolvedUrl(pendingRedirect) : undefined
              }
            />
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
    alignItems: 'center',
  },
  center: {
    paddingVertical: spacing.xl,
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.iceWhite,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.midnightBlue,
    padding: spacing.lg,
    alignItems: 'center',
    gap: 6,
  },
  seriesTitle: {
    fontFamily: fonts.titleBold,
    fontSize: 28,
    color: colors.oceanBlue,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  genres: {
    fontFamily: fonts.label,
    fontSize: 13,
    color: colors.oceanBlue,
    textAlign: 'center',
  },
  episodeMeta: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 18,
    color: colors.oceanBlue,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  platformLabelFlat: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 18,
    textAlign: 'center',
  },
  durationText: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 17,
    color: colors.oceanBlue,
    textAlign: 'center',
  },
  episodeName: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 15,
    color: colors.midnightBlue,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  synopsis: {
    fontFamily: fonts.label,
    fontSize: 14,
    lineHeight: 20,
    color: colors.oceanBlue,
    textAlign: 'center',
  },
  timeStatusWrap: {
    alignItems: 'center',
    gap: 2,
  },
  timeStatusHeading: {
    fontFamily: fonts.titleBold,
    fontSize: 26,
    color: colors.midnightBlue,
    textAlign: 'center',
  },
  timeStatusExceeds: {
    color: '#A11A3B',
  },
  timeStatusSub: {
    fontFamily: fonts.label,
    fontSize: fontSizes.label,
    color: colors.mutedText,
  },
  actions: {
    width: '100%',
    maxWidth: 280,
    gap: spacing.md,
  },
  primaryCta: {
    minHeight: ergonomics.minTouchSize + 6,
    backgroundColor: colors.oceanBlue,
    borderWidth: 1,
    borderColor: colors.iceWhite,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  primaryCtaText: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 15,
    color: colors.iceWhite,
  },
  secondaryBtn: {
    minHeight: ergonomics.minTouchSize + 4,
    backgroundColor: colors.lightCyan,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.midnightBlue,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  secondaryBtnSaved: {
    backgroundColor: colors.mintGreen,
  },
  secondaryBtnText: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 15,
    color: colors.midnightBlue,
  },
  pressed: {
    opacity: 0.82,
  },
});
