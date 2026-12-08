import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';

import { Text } from '@/components/Text';

import { noiseLabel } from '@/constants/labels';
import { radius, spacing } from '@/constants/theme';
import { useSaved } from '@/state/AppProviders';
import type { Spot } from '@/types/spot';
import { openStatus, openStatusTone } from '@/utils/hours';
import { makeStyles, useTheme } from '@/state/ThemeProvider';
import { Badge, NoiseBadge } from './Badge';
import { BusyBadge } from './BusyBadge';
import { SpotPhoto } from './SpotPhoto';

interface Props {
  spot: Spot;
  now: Date;
  /** Outer size, e.g. the column width from useCardGrid. */
  style?: StyleProp<ViewStyle>;
}

/** Summary card on Discover and Activity. Tapping opens the spot detail. */
export function SpotCard({ spot, now, style }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { isSaved, toggleSaved } = useSaved();
  const saved = isSaved(spot.id);
  const status = openStatus(spot.hours, now);

  // The star sits beside the card's pressable area, not inside it, so the two
  // buttons aren't nested (invalid on web and confusing for screen readers).
  return (
    <View style={[styles.card, style]}>
      <Pressable
        style={({ pressed }) => [styles.main, pressed && styles.pressed]}
        onPress={() => router.push({ pathname: '/spot/[id]', params: { id: spot.id } })}
        accessibilityRole="button"
        accessibilityLabel={`${spot.name}, ${noiseLabel(spot.noise)}, ${status.label}`}
      >
        <SpotPhoto spotId={spot.id} url={spot.photoUrl} category={spot.category} style={styles.photo} variant="thumbnail" />
        {/* Every row is one line, so all cards are the same height on a given device and text size. */}
        <View style={styles.body}>
          <Text style={[styles.name, styles.titleRow]} numberOfLines={1}>
            {spot.name}
          </Text>
          <View style={styles.row}>
            <Text style={styles.nameKo} numberOfLines={1}>
              {spot.nameKo}
            </Text>
            <Text style={styles.walk} numberOfLines={1}>
              {spot.walkMinutesFromMainGate} min walk
            </Text>
          </View>
          <View style={styles.badges}>
            <BusyBadge occupancy={spot.busyByHour[now.getHours()] ?? 0} compact />
            <NoiseBadge noise={spot.noise} compact />
          </View>
          <View style={styles.badges}>
            <Badge label={status.label} tone={openStatusTone(status)} compact />
            {spot.access === 'residents_only' && <Badge label="Residents" tone="warning" compact />}
          </View>
        </View>
      </Pressable>
      <Pressable
        style={styles.star}
        onPress={() => toggleSaved(spot.id)}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel={saved ? `Remove ${spot.name} from saved` : `Save ${spot.name}`}
      >
        <Ionicons name={saved ? 'star' : 'star-outline'} size={20} color={saved ? colors.accent : colors.textMuted} />
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  main: { flexDirection: 'row' },
  pressed: { opacity: 0.85 },
  // Scales with the card: about a quarter of its width on phones, capped on tablets and desktop.
  // The photo fills the card's full height and is cropped to fit (cover), never stretched.
  photo: { width: '28%', minWidth: 76, maxWidth: 168 },
  body: { flex: 1, minWidth: 0, paddingVertical: spacing.md, paddingHorizontal: spacing.md, gap: 6 },
  titleRow: { paddingRight: 28 },
  row: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  star: { position: 'absolute', top: spacing.md, right: spacing.md },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  nameKo: { flex: 1, fontSize: 13, color: colors.textMuted },
  // No wrapping: a badge that doesn't fit is clipped instead of adding a line.
  badges: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, overflow: 'hidden' },
  walk: { fontSize: 12, color: colors.textMuted },
}));
