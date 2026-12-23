import { normalizeSearchText } from '../normalizeText';

describe('normalizeSearchText', () => {
  it('lowercases, trims, collapses whitespace and strips Spanish diacritics', () => {
    expect(normalizeSearchText('  Frieren: Más   allá  ')).toBe('frieren: mas alla');
    expect(normalizeSearchText('¿Qué Vemos?')).toBe('¿que vemos?');
    expect(normalizeSearchText('DARK')).toBe('dark');
  });
});
