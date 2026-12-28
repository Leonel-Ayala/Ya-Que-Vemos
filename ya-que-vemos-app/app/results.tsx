import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AppHeader } from '../src/components/AppHeader';
import { FeedbackBanner } from '../src/components/FeedbackBanner';
import { SeriesPoster } from '../src/components/SeriesPoster';
import { useAuth } from '../src/context/AuthContext';
import { catalogRepository } from '../src/data/hybridCatalogRepository';
import { localStoreRepository } from '../src/data/localStoreRepository';
import { sortResultsBySubscribedPlatforms } from '../src/domain/subscribedPlatforms';
import type {
  MediaType,
  PlatformId,
  SearchExecutionMeta,
  SeriesSearchResult,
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

type MediaFilter = 'all' | MediaType;

const MEDIA_FILTERS: Array<{ key: MediaFilter; label: string }> = [
  { key: 'all', label: 'Todo' },
  { key: 'series', label: 'Series' },
  { key: 'anime', label: 'Anime' },
  { key: 'movie', label: 'Películas' },
];

const MEDIA_BADGE_STYLES: Record<MediaType, { label: string; bg: string }> = {
  series: { label: 'Serie', bg: colors.lightCyan },
  anime: { label: 'Anime', bg: colors.softLilac },
  movie: { label: 'Película', bg: colors.sandYellow },
};

/**
 * Progressive Disclosure UX + Multi-Content Filter (Series / Anime / Películas):
 * Results stay clean and scannable with a compact summary of available platforms.
 * Tapping an item opens app/series/[id].tsx showing ALL 8 platforms (enabled + disabled).
 */
export default function ResultsScreen() {
  const router = useRouter();
  const { user, lastSyncedAt } = useAuth();
  const params = useLocalSearchParams<{ q?: string }>();
  const initialQuery = typeof params.q === 'string' ? params.q : '';

  const [query, setQuery] = useState(initialQuery);
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>('all');
  const [subscribedPlatforms, setSubscribedPlatforms] = useState<PlatformId[]>([]);
  const [onlyMyPlatforms, setOnlyMyPlatforms] = useState(false);
  const [results, setResults] = useState<SeriesSearchResult[]>([]);
  const [meta, setMeta] = useState<SearchExecutionMeta>({
    mode: 'local',
    attribution: null,
  });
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
    }, [user?.id, lastSyncedAt])
  );

  const subscribedSet = useMemo(
    () => new Set<PlatformId>(subscribedPlatforms),
    [subscribedPlatforms]
  );

  useEffect(() => {
    let active = true;
    setLoading(true);

    const delay = query.trim().length >= 2 ? 250 : 0;
    const timer = setTimeout(async () => {
      try {
        const response = await catalogRepository.searchSeriesWithMeta(
          query,
          'CL',
          mediaFilter
        );
        if (!active) return;
        setResults(response.items);
        setMeta(response.meta);
      } finally {
        if (active) setLoading(false);
      }
    }, delay);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, mediaFilter]);

  const filteredResults = useMemo(() => {
    const byMedia =
      mediaFilter === 'all'
        ? results
        : results.filter((entry) => entry.series.mediaType === mediaFilter);
    return sortResultsBySubscribedPlatforms(byMedia, subscribedSet, onlyMyPlatforms);
  }, [results, mediaFilter, subscribedSet, onlyMyPlatforms]);

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Resultados"
        showBack
        onProfilePress={() => router.push('/watchlist')}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.searchPill}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Series, anime o películas..."
            placeholderTextColor={colors.midnightBlue}
            returnKeyType="search"
            autoCorrect={false}
            accessibilityLabel="Buscar series, anime o películas"
            style={styles.searchInput}
          />
          {query.length > 0 ? (
            <Pressable
              onPress={() => setQuery('')}
              accessibilityRole="button"
              accessibilityLabel="Limpiar búsqueda"
              style={styles.clearButton}
            >
              <Text style={styles.clearText}>Limpiar</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.filterRow}>
          {MEDIA_FILTERS.map((chip) => {
            const active = mediaFilter === chip.key;
            return (
              <Pressable
                key={chip.key}
                onPress={() => setMediaFilter(chip.key)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`Filtrar por ${chip.label}`}
                style={({ pressed }) => [
                  styles.filterChip,
                  active ? styles.filterChipActive : styles.filterChipIdle,
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    active ? styles.filterChipTextActive : styles.filterChipTextIdle,
                  ]}
                >
                  {chip.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {subscribedPlatforms.length > 0 ? (
          <Pressable
            onPress={() => setOnlyMyPlatforms((prev) => !prev)}
            accessibilityRole="switch"
            accessibilityState={{ checked: onlyMyPlatforms }}
            accessibilityLabel="Filtrar resultados solo por mis plataformas contratadas"
            style={({ pressed }) => [
              styles.myPlatformsToggle,
              onlyMyPlatforms
                ? styles.myPlatformsToggleActive
                : styles.myPlatformsToggleIdle,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.myPlatformsToggleText}>
              {onlyMyPlatforms
                ? `✓ Solo mis plataformas (${subscribedPlatforms.length})`
                : `Filtrar por mis plataformas (${subscribedPlatforms.length})`}
            </Text>
          </Pressable>
        ) : null}

        {loading ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="small" color={colors.oceanBlue} />
            <Text style={styles.helperText}>
              {query.trim().length >= 2
                ? 'Buscando series, anime y películas...'
                : 'Cargando catálogo local...'}
            </Text>
          </View>
        ) : filteredResults.length === 0 ? (
          <View style={styles.emptyState}>
            <FeedbackBanner
              variant="coral"
              message="No se hallaron coincidencias..."
              detail={
                onlyMyPlatforms && results.length > 0
                  ? 'Ningún resultado está en tus plataformas contratadas en Chile.'
                  : results.length > 0
                    ? 'Hay resultados en otras categorías. Toca "Todo" para verlos.'
                    : meta.mode === 'offline-fallback'
                      ? `Sin conexión. No encontramos "${query.trim()}" en tu catálogo local ni caché.`
                      : `No encontramos títulos para "${query.trim()}".`
              }
            />
            <Pressable
              onPress={() => {
                if (onlyMyPlatforms && results.length > 0) {
                  setOnlyMyPlatforms(false);
                } else if (results.length > 0) {
                  setMediaFilter('all');
                } else {
                  setQuery('');
                }
              }}
              accessibilityRole="button"
              style={({ pressed }) => [styles.resetButton, pressed && styles.pressed]}
            >
              <Text style={styles.resetButtonText}>
                {onlyMyPlatforms && results.length > 0
                  ? 'Mostrar en todas las plataformas'
                  : results.length > 0
                    ? 'Mostrar todas las categorías'
                    : 'Ver todo el catálogo local'}
              </Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.list}>
            <View style={styles.metaHeader}>
              <Text style={styles.countLabel}>
                {`${filteredResults.length} ${
                  filteredResults.length === 1
                    ? 'título encontrado'
                    : 'títulos encontrados'
                } • Región Chile (CL)`}
              </Text>
              {meta.attribution ? (
                <Text style={styles.attributionLabel}>{meta.attribution}</Text>
              ) : null}
            </View>

            {filteredResults.map(({ series, platforms }) => {
              const available = platforms.filter((p) => p.status === 'available');
              const typeBadge = MEDIA_BADGE_STYLES[series.mediaType];
              const isMovie = series.mediaType === 'movie';

              return (
                <Pressable
                  key={series.id}
                  onPress={() =>
                    router.push({
                      pathname: '/series/[id]',
                      params: { id: series.id },
                    })
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`Ver ficha y plataformas de ${series.title}`}
                  style={({ pressed }) => [styles.seriesCard, pressed && styles.pressed]}
                >
                  <View style={styles.topRow}>
                    <SeriesPoster
                      seriesId={series.id}
                      title={series.title}
                      posterUrl={series.posterUrl}
                      size="sm"
                    />
                    <View style={styles.seriesInfo}>
                      <View style={styles.typeRow}>
                        <View style={[styles.typeBadge, { backgroundColor: typeBadge.bg }]}>
                          <Text style={styles.typeBadgeText}>{typeBadge.label}</Text>
                        </View>
                        <Text style={styles.sourceText}>
                          {series.source === 'tmdb'
                            ? 'TMDB'
                            : series.source === 'tvmaze'
                              ? 'TVmaze'
                              : 'Local'}
                        </Text>
                      </View>
                      <Text style={styles.seriesTitle} numberOfLines={2}>
                        {series.title}
                      </Text>
                      <Text style={styles.seriesMeta} numberOfLines={1}>
                        {series.genres}
                      </Text>
                      <Text style={styles.seriesMeta}>
                        {isMovie
                          ? `Duración: ${series.avgEpisodeMin} min`
                          : series.source === 'seed' || series.source === 'tmdb'
                            ? `${series.totalSeasons} ${
                                series.totalSeasons === 1 ? 'Temporada' : 'Temporadas'
                              } • ~${series.avgEpisodeMin} min/cap`
                            : `~${series.avgEpisodeMin} min/cap`}
                      </Text>
                      <Text style={styles.synopsis} numberOfLines={3}>
                        {series.synopsisShort}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.footerRow}>
                    <View style={styles.badgesWrap}>
                      {available.length > 0 ? (
                        available.map((item) => {
                          const isOwned = subscribedSet.has(item.platform.id);
                          return (
                            <View
                              key={item.platform.id}
                              style={[
                                styles.availBadge,
                                isOwned && styles.availBadgeOwned,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.availBadgeText,
                                  { color: platformBrandColors[item.platform.id] },
                                ]}
                              >
                                {isOwned ? `✓ ${item.platform.name}` : item.platform.name}
                              </Text>
                            </View>
                          );
                        })
                      ) : (
                        <Text style={styles.noPlatformText}>
                          Ver disponibilidad en CL
                        </Text>
                      )}
                    </View>
                    <Text style={styles.ctaLink}>
                      {`Ver ${platforms.length} plataformas ›`}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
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
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.lightCyan,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.midnightBlue,
    paddingLeft: spacing.lg,
    paddingRight: spacing.xs,
    minHeight: ergonomics.minTouchSize + 6,
  },
  searchInput: {
    flex: 1,
    minHeight: ergonomics.minTouchSize,
    fontFamily: fonts.titleSemiBold,
    fontSize: 16,
    color: colors.midnightBlue,
  },
  clearButton: {
    minHeight: ergonomics.minTouchSize,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  clearText: {
    fontFamily: fonts.button,
    fontSize: fontSizes.label + 1,
    color: colors.midnightBlue,
  },
  filterRow: {
    flexDirection: 'row',
    gap: spacing.xs + 2,
  },
  filterChip: {
    flex: 1,
    minHeight: ergonomics.minTouchSize,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChipActive: {
    backgroundColor: colors.oceanBlue,
    borderColor: colors.oceanBlue,
  },
  filterChipIdle: {
    backgroundColor: colors.iceWhite,
    borderColor: colors.midnightBlue,
  },
  filterChipText: {
    fontSize: 12,
  },
  filterChipTextActive: {
    fontFamily: fonts.titleSemiBold,
    color: colors.iceWhite,
  },
  filterChipTextIdle: {
    fontFamily: fonts.label,
    color: colors.midnightBlue,
  },
  myPlatformsToggle: {
    minHeight: ergonomics.minTouchSize,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  myPlatformsToggleActive: {
    backgroundColor: '#EAFBF1',
    borderWidth: 1.5,
    borderColor: colors.mintGreen,
  },
  myPlatformsToggleIdle: {
    backgroundColor: colors.iceWhite,
    borderWidth: 1,
    borderColor: colors.midnightBlue,
  },
  myPlatformsToggleText: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 13,
    color: colors.midnightBlue,
  },
  centerState: {
    paddingVertical: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  helperText: {
    fontFamily: fonts.body,
    fontSize: fontSizes.body,
    color: colors.mutedText,
    textAlign: 'center',
  },
  emptyState: {
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  resetButton: {
    minHeight: ergonomics.minTouchSize,
    borderRadius: radii.pill,
    backgroundColor: colors.lightCyan,
    borderWidth: 1,
    borderColor: colors.midnightBlue,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  resetButtonText: {
    fontFamily: fonts.button,
    fontSize: fontSizes.button,
    color: colors.midnightBlue,
  },
  list: {
    gap: spacing.md,
  },
  metaHeader: {
    alignItems: 'center',
    gap: 2,
  },
  countLabel: {
    fontFamily: fonts.label,
    fontSize: fontSizes.label + 1,
    color: colors.mutedText,
    textAlign: 'center',
  },
  attributionLabel: {
    fontFamily: fonts.body,
    fontSize: 11,
    color: colors.oceanBlue,
    textAlign: 'center',
  },
  seriesCard: {
    backgroundColor: colors.iceWhite,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.midnightBlue,
    padding: spacing.md,
    gap: spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  seriesInfo: {
    flex: 1,
    gap: 2,
  },
  typeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  typeBadge: {
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderWidth: 0.75,
    borderColor: colors.midnightBlue,
  },
  typeBadgeText: {
    fontFamily: fonts.label,
    fontSize: 10,
    color: colors.midnightBlue,
  },
  sourceText: {
    fontFamily: fonts.label,
    fontSize: 10,
    color: colors.mutedText,
  },
  seriesTitle: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 18,
    color: colors.oceanBlue,
  },
  seriesMeta: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.oceanBlue,
  },
  synopsis: {
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 18,
    color: colors.midnightBlue,
    marginTop: 2,
  },
  footerRow: {
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder,
    paddingTop: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  badgesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
  },
  availBadge: {
    borderWidth: 1,
    borderColor: colors.midnightBlue,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    backgroundColor: colors.iceWhite,
  },
  availBadgeOwned: {
    backgroundColor: '#EAFBF1',
    borderWidth: 1.5,
    borderColor: colors.mintGreen,
  },
  availBadgeText: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 11,
  },
  noPlatformText: {
    fontFamily: fonts.label,
    fontSize: 11,
    color: colors.mutedText,
  },
  ctaLink: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 12,
    color: colors.oceanBlue,
  },
  pressed: {
    opacity: 0.82,
  },
});
