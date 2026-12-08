import { memo, useEffect, useId, useMemo, useState } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, useWindowDimensions, View, type ViewProps } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { useTheme } from '@/state/ThemeProvider';

/**
 * Purely decorative background: two "framing ribbons", each a bundle of thin lines that
 * blend from one guide curve to another so they move together like one twisting piece of
 * fabric. Ribbon A enters top-left and leaves through the top edge; ribbon B rises from the
 * bottom edge and leaves through the right. The middle of the screen stays empty.
 *
 * It carries no information: hidden from screen readers, never takes touches, never animates.
 * Put it as the FIRST child of a view that has the background color, with transparent
 * content above it, so it stays fixed while the content scrolls over it. The tab screens
 * share one instance in (tabs)/_layout.tsx; stack screens and modals carry their own.
 */

type Point = [number, number];
/** A cubic Bézier: start, control 1, control 2, end. */
type Cubic = [Point, Point, Point, Point];
interface RibbonDef {
  a: Cubic;
  b: Cubic;
}

// Each composition has its own guide curves. Every ribbon end sits well outside its
// viewBox, so however "slice" crops the screen, no line visibly ends.
const COMPOSITIONS = {
  // Wide / landscape: 1440×900, 24 lines per ribbon.
  landscape: {
    box: { w: 1440, h: 900 },
    lines: 24,
    // Top left, leaving through the top edge.
    a: {
      a: [[-80, 40], [300, -40], [640, 240], [860, -240]],
      b: [[-80, 240], [380, 200], [720, 110], [1010, -200]],
    } as RibbonDef,
    // Bottom right, leaving through the right edge.
    b: {
      a: [[560, 1060], [880, 700], [1240, 880], [1600, 520]],
      b: [[420, 1060], [900, 560], [1300, 720], [1600, 800]],
    } as RibbonDef,
  },
  // Phone / portrait: 390×844, 22 lines per ribbon.
  portrait: {
    box: { w: 390, h: 844 },
    lines: 22,
    a: {
      a: [[-60, 70], [70, 10], [170, 110], [250, -220]],
      b: [[-60, 300], [110, 250], [250, 120], [420, -200]],
    } as RibbonDef,
    b: {
      a: [[40, 1060], [170, 700], [330, 780], [470, 520]],
      b: [[-60, 1040], [190, 600], [330, 660], [470, 760]],
    } as RibbonDef,
  },
};

interface Line {
  d: string;
  opacity: number;
}

/** Line i takes each point A + (B − A)·f, f = i/(N−1); the middle lines are brightest. */
function ribbonLines({ a, b }: RibbonDef, count: number): Line[] {
  return Array.from({ length: count }, (_, i) => {
    const f = i / (count - 1);
    const p = a.map(([ax, ay], k) => {
      const [bx, by] = b[k];
      return `${(ax + (bx - ax) * f).toFixed(1)} ${(ay + (by - ay) * f).toFixed(1)}`;
    });
    return { d: `M${p[0]} C${p[1]} ${p[2]} ${p[3]}`, opacity: 0.35 + 0.65 * Math.sin(Math.PI * f) };
  });
}

interface Props {
  /** 'b' draws only ribbon B (bottom right), e.g. on spot detail to keep clear of the hero photo. */
  ribbons?: 'both' | 'b';
}

