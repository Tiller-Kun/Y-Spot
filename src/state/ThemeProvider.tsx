import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';

import { usePersistentState } from '@/hooks/usePersistentState';
import {
  makeFont,
  noiseColors,
  palettes,
  ribbonColors,
  type Font,
  type NoiseColors,
  type Palette,
  type RibbonTokens,
  type ThemeName,
} from '@/constants/theme';

export interface Theme {
  name: ThemeName;
  colors: Palette;
  font: Font;
  noise: Record<'silent' | 'quiet' | 'talking', NoiseColors>;
  ribbon: RibbonTokens;
}

const themes: Record<ThemeName, Theme> = {
  dark: { name: 'dark', colors: palettes.dark, font: makeFont(palettes.dark), noise: noiseColors.dark, ribbon: ribbonColors.dark },
  light: { name: 'light', colors: palettes.light, font: makeFont(palettes.light), noise: noiseColors.light, ribbon: ribbonColors.light },
};

interface ThemeContextValue {
  theme: Theme;
  setThemeName: (name: ThemeName) => void;
}

const ThemeContext = createContext<ThemeContextValue>({ theme: themes.dark, setThemeName: () => {} });

/** Holds the Appearance choice from Profile, saved on the device. Dark is the default look. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [name, setName] = usePersistentState<ThemeName>('yspot.theme', 'dark');
  const value = useMemo<ThemeContextValue>(
    () => ({ theme: themes[name] ?? themes.dark, setThemeName: setName }),
    [name, setName],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** The active palette, fonts and noise colors. */
export function useTheme(): Theme {
  return useContext(ThemeContext).theme;
}

export function useSetTheme() {
  return useContext(ThemeContext).setThemeName;
}

type Styles = Parameters<typeof StyleSheet.create>[0];

/**
 * Themed replacement for a module-level StyleSheet.create: call the returned hook
 * inside a component. Each theme's sheet is built once and reused.
 */
export function makeStyles<S extends Styles>(factory: (theme: Theme) => S & Styles) {
  const cache: Partial<Record<ThemeName, Readonly<S>>> = {};
  return function useStyles(): Readonly<S> {
    const theme = useTheme();
    return (cache[theme.name] ??= StyleSheet.create<S>(factory(theme)));
  };
}
