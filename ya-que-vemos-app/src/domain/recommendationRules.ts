export interface RecommendationDraft {
  seriesTitle: string;
  recommendedBy: string;
  note?: string;
}

export interface ValidatedRecommendation {
  seriesTitle: string;
  recommendedBy: string;
  note: string | null;
}

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

export function validateRecommendationInput(
  draft: RecommendationDraft
): ValidationResult<ValidatedRecommendation> {
  const seriesTitle = draft.seriesTitle.trim().slice(0, 100);
  const recommendedBy = draft.recommendedBy.trim().slice(0, 40);
  const rawNote = (draft.note ?? '').trim().slice(0, 160);

  if (seriesTitle.length < 2) {
    return {
      ok: false,
      error: 'Escribe el nombre de la serie (mínimo 2 caracteres).',
    };
  }

  if (recommendedBy.length < 2) {
    return {
      ok: false,
      error: 'Indica quién te la recomendó o dónde la viste.',
    };
  }

  return {
    ok: true,
    value: {
      seriesTitle,
      recommendedBy,
      note: rawNote.length > 0 ? rawNote : null,
    },
  };
}

/**
 * Ensures poster URIs use HTTPS before passing them to React Native <Image>.
 */
export function isSafePosterUrl(url: string | null | undefined): url is string {
  if (!url || typeof url !== 'string') {
    return false;
  }
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
