import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { SeasonWithEpisodes } from '../domain/types';
import { colors, ergonomics, fonts, fontSizes, radii, spacing } from '../theme/tokens';

interface SeasonSelectorProps {
  seasons: SeasonWithEpisodes[];
  selectedSeasonId: string;
  onSelectSeason: (seasonId: string) => void;
}

/**
 * Interactive season selector faithful to Penpot "Selector de Temporada":
 * - Cyan Claro (#94EBFF) fill, solid border #033349, borderRadius 16.
 * - Opens a clean modal listing all available seasons for the series.
 */
export function SeasonSelector({
  seasons,
  selectedSeasonId,
  onSelectSeason,
}: SeasonSelectorProps) {
  const [open, setOpen] = useState(false);

  const selected =
    seasons.find((item) => item.season.id === selectedSeasonId) ?? seasons[0];

  if (!selected) {
    return null;
  }

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`Seleccionar temporada. Actual: ${selected.season.title}`}
        testID="season-selector-trigger"
        style={({ pressed }) => [styles.trigger, pressed && styles.pressed]}
      >
        <View style={styles.triggerTextGroup}>
          <Text style={styles.triggerTitle}>{selected.season.title}</Text>
          <Text style={styles.triggerMeta}>
            {`${selected.episodes.length} ${
              selected.episodes.length === 1 ? 'capítulo' : 'capítulos'
            }`}
          </Text>
        </View>
        <Text style={styles.chevron}>{'▾'}</Text>
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <Text style={styles.sheetTitle}>Elige Temporada</Text>
            <ScrollView contentContainerStyle={styles.sheetList}>
              {seasons.map((entry) => {
                const isActive = entry.season.id === selected.season.id;
                return (
                  <Pressable
                    key={entry.season.id}
                    onPress={() => {
                      onSelectSeason(entry.season.id);
                      setOpen(false);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isActive }}
                    style={({ pressed }) => [
                      styles.option,
                      isActive ? styles.optionActive : styles.optionIdle,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.optionTitle}>{entry.season.title}</Text>
                    <Text style={styles.optionCount}>
                      {`${entry.episodes.length} ${
                        entry.episodes.length === 1 ? 'cap.' : 'caps.'
                      }`}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Pressable
              onPress={() => setOpen(false)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
            >
              <Text style={styles.closeBtnText}>Cerrar</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    minHeight: ergonomics.minTouchSize + 4,
    backgroundColor: colors.lightCyan,
    borderWidth: 1.5,
    borderColor: colors.midnightBlue,
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'center',
    width: '86%',
  },
  triggerTextGroup: {
    flex: 1,
    alignItems: 'center',
  },
  triggerTitle: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 18,
    color: colors.midnightBlue,
  },
  triggerMeta: {
    fontFamily: fonts.label,
    fontSize: fontSizes.label,
    color: colors.midnightBlue,
    opacity: 0.85,
  },
  chevron: {
    fontSize: 22,
    color: colors.midnightBlue,
    fontWeight: '700',
    marginLeft: spacing.sm,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(3, 51, 73, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  sheet: {
    width: '100%',
    maxWidth: 360,
    maxHeight: '72%',
    backgroundColor: colors.iceWhite,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.midnightBlue,
    padding: spacing.lg,
    gap: spacing.md,
  },
  sheetTitle: {
    fontFamily: fonts.titleBold,
    fontSize: 20,
    color: colors.oceanBlue,
    textAlign: 'center',
  },
  sheetList: {
    gap: spacing.sm,
  },
  option: {
    minHeight: ergonomics.minTouchSize,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
  },
  optionActive: {
    backgroundColor: colors.lightCyan,
    borderColor: colors.midnightBlue,
  },
  optionIdle: {
    backgroundColor: colors.iceWhite,
    borderColor: colors.cardBorder,
  },
  optionTitle: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 15,
    color: colors.midnightBlue,
  },
  optionCount: {
    fontFamily: fonts.label,
    fontSize: fontSizes.label,
    color: colors.mutedText,
  },
  closeBtn: {
    minHeight: ergonomics.minTouchSize,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.midnightBlue,
    backgroundColor: colors.iceWhite,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontFamily: fonts.button,
    fontSize: fontSizes.button,
    color: colors.midnightBlue,
  },
  pressed: {
    opacity: 0.82,
  },
});
