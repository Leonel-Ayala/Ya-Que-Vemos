import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { PlatformAvailabilityItem, PlatformId } from '../domain/types';
import {
  colors,
  ergonomics,
  fonts,
  platformBrandColors,
  platformPressStyles,
  radii,
  spacing,
} from '../theme/tokens';

interface PlatformSelectorProps {
  platforms: PlatformAvailabilityItem[];
  onSelect: (item: PlatformAvailabilityItem) => void;
  subscribedPlatformIds?: ReadonlySet<PlatformId>;
}

/**
 * INV-01 (ADR-05) + Progressive Disclosure UX:
 * Always renders ALL 8 legal streaming platforms grouped cleanly into:
 * - Suscripción (6)
 * - Gratis y legal con anuncios (2)
 * Unavailable platforms are NEVER hidden; they appear disabled with dashed border
 * and accessibilityState={{ disabled: true }}.
 */
export function PlatformSelector({
  platforms,
  onSelect,
  subscribedPlatformIds,
}: PlatformSelectorProps) {
  const subscriptionItems = platforms.filter((p) => p.platform.tier === 'subscription');
  const freeItems = platforms.filter((p) => p.platform.tier === 'free');

  const renderChip = (item: PlatformAvailabilityItem) => {
    const isDisabled = item.status === 'disabled';
    const brandColor = platformBrandColors[item.platform.id];
    const pressTheme = platformPressStyles[item.platform.id];

    if (isDisabled) {
      return (
        <View
          key={item.platform.id}
          accessible
          accessibilityRole="button"
          accessibilityState={{ disabled: true }}
          accessibilityLabel={`${item.platform.name}, no disponible`}
          testID={`platform-${item.platform.id}`}
          style={[styles.chip, styles.chipDisabled]}
        >
          <Text style={[styles.textDisabled, { color: brandColor }]} numberOfLines={1}>
            {item.platform.name}
          </Text>
          <Text style={styles.badgeDisabled}>No disp.</Text>
        </View>
      );
    }

    const isOwned = Boolean(subscribedPlatformIds?.has(item.platform.id));

    return (
      <Pressable
        key={item.platform.id}
        onPress={() => onSelect(item)}
        accessibilityRole="button"
        accessibilityState={{ disabled: false }}
        accessibilityLabel={
          isOwned
            ? `Elegir ${item.platform.name}, en tus plataformas`
            : `Elegir ${item.platform.name}`
        }
        testID={`platform-${item.platform.id}`}
        style={({ pressed }) => [
          styles.chip,
          isOwned ? styles.chipOwned : styles.chipAvailable,
          pressed && { backgroundColor: pressTheme.bg, borderColor: pressTheme.bg },
        ]}
      >
        {({ pressed }) => (
          <>
            <Text
              numberOfLines={1}
              style={[
                styles.textAvailable,
                { color: pressed ? pressTheme.text : brandColor },
              ]}
            >
              {item.platform.name}
            </Text>
            <View style={styles.rightCluster}>
              {isOwned ? (
                <Text
                  style={[
                    styles.ownedBadge,
                    pressed && { color: pressTheme.text },
                  ]}
                >
                  {'Tuya ✓'}
                </Text>
              ) : null}
              <Text
                style={[
                  styles.chevron,
                  { color: pressed ? pressTheme.text : brandColor },
                ]}
              >
                {'›'}
              </Text>
            </View>
          </>
        )}
      </Pressable>
    );
  };

  return (
    <View style={styles.wrapper}>
      <Text style={styles.sectionLabel}>Disponible En :</Text>

      <View style={styles.group}>
        <Text style={styles.groupTitle}>Suscripción</Text>
        <View style={styles.grid}>{subscriptionItems.map(renderChip)}</View>
      </View>

      {freeItems.length > 0 ? (
        <View style={styles.group}>
          <Text style={styles.groupTitle}>Gratis y legal (con anuncios)</Text>
          <View style={styles.grid}>{freeItems.map(renderChip)}</View>
        </View>
      ) : null}

      <Text style={styles.helperLabel}>Elige Plataforma</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginTop: spacing.xs,
    gap: spacing.md,
  },
  sectionLabel: {
    fontFamily: fonts.titleBold,
    fontSize: 20,
    color: colors.oceanBlue,
    textAlign: 'center',
  },
  group: {
    gap: spacing.xs + 2,
  },
  groupTitle: {
    fontFamily: fonts.label,
    fontSize: 12,
    color: colors.mutedText,
    letterSpacing: 0.3,
  },
  helperLabel: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 14,
    color: colors.oceanBlue,
    textAlign: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    minHeight: ergonomics.minTouchSize,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
    minWidth: '47%',
    flexGrow: 1,
    backgroundColor: colors.iceWhite,
  },
  chipAvailable: {
    borderWidth: 1.5,
    borderColor: colors.midnightBlue,
  },
  chipOwned: {
    backgroundColor: '#EAFBF1',
    borderWidth: 2,
    borderColor: colors.mintGreen,
  },
  rightCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ownedBadge: {
    fontFamily: fonts.label,
    fontSize: 10,
    color: colors.midnightBlue,
  },
  chipDisabled: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.midnightBlue,
    opacity: 0.45,
  },
  textAvailable: {
    flexShrink: 1,
    fontFamily: fonts.titleSemiBold,
    fontSize: 14,
  },
  chevron: {
    fontFamily: fonts.titleBold,
    fontSize: 19,
    lineHeight: 20,
  },
  textDisabled: {
    flexShrink: 1,
    fontFamily: fonts.titleSemiBold,
    fontSize: 13,
  },
  badgeDisabled: {
    fontFamily: fonts.label,
    fontSize: 10,
    color: colors.midnightBlue,
  },
});
