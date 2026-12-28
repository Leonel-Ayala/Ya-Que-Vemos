import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppHeader } from '../src/components/AppHeader';
import { FeedbackBanner } from '../src/components/FeedbackBanner';
import { SeriesPoster } from '../src/components/SeriesPoster';
import { useAuth } from '../src/context/AuthContext';
import { localStoreRepository } from '../src/data/localStoreRepository';
import { SEED_PLATFORMS } from '../src/data/seedData';
import { pushProfile, softDeleteWatchlistItem } from '../src/data/syncService';
import { toggleSubscribedPlatform } from '../src/domain/subscribedPlatforms';
import { DEFAULT_TRIP_MINUTES, QUICK_TIME_CHIPS } from '../src/domain/timeFilter';
import type { PlatformId, WatchlistItem } from '../src/domain/types';
import {
  colors,
  ergonomics,
  fonts,
  fontSizes,
  platformBrandColors,
  radii,
  spacing,
} from '../src/theme/tokens';

export default function WatchlistScreen() {
  const router = useRouter();
  const {
    user,
    displayName,
    syncing,
    importingGuest,
    pendingGuestImport,
    lastSyncedAt,
    syncNow,
    importGuestDataToAccount,
    dismissGuestImport,
  } = useAuth();
  const [items, setItems] = useState<WatchlistItem[]>([]);
  const [defaultTripMin, setDefaultTripMin] = useState<number>(DEFAULT_TRIP_MINUTES);
  const [subscribedPlatforms, setSubscribedPlatforms] = useState<PlatformId[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadWatchlist = useCallback(async () => {
    setLoading(true);
    try {
      const [list, savedTripMin, savedPlatforms] = await Promise.all([
        localStoreRepository.listWatchlist(),
        localStoreRepository.getDefaultTripMinutes(),
        localStoreRepository.getSubscribedPlatforms(),
      ]);
      setItems(list);
      setDefaultTripMin(savedTripMin);
      setSubscribedPlatforms(savedPlatforms);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSetDefaultTrip = async (minutes: number) => {
    const saved = await localStoreRepository.setDefaultTripMinutes(minutes);
    setDefaultTripMin(saved);
    if (user) {
      void pushProfile(user.id, { defaultTripMin: saved });
    }
    setFeedback(`Trayecto habitual guardado: ${saved} min`);
  };

  const handleTogglePlatform = async (platformId: PlatformId) => {
    const next = toggleSubscribedPlatform(subscribedPlatforms, platformId);
    const saved = await localStoreRepository.setSubscribedPlatforms(next);
    setSubscribedPlatforms(saved);
    if (user) {
      void pushProfile(user.id, { subscribedPlatforms: saved });
    }
    setFeedback(
      saved.length === 0
        ? 'Mostrando todas las plataformas sin filtro personal'
        : `Mis plataformas: ${saved.length} ${
            saved.length === 1 ? 'seleccionada' : 'seleccionadas'
          }`
    );
  };

  const handleClearPlatforms = async () => {
    const saved = await localStoreRepository.setSubscribedPlatforms([]);
    setSubscribedPlatforms(saved);
    if (user) {
      void pushProfile(user.id, { subscribedPlatforms: saved });
    }
    setFeedback('Mostrando todas las plataformas sin filtro personal');
  };

  useFocusEffect(
    useCallback(() => {
      loadWatchlist();
    }, [loadWatchlist, user?.id, lastSyncedAt])
  );

  const handleOpenItem = (item: WatchlistItem) => {
    if (item.episodeId && item.platformId) {
      router.push({
        pathname: '/episode/[id]',
        params: {
          id: item.episodeId,
          platformId: item.platformId,
        },
      });
      return;
    }
    router.push({
      pathname: '/results',
      params: { q: item.seriesTitle },
    });
  };

  const handleRemove = async (id: string) => {
    await localStoreRepository.removeFromWatchlist(id);
    if (user) {
      void softDeleteWatchlistItem(user.id, id);
    }
    setFeedback('Eliminado de tu lista Para Ver');
    await loadWatchlist();
  };

  const handleQuickSync = async () => {
    const ok = await syncNow();
    setFeedback(
      ok
        ? 'Datos sincronizados con tu cuenta'
        : 'No se pudo sincronizar ahora; tus datos locales siguen guardados'
    );
  };

  const handleImportGuest = async () => {
    const result = await importGuestDataToAccount();
    setFeedback(
      `Importados: ${result.importedWatchlist} en Para Ver y ${result.importedRecommendations} en Recomendadas`
    );
    await loadWatchlist();
  };

  return (
    <View style={styles.screen}>
      <AppHeader title="Para Ver" showBack />

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.subtitle}>
          Capítulos y series guardadas localmente para tu próximo trayecto
        </Text>

        <View style={styles.accountCard}>
          <Text style={styles.prefTitle}>Mi cuenta y sincronización</Text>
          {user ? (
            <>
              <Text style={styles.accountMeta}>
                {displayName ? `${displayName} • ${user.email}` : user.email}
              </Text>
              {pendingGuestImport ? (
                <View style={styles.importBox}>
                  <Text style={styles.importTitle}>
                    ¿Importar tus guardados del modo invitado?
                  </Text>
                  <Text style={styles.importMeta}>
                    {`${pendingGuestImport.watchlist.length} en Para Ver • ${pendingGuestImport.recommendations.length} en Recomendadas`}
                  </Text>
                  <View style={styles.accountBtnRow}>
                    <Pressable
                      onPress={dismissGuestImport}
                      disabled={importingGuest}
                      accessibilityRole="button"
                      style={({ pressed }) => [
                        styles.accountActionBtn,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={styles.prefChipText}>Descartar</Text>
                    </Pressable>
                    <Pressable
                      onPress={handleImportGuest}
                      disabled={importingGuest}
                      accessibilityRole="button"
                      style={({ pressed }) => [
                        styles.accountActionBtnPrimary,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={styles.prefChipText}>
                        {importingGuest ? 'Importando...' : 'Importar'}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}
              <View style={styles.accountBtnRow}>
                <Pressable
                  onPress={handleQuickSync}
                  disabled={syncing}
                  accessibilityRole="button"
                  accessibilityLabel="Sincronizar datos con mi cuenta"
                  style={({ pressed }) => [
                    styles.accountActionBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.prefChipText}>
                    {syncing ? 'Sincronizando...' : 'Sincronizar'}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => router.push('/auth')}
                  accessibilityRole="button"
                  accessibilityLabel="Abrir configuración de mi cuenta"
                  style={({ pressed }) => [
                    styles.accountActionBtnPrimary,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.prefChipText}>{'Mi cuenta ›'}</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <>
              <Text style={styles.prefHint}>
                Estás en modo invitado local. Inicia sesión para sincronizar tus listas
                entre dispositivos.
              </Text>
              <Pressable
                onPress={() => router.push('/auth')}
                accessibilityRole="button"
                accessibilityLabel="Iniciar sesión o crear cuenta"
                style={({ pressed }) => [
                  styles.accountActionBtnPrimary,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.prefChipText}>
                  {'Iniciar sesión / Crear cuenta ›'}
                </Text>
              </Pressable>
            </>
          )}
        </View>

        <View style={styles.prefCard}>
          <Text style={styles.prefTitle}>Mi trayecto habitual</Text>
          <View style={styles.prefChipsRow}>
            {QUICK_TIME_CHIPS.map((chipMin) => {
              const active = defaultTripMin === chipMin;
              return (
                <Pressable
                  key={chipMin}
                  onPress={() => handleSetDefaultTrip(chipMin)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`Definir ${chipMin} minutos como trayecto habitual`}
                  style={({ pressed }) => [
                    styles.prefChip,
                    active ? styles.prefChipActive : styles.prefChipIdle,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.prefChipText}>{`${chipMin} Min`}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.prefHint}>
            Se preselecciona al abrir ¿Cuánto Tiempo Tienes? incluso sin conexión
          </Text>
        </View>

        <View style={styles.prefCard}>
          <Text style={styles.prefTitle}>Mis plataformas contratadas</Text>
          <View style={styles.platformsGrid}>
            {SEED_PLATFORMS.map((platform) => {
              const active = subscribedPlatforms.includes(platform.id);
              const brandColor = platformBrandColors[platform.id];
              return (
                <Pressable
                  key={platform.id}
                  onPress={() => handleTogglePlatform(platform.id)}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: active }}
                  accessibilityLabel={`${platform.name}${active ? ', seleccionada' : ''}`}
                  testID={`owned-toggle-${platform.id}`}
                  style={({ pressed }) => [
                    styles.platformToggle,
                    active ? styles.platformToggleActive : styles.platformToggleIdle,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[styles.platformToggleText, { color: brandColor }]}
                    numberOfLines={1}
                  >
                    {active ? `✓ ${platform.name}` : platform.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.prefHint}>
            Resalta tus plataformas en Resultados y Ficha de Serie. Siempre seguiremos
            mostrando las 8 plataformas legales.
          </Text>
          {subscribedPlatforms.length > 0 ? (
            <Pressable
              onPress={handleClearPlatforms}
              accessibilityRole="button"
              accessibilityLabel="Limpiar selección de mis plataformas"
              style={({ pressed }) => [styles.clearPlatformsBtn, pressed && styles.pressed]}
            >
              <Text style={styles.prefChipText}>Limpiar selección</Text>
            </Pressable>
          ) : null}
        </View>

        {feedback ? (
          <FeedbackBanner variant="lilac" message={feedback} />
        ) : null}

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="small" color={colors.oceanBlue} />
          </View>
        ) : items.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Tu lista está vacía</Text>
            <Text style={styles.emptyBody}>
              Cuando encuentres un capítulo que quieras ver después, pulsa
              &quot;Guardar&quot; en su detalle y aparecerá aquí incluso sin conexión.
            </Text>
            <Pressable
              onPress={() => router.push({ pathname: '/results', params: { q: '' } })}
              accessibilityRole="button"
              style={({ pressed }) => [styles.exploreBtn, pressed && styles.pressed]}
            >
              <Text style={styles.exploreBtnText}>Explorar catálogo</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.list}>
            {items.map((item) => {
              const brandColor = item.platformId
                ? platformBrandColors[item.platformId]
                : colors.oceanBlue;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => handleOpenItem(item)}
                  accessibilityRole="button"
                  accessibilityLabel={`Abrir ${item.seriesTitle}`}
                  style={({ pressed }) => [styles.card, pressed && styles.pressed]}
                >
                  <SeriesPoster
                    seriesId={item.seriesId}
                    title={item.seriesTitle}
                    posterUrl={item.posterUrl}
                    size="sm"
                  />
                  <View style={styles.body}>
                    <Text style={styles.title} numberOfLines={2}>
                      {item.seriesTitle}
                    </Text>
                    {item.mediaType === 'movie' ? (
                      <Text style={styles.epMeta}>
                        {`Película${item.durationMin ? ` • ${item.durationMin} min` : ''}`}
                      </Text>
                    ) : item.seasonNumber && item.episodeNumber ? (
                      <Text style={styles.epMeta}>
                        {`Temporada ${item.seasonNumber} • Cap ${item.episodeNumber}${
                          item.durationMin ? ` (${item.durationMin} min)` : ''
                        }`}
                      </Text>
                    ) : (
                      <Text style={styles.epMeta}>{item.genres}</Text>
                    )}
                    {item.episodeTitle ? (
                      <Text style={styles.epTitle} numberOfLines={1}>
                        {item.episodeTitle}
                      </Text>
                    ) : null}
                    {item.platformName ? (
                      <Text style={[styles.platformText, { color: brandColor }]}>
                        {item.platformName}
                      </Text>
                    ) : null}
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        handleRemove(item.id);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`Quitar ${item.seriesTitle} de Para Ver`}
                      style={({ pressed }) => [
                        styles.removeBtn,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={styles.removeBtnText}>Quitar</Text>
                    </Pressable>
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
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.mutedText,
    textAlign: 'center',
  },
  center: {
    paddingVertical: spacing.xl,
    alignItems: 'center',
  },
  emptyCard: {
    backgroundColor: colors.iceWhite,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.midnightBlue,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
  },
  emptyTitle: {
    fontFamily: fonts.titleBold,
    fontSize: 20,
    color: colors.oceanBlue,
  },
  emptyBody: {
    fontFamily: fonts.body,
    fontSize: fontSizes.body - 1,
    lineHeight: 21,
    color: colors.midnightBlue,
    textAlign: 'center',
  },
  exploreBtn: {
    minHeight: ergonomics.minTouchSize,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.pill,
    backgroundColor: colors.lightCyan,
    borderWidth: 1,
    borderColor: colors.midnightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exploreBtnText: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 14,
    color: colors.midnightBlue,
  },
  list: {
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.iceWhite,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.midnightBlue,
    padding: spacing.md,
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'flex-start',
  },
  body: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 18,
    color: colors.oceanBlue,
  },
  epMeta: {
    fontFamily: fonts.label,
    fontSize: 13,
    color: colors.midnightBlue,
  },
  epTitle: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.mutedText,
  },
  platformText: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 13,
    marginTop: 2,
  },
  removeBtn: {
    alignSelf: 'flex-start',
    marginTop: spacing.xs,
    minHeight: ergonomics.minTouchSize,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.coralRed,
    backgroundColor: '#FFF0F3',
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeBtnText: {
    fontFamily: fonts.label,
    fontSize: 12,
    color: colors.midnightBlue,
  },
  pressed: {
    opacity: 0.8,
  },
  prefCard: {
    backgroundColor: colors.iceWhite,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.midnightBlue,
    padding: spacing.md,
    gap: spacing.sm,
  },
  prefTitle: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 16,
    color: colors.oceanBlue,
    textAlign: 'center',
  },
  prefChipsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  prefChip: {
    flex: 1,
    minHeight: ergonomics.minTouchSize,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prefChipActive: {
    backgroundColor: colors.lightCyan,
    borderColor: colors.oceanBlue,
    borderWidth: 1.5,
  },
  prefChipIdle: {
    backgroundColor: colors.iceWhite,
    borderColor: colors.midnightBlue,
  },
  prefChipText: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 13,
    color: colors.midnightBlue,
  },
  prefHint: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.mutedText,
    textAlign: 'center',
  },
  platformsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  platformToggle: {
    minHeight: ergonomics.minTouchSize,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: '47%',
    flexGrow: 1,
  },
  platformToggleActive: {
    backgroundColor: '#EAFBF1',
    borderWidth: 1.5,
    borderColor: colors.mintGreen,
  },
  platformToggleIdle: {
    backgroundColor: colors.iceWhite,
    borderWidth: 1,
    borderColor: colors.midnightBlue,
  },
  platformToggleText: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 13,
  },
  clearPlatformsBtn: {
    minHeight: ergonomics.minTouchSize,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.midnightBlue,
    backgroundColor: colors.iceWhite,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  accountCard: {
    backgroundColor: colors.iceWhite,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.midnightBlue,
    padding: spacing.md,
    gap: spacing.sm,
  },
  accountMeta: {
    fontFamily: fonts.label,
    fontSize: 13,
    color: colors.midnightBlue,
    textAlign: 'center',
  },
  accountBtnRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  accountActionBtn: {
    flex: 1,
    minHeight: ergonomics.minTouchSize,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.midnightBlue,
    backgroundColor: colors.iceWhite,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  accountActionBtnPrimary: {
    flex: 1,
    minHeight: ergonomics.minTouchSize,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.midnightBlue,
    backgroundColor: colors.lightCyan,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  importBox: {
    backgroundColor: '#EAFBF1',
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.mintGreen,
    padding: spacing.sm + 2,
    gap: spacing.xs + 2,
  },
  importTitle: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 13,
    color: colors.midnightBlue,
    textAlign: 'center',
  },
  importMeta: {
    fontFamily: fonts.label,
    fontSize: 12,
    color: colors.midnightBlue,
    textAlign: 'center',
  },
});
