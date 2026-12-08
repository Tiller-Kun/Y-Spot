import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import Svg, { Path } from 'react-native-svg';
import { PanResponder, Pressable, ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { Text } from '@/components/Text';

import { NoiseBadge } from '@/components/Badge';
import { LoadingState } from '@/components/ScreenStates';
import { radius, spacing } from '@/constants/theme';
import { BUILDING_SHAPES, MAIN_GATE, MAP_PATHS, NORTH_ANGLE, ROAD_X, WORLD_HEIGHT, WORLD_WIDTH } from '@/data/campusMap';
import { useCampus } from '@/state/AppProviders';
import { makeStyles, useTheme } from '@/state/ThemeProvider';

const MAX_SCALE = 4;
/** How far from Baekyang-ro (map units, 2 per metre) a pin can be and still be fitted into the first view. */
const FIT_REACH = 600;
/** Zoom used when "Show On Map" opens the map on one building. */
const FOCUS_SCALE = 1;

interface View2D {
  scale: number;
  x: number;
  y: number;
}

interface Size {
  width: number;
  height: number;
}

/** Keeps the map from being dragged out of sight: it can't leave a gap at an edge, and is centered if smaller than the view. */
function clampView(v: View2D, size: Size): View2D {
  const minScale = Math.min(size.width / WORLD_WIDTH, size.height / WORLD_HEIGHT);
  const scale = Math.min(MAX_SCALE, Math.max(minScale, v.scale));
  const fit = (view: number, world: number, pos: number) =>
    world * scale <= view ? (view - world * scale) / 2 : Math.min(0, Math.max(view - world * scale, pos));
  return { scale, x: fit(size.width, WORLD_WIDTH, v.x), y: fit(size.height, WORLD_HEIGHT, v.y) };
}

const distance = (a: { pageX: number; pageY: number }, b: { pageX: number; pageY: number }) =>
  Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);

