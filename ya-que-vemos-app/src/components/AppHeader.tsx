import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, ergonomics, fonts, fontSizes, spacing } from '../theme/tokens';
import { BrandMark } from './BrandMark';

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  isDisplay?: boolean;
  showBrandMark?: boolean;
  onBackPress?: () => void;
  onProfilePress?: () => void;
}

/**
 * Penpot-faithful Navbar Superior (#026897):
 * - Optional "< Volver" at top-left
 * - Centered Montserrat Bold title in #EDF8FF
 * - Circular profile button (#B4E6FE) at top-right
 */
export function AppHeader({
  title,
  subtitle,
  showBack = false,
  isDisplay = false,
  showBrandMark = false,
  onBackPress,
  onProfilePress,
}: AppHeaderProps) {
  const router = useRouter();

  const handleBack = () => {
    if (onBackPress) {
      onBackPress();
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.topRow}>
          {showBack ? (
            <Pressable
              onPress={handleBack}
              accessibilityRole="button"
              accessibilityLabel="Volver a la pantalla anterior"
              hitSlop={8}
              style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
            >
              <Text style={styles.backText}>{'< Volver'}</Text>
            </Pressable>
          ) : (
            <View style={styles.backSpacer} />
          )}

          {showBrandMark ? (
            <BrandMark size={38} variant="raw" testID="app-header-brand-mark" />
          ) : null}

          {onProfilePress ? (
            <Pressable
              onPress={onProfilePress}
              accessibilityRole="button"
              accessibilityLabel="Abrir Para Ver y preferencias de trayecto"
              hitSlop={8}
              style={({ pressed }) => [styles.profileBtn, pressed && styles.pressed]}
            >
              <View style={styles.avatarHead} />
              <View style={styles.avatarBody} />
            </Pressable>
          ) : (
            <View style={styles.profileSpacer} />
          )}
        </View>

        <Text
          style={[isDisplay ? styles.displayTitle : styles.title]}
          accessibilityRole="header"
        >
          {title}
        </Text>

        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: colors.oceanBlue,
  },
  container: {
    backgroundColor: colors.oceanBlue,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.lg,
    gap: spacing.xs,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: ergonomics.minTouchSize,
  },
  backButton: {
    minHeight: ergonomics.minTouchSize,
    justifyContent: 'center',
    paddingRight: spacing.md,
  },
  backSpacer: {
    width: 44,
  },
  backText: {
    fontFamily: fonts.titleBold,
    fontSize: 18,
    color: colors.iceWhite,
  },
  profileBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.profileBg,
    borderWidth: 1.5,
    borderColor: colors.iceWhite,
    alignItems: 'center',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  profileSpacer: {
    width: 44,
    height: 44,
  },
  avatarHead: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.oceanBlue,
    marginBottom: 2,
  },
  avatarBody: {
    width: 26,
    height: 14,
    borderTopLeftRadius: 13,
    borderTopRightRadius: 13,
    backgroundColor: colors.oceanBlue,
  },
  pressed: {
    opacity: 0.78,
  },
  displayTitle: {
    fontFamily: fonts.display,
    fontSize: fontSizes.display,
    lineHeight: 38,
    color: colors.iceWhite,
    textAlign: 'center',
  },
  title: {
    fontFamily: fonts.titleBold,
    fontSize: 24,
    lineHeight: 30,
    color: colors.iceWhite,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: fontSizes.body - 1,
    color: colors.iceWhite,
    opacity: 0.92,
    textAlign: 'center',
  },
});
