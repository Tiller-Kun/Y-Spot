// Two palettes with the same keys: deep navy dark (the original look) and a light one.
// Screens read the active palette through useTheme() / makeStyles() in
// src/state/ThemeProvider.tsx, so switching in Profile repaints everything.
//
// Colour-blind safety: meaning never rests on colour alone. Badges always carry a
// label (and usually an icon), selected chips are filled while unselected ones are
// outlined, and switches show on/off by where the knob sits.

export type ThemeName = 'dark' | 'light';

const dark = {
  primary: '#8FB4FF', // soft periwinkle: accents, selected chips, primary buttons
  primaryLight: '#1F2B47', // tinted panel behind primary-colored text
  accent: '#F4C766',
  onAccent: '#14110A', // dark ink for text on the gold accent, in both themes
  background: '#0D111C',
  surface: '#1A2134', // cards, chips, inputs: a lighter shade over the background
  text: '#E9EDF7',
  textMuted: '#98A2BA',
  border: '#2B3550',
  switchOff: '#4A5573', // off track: much dimmer than primary, so on/off differ in brightness
  success: '#6BD6A0',
  successBg: '#16352A',
  warning: '#F2C46B',
  warningBg: '#3A2E15',
  danger: '#FF8F7A',
  dangerBg: '#3E1F1B',
  shadow: '#000000',
  // Campus map
  mapBackground: '#141B2D',
  mapRoad: '#27324D',
  mapGreen: '#173126',
  mapBuilding: '#1C2335',
  mapCampus: '#2A3553',
  mapCampusEdge: '#3B4A72',
  mapFoot: '#1F283E',
  mapMajor: '#36446A',
};

export type Palette = { [K in keyof typeof dark]: string };

const light: Palette = {
  primary: '#2F5BD3',
  primaryLight: '#E3EAFD',
  accent: '#D99A1E',
  onAccent: '#14110A',
  background: '#F3F5FA',
  surface: '#FFFFFF',
  text: '#141A2B',
  textMuted: '#5A6378',
  border: '#D6DCE8',
  switchOff: '#BCC4D4',
  success: '#1D7A4B',
  successBg: '#DDF3E6',
  warning: '#8A5A00',
  warningBg: '#FCEFD2',
  danger: '#B3261E',
  dangerBg: '#FBE3DF',
  shadow: '#1B2236',
  mapBackground: '#E8ECF3',
  mapRoad: '#FFFFFF',
  mapGreen: '#CFE6D3',
  mapBuilding: '#DADFE8',
  mapCampus: '#C3D0EE',
  mapCampusEdge: '#8FA3D6',
  mapFoot: '#F7F8FB',
  mapMajor: '#FFFFFF',
};

export const palettes: Record<ThemeName, Palette> = { dark, light };

export interface NoiseColors {
  bg: string;
  fg: string;
  border?: string;
}

// Noise badges: one violet family at rising strength (quietest = outline only).
// Kept off red/green because green already means "open" and "seats" here.
export const noiseColors: Record<ThemeName, Record<'silent' | 'quiet' | 'talking', NoiseColors>> = {
  dark: {
    silent: { bg: 'transparent', fg: '#C4B5FD', border: '#6D5BD0' },
    quiet: { bg: '#2E2756', fg: '#C4B5FD' },
    talking: { bg: '#8B7CF6', fg: '#14112A' },
  },
  light: {
    silent: { bg: 'transparent', fg: '#4F3AB8', border: '#8B7CF6' },
    quiet: { bg: '#EAE5FF', fg: '#4F3AB8' },
    talking: { bg: '#6D5BD0', fg: '#FFFFFF' },
  },
};

export interface RibbonTokens {
  /** The 4 gradient stops of the background ribbons (RibbonBackground), in order. */
  ribbon1: string;
  ribbon2: string;
  ribbon3: string;
  ribbon4: string;
  /** Whole-ribbon opacity (the only opacity applied besides each line's own fade). */
  ribbonOpacity: number;
}

// Decorative "framing ribbons" behind most screens: periwinkle tying into primary, then
// rose, peach and gold. None is a color a badge uses for meaning (no red/coral, saturated
// green or noise violet).
export const ribbonColors: Record<ThemeName, RibbonTokens> = {
  dark: { ribbon1: '#8FB4FF', ribbon2: '#E8A1C0', ribbon3: '#F6B48A', ribbon4: '#F4C766', ribbonOpacity: 0.55 },
  light: { ribbon1: '#8FA2F0', ribbon2: '#D98BB0', ribbon3: '#F2A272', ribbon4: '#E9B44C', ribbonOpacity: 0.5 },
};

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

export function makeFont(c: Palette) {
  return {
    title: { fontSize: 24, fontWeight: '700' as const, color: c.text },
    heading: { fontSize: 18, fontWeight: '700' as const, color: c.text },
    body: { fontSize: 15, color: c.text },
    caption: { fontSize: 13, color: c.textMuted },
  };
}

export type Font = ReturnType<typeof makeFont>;
