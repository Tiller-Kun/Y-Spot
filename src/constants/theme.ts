// Deep navy dark theme: dark backgrounds, lighter raised surfaces for cards and chips,
// and soft periwinkle/gold accents so nothing glares.

export const colors = {
  primary: '#8FB4FF', // soft periwinkle: accents, selected chips, primary buttons
  primaryLight: '#1F2B47', // tinted panel behind primary-colored text
  accent: '#F4C766',
  background: '#0D111C',
  surface: '#1A2134', // cards, chips, inputs: a lighter shade over the background
  text: '#E9EDF7',
  textMuted: '#98A2BA',
  border: '#2B3550',
  success: '#6BD6A0',
  successBg: '#16352A',
  warning: '#F2C46B',
  warningBg: '#3A2E15',
  danger: '#FF8F7A',
  dangerBg: '#3E1F1B',
  mapBackground: '#141B2D',
  mapRoad: '#27324D',
  shadow: '#000000',
} as const;

// Noise badges: one violet family at rising strength (quietest = outline only).
// Kept off red/green because green already means "open" and "seats" here.
// The app is dark-only (app.json userInterfaceStyle), so these are the dark values;
// light-mode values can sit next to them under a `light` key later.
export const noiseColors = {
  dark: {
    silent: { bg: 'transparent', fg: '#C4B5FD', border: '#6D5BD0' },
    quiet: { bg: '#2E2756', fg: '#C4B5FD' },
    talking: { bg: '#8B7CF6', fg: '#14112A' },
  },
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
} as const;

export const font = {
  title: { fontSize: 24, fontWeight: '700' as const, color: colors.text },
  heading: { fontSize: 18, fontWeight: '700' as const, color: colors.text },
  body: { fontSize: 15, color: colors.text },
  caption: { fontSize: 13, color: colors.textMuted },
};
