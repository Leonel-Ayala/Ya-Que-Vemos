import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, fontSizes, radii, spacing } from '../theme/tokens';

export type BannerVariant = 'mint' | 'coral' | 'lilac' | 'sand';

interface FeedbackBannerProps {
  message: string;
  variant?: BannerVariant;
  detail?: string;
}

const VARIANT_STYLES = {
  mint: { bg: colors.mintGreen, border: colors.midnightBlue, icon: '✓', dashed: false },
  coral: { bg: colors.coralRed, border: colors.midnightBlue, icon: '⚠️', dashed: false },
  lilac: { bg: colors.lilacSoftBg, border: colors.softLilac, icon: 'ℹ', dashed: false },
  sand: { bg: colors.sandSoftBg, border: colors.sandYellow, icon: '⚠️', dashed: false },
} as const;

export function FeedbackBanner({
  message,
  variant = 'lilac',
  detail,
}: FeedbackBannerProps) {
  const theme = VARIANT_STYLES[variant];

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.banner,
        {
          backgroundColor: theme.bg,
          borderColor: theme.border,
          borderStyle: theme.dashed ? 'dashed' : 'solid',
        },
      ]}
    >
      <Text style={styles.icon}>{theme.icon}</Text>
      <View style={styles.textWrap}>
        <Text style={styles.message}>{message}</Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderWidth: 1,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 4,
    elevation: 3,
  },
  icon: {
    fontSize: 18,
    color: colors.midnightBlue,
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
  message: {
    fontFamily: fonts.label,
    fontSize: fontSizes.button,
    color: colors.midnightBlue,
  },
  detail: {
    fontFamily: fonts.body,
    fontSize: fontSizes.label + 1,
    color: colors.midnightBlue,
    opacity: 0.9,
  },
});
