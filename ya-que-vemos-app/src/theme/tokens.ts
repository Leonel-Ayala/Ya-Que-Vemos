/**
 * Design tokens derived directly from Guía de Estilo Actualizada v2.0
 * and Flujo de Maquetas y mejora Unidad 3 (.penpot).
 *
 * Rules:
 * - Azul Océano (#026897) is reserved for navigation headers,
 *   the primary CTA ("Reproducir Ahora"), and Maqueta 1 recommendation cards.
 * - Background base across screens is Blanco Hielo (#EDF8FF).
 * - Never use pure black (#000000) for primary text.
 */
export const colors = {
  // Principales
  oceanBlue: '#026897',
  lightCyan: '#94EBFF',
  profileBg: '#B4E6FE',

  // Secundarios (semánticos)
  mintGreen: '#7DD3A5',
  sandYellow: '#FDE047',
  coralRed: '#FF8FA3',
  softLilac: '#BDB2FF',

  // Neutros
  iceWhite: '#EDF8FF',
  canvasBg: '#EDF8FF',
  midnightBlue: '#033349',

  // Soporte legible
  mutedText: '#3B6478',
  cardBorder: '#BBDDF0',
  disabledBg: '#EDF8FF',
  disabledBorder: '#033349',
  disabledText: '#4F6E7D',
  coralSoftBg: '#FF8FA3',
  lilacSoftBg: '#F1EEFF',
  sandSoftBg: '#FEF9C3',
} as const;

/**
 * Brand colors used inside platform buttons & flat labels (high contrast on #EDF8FF).
 */
export const platformBrandColors = {
  netflix: '#E50914',
  prime: '#0066DB',
  disney: '#113CCF',
  max: '#002BE7',
  crunchyroll: '#B84E00',
  paramount: '#0052CC',
  mercado_play: '#0F52BA',
  pluto_tv: '#0B5D4B',
} as const;

/**
 * Pressed/hover state colors matching Penpot "Boton Plataforma Hover".
 */
export const platformPressStyles = {
  netflix: { bg: '#141414', text: '#E50914' },
  prime: { bg: '#0779FF', text: '#EDF8FF' },
  disney: { bg: '#113CCF', text: '#EDF8FF' },
  max: { bg: '#002BE7', text: '#EDF8FF' },
  crunchyroll: { bg: '#D96200', text: '#EDF8FF' },
  paramount: { bg: '#0064FF', text: '#EDF8FF' },
  mercado_play: { bg: '#FFE600', text: '#033349' },
  pluto_tv: { bg: '#141414', text: '#FFF200' },
} as const;

export const fonts = {
  display: 'Montserrat_700Bold',
  titleBold: 'Montserrat_700Bold',
  titleSemiBold: 'Montserrat_600SemiBold',
  body: 'Roboto_400Regular',
  label: 'Roboto_500Medium',
  button: 'Roboto_700Bold',
} as const;

export const fontSizes = {
  display: 30,
  title: 22,
  subtitle: 18,
  body: 15,
  button: 14,
  label: 12,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radii = {
  sm: 10,
  md: 16,
  lg: 20,
  pill: 999,
} as const;

export const ergonomics = {
  minTouchSize: 48,
} as const;
