import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AppHeader } from '../src/components/AppHeader';
import { BrandMark } from '../src/components/BrandMark';
import { FeedbackBanner, type BannerVariant } from '../src/components/FeedbackBanner';
import { useAuth } from '../src/context/AuthContext';
import {
  MAX_DISPLAY_NAME_LENGTH,
  validateAuthCredentials,
  type AuthMode,
} from '../src/domain/authRules';
import { colors, ergonomics, fonts, fontSizes, radii, spacing } from '../src/theme/tokens';

interface NoticeState {
  variant: BannerVariant;
  message: string;
  detail?: string;
}

function formatSyncTime(timestamp: number | null): string {
  if (!timestamp) return 'Aún sin sincronizar';
  const date = new Date(timestamp);
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `Sincronizado a las ${hh}:${mm}`;
}

export default function AuthScreen() {
  const {
    user,
    displayName,
    loading,
    syncing,
    importingGuest,
    pendingGuestImport,
    lastSyncedAt,
    syncError,
    isConfigured,
    signIn,
    signUp,
    signOut,
    syncNow,
    importGuestDataToAccount,
    dismissGuestImport,
    updateDisplayName,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<NoticeState | null>(null);

  useEffect(() => {
    setNameInput(displayName ?? '');
  }, [displayName]);

  const handleSubmitAuth = async () => {
    const validated = validateAuthCredentials({
      email,
      password,
      displayName: mode === 'signup' ? nameInput : undefined,
      mode,
    });
    if (!validated.ok) {
      setNotice({ variant: 'coral', message: validated.error });
      return;
    }

    setNotice(null);
    setSubmitting(true);
    try {
      const result =
        mode === 'signin'
          ? await signIn(validated.value.email, validated.value.password)
          : await signUp(
              validated.value.email,
              validated.value.password,
              validated.value.displayName
            );

      if (!result.ok) {
        setNotice({
          variant: 'coral',
          message: result.error ?? 'No pudimos completar la solicitud.',
        });
        return;
      }

      if (result.needsEmailConfirmation) {
        setNotice({
          variant: 'sand',
          message: 'Revisa tu correo para confirmar tu cuenta',
          detail:
            'Si estás haciendo pruebas en Supabase, puedes desactivar "Confirm email" en Authentication → Providers → Email.',
        });
        return;
      }

      setPassword('');
      setNotice({
        variant: 'mint',
        message:
          mode === 'signin'
            ? 'Sesión iniciada y datos sincronizados'
            : 'Cuenta creada y vinculada a la nube',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveName = async () => {
    setSubmitting(true);
    try {
      const ok = await updateDisplayName(nameInput);
      setNotice(
        ok
          ? { variant: 'mint', message: 'Nombre actualizado en tu perfil' }
          : {
              variant: 'coral',
              message: 'No pudimos actualizar tu nombre. Revisa tu conexión.',
            }
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSyncNow = async () => {
    const ok = await syncNow();
    setNotice(
      ok
        ? { variant: 'mint', message: 'Tus datos están actualizados' }
        : {
            variant: 'sand',
            message: 'No se pudo sincronizar en este momento',
            detail: 'Tus cambios locales siguen guardados en este equipo.',
          }
    );
  };

  const handleImportGuest = async () => {
    const result = await importGuestDataToAccount();
    setNotice({
      variant: 'mint',
      message: 'Guardados locales importados a tu cuenta',
      detail: `${result.importedWatchlist} en Para Ver • ${result.importedRecommendations} en Recomendadas`,
    });
  };

  const handleConfirmSignOut = () => {
    Alert.alert(
      'Cerrar sesión',
      'Por privacidad, al cerrar sesión se limpiarán de este celular los datos sincronizados de tu cuenta (seguirán seguros en la nube).',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Cerrar sesión',
          style: 'destructive',
          onPress: async () => {
            await signOut();
            setNotice({
              variant: 'lilac',
              message: 'Sesión cerrada',
              detail: 'Volviste al modo invitado local sin conexión.',
            });
          },
        },
      ]
    );
  };

  return (
    <View style={styles.screen}>
      <AppHeader title={user ? 'Mi Cuenta' : 'Tu Cuenta'} showBack />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.brandRow}>
            <BrandMark size={52} variant="icon" testID="auth-brand-mark" />
            <Text style={styles.brandTitle}>Ya, ¿Qué Vemos?</Text>
            <Text style={styles.brandSubtitle}>
              Sincroniza tus listas entre dispositivos
            </Text>
          </View>

          {!isConfigured ? (
            <FeedbackBanner
              variant="sand"
              message="Supabase no está configurado en este build"
              detail="La app funciona en modo invitado local (offline). Define EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY en tu archivo .env para activar cuentas."
            />
          ) : null}

          {notice ? (
            <FeedbackBanner
              variant={notice.variant}
              message={notice.message}
              detail={notice.detail}
            />
          ) : null}

          {syncError ? <FeedbackBanner variant="sand" message={syncError} /> : null}

          {loading ? (
            <View style={styles.center}>
              <ActivityIndicator size="small" color={colors.oceanBlue} />
              <Text style={styles.helperText}>Verificando sesión...</Text>
            </View>
          ) : user ? (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Sesión activa</Text>
              <Text style={styles.emailText}>{user.email ?? 'Cuenta autenticada'}</Text>

              {pendingGuestImport ? (
                <View style={styles.importCard}>
                  <Text style={styles.importTitle}>
                    ¿Importar tus guardados del modo invitado?
                  </Text>
                  <Text style={styles.importMeta}>
                    {`${pendingGuestImport.watchlist.length} en Para Ver • ${pendingGuestImport.recommendations.length} en Recomendadas`}
                  </Text>
                  <Pressable
                    onPress={handleImportGuest}
                    disabled={importingGuest}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.primaryBtn,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.primaryBtnText}>
                      {importingGuest ? 'Importando...' : 'Importar a mi cuenta'}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={dismissGuestImport}
                    disabled={importingGuest}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.secondaryBtn,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.secondaryBtnText}>Descartar</Text>
                  </Pressable>
                </View>
              ) : null}

              <View style={styles.statusBox}>
                <Text style={styles.statusLabel}>
                  {syncing ? 'Sincronizando...' : formatSyncTime(lastSyncedAt)}
                </Text>
                <Text style={styles.statusHint}>
                  Tus listas Para Ver, Recomendadas y tiempo habitual están aislados por
                  tu usuario con Row Level Security (RLS).
                </Text>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Nombre para mostrar</Text>
                <TextInput
                  value={nameInput}
                  onChangeText={setNameInput}
                  placeholder="Ej. Leonel"
                  placeholderTextColor={colors.mutedText}
                  maxLength={MAX_DISPLAY_NAME_LENGTH}
                  style={styles.input}
                  accessibilityLabel="Nombre para mostrar"
                />
              </View>

              <Pressable
                onPress={handleSaveName}
                disabled={submitting || syncing}
                accessibilityRole="button"
                style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
              >
                <Text style={styles.primaryBtnText}>
                  {submitting ? 'Guardando...' : 'Guardar nombre'}
                </Text>
              </Pressable>

              <Pressable
                onPress={handleSyncNow}
                disabled={syncing}
                accessibilityRole="button"
                style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
              >
                <Text style={styles.secondaryBtnText}>
                  {syncing ? 'Sincronizando...' : 'Sincronizar ahora'}
                </Text>
              </Pressable>

              <Pressable
                onPress={handleConfirmSignOut}
                accessibilityRole="button"
                style={({ pressed }) => [styles.dangerBtn, pressed && styles.pressed]}
              >
                <Text style={styles.dangerBtnText}>Cerrar sesión</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.card}>
              <View style={styles.segmentRow}>
                <Pressable
                  onPress={() => {
                    setMode('signin');
                    setNotice(null);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: mode === 'signin' }}
                  style={({ pressed }) => [
                    styles.segmentBtn,
                    mode === 'signin' ? styles.segmentActive : styles.segmentIdle,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.segmentText}>Iniciar sesión</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setMode('signup');
                    setNotice(null);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: mode === 'signup' }}
                  style={({ pressed }) => [
                    styles.segmentBtn,
                    mode === 'signup' ? styles.segmentActive : styles.segmentIdle,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.segmentText}>Crear cuenta</Text>
                </Pressable>
              </View>

              <Text style={styles.subtitle}>
                {mode === 'signin'
                  ? 'Accede a tu lista Para Ver, Recomendadas y tiempo habitual desde cualquier dispositivo.'
                  : 'Crea tu cuenta gratuita para sincronizar tus datos de forma privada y segura.'}
              </Text>

              {mode === 'signup' ? (
                <View style={styles.field}>
                  <Text style={styles.label}>Nombre (opcional)</Text>
                  <TextInput
                    value={nameInput}
                    onChangeText={setNameInput}
                    placeholder="Ej. Leonel"
                    placeholderTextColor={colors.mutedText}
                    maxLength={MAX_DISPLAY_NAME_LENGTH}
                    style={styles.input}
                    accessibilityLabel="Nombre para mostrar"
                  />
                </View>
              ) : null}

              <View style={styles.field}>
                <Text style={styles.label}>Correo electrónico</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="tu@correo.cl"
                  placeholderTextColor={colors.mutedText}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoCorrect={false}
                  style={styles.input}
                  accessibilityLabel="Correo electrónico"
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Contraseña</Text>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Mínimo 6 caracteres"
                  placeholderTextColor={colors.mutedText}
                  secureTextEntry
                  autoCapitalize="none"
                  style={styles.input}
                  accessibilityLabel="Contraseña"
                />
              </View>

              <Pressable
                onPress={handleSubmitAuth}
                disabled={submitting || !isConfigured}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.primaryBtn,
                  (!isConfigured || submitting) && styles.disabledBtn,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.primaryBtnText}>
                  {submitting
                    ? 'Procesando...'
                    : mode === 'signin'
                      ? 'Entrar a mi cuenta'
                      : 'Registrarme'}
                </Text>
              </Pressable>

              <Text style={styles.privacyNote}>
                Sin cuenta puedes seguir usando la app en modo invitado local (offline). Al
                iniciar sesión, cada cuenta accede exclusivamente a sus propios datos
                protegidos por RLS en Supabase.
              </Text>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  screen: {
    flex: 1,
    backgroundColor: colors.iceWhite,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  brandRow: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: spacing.xs,
  },
  brandTitle: {
    fontFamily: fonts.titleBold,
    fontSize: 18,
    color: colors.oceanBlue,
    textAlign: 'center',
  },
  brandSubtitle: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.mutedText,
    textAlign: 'center',
  },
  center: {
    paddingVertical: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  helperText: {
    fontFamily: fonts.body,
    fontSize: fontSizes.body - 1,
    color: colors.mutedText,
  },
  card: {
    backgroundColor: colors.iceWhite,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.midnightBlue,
    padding: spacing.lg,
    gap: spacing.md,
  },
  cardTitle: {
    fontFamily: fonts.titleBold,
    fontSize: 22,
    color: colors.oceanBlue,
    textAlign: 'center',
  },
  emailText: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 15,
    color: colors.midnightBlue,
    textAlign: 'center',
  },
  statusBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: spacing.md,
    gap: 4,
  },
  importCard: {
    backgroundColor: '#EAFBF1',
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.mintGreen,
    padding: spacing.md,
    gap: spacing.sm,
  },
  importTitle: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 14,
    color: colors.midnightBlue,
    textAlign: 'center',
  },
  importMeta: {
    fontFamily: fonts.label,
    fontSize: 12,
    color: colors.midnightBlue,
    textAlign: 'center',
  },
  statusLabel: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 13,
    color: colors.oceanBlue,
    textAlign: 'center',
  },
  statusHint: {
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
    color: colors.mutedText,
    textAlign: 'center',
  },
  segmentRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  segmentBtn: {
    flex: 1,
    minHeight: ergonomics.minTouchSize,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentActive: {
    backgroundColor: colors.lightCyan,
    borderColor: colors.oceanBlue,
    borderWidth: 1.5,
  },
  segmentIdle: {
    backgroundColor: colors.iceWhite,
    borderColor: colors.midnightBlue,
  },
  segmentText: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 14,
    color: colors.midnightBlue,
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
    color: colors.mutedText,
    textAlign: 'center',
  },
  field: {
    gap: 6,
  },
  label: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 13,
    color: colors.midnightBlue,
  },
  input: {
    minHeight: ergonomics.minTouchSize,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.midnightBlue,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontFamily: fonts.body,
    fontSize: fontSizes.body,
    color: colors.midnightBlue,
  },
  primaryBtn: {
    minHeight: ergonomics.minTouchSize + 2,
    backgroundColor: colors.lightCyan,
    borderWidth: 1.5,
    borderColor: colors.midnightBlue,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 15,
    color: colors.midnightBlue,
  },
  secondaryBtn: {
    minHeight: ergonomics.minTouchSize,
    backgroundColor: colors.iceWhite,
    borderWidth: 1,
    borderColor: colors.midnightBlue,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 14,
    color: colors.midnightBlue,
  },
  dangerBtn: {
    minHeight: ergonomics.minTouchSize,
    backgroundColor: '#FFF0F3',
    borderWidth: 1,
    borderColor: colors.coralRed,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerBtnText: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 14,
    color: colors.midnightBlue,
  },
  disabledBtn: {
    opacity: 0.5,
  },
  privacyNote: {
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
    color: colors.mutedText,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.82,
  },
});