// DIRECTION: where is it? A campus map drawn from OpenStreetMap data (see data/campusMap.ts)
// that you can drag and pinch, showing which building each spot is in.
export default function MapScreen() {
  const styles = useStyles();
  const { colors, font } = useTheme();
  const { spotId } = useLocalSearchParams<{ spotId?: string }>();
  const { spots, buildings, loading, getSpot } = useCampus();
  // "Show On Map" from a spot detail preselects that spot's building. A tap on
  // the map overrides it until the next "Show On Map" changes `spotId`.
  const [picked, setPicked] = useState<{ forSpotId?: string; buildingId: string | null } | null>(null);
  const selectedBuildingId =
    picked && picked.forSpotId === spotId ? picked.buildingId : spotId ? (getSpot(spotId)?.buildingId ?? null) : null;
  const setSelectedBuildingId = (buildingId: string | null) => setPicked({ forSpotId: spotId, buildingId });

  const spotsInSelected = useMemo(
    () => spots.filter((s) => s.buildingId === selectedBuildingId),
    [spots, selectedBuildingId],
  );
  const selectedBuilding = buildings.find((b) => b.id === selectedBuildingId);

  // ---- Pan and pinch ----
  const [size, setSize] = useState<Size | null>(null);
  const [view, setViewState] = useState<View2D>({ scale: FOCUS_SCALE, x: 0, y: 0 });
  const viewRef = useRef(view);
  const sizeRef = useRef<Size | null>(null);
  const setView = (v: View2D) => {
    const next = sizeRef.current ? clampView(v, sizeRef.current) : v;
    viewRef.current = next;
    setViewState(next);
  };

  /** Puts a map point (0–1) in the middle of the view. */
  const centerOn = (mapX: number, mapY: number, scale = viewRef.current.scale) => {
    const s = sizeRef.current;
    if (!s) return;
    setView({ scale, x: s.width / 2 - mapX * WORLD_WIDTH * scale, y: s.height / 2 - mapY * WORLD_HEIGHT * scale });
  };

  /** Zooms around the middle of the view. */
  const zoomBy = (factor: number) => {
    const s = sizeRef.current;
    if (!s) return;
    const v = viewRef.current;
    const scale = v.scale * factor;
    const k = Math.min(MAX_SCALE, Math.max(Math.min(s.width / WORLD_WIDTH, s.height / WORLD_HEIGHT), scale)) / v.scale;
    const cx = s.width / 2;
    const cy = s.height / 2;
    setView({ scale: v.scale * k, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k });
  };

  const gesture = useRef<{ touches: number; x: number; y: number; dist: number; view: View2D }>({
    touches: 0,
    x: 0,
    y: 0,
    dist: 0,
    view: { scale: FOCUS_SCALE, x: 0, y: 0 },
  });
  // The handlers only touch refs when a finger moves, never during render.
  // eslint-disable-next-line react-hooks/refs
  const [responder] = useState(() =>
    PanResponder.create({
      // Taps on a pin go to the pin; the map only takes over once a finger moves or a second one lands.
      onMoveShouldSetPanResponderCapture: (e, g) =>
        e.nativeEvent.touches.length > 1 || Math.abs(g.dx) > 6 || Math.abs(g.dy) > 6,
      // A touch on empty map belongs to the map straight away (pins, being deeper, are asked first).
      onStartShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (e) => {
        const touches = e.nativeEvent.touches;
        const gs = gesture.current;
        const cx = touches.length > 1 ? (touches[0].pageX + touches[1].pageX) / 2 : touches[0].pageX;
        const cy = touches.length > 1 ? (touches[0].pageY + touches[1].pageY) / 2 : touches[0].pageY;
        const dist = touches.length > 1 ? distance(touches[0], touches[1]) : 0;
        // A finger landed or lifted: start measuring again from here so the map doesn't jump.
        if (gs.touches !== touches.length) {
          gesture.current = { touches: touches.length, x: cx, y: cy, dist, view: viewRef.current };
          return;
        }
        const start = gs.view;
        const scale = touches.length > 1 && gs.dist > 0 ? start.scale * (dist / gs.dist) : start.scale;
        const k = Math.min(MAX_SCALE, Math.max(0.05, scale)) / start.scale;
        // Keep the map point that was under the fingers under the fingers.
        setView({ scale: start.scale * k, x: cx - (gs.x - start.x) * k, y: cy - (gs.y - start.y) * k });
      },
      onPanResponderRelease: () => {
        gesture.current.touches = 0;
      },
      onPanResponderTerminate: () => {
        gesture.current.touches = 0;
      },
    }),
  );

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    const old = sizeRef.current;
    sizeRef.current = { width, height };
    setSize({ width, height });
    // The map gets shorter when the spot list opens: keep the same middle point in view.
    const v = viewRef.current;
    setView(old ? { ...v, x: v.x + (width - old.width) / 2, y: v.y + (height - old.height) / 2 } : v);
  };

  /** Fits every pin, with some room around them, in the view. */
  const fitAll = () => {
    const s = sizeRef.current;
    // Baekyang-ro runs down the middle of the screen. Places far off to the side (the northeast
    // corner) aren't squeezed in; drag over to see them.
    const cx = ROAD_X * WORLD_WIDTH;
    const placed = buildings.filter(
      (b) => spots.some((sp) => sp.buildingId === b.id) && Math.abs(b.mapX * WORLD_WIDTH - cx) < FIT_REACH,
    );
    if (!s || placed.length === 0) return;
    // The main gate is included so the map always shows where you come in.
    const xs = [...placed.map((b) => b.mapX), MAIN_GATE[0]].map((x) => x * WORLD_WIDTH);
    const ys = [...placed.map((b) => b.mapY), MAIN_GATE[1]].map((y) => y * WORLD_HEIGHT);
    const [y0, y1] = [Math.min(...ys), Math.max(...ys)];
    const halfWidth = Math.max(...xs.map((x) => Math.abs(x - cx))) + 90;
    const scale = Math.min(s.width / (2 * halfWidth), s.height / (y1 - y0 + 140));
    const cy = (y0 + y1) / 2;
    setView({ scale, x: s.width / 2 - cx * scale, y: s.height / 2 - cy * scale });
  };

  // Show the whole campus, or the spot picked with "Show On Map".
  const focus = selectedBuildingId ? buildings.find((b) => b.id === selectedBuildingId) : undefined;
  const ready = size !== null && !loading;
  useEffect(() => {
    if (!ready) return;
    if (spotId && focus) centerOn(focus.mapX, focus.mapY, FOCUS_SCALE);
    else fitAll();
    // Only when the map first appears or "Show On Map" picks another spot.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, spotId]);

  // If the selected pin ends up out of view (the map shrinks when the list opens), bring it back.
  useEffect(() => {
    const s = sizeRef.current;
    if (!s || !focus) return;
    const v = viewRef.current;
    const x = focus.mapX * WORLD_WIDTH * v.scale + v.x;
    const y = focus.mapY * WORLD_HEIGHT * v.scale + v.y;
    if (x < 24 || y < 24 || x > s.width - 24 || y > s.height - 24) centerOn(focus.mapX, focus.mapY);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus, size]);

  if (loading) return <LoadingState />;

  const toScreen = (mapX: number, mapY: number) => ({
    left: mapX * WORLD_WIDTH * view.scale + view.x,
    top: mapY * WORLD_HEIGHT * view.scale + view.y,
  });

  // Like a real map, labels that would overlap are hidden until you zoom in (the selected one always shows).
  const pins = buildings
    .map((b) => ({ building: b, count: spots.filter((s) => s.buildingId === b.id).length, ...toScreen(b.mapX, b.mapY) }))
    .filter((p) => p.count > 0)
    // Labels are placed in this order: the selected pin, then campus landmarks, then the most spots.
    .sort(
      (p, q) =>
        Number(q.building.id === selectedBuildingId) - Number(p.building.id === selectedBuildingId) ||
        landmarkRank(p.building.id) - landmarkRank(q.building.id) ||
        q.count - p.count,
    );
  type Box = { left: number; top: number; right: number; bottom: number };
  type Side = 'right' | 'above' | 'left' | 'below';
  const hits = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  // Every dot stays visible, so a label may not cover any other dot either.
  const dots = new Map<string, Box>(
    pins.map((p) => [p.building.id, { left: p.left - 10, top: p.top - 10, right: p.left + 10, bottom: p.top + 10 }]),
  );
  // Keep labels off the north arrow (top left) and the "more places" button (top right).
  const shownLabels: Box[] = [
    { left: 0, top: 0, right: 48, bottom: 56 },
    ...(size ? [{ left: size.width - 150, top: 0, right: size.width, bottom: 44 }] : []),
  ];
  const labelSide = new Map<string, Side>();
  for (const p of pins) {
    const { w, h } = labelSize(p.building.name);
    const boxes: Record<Side, Box> = {
      right: { left: p.left + 12, top: p.top - h / 2, right: p.left + 12 + w, bottom: p.top + h / 2 },
      above: { left: p.left - w / 2, top: p.top - 11 - h, right: p.left + w / 2, bottom: p.top - 11 },
      left: { left: p.left - 12 - w, top: p.top - h / 2, right: p.left - 12, bottom: p.top + h / 2 },
      below: { left: p.left - w / 2, top: p.top + 11, right: p.left + w / 2, bottom: p.top + 11 + h },
    };
    const free = (box: Box) =>
      box.left >= 0 &&
      box.top >= 0 &&
      (size === null || (box.right <= size.width && box.bottom <= size.height)) &&
      !shownLabels.some((o) => hits(box, o)) &&
      ![...dots].some(([id, d]) => id !== p.building.id && hits(box, d));
    const sides: Side[] = ['right', 'above', 'left', 'below'];
    const side = sides.find((sd) => free(boxes[sd])) ?? (p.building.id === selectedBuildingId ? 'right' : undefined);
    if (side) {
      shownLabels.push(boxes[side]);
      labelSide.set(p.building.id, side);
    }
  }

  // Pins out of view (like the northeast corner on the first view) get a button that pans to them.
  const offscreen = size
    ? pins.filter((p) => p.left < 0 || p.top < 0 || p.left > size.width || p.top > size.height)
    : [];
  const offscreenCenter = offscreen.length
    ? {
        mapX: offscreen.reduce((sum, p) => sum + p.building.mapX, 0) / offscreen.length,
        mapY: offscreen.reduce((sum, p) => sum + p.building.mapY, 0) / offscreen.length,
      }
    : null;
  const offscreenArrow = (() => {
    if (!offscreenCenter || !size) return 'arrow-forward' as const;
    const at = toScreen(offscreenCenter.mapX, offscreenCenter.mapY);
    const dx = at.left - size.width / 2;
    const dy = at.top - size.height / 2;
    if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? ('arrow-forward' as const) : ('arrow-back' as const);
    return dy > 0 ? ('arrow-down' as const) : ('arrow-up' as const);
  })();

  return (
    <View style={styles.screen}>
      <View style={styles.map} onLayout={onLayout} {...responder.panHandlers}>
        {size && (
          <Svg
            width={size.width}
            height={size.height}
            viewBox={`${-view.x / view.scale} ${-view.y / view.scale} ${size.width / view.scale} ${size.height / view.scale}`}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          >
            <MapShapes />
            {selectedBuildingId && BUILDING_SHAPES[selectedBuildingId] && (
              <Path
                d={BUILDING_SHAPES[selectedBuildingId]}
                fill={colors.accent}
                fillOpacity={0.35}
                stroke={colors.accent}
                strokeWidth={3 / view.scale}
              />
            )}
          </Svg>
        )}

        <View pointerEvents="none" style={[styles.gate, toScreen(MAIN_GATE[0], MAIN_GATE[1])]}>
          <Ionicons name="enter-outline" size={14} color={colors.text} />
          <Text style={styles.gateLabel}>Main gate</Text>
        </View>

        {pins.map(({ building: b, count, left, top }) => {
          const selected = b.id === selectedBuildingId;
          const side = labelSide.get(b.id);
          const select = () => setSelectedBuildingId(selected ? null : b.id);
          // The label is its own button placed beside the dot, so tapping either one selects the pin.
          const { h } = labelSize(b.name);
          const labelPlace =
            side === 'right'
              ? { left: left + 12, top: top - h / 2, height: h, alignItems: 'flex-start' as const }
              : side === 'left'
                ? { right: (size?.width ?? 0) - left + 12, top: top - h / 2, height: h, alignItems: 'flex-end' as const }
                : {
                    left: left - 100,
                    width: 200,
                    top: side === 'above' ? top - 11 - h : top + 11,
                    height: h,
                    alignItems: 'center' as const,
                  };
          return (
            <View key={b.id} style={StyleSheet.absoluteFill} pointerEvents="box-none">
              <Pressable
                onPress={select}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={`${b.name}, ${count} study ${count === 1 ? 'spot' : 'spots'}`}
                style={[styles.dot, selected && styles.dotSelected, { left, top }]}
              />
              {side && (
                <View style={[styles.label, labelPlace]} pointerEvents="box-none">
                  <Pressable onPress={select} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                    <Text style={[styles.pinText, selected && styles.pinTextSelected]} numberOfLines={2}>
                      {b.name}
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>
          );
        })}

        <View style={styles.zoom}>
          <ZoomButton icon="add" label="Zoom in" onPress={() => zoomBy(1.5)} />
          <ZoomButton icon="remove" label="Zoom out" onPress={() => zoomBy(1 / 1.5)} />
          <ZoomButton
            icon="scan-outline"
            label="Show whole campus"
            onPress={fitAll}
          />
        </View>
        {offscreenCenter && (
          <Pressable
            style={styles.more}
            onPress={() => centerOn(offscreenCenter.mapX, offscreenCenter.mapY)}
            accessibilityRole="button"
            accessibilityLabel={`Show ${offscreen.length} more ${offscreen.length === 1 ? 'place' : 'places'}: ${offscreen.map((p) => p.building.name).join(', ')}`}
          >
            <Text style={styles.moreText}>
              {offscreen.length} more {offscreen.length === 1 ? 'place' : 'places'}
            </Text>
            <Ionicons name={offscreenArrow} size={14} color={colors.background} />
          </Pressable>
        )}
        <View style={styles.north} pointerEvents="none" accessibilityLabel="North">
          <Ionicons name="arrow-up" size={14} color={colors.text} style={{ transform: [{ rotate: `${NORTH_ANGLE}deg` }] }} />
          <Text style={styles.northText}>N</Text>
        </View>
        <Text style={styles.attribution} pointerEvents="none">
          © OpenStreetMap contributors
        </Text>
      </View>
      <Text style={styles.footnote}>Drag to move, pinch to zoom. Tap a pin to see its spots.</Text>
      <View style={styles.sheet}>
        {selectedBuilding ? (
          <ScrollView contentContainerStyle={{ gap: spacing.sm }}>
            {/* Korean name on its own so a long English name doesn't split it across lines. */}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: spacing.sm }}>
              <Text style={font.heading}>{selectedBuilding.name}</Text>
              <Text style={font.caption}>{selectedBuilding.nameKo}</Text>
            </View>
            {spotsInSelected.map((s) => (
              <Pressable
                key={s.id}
                style={styles.spotRow}
                onPress={() => router.push({ pathname: '/spot/[id]', params: { id: s.id } })}
                accessibilityRole="button"
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.spotName}>{s.name}</Text>
                  <Text style={font.caption}>
                    {s.walkMinutesFromMainGate} min walk · {s.entranceHint}
                  </Text>
                </View>
                <NoiseBadge noise={s.noise} />
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </Pressable>
            ))}
          </ScrollView>
        ) : (
          <Text style={font.caption}>Select a building on the map.</Text>
        )}
      </View>
    </View>
  );
}


