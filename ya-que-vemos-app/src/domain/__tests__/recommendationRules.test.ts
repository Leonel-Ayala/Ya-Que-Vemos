import {
  isSafePosterUrl,
  validateRecommendationInput,
} from '../recommendationRules';

describe('recommendationRules (PBI-04)', () => {
  it('accepts valid trimmed input and normalizes empty note to null', () => {
    const result = validateRecommendationInput({
      seriesTitle: '  Severance  ',
      recommendedBy: '  Martín ',
      note: '   ',
    });

    expect(result).toEqual({
      ok: true,
      value: {
        seriesTitle: 'Severance',
        recommendedBy: 'Martín',
        note: null,
      },
    });
  });

  it('preserves optional note when provided', () => {
    const result = validateRecommendationInput({
      seriesTitle: 'Dark',
      recommendedBy: 'Fran',
      note: 'Excelente para el bus',
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.note).toBe('Excelente para el bus');
    }
  });

  it('rejects empty or single-character title or recommendedBy', () => {
    expect(
      validateRecommendationInput({ seriesTitle: ' ', recommendedBy: 'Fran' }).ok
    ).toBe(false);
    expect(
      validateRecommendationInput({ seriesTitle: 'Dark', recommendedBy: 'F' }).ok
    ).toBe(false);
  });

  it('validates HTTPS-only poster URLs', () => {
    expect(
      isSafePosterUrl(
        'https://static.tvmaze.com/uploads/images/medium_portrait/504/1262352.jpg'
      )
    ).toBe(true);
    expect(isSafePosterUrl('http://example.com/poster.jpg')).toBe(false);
    expect(isSafePosterUrl('javascript:alert(1)')).toBe(false);
    expect(isSafePosterUrl(null)).toBe(false);
    expect(isSafePosterUrl('')).toBe(false);
  });
});
