import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AddRecommendationModal } from '../src/components/AddRecommendationModal';
import { AppHeader } from '../src/components/AppHeader';
import { FeedbackBanner, type BannerVariant } from '../src/components/FeedbackBanner';
import { SeriesPoster } from '../src/components/SeriesPoster';
import { useAuth } from '../src/context/AuthContext';
import { catalogRepository } from '../src/data/hybridCatalogRepository';
import { localStoreRepository } from '../src/data/localStoreRepository';
import {
  pushRecommendation,
  softDeleteRecommendation,
} from '../src/data/syncService';
import type { Series, SocialRecommendation } from '../src/domain/types';
import {
  colors,
  ergonomics,
  fonts,
  fontSizes,
  radii,
  spacing,
} from '../src/theme/tokens';

interface BannerState {
  variant: BannerVariant;
  message: string;
  detail?: string;
}

export default function HomeScreen() {
  const router = useRouter();
  const { user, lastSyncedAt } = useAuth();
  const [query, setQuery] = useState('');
  const [recommendations, setRecommendations] = useState<SocialRecommendation[]>([]);
  const [catalogSeries, setCatalogSeries] = useState<Series[]>([]);
  const [watchlistCount, setWatchlistCount] = useState(0);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [banner, setBanner] = useState<BannerState | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [recs, searchAll, wlCount] = await Promise.all([
        localStoreRepository.listRecommendations(),
        catalogRepository.searchSeries('', 'CL'),
        localStoreRepository.getWatchlistCount(),
      ]);
      setRecommendations(recs);
      setCatalogSeries(searchAll.map((entry) => entry.series));
      setWatchlistCount(wlCount);
    } catch {
      setRecommendations([]);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData, user?.id, lastSyncedAt])
  );

  const handleSearch = () => {
    router.push({
      pathname: '/results',
      params: { q: query.trim() },
    });
  };

  const handleOpenRecommendation = (rec: SocialRecommendation) => {
    if (rec.seriesId) {
      router.push({
        pathname: '/series/[id]',
        params: { id: rec.seriesId },
      });
      return;
    }
    router.push({
      pathname: '/results',
      params: { q: rec.seriesTitle },
    });
  };

  const handleAddRecommendation = async (data: {
    seriesTitle: string;
    recommendedBy: string;
    note: string | null;
  }) => {
    const created = await localStoreRepository.addRecommendation(data);
    if (user) {
      void pushRecommendation(user.id, created);
    }
    await loadData();
    setBanner({
      variant: 'mint',
      message: 'Recomendación guardada en Inicio',
      detail: `${data.seriesTitle} • Vía ${data.recommendedBy}`,
    });
  };

  const handleConfirmDelete = (rec: SocialRecommendation) => {
    Alert.alert(
      'Eliminar recomendación',
      `¿Quieres quitar "${rec.seriesTitle}" (Vía ${rec.recommendedBy}) de Recomendadas?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            await localStoreRepository.deleteRecommendation(rec.id);
            if (user) {
              void softDeleteRecommendation(user.id, rec.id);
            }
            await loadData();
            setBanner({
              variant: 'lilac',
              message: 'Recomendación eliminada',
            });
          },
        },
      ]
    );
  };

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Ya, ¿Qué Vemos?"
        isDisplay
        showBrandMark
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
            onSubmitEditing={handleSearch}
            placeholder="Ya, ¿qué buscamos?..."
            placeholderTextColor={colors.midnightBlue}
            returnKeyType="search"
            autoCorrect={false}
            accessibilityLabel="Buscar serie por título"
            style={styles.searchInput}
          />
          <Pressable
            onPress={handleSearch}
            accessibilityRole="button"
            accessibilityLabel="Buscar series"
            style={({ pressed }) => [styles.searchIconBtn, pressed && styles.pressed]}
          >
            <Text style={styles.searchIconText}>{'Ir ›'}</Text>
          </Pressable>
        </View>

        <View style={styles.quickLinksRow}>
          <Pressable
            onPress={() => router.push({ pathname: '/results', params: { q: '' } })}
            accessibilityRole="button"
            accessibilityLabel={`Explorar catálogo local, ${catalogSeries.length} títulos`}
            style={({ pressed }) => [styles.quickLink, pressed && styles.pressed]}
          >
            <Text style={styles.quickLinkText}>{`Catálogo (${catalogSeries.length}) ›`}</Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/watchlist')}
            accessibilityRole="button"
            accessibilityLabel={`Abrir lista Para Ver, ${watchlistCount} guardados`}
            style={({ pressed }) => [styles.watchlistPill, pressed && styles.pressed]}
          >
            <Text style={styles.watchlistPillText}>{`Para Ver (${watchlistCount})`}</Text>
          </Pressable>
        </View>

        {banner ? (
          <FeedbackBanner
            variant={banner.variant}
            message={banner.message}
            detail={banner.detail}
          />
        ) : null}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recomendadas</Text>
          <Text style={styles.sectionSubtitle}>
            Series que te sugirieron amigos o viste en redes
          </Text>
        </View>

        <View style={styles.list}>
          {recommendations.map((rec) => (
            <Pressable
              key={rec.id}
              onPress={() => handleOpenRecommendation(rec)}
              accessibilityRole="button"
              accessibilityLabel={`${rec.seriesTitle}, recomendada vía ${rec.recommendedBy}`}
              style={({ pressed }) => [styles.recCard, pressed && styles.pressed]}
            >
              <SeriesPoster
                seriesId={rec.seriesId}
                title={rec.seriesTitle}
                posterUrl={rec.posterUrl}
                size="sm"
              />
              <View style={styles.recBody}>
                <View style={styles.recTopRow}>
                  <Text style={styles.recTitle} numberOfLines={2}>
                    {rec.seriesTitle}
                  </Text>
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      handleConfirmDelete(rec);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Eliminar recomendación de ${rec.seriesTitle}`}
                    hitSlop={10}
                    style={({ pressed }) => [
                      styles.deleteBtn,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.deleteBtnText}>{'✕'}</Text>
                  </Pressable>
                </View>

                <Text style={styles.recMeta} numberOfLines={1}>
                  {rec.genres}
                </Text>
                <Text style={styles.recMeta}>
                  {`${rec.totalSeasons} ${
                    rec.totalSeasons === 1 ? 'temporada' : 'temporadas'
                  }`}
                </Text>
                <Text style={styles.recMeta}>
                  {`~ ${rec.avgEpisodeMin} Minutos Por Capítulo`}
                </Text>
                {rec.note ? (
                  <Text style={styles.recNote} numberOfLines={1}>
                    {`"${rec.note}"`}
                  </Text>
                ) : null}
                <Text style={styles.recVia}>{`Vía ${rec.recommendedBy}`}</Text>
              </View>
            </Pressable>
          ))}
        </View>

        <Pressable
          onPress={() => setAddModalOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Añade tu recomendación"
          style={({ pressed }) => [styles.addCard, pressed && styles.pressed]}
        >
          <View style={styles.addPlusBox}>
            <Text style={styles.addPlusText}>+</Text>
          </View>
          <Text style={styles.addCardText}>Añade Tu Recomendación</Text>
        </Pressable>
      </ScrollView>

      <AddRecommendationModal
        visible={addModalOpen}
        catalogSeries={catalogSeries}
        onClose={() => setAddModalOpen(false)}
        onSubmit={handleAddRecommendation}
      />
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
  searchIconBtn: {
    minHeight: ergonomics.minTouchSize,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchIconText: {
    fontFamily: fonts.titleBold,
    fontSize: 14,
    color: colors.midnightBlue,
  },
  quickLinksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  quickLink: {
    minHeight: ergonomics.minTouchSize,
    justifyContent: 'center',
    paddingVertical: 4,
  },
  quickLinkText: {
    fontFamily: fonts.label,
    fontSize: fontSizes.label + 1,
    color: colors.oceanBlue,
  },
  watchlistPill: {
    minHeight: ergonomics.minTouchSize,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.lightCyan,
    borderWidth: 1,
    borderColor: colors.midnightBlue,
    justifyContent: 'center',
    alignItems: 'center',
  },
  watchlistPillText: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 12,
    color: colors.midnightBlue,
  },
  sectionHeader: {
    marginTop: spacing.xs,
    alignItems: 'center',
    gap: 2,
  },
  sectionTitle: {
    fontFamily: fonts.titleBold,
    fontSize: 28,
    color: colors.oceanBlue,
    textAlign: 'center',
  },
  sectionSubtitle: {
    fontFamily: fonts.label,
    fontSize: 13,
    color: colors.oceanBlue,
    textAlign: 'center',
  },
  list: {
    gap: spacing.md,
  },
  recCard: {
    backgroundColor: colors.oceanBlue,
    borderRadius: radii.lg,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 3,
  },
  recBody: {
    flex: 1,
    gap: 2,
  },
  recTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  recTitle: {
    flex: 1,
    fontFamily: fonts.titleSemiBold,
    fontSize: 18,
    color: colors.iceWhite,
  },
  deleteBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(237, 248, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtnText: {
    color: colors.iceWhite,
    fontSize: 12,
    fontWeight: '700',
  },
  recMeta: {
    fontFamily: fonts.label,
    fontSize: 12,
    color: colors.iceWhite,
    opacity: 0.94,
  },
  recNote: {
    fontFamily: fonts.body,
    fontSize: 12,
    fontStyle: 'italic',
    color: colors.lightCyan,
    marginTop: 1,
  },
  recVia: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 15,
    color: colors.iceWhite,
    marginTop: 3,
  },
  addCard: {
    marginTop: spacing.xs,
    backgroundColor: colors.iceWhite,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.midnightBlue,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    shadowColor: '#000000',
    shadowOffset: { width: 2, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 3,
  },
  addPlusBox: {
    width: 78,
    height: 82,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.midnightBlue,
    backgroundColor: colors.iceWhite,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPlusText: {
    fontFamily: fonts.titleBold,
    fontSize: 48,
    lineHeight: 52,
    color: colors.oceanBlue,
  },
  addCardText: {
    flex: 1,
    fontFamily: fonts.titleSemiBold,
    fontSize: 18,
    color: colors.oceanBlue,
  },
  pressed: {
    opacity: 0.82,
  },
});
