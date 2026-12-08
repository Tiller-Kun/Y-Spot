import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Animated, Platform, View, type StyleProp, type ViewStyle } from 'react-native';

import { radius } from '@/constants/theme';
import { spotPhotos } from '@/data/spotPhotos';
import type { SpotCategory } from '@/types/spot';
import { makeStyles, useTheme } from '@/state/ThemeProvider';

const categoryIcon: Record<SpotCategory, keyof typeof Ionicons.glyphMap> = {
  library: 'library-outline',
  lounge: 'people-outline',
  outdoor: 'leaf-outline',
  cafe: 'cafe-outline',
  classroom: 'school-outline',
};

interface Props {
  /** Used to find a photo bundled in assets/spots/. */
  spotId: string;
  url: string | null;
  category: SpotCategory;
  style?: StyleProp<ViewStyle>;
  /**
   * thumbnail: the SpotCard's left-hand box. Rounds the left corners to match the card and
   * draws a divider on the inner edge. full (default): no rounding or divider.
   * Both use the full-resolution photo, cropped to the frame's shape, so it stays sharp at any size.
   */
  variant?: 'full' | 'thumbnail';
}

/** The spot's bundled cover photo, else its photoUrl, else a category icon. Photos fill the frame (cover). */
export function SpotPhoto({ spotId, url, category, style, variant = 'full' }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const source = spotPhotos[spotId]?.[0] ?? (url ? { uri: url } : null);
  const thumbnail = variant === 'thumbnail';
  const [opacity] = useState(() => new Animated.Value(0));

  if (source) {
    const fadeIn = () =>
      Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: Platform.OS !== 'web' }).start();
    return (
      <View style={[styles.frame, thumbnail && styles.thumbnail, style]}>
        <Animated.Image source={source} style={[styles.fill, { opacity }]} resizeMode="cover" onLoad={fadeIn} />
        {thumbnail && <View style={styles.divider} />}
      </View>
    );
  }
  return (
    <View style={[styles.frame, styles.placeholder, thumbnail && styles.thumbnail, style]}>
      <Ionicons name={categoryIcon[category]} size={28} color={colors.primary} />
      {thumbnail && <View style={styles.divider} />}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  frame: { overflow: 'hidden', backgroundColor: colors.primaryLight },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
  // Inside the card's 1px border, so one less than the card's radius to sit flush.
  thumbnail: { borderTopLeftRadius: radius.lg - 1, borderBottomLeftRadius: radius.lg - 1 },
  // Width and height must be set: a bundled require() image otherwise takes the file's
  // pixel size, overriding top/left, and the frame clips it to one corner.
  fill: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  divider: { position: 'absolute', top: 0, right: 0, bottom: 0, width: 1, backgroundColor: colors.border },
}));