export const RibbonBackground = memo(function RibbonBackground({ ribbons = 'both' }: Props) {
  const { ribbon } = useTheme();
  const reduced = useReducedRibbons();
  // The window's shape picks the composition, so resizing a browser window switches it.
  const { width, height } = useWindowDimensions();
  const portrait = height >= width;
  // Several screens stay mounted at once, so gradient ids must be unique per instance.
  const id = 'rb' + useId().replace(/[^a-zA-Z0-9]/g, '');

  const paths = useMemo(() => {
    const c = portrait ? COMPOSITIONS.portrait : COMPOSITIONS.landscape;
    return { box: c.box, a: ribbonLines(c.a, c.lines), b: ribbonLines(c.b, c.lines) };
  }, [portrait]);

  const svg = useMemo(() => {
    const stops = [ribbon.ribbon1, ribbon.ribbon2, ribbon.ribbon3, ribbon.ribbon4];
    return (
      <Svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${paths.box.w} ${paths.box.h}`}
        preserveAspectRatio="xMidYMid slice"
        opacity={ribbon.ribbonOpacity * (reduced ? 0.5 : 1)}
      >
        <Defs>
          {/* Default bounding-box units: each line gets the gradient across its own extent. */}
          <LinearGradient id={`${id}a`} x1="0" y1="0" x2="1" y2="0.3">
            {stops.map((c, i) => (
              <Stop key={i} offset={i / 3} stopColor={c} />
            ))}
          </LinearGradient>
          {/* Ribbon B runs the stops in reverse, so the periwinkle ends sit in opposite corners. */}
          <LinearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="0.3">
            {[...stops].reverse().map((c, i) => (
              <Stop key={i} offset={i / 3} stopColor={c} />
            ))}
          </LinearGradient>
        </Defs>
        {ribbons === 'both' &&
          paths.a.map((l, i) => (
            <Path key={`a${i}`} d={l.d} fill="none" stroke={`url(#${id}a)`} strokeWidth={1} strokeOpacity={l.opacity} />
          ))}
        {paths.b.map((l, i) => (
          <Path key={`b${i}`} d={l.d} fill="none" stroke={`url(#${id}b)`} strokeWidth={1} strokeOpacity={l.opacity} />
        ))}
      </Svg>
    );
  }, [paths, ribbon, reduced, ribbons, id]);

  return (
    <View
      style={styles.fill}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
    >
      {svg}
    </View>
  );
});

/**
 * Wrap text that sits straight on the ribbons (not inside a card) in this: a soft patch
 * of background color with feathered edges, so the lines fade out behind the words
 * instead of crossing them.
 */
export function RibbonClear({ style, ...props }: ViewProps) {
  const { colors } = useTheme();
  const veil = `${colors.background}B3`; // ~70% opaque
  return (
    <View
      {...props}
      style={[{ backgroundColor: veil, boxShadow: `0 0 18px 10px ${veil}`, borderRadius: 12 }, style]}
    />
  );
}

/**
 * True when the user asked for less transparency or more contrast: iOS Reduce Transparency
 * or Increase Contrast, Android high-contrast text, or the matching browser preferences.
 * The ribbons then drop to half strength.
 */
function useReducedRibbons(): boolean {
  const [flags, setFlags] = useState({ a: false, b: false });

  useEffect(() => {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
      const queries = [
        window.matchMedia('(prefers-reduced-transparency: reduce)'),
        window.matchMedia('(prefers-contrast: more)'),
        window.matchMedia('(forced-colors: active)'),
      ];
      const update = () => setFlags({ a: queries.some((q) => q.matches), b: false });
      update();
      queries.forEach((q) => q.addEventListener('change', update));
      return () => queries.forEach((q) => q.removeEventListener('change', update));
    }

    let active = true;
    const set = (key: 'a' | 'b') => (value: boolean) => {
      if (active) setFlags((f) => (f[key] === value ? f : { ...f, [key]: value }));
    };
    const ignore = () => {};
    const subs: { remove: () => void }[] = [];
    if (Platform.OS === 'ios') {
      AccessibilityInfo.isReduceTransparencyEnabled().then(set('a'), ignore);
      AccessibilityInfo.isDarkerSystemColorsEnabled().then(set('b'), ignore);
      subs.push(AccessibilityInfo.addEventListener('reduceTransparencyChanged', set('a')));
      subs.push(AccessibilityInfo.addEventListener('darkerSystemColorsChanged', set('b')));
    } else if (Platform.OS === 'android') {
      AccessibilityInfo.isHighTextContrastEnabled().then(set('a'), ignore);
      subs.push(AccessibilityInfo.addEventListener('highTextContrastChanged', set('a')));
    }
    return () => {
      active = false;
      subs.forEach((s) => s.remove());
    };
  }, []);

  return flags.a || flags.b;
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, pointerEvents: 'none', overflow: 'hidden' },
});