/** The drawing itself. It only redraws when the theme changes, so panning only moves the SVG's viewBox. Sizes are in map units (2 per metre). */
const MapShapes = memo(function MapShapes() {
  const { colors } = useTheme();
  return (
    <>
      <Path d={MAP_PATHS.green} fill={colors.mapGreen} />
      <Path d={MAP_PATHS.buildings} fill={colors.mapBuilding} />
      <Path d={MAP_PATHS.foot} stroke={colors.mapFoot} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d={MAP_PATHS.minor} stroke={colors.mapRoad} strokeWidth={10} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d={MAP_PATHS.major} stroke={colors.mapMajor} strokeWidth={24} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d={MAP_PATHS.baekyangRo} stroke={colors.mapMajor} strokeWidth={28} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d={MAP_PATHS.campus} fill={colors.mapCampus} stroke={colors.mapCampusEdge} strokeWidth={2} />
    </>
  );
});

const LABEL_MAX_TEXT = 110;
/** Rough size of a pin label: long names wrap onto a second line instead of running across other pins. */
function labelSize(name: string) {
  const text = name.length * 6.8;
  const lines = text > LABEL_MAX_TEXT ? 2 : 1;
  return { w: Math.min(text, LABEL_MAX_TEXT) + 14, h: lines * 15 + 8 };
}

