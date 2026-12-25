import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { normalizeSearchText } from '../domain/normalizeText';
import { validateRecommendationInput } from '../domain/recommendationRules';
import type { Series } from '../domain/types';
import { colors, ergonomics, fonts, fontSizes, radii, spacing } from '../theme/tokens';
import { FeedbackBanner } from './FeedbackBanner';

interface AddRecommendationModalProps {
  visible: boolean;
  catalogSeries: Series[];
  onClose: () => void;
  onSubmit: (data: {
    seriesTitle: string;
    recommendedBy: string;
    note: string | null;
  }) => Promise<void>;
}

/**
 * PBI-04 modal to persist a new social recommendation in local SQLite.
 * Uses Cyan Claro (#94EBFF) for its confirm button so Azul Océano (#026897)
 * stays exclusive to the navigation header and "Reproducir Ahora" CTA.
 */
export function AddRecommendationModal({
  visible,
  catalogSeries,
  onClose,
  onSubmit,
}: AddRecommendationModalProps) {
  const [seriesTitle, setSeriesTitle] = useState('');
  const [recommendedBy, setRecommendedBy] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const suggestions = useMemo(() => {
    const q = normalizeSearchText(seriesTitle);
    if (q.length === 0) {
      return catalogSeries.slice(0, 4);
    }
    return catalogSeries
      .filter((s) => s.normalizedTitle.includes(q))
      .slice(0, 4);
  }, [catalogSeries, seriesTitle]);

  const resetAndClose = () => {
    setSeriesTitle('');
    setRecommendedBy('');
    setNote('');
    setError(null);
    onClose();
  };

  const handleSave = async () => {
    const result = validateRecommendationInput({
      seriesTitle,
      recommendedBy,
      note,
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await onSubmit(result.value);
      resetAndClose();
    } catch {
      setError('No pudimos guardar la recomendación en este dispositivo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={resetAndClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <View style={styles.card}>
          <Text style={styles.title}>Añade Tu Recomendación</Text>
          <Text style={styles.subtitle}>
            Guarda series que te sugirieron amigos o viste en redes
          </Text>

          <ScrollView
            contentContainerStyle={styles.form}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.field}>
              <Text style={styles.label}>Nombre de la serie *</Text>
              <TextInput
                value={seriesTitle}
                onChangeText={setSeriesTitle}
                placeholder="Ej. Dark, Severance..."
                placeholderTextColor={colors.mutedText}
                style={styles.input}
                maxLength={100}
                accessibilityLabel="Nombre de la serie"
              />
              {suggestions.length > 0 ? (
                <View style={styles.chipsRow}>
                  {suggestions.map((item) => (
                    <Pressable
                      key={item.id}
                      onPress={() => setSeriesTitle(item.title)}
                      accessibilityRole="button"
                      accessibilityLabel={`Usar sugerencia ${item.title}`}
                      hitSlop={4}
                      style={({ pressed }) => [
                        styles.suggestionChip,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={styles.suggestionText} numberOfLines={1}>
                        {item.title}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>¿Quién te la recomendó? *</Text>
              <TextInput
                value={recommendedBy}
                onChangeText={setRecommendedBy}
                placeholder="Ej. Fran, Instagram, Sebastián"
                placeholderTextColor={colors.mutedText}
                style={styles.input}
                maxLength={40}
                accessibilityLabel="Quién recomendó la serie"
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Nota (opcional)</Text>
              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder="Ej. Buena para viajes cortos"
                placeholderTextColor={colors.mutedText}
                style={[styles.input, styles.noteInput]}
                multiline
                maxLength={160}
                accessibilityLabel="Nota opcional"
              />
            </View>

            {error ? <FeedbackBanner variant="coral" message={error} /> : null}
          </ScrollView>

          <View style={styles.actions}>
            <Pressable
              onPress={handleSave}
              disabled={saving}
              accessibilityRole="button"
              style={({ pressed }) => [styles.saveBtn, pressed && styles.pressed]}
            >
              <Text style={styles.saveBtnText}>
                {saving ? 'Guardando...' : 'Guardar Recomendación'}
              </Text>
            </Pressable>

            <Pressable
              onPress={resetAndClose}
              disabled={saving}
              accessibilityRole="button"
              style={({ pressed }) => [styles.cancelBtn, pressed && styles.pressed]}
            >
              <Text style={styles.cancelBtnText}>Cancelar</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(3, 51, 73, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '86%',
    backgroundColor: colors.iceWhite,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.midnightBlue,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  title: {
    fontFamily: fonts.titleBold,
    fontSize: 21,
    color: colors.oceanBlue,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.mutedText,
    textAlign: 'center',
  },
  form: {
    gap: spacing.md,
    paddingVertical: spacing.xs,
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
  noteInput: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  suggestionChip: {
    minHeight: 40,
    justifyContent: 'center',
    backgroundColor: colors.lightCyan,
    borderWidth: 1,
    borderColor: colors.oceanBlue,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 5,
    maxWidth: '100%',
  },
  suggestionText: {
    fontFamily: fonts.label,
    fontSize: 12,
    color: colors.midnightBlue,
  },
  actions: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  saveBtn: {
    minHeight: ergonomics.minTouchSize,
    backgroundColor: colors.lightCyan,
    borderWidth: 1.5,
    borderColor: colors.midnightBlue,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontFamily: fonts.titleSemiBold,
    fontSize: 15,
    color: colors.midnightBlue,
  },
  cancelBtn: {
    minHeight: ergonomics.minTouchSize,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.mutedText,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontFamily: fonts.label,
    fontSize: 14,
    color: colors.midnightBlue,
  },
  pressed: {
    opacity: 0.8,
  },
});
