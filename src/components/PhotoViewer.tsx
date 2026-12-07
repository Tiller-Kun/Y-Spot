import Ionicons from '@expo/vector-icons/Ionicons';
import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type ImageSourcePropType,
} from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  useExclusiveGestures,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Text } from '@/components/Text';
import { bilingual, PHOTO_LABELS } from '@/constants/labels';
import type { GalleryPhoto } from '@/hooks/useSpotGallery';

const MAX_ZOOM = 4;
const DOUBLE_TAP_ZOOM = 2.5;
const SPRING = { damping: 20, stiffness: 220 };

interface Props {
  photos: GalleryPhoto[];
  initialIndex: number;
  /** Called once the closing animation has finished: unmount the viewer then. */
  onClose: () => void;
}

/**
 * Full-screen photo viewer: black backdrop, whole photo (contain) at full resolution.
 * Mobile: pinch or double-tap to zoom, swipe sideways between photos, swipe down to close.
 * Web: arrow keys and Escape, and a click outside the photo closes it.
 */
export function PhotoViewer({ photos, initialIndex, onClose }: Props) {
  const { width: W, height: H } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const count = photos.length;
  const [index, setIndex] = useState(() => Math.min(Math.max(initialIndex, 0), count - 1));
  /** Width / height of each photo once known, for clamping pans and spotting clicks outside it. */
  const [aspects, setAspects] = useState<Record<string, number>>({});

  const progress = useSharedValue(0); // 0 closed, 1 open
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const savedTx = useSharedValue(0);
  const savedTy = useSharedValue(0);
  const pagerX = useSharedValue(0);
  const dismissY = useSharedValue(0);
  /** What the current one-finger drag does: 0 undecided, 1 pan the zoomed photo, 2 page, 3 dismiss. */
  const mode = useSharedValue(0);
  const screenW = useSharedValue(W);
  const screenH = useSharedValue(H);
  const aspect = useSharedValue(W / H);
  const hasPrev = useSharedValue(index > 0);
  const hasNext = useSharedValue(index < count - 1);

  useEffect(() => {
    progress.set(withTiming(1, { duration: 200 }));
  }, [progress]);

  useEffect(() => {
    screenW.set(W);
    screenH.set(H);
  }, [W, H, screenW, screenH]);

  // A new photo starts unzoomed and centred.
  const current = photos[index];
  const currentAspect = (current && aspects[current.key]) || W / H;
  useLayoutEffect(() => {
    pagerX.set(0);
    scale.set(1);
    savedScale.set(1);
    tx.set(0);
    ty.set(0);
    savedTx.set(0);
    savedTy.set(0);
    hasPrev.set(index > 0);
    hasNext.set(index < count - 1);
  }, [index, count, pagerX, scale, savedScale, tx, ty, savedTx, savedTy, hasPrev, hasNext]);
  useEffect(() => {
    aspect.set(currentAspect);
  }, [currentAspect, aspect]);

  // Look up the current photo's size once.
  const currentKey = current?.key;
  const currentSource = current?.source;
  useEffect(() => {
    if (!currentKey || !currentSource || aspects[currentKey]) return;
    let cancelled = false;
    photoAspect(currentSource).then((ratio) => {
      if (!cancelled && ratio) setAspects((prev) => ({ ...prev, [currentKey]: ratio }));
    });
    return () => {
      cancelled = true;
    };
  }, [currentKey, currentSource, aspects]);

  const requestClose = useCallback(() => {
    progress.set(withTiming(0, { duration: 180 }, (finished) => {
      if (finished) scheduleOnRN(onClose);
    }));
  }, [progress, onClose]);

  const step = useCallback(
    (delta: number) => setIndex((i) => Math.min(Math.max(i + delta, 0), count - 1)),
    [count],
  );

  // Web: Escape closes, arrow keys page.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') requestClose();
      else if (event.key === 'ArrowLeft') step(-1);
      else if (event.key === 'ArrowRight') step(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [requestClose, step]);

  const pan = usePanGesture({
    onActivate: () => {
      'worklet';
      mode.set(scale.get() > 1.01 ? 1 : 0);
    },
    onUpdate: (e) => {
      'worklet';
      if (mode.get() === 1) {
        tx.set(clampPan(savedTx.get() + e.translationX, scale.get(), screenW.get(), fitWidth(screenW.get(), screenH.get(), aspect.get())));
        ty.set(clampPan(savedTy.get() + e.translationY, scale.get(), screenH.get(), fitWidth(screenW.get(), screenH.get(), aspect.get()) / aspect.get()));
        return;
      }
      if (mode.get() === 0) {
        // Decide once the finger has clearly moved: sideways pages, vertical dismisses.
        const ax = Math.abs(e.translationX);
        const ay = Math.abs(e.translationY);
        if (Math.max(ax, ay) < 8) return;
        mode.set(ax > ay ? 2 : 3);
      }
      if (mode.get() === 2) {
        const blocked = (e.translationX > 0 && !hasPrev.get()) || (e.translationX < 0 && !hasNext.get());
        pagerX.set(blocked ? e.translationX / 4 : e.translationX);
      } else {
        dismissY.set(e.translationY > 0 ? e.translationY : e.translationY / 4);
      }
    },
    onDeactivate: (e) => {
      'worklet';
      if (mode.get() === 1) {
        savedTx.set(tx.get());
        savedTy.set(ty.get());
      } else if (mode.get() === 2) {
        const w = screenW.get();
        const goNext = (e.translationX < -w * 0.2 || e.velocityX < -600) && hasNext.get();
        const goPrev = (e.translationX > w * 0.2 || e.velocityX > 600) && hasPrev.get();
        if (goNext || goPrev) {
          const delta = goNext ? 1 : -1;
          pagerX.set(withTiming(-delta * w, { duration: 200 }, (finished) => {
            if (finished) scheduleOnRN(step, delta);
          }));
        } else {
          pagerX.set(withSpring(0, SPRING));
        }
      } else if (mode.get() === 3) {
        if (e.translationY > 120 || e.velocityY > 900) scheduleOnRN(requestClose);
        else dismissY.set(withSpring(0, SPRING));
      }
      mode.set(0);
    },
  });

  const pinch = usePinchGesture({
    onUpdate: (e) => {
      'worklet';
      scale.set(Math.min(Math.max(savedScale.get() * e.scale, 1), MAX_ZOOM));
    },
    onDeactivate: () => {
      'worklet';
      if (scale.get() <= 1.01) {
        scale.set(withSpring(1, SPRING));
        tx.set(withSpring(0, SPRING));
        ty.set(withSpring(0, SPRING));
        savedScale.set(1);
        savedTx.set(0);
        savedTy.set(0);
        return;
      }
      savedScale.set(scale.get());
      const fw = fitWidth(screenW.get(), screenH.get(), aspect.get());
      savedTx.set(clampPan(tx.get(), scale.get(), screenW.get(), fw));
      savedTy.set(clampPan(ty.get(), scale.get(), screenH.get(), fw / aspect.get()));
      tx.set(withSpring(savedTx.get(), SPRING));
      ty.set(withSpring(savedTy.get(), SPRING));
    },
  });

  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    onActivate: (e) => {
      'worklet';
      if (scale.get() > 1.01) {
        scale.set(withTiming(1));
        tx.set(withTiming(0));
        ty.set(withTiming(0));
        savedScale.set(1);
        savedTx.set(0);
        savedTy.set(0);
        return;
      }
      // Zoom in around the tapped point.
      const w = screenW.get();
      const h = screenH.get();
      const fw = fitWidth(w, h, aspect.get());
      const nextTx = clampPan((w / 2 - e.x) * (DOUBLE_TAP_ZOOM - 1), DOUBLE_TAP_ZOOM, w, fw);
      const nextTy = clampPan((h / 2 - e.y) * (DOUBLE_TAP_ZOOM - 1), DOUBLE_TAP_ZOOM, h, fw / aspect.get());
      scale.set(withTiming(DOUBLE_TAP_ZOOM));
      tx.set(withTiming(nextTx));
      ty.set(withTiming(nextTy));
      savedScale.set(DOUBLE_TAP_ZOOM);
      savedTx.set(nextTx);
      savedTy.set(nextTy);
    },
  });

  // Web: a click on the black area around the (unzoomed) photo closes the viewer.
  const backdropTap = useTapGesture({
    enabled: Platform.OS === 'web',
    onActivate: (e) => {
      'worklet';
      if (scale.get() > 1.01) return;
      const w = screenW.get();
      const h = screenH.get();
      const fw = fitWidth(w, h, aspect.get());
      const fh = fw / aspect.get();
      if (Math.abs(e.x - w / 2) > fw / 2 || Math.abs(e.y - h / 2) > fh / 2) scheduleOnRN(requestClose);
    },
  });

  const taps = useExclusiveGestures(doubleTap, backdropTap);
  const gesture = useSimultaneousGestures(pinch, pan, taps);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: progress.get() * (1 - Math.min(Math.abs(dismissY.get()) / screenH.get(), 0.6)),
  }));
  const stageStyle = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [
      { translateY: dismissY.get() },
      { scale: (0.94 + 0.06 * progress.get()) * (1 - Math.min(Math.abs(dismissY.get()) / screenH.get(), 0.3) / 2) },
    ],
  }));
  const pagerStyle = useAnimatedStyle(() => ({ transform: [{ translateX: pagerX.get() }] }));
  const zoomStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.get() }, { translateY: ty.get() }, { scale: scale.get() }],
  }));


  const position = PHOTO_LABELS.position(index + 1, count);

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={requestClose}>
      <GestureHandlerRootView style={styles.root}>
        <Animated.View style={[styles.backdrop, backdropStyle]} />
        <GestureDetector gesture={gesture}>
          <Animated.View
            style={[styles.root, stageStyle]}
            accessibilityViewIsModal
            accessibilityLabel={bilingual(PHOTO_LABELS.viewer)}
          >
            <Animated.View style={[styles.root, pagerStyle]}>
              {[-1, 0, 1].map((offset) => {
                const photo = photos[index + offset];
                if (!photo) return null;
                return (
                  <Animated.View
                    key={photo.key}
                    style={[styles.slot, { left: offset * W, width: W, height: H }, offset === 0 && zoomStyle]}
                    importantForAccessibility={offset === 0 ? 'auto' : 'no-hide-descendants'}
                    accessibilityElementsHidden={offset !== 0}
                  >
                    <Animated.Image
                      source={photo.source}
                      style={styles.fill}
                      resizeMode="contain"
                      accessibilityRole="image"
                      accessibilityLabel={offset === 0 ? bilingual(position) : undefined}
                    />
                  </Animated.View>
                );
              })}
            </Animated.View>
          </Animated.View>
        </GestureDetector>

        <Animated.View style={[styles.topBar, { paddingTop: insets.top + 8, paddingRight: insets.right + 12 }, backdropStyle]}>
          {count > 1 ? (
            <Text style={styles.counter} accessibilityLabel={bilingual(position)}>
              {index + 1} / {count}
            </Text>
          ) : (
            <View />
          )}
          <Pressable
            onPress={requestClose}
            hitSlop={12}
            style={styles.roundButton}
            accessibilityRole="button"
            accessibilityLabel={bilingual(PHOTO_LABELS.close)}
          >
            <Ionicons name="close" size={24} color="#fff" />
          </Pressable>
        </Animated.View>

        {Platform.OS === 'web' && count > 1 && (
          <>
            {index > 0 && (
              <Pressable
                onPress={() => step(-1)}
                style={[styles.roundButton, styles.arrow, { left: 16 }]}
                accessibilityRole="button"
                accessibilityLabel={bilingual(PHOTO_LABELS.previous)}
              >
                <Ionicons name="chevron-back" size={24} color="#fff" />
              </Pressable>
            )}
            {index < count - 1 && (
              <Pressable
                onPress={() => step(1)}
                style={[styles.roundButton, styles.arrow, { right: 16 }]}
                accessibilityRole="button"
                accessibilityLabel={bilingual(PHOTO_LABELS.next)}
              >
                <Ionicons name="chevron-forward" size={24} color="#fff" />
              </Pressable>
            )}
          </>
        )}
      </GestureHandlerRootView>
    </Modal>
  );
}

