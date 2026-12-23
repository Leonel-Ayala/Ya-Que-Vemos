import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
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
import { catalogRepository } from '../src/data/hybridCatalogRepository';
import type { SearchExecutionMeta, SeriesSearchResult } from '../src/domain/types';
import {
  colors,
  ergonomics,
  fonts,
  fontSizes,
  platformBrandColors,
  radii,
  spacing,
} from '../src/theme/tokens';

/**
 * Progressive Disclosure UX:
 * Results stay clean and scannable with a compact summary of available platforms.
 * Tapping a series opens app/series/[id].tsx showing ALL 8 platforms (enabled + disabled).
 */
export default function ResultsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ q?: string }>();
  const initialQuery = typeof params.q === 'string' ? params.q : '';

  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<SeriesSearchResult[]>([]);
  const [meta, setMeta] = useState<SearchExecutionMeta>({
    mode: 'local',
    attribution: null,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);

    const delay = query.trim().length >= 2 ? 350 : 0;
    const timer = setTimeout(async () => {
      try {
        const response = await catalogRepository.searchSeriesWithMeta(query, 'CL');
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
  }, [query]);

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
            placeholder="Ya, ¿qué buscamos?..."
            placeholderTextColor={colors.midnightBlue}
            returnKeyType="search"
            autoCorrect={false}
            accessibilityLabel="Editar búsqueda de series"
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

        {loading ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="small" color={colors.oceanBlue} />
            <Text style={styles.helperText}>
              {query.trim().length >= 2
                ? 'Buscando en catálogo local y en vivo...'
                : 'Cargando catálogo local...'}
            </Text>
          </View>
        ) : results.length === 0 ? (
          <View style={styles.emptyState}>
            <FeedbackBanner
              variant="coral"
              message="No se hallaron coincidencias..."
              detail={
                meta.mode === 'offline-fallback'
                  ? `Sin conexión. No encontramos "${query.trim()}" en tu catálogo local ni caché.`
                  : `No encontramos títulos para "${query.trim()}".`
              }
            />
            <Pressable
              onPress={() => setQuery('')}
              accessibilityRole="button"
              style={({ pressed }) => [styles.resetButton, pressed && styles.pressed]}
            >
              <Text style={styles.resetButtonText}>Ver todas las series locales</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.list}>
            <View style={styles.metaHeader}>
              <Text style={styles.countLabel}>
                {`${results.length} ${
                  results.length === 1 ? 'serie encontrada' : 'series encontradas'
                } • Región Chile (CL)`}
              </Text>
              {meta.attribution ? (
                <Text style={styles.attributionLabel}>{meta.attribution}</Text>
              ) : null}
            </View>

            {results.map(({ series, platforms }) => {
              const available = platforms.filter((p) => p.status === 'available');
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
                      <Text style={styles.seriesTitle} numberOfLines={2}>
                        {series.title}
                      </Text>
                      <Text style={styles.seriesMeta} numberOfLines={1}>
                        {series.genres}
                      </Text>
                      <Text style={styles.seriesMeta}>
                        {series.source === 'seed'
                          ? `${series.totalSeasons} ${
                              series.totalSeasons === 1 ? 'Temporada' : 'Temporadas'
                            }`
                          : `~${series.avgEpisodeMin} min/cap • ${
                              series.source === 'tmdb' ? 'TMDB' : 'TVmaze'
                            }`}
                      </Text>
                      <Text style={styles.synopsis} numberOfLines={3}>
                        {series.synopsisShort}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.footerRow}>
                    <View style={styles.badgesWrap}>
                      {available.length > 0 ? (
                        available.map((item) => (
                          <View key={item.platform.id} style={styles.availBadge}>
                            <Text
                              style={[
                                styles.availBadgeText,
                                { color: platformBrandColors[item.platform.id] },
                              ]}
                            >
                              {item.platform.name}
                            </Text>
                          </View>
                        ))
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
    minHeight: ergonomics.minTouchSize - 4,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  clearText: {
    fontFamily: fonts.button,
    fontSize: fontSizes.label + 1,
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
  seriesTitle: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 19,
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
