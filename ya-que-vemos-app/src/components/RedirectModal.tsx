import * as Clipboard from 'expo-clipboard';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, ergonomics, fonts, fontSizes, radii, spacing } from '../theme/tokens';

interface RedirectModalProps {
  visible: boolean;
  platformName: string;
  platformColor: string;
  seriesTitle: string;
  seasonTitle: string;
  episodeLabel: string;
  levelDescription: string;
  onClose: () => void;
  onReopen?: () => void;
}

/**
 * Faithful to Penpot "Modal Redirección" (r=20, #EDF8FF, border #033349).
 * Transparently shows which cascade level (L1/L2/L3) is being opened
 * and lets the user copy the title in 1 tap for apps without ?q= search links.
 */
export function RedirectModal({
  visible,
  platformName,
  platformColor,
  seriesTitle,
  seasonTitle,
  episodeLabel,
  levelDescription,
  onClose,
  onReopen,
}: RedirectModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!visible) {
      setCopied(false);
    }
  }, [visible]);

  const handleCopyTitle = async () => {
    await Clipboard.setStringAsync(seriesTitle);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={() => {}}>
          <Text style={styles.title}>
            {'Redirigiendo a '}
            <Text style={{ color: platformColor }}>{platformName}</Text>
          </Text>

          <Text style={styles.playIcon}>{'▶'}</Text>

          <View style={styles.infoBlock}>
            <Text style={styles.label}>Abriendo:</Text>
            <Text style={styles.series}>{seriesTitle}</Text>
            <Text style={styles.meta}>{seasonTitle}</Text>
            <Text style={styles.meta}>{episodeLabel}</Text>
          </View>

          <View style={styles.levelBadge}>
            <Text style={styles.levelText}>{levelDescription}</Text>
          </View>

          <View style={styles.actions}>
            {onReopen ? (
              <Pressable
                onPress={onReopen}
                accessibilityRole="button"
                style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
              >
                <Text style={styles.primaryBtnText}>Volver a abrir</Text>
              </Pressable>
            ) : null}

            <Pressable
              onPress={handleCopyTitle}
              accessibilityRole="button"
              accessibilityLabel={`Copiar título ${seriesTitle}`}
              style={({ pressed }) => [
                styles.copyBtn,
                copied && styles.copyBtnDone,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.copyBtnText}>
                {copied ? '¡Título copiado! ✓' : 'Copiar título'}
              </Text>
            </Pressable>

            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
            >
              <Text style={styles.secondaryBtnText}>Cerrar</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(3, 51, 73, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: colors.iceWhite,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.midnightBlue,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 8,
  },
  title: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 20,
    color: colors.oceanBlue,
    textAlign: 'center',
  },
  playIcon: {
    fontSize: 34,
    color: colors.oceanBlue,
    marginVertical: 2,
  },
  infoBlock: {
    alignItems: 'center',
    gap: 2,
  },
  label: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 16,
    color: colors.oceanBlue,
  },
  series: {
    fontFamily: fonts.titleBold,
    fontSize: 20,
    color: colors.midnightBlue,
    textAlign: 'center',
  },
  meta: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 15,
    color: colors.oceanBlue,
    textAlign: 'center',
  },
  levelBadge: {
    marginTop: spacing.xs,
    backgroundColor: colors.lilacSoftBg,
    borderWidth: 1,
    borderColor: colors.softLilac,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  levelText: {
    fontFamily: fonts.label,
    fontSize: fontSizes.label,
    color: colors.midnightBlue,
    textAlign: 'center',
  },
  actions: {
    width: '100%',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  primaryBtn: {
    minHeight: ergonomics.minTouchSize,
    backgroundColor: colors.oceanBlue,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontFamily: fonts.button,
    fontSize: fontSizes.button,
    color: colors.iceWhite,
  },
  copyBtn: {
    minHeight: ergonomics.minTouchSize - 2,
    backgroundColor: colors.iceWhite,
    borderWidth: 1,
    borderColor: colors.oceanBlue,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyBtnDone: {
    backgroundColor: colors.mintGreen,
    borderColor: colors.midnightBlue,
  },
  copyBtnText: {
    fontFamily: fonts.button,
    fontSize: fontSizes.button,
    color: colors.midnightBlue,
  },
  secondaryBtn: {
    minHeight: ergonomics.minTouchSize,
    backgroundColor: colors.lightCyan,
    borderWidth: 1,
    borderColor: colors.midnightBlue,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontFamily: fonts.button,
    fontSize: fontSizes.button,
    color: colors.midnightBlue,
  },
  pressed: {
    opacity: 0.82,
  },
});
