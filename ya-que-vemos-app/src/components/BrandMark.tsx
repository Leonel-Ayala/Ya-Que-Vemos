import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { colors } from '../theme/tokens';

interface BrandMarkProps {
  size?: number;
  variant?: 'raw' | 'icon';
  testID?: string;
}

const RAW_MARK_SOURCE = require('../../assets/splash-icon.png');
const FULL_ICON_SOURCE = require('../../assets/icon.png');

export function BrandMark({ size = 36, variant = 'raw', testID }: BrandMarkProps) {
  if (variant === 'icon') {
    const borderRadius = Math.round(size * 0.24);
    return (
      <View
        testID={testID}
        accessible={false}
        style={[
          styles.iconFrame,
          {
            width: size,
            height: size,
            borderRadius,
          },
        ]}
      >
        <Image
          source={FULL_ICON_SOURCE}
          resizeMode="cover"
          accessible={false}
          accessibilityIgnoresInvertColors
          style={{ width: size, height: size }}
        />
      </View>
    );
  }

  return (
    <Image
      testID={testID}
      source={RAW_MARK_SOURCE}
      resizeMode="contain"
      accessible={false}
      accessibilityIgnoresInvertColors
      style={{ width: size, height: size }}
    />
  );
}

const styles = StyleSheet.create({
  iconFrame: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.midnightBlue,
    backgroundColor: colors.oceanBlue,
  },
});
