import Ionicons from '@expo/vector-icons/Ionicons';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors } from '@/constants/theme';
import { spotPhotos } from '@/data/spotPhotos';
import type { SpotCategory } from '@/types/spot';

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
}

/** The spot's bundled photo, else its photoUrl, else a category icon. */
export function SpotPhoto({ spotId, url, category, style }: Props) {
  const source = spotPhotos[spotId] ?? (url ? { uri: url } : null);
  if (source) {
    return (
      <View style={[styles.frame, style]}>
        <Image source={source} style={StyleSheet.absoluteFill} resizeMode="cover" />
      </View>
    );
  }
  return (
    <View style={[styles.frame, styles.placeholder, style]}>
      <Ionicons name={categoryIcon[category]} size={28} color={colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', backgroundColor: colors.primaryLight },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
});