/** Landmarks whose labels win when space is tight on the zoomed-out map. */
const LANDMARKS = [
  'central-library',
  'baekyang-nuri',
  'engineering-hall',
  'business-school',
  'widang-hall',
  'underwood-hall',
  'new-millennium-hall',
];
function landmarkRank(id: string) {
  const i = LANDMARKS.indexOf(id);
  return i === -1 ? LANDMARKS.length : i;
}

function ZoomButton({ icon, label, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable style={styles.zoomButton} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      <Ionicons name={icon} size={20} color={colors.text} />
    </Pressable>
  );
}

const useStyles = makeStyles(({ colors, font }) => ({
  screen: { flex: 1, backgroundColor: colors.background, padding: spacing.lg, gap: spacing.sm },
  map: {
    flex: 1,
    minHeight: 240,
    borderRadius: radius.lg,
    backgroundColor: colors.mapBackground,
    overflow: 'hidden',
    userSelect: 'none', // dragging on web shouldn't select the labels
  },
  gate: { position: 'absolute', marginLeft: -7, marginTop: -7, flexDirection: 'row', alignItems: 'center', gap: 2 },
  gateLabel: { fontSize: 10, color: colors.text, fontWeight: '700' },
  // A dot on the spot with its label beside, above or below it. Same size at every zoom.
  label: { position: 'absolute', justifyContent: 'center' },
  dot: {
    position: 'absolute',
    marginLeft: -9,
    marginTop: -9,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.primary,
    borderWidth: 3,
    borderColor: colors.text,
    shadowColor: colors.shadow,
    shadowOpacity: 0.6,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 3,
  },
  dotSelected: { backgroundColor: colors.accent },
  pinText: {
    maxWidth: LABEL_MAX_TEXT + 12,
    fontSize: 12,
    lineHeight: 15,
    fontWeight: '700',
    color: colors.text,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: `${colors.background}E6`, // 90% opaque
    overflow: 'hidden',
  },
  more: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  moreText: { fontSize: 12, fontWeight: '700', color: colors.background },
  north: {
    position: 'absolute',
    left: spacing.sm,
    top: spacing.sm,
    alignItems: 'center',
    padding: 4,
    borderRadius: radius.sm,
    backgroundColor: `${colors.background}CC`, // 80% opaque
  },
  northText: { fontSize: 10, fontWeight: '700', color: colors.text },
  pinTextSelected: { color: colors.onAccent, backgroundColor: colors.accent, borderColor: colors.accent },
  attribution: { position: 'absolute', left: spacing.sm, bottom: 4, fontSize: 9, color: colors.textMuted },
  zoom: { position: 'absolute', right: spacing.sm, bottom: spacing.lg, gap: spacing.xs },
  zoomButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  footnote: { ...font.caption, fontSize: 12, textAlign: 'center' },
  sheet: {
    maxHeight: 240,
    minHeight: 72,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  spotRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  spotName: { fontSize: 15, fontWeight: '700', color: colors.text },
}));
