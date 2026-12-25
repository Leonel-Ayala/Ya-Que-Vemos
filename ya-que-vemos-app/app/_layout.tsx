import { Montserrat_600SemiBold } from '@expo-google-fonts/montserrat/600SemiBold';
import { Montserrat_700Bold } from '@expo-google-fonts/montserrat/700Bold';
import { Roboto_400Regular } from '@expo-google-fonts/roboto/400Regular';
import { Roboto_500Medium } from '@expo-google-fonts/roboto/500Medium';
import { Roboto_700Bold } from '@expo-google-fonts/roboto/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../src/context/AuthContext';
import { getDatabase } from '../src/data/database';
import { colors, fontSizes, spacing } from '../src/theme/tokens';

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Montserrat_600SemiBold,
    Montserrat_700Bold,
    Roboto_400Regular,
    Roboto_500Medium,
    Roboto_700Bold,
  });

  const [dbReady, setDbReady] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    getDatabase()
      .then(() => {
        if (mounted) setDbReady(true);
      })
      .catch((err) => {
        if (mounted) {
          setDbError(err instanceof Error ? err.message : 'Error al iniciar base local.');
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (dbError) {
    return (
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <View style={styles.center}>
          <Text style={styles.errorTitle}>No se pudo iniciar la app</Text>
          <Text style={styles.errorBody}>{dbError}</Text>
        </View>
      </SafeAreaProvider>
    );
  }

  if ((!fontsLoaded && !fontError) || !dbReady) {
    return (
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.oceanBlue} />
          <Text style={styles.loadingText}>Preparando Ya, ¿Qué Vemos?...</Text>
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.iceWhite },
            animation: 'slide_from_right',
          }}
        />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: colors.iceWhite,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  loadingText: {
    fontSize: fontSizes.body,
    color: colors.midnightBlue,
    fontWeight: '600',
  },
  errorTitle: {
    fontSize: fontSizes.title,
    color: colors.midnightBlue,
    fontWeight: '700',
    textAlign: 'center',
  },
  errorBody: {
    fontSize: fontSizes.body,
    color: colors.midnightBlue,
    textAlign: 'center',
  },
});