/**
 * Width / height of a photo, or null if unknown. Bundled photos carry their size (resolveAssetSource
 * on native; on web the required asset is already { uri, width, height }); others are measured.
 */
function photoAspect(source: ImageSourcePropType): Promise<number | null> {
  const resolved = typeof source === 'number' && Image.resolveAssetSource ? Image.resolveAssetSource(source) : source;
  if (resolved && !Array.isArray(resolved) && typeof resolved === 'object') {
    const { width, height, uri } = resolved as { width?: number; height?: number; uri?: string };
    if (width && height) return Promise.resolve(width / height);
    if (uri) {
      return new Promise((resolve) =>
        Image.getSize(uri, (w, h) => resolve(w && h ? w / h : null), () => resolve(null)),
      );
    }
  }
  return Promise.resolve(null);
}

/** Width of a photo with this aspect ratio shown whole (contain) on a w x h screen. */
function fitWidth(w: number, h: number, aspect: number) {
  'worklet';
  return Math.min(w, h * aspect);
}

/** Keeps a zoomed photo's edge from moving inside the screen edge. */
function clampPan(value: number, scale: number, screen: number, content: number) {
  'worklet';
  const max = Math.max(0, (content * scale - screen) / 2);
  return Math.min(max, Math.max(-max, value));
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: '#000' },
  slot: { position: 'absolute', top: 0 },
  // Explicit size: a bundled require() image otherwise takes the file's pixel size.
  fill: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 16,
  },
  counter: { color: '#fff', fontSize: 15, fontWeight: '600', paddingLeft: 4 },
  roundButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  arrow: { position: 'absolute', top: '50%', marginTop: -20 },
});
