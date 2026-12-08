import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { Text } from '@/components/Text';

import { Badge, NoiseBadge } from '@/components/Badge';
import { BusyBadge } from '@/components/BusyBadge';
import { PhotoViewer } from '@/components/PhotoViewer';
import { EmptyState } from '@/components/ScreenStates';
import { SpotPhoto } from '@/components/SpotPhoto';
import { RibbonBackground } from '@/components/RibbonBackground';
import { ACCESS_LABELS, bilingual, CATEGORY_LABELS, PHOTO_LABELS } from '@/constants/labels';
import { radius, spacing } from '@/constants/theme';
import { useNow } from '@/hooks/useNow';
import { useSpotGallery } from '@/hooks/useSpotGallery';
import { useCampus, useSaved } from '@/state/AppProviders';
import type { Amenities } from '@/types/spot';
import { formatRange, openStatus, openStatusTone } from '@/utils/hours';
import { makeStyles, useTheme } from '@/state/ThemeProvider';

/** Widest the page content gets on tablets and desktop browsers. */
const MAX_CONTENT_WIDTH = 720;

const AMENITY_LABELS: Record<keyof Amenities, string> = {
  outlets: 'Power outlets',
  restroom: 'Restroom nearby',
  food: 'Food nearby',
  discussionRooms: 'Discussion rooms',
  wifi: 'Wi-Fi',
};

// Spot detail: everything you need to decide before walking over.
export default function SpotDetailScreen() {
  const styles = useStyles();
  const { colors, font } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getSpot, getBuilding } = useCampus();
  const { isSaved, toggleSaved } = useSaved();
  const now = useNow();
  const spot = getSpot(id);
  const gallery = useSpotGallery(id, spot?.photoUrl ?? null);
  /** Index of the photo open in the full-screen viewer, or null when it's closed. */
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  if (!spot) {
    return <EmptyState icon="help-circle-outline" title="Spot Not Found" body="It may have been removed or renamed." />;
  }

  const building = getBuilding(spot.buildingId);
  const status = openStatus(spot.hours, now);
  const saved = isSaved(spot.id);
  const hasCover = gallery[0]?.key === 'cover';

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          title: spot.name,
          headerRight: () => (
            <Pressable
              onPress={() => toggleSaved(spot.id)}
              hitSlop={12}
              style={{ paddingHorizontal: spacing.md }}
              accessibilityLabel={saved ? 'Remove from saved' : 'Save spot'}
            >
              <Ionicons name={saved ? 'star' : 'star-outline'} size={22} color={saved ? colors.accent : colors.primary} />
            </Pressable>
          ),
        }}
      />
      {/* Ribbon B only (bottom right), so nothing sits behind the hero photo. */}
      <View style={styles.body}>
        <RibbonBackground ribbons="b" />
        <ScrollView contentContainerStyle={styles.content}>
          {hasCover ? (
            <Pressable
              onPress={() => setViewerIndex(0)}
              style={({ pressed }) => [styles.hero, pressed && styles.heroPressed]}
              accessibilityRole="imagebutton"
              accessibilityLabel={bilingual(PHOTO_LABELS.openViewer)}
            >
              <SpotPhoto spotId={spot.id} url={spot.photoUrl} category={spot.category} style={StyleSheet.absoluteFill} />
              <HeroShade />
              <View style={styles.expand}>
                <Ionicons name="expand-outline" size={16} color="#fff" />
              </View>
            </Pressable>
          ) : (
            <SpotPhoto spotId={spot.id} url={spot.photoUrl} category={spot.category} style={styles.placeholder} />
          )}

          <View style={styles.block}>
            <Text style={font.title}>{spot.name}</Text>
            <Text style={font.caption}>
              {spot.nameKo} · {building?.name ?? 'Unknown building'} · {CATEGORY_LABELS[spot.category]}
            </Text>
            <View style={styles.badges}>
              <BusyBadge occupancy={spot.busyByHour[now.getHours()] ?? 0} />
              <NoiseBadge noise={spot.noise} />
              <Badge label={status.label} tone={openStatusTone(status)} icon="time-outline" />
              <Badge label={ACCESS_LABELS[spot.access]} tone={spot.access === 'open' ? 'info' : 'warning'} icon="key-outline" />
              <Badge
                label={spot.groupSize.max === 1 ? 'Solo seats' : `Up to ${spot.groupSize.max} people`}
                tone="info"
                icon="people-outline"
              />
            </View>
            <Text style={font.caption}>Estimated typical pattern, not live data.</Text>
          </View>

          <Card title="Getting There">
            <Row icon="walk-outline" text={`${spot.walkMinutesFromMainGate} min walk from the main gate`} />
            <Row icon="enter-outline" text={spot.entranceHint} />
            <Row icon="layers-outline" text={`Floor: ${spot.floor}`} />
            {/* Directions are optional; the map shows where the spot is. */}
            {spot.directions.trim() !== '' && <Text style={font.body}>{spot.directions}</Text>}
          </Card>

          <Card title="Before You Go">
            <Row icon="calendar-outline" text={`Weekdays ${formatRange(spot.hours.weekdays)}`} />
            <Row icon="calendar-outline" text={`Weekends ${formatRange(spot.hours.weekends)}`} />
            {(Object.keys(AMENITY_LABELS) as (keyof Amenities)[]).map((key) => (
              <Row
                key={key}
                icon={spot.amenities[key] ? 'checkmark-circle-outline' : 'close-circle-outline'}
                text={AMENITY_LABELS[key]}
                muted={!spot.amenities[key]}
              />
            ))}
          </Card>

          {spot.tip && (
            <View style={styles.tip}>
              <Ionicons name="bulb-outline" size={18} color={colors.primary} />
              <Text style={styles.tipText}>{spot.tip}</Text>
            </View>
          )}
        </ScrollView>
      </View>

      <View style={styles.footer}>
        <View style={styles.footerInner}>
        <Pressable
          style={[styles.button, styles.secondary]}
          onPress={() => router.navigate({ pathname: '/map', params: { spotId: spot.id } })}
          accessibilityRole="button"
        >
          <Text style={[styles.buttonText, { color: colors.primary }]}>Show On Map</Text>
        </Pressable>
        <Pressable
          style={[styles.button, styles.primary]}
          onPress={() => router.push({ pathname: '/select/[id]', params: { id: spot.id } })}
          accessibilityRole="button"
        >
          <Text style={[styles.buttonText, { color: colors.surface }]}>Select</Text>
        </Pressable>
        </View>
      </View>

      {viewerIndex !== null && gallery.length > 0 && (
        <PhotoViewer photos={gallery} initialIndex={viewerIndex} onClose={() => setViewerIndex(null)} />
      )}
    </View>
  );
}

/** A soft dark fade along the photo's bottom edge, under the expand icon. */
function HeroShade() {
  const styles = useStyles();
  return (
    <Svg style={[StyleSheet.absoluteFill, styles.noTouch]} width="100%" height="100%">
      <Defs>
        <LinearGradient id="heroShade" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0.5" stopColor="#000" stopOpacity={0} />
          <Stop offset="1" stopColor="#000" stopOpacity={0.5} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#heroShade)" />
    </Svg>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  const styles = useStyles();
  const { font } = useTheme();
  return (
    <View style={styles.card}>
      <Text style={font.heading}>{title}</Text>
      {children}
    </View>
  );
}

function Row({ icon, text, muted }: { icon: keyof typeof Ionicons.glyphMap; text: string; muted?: boolean }) {
  const styles = useStyles();
  const { colors, font } = useTheme();
  return (
    <View style={styles.row}>
      <Ionicons name={icon} size={18} color={muted ? colors.textMuted : colors.primary} />
      <Text style={[font.body, muted && { color: colors.textMuted }]}>{text}</Text>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  body: { flex: 1 },
  // Capped and centred on wide screens so the photo and the cards line up.
  content: { paddingBottom: spacing.xl, gap: spacing.lg, width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' },
  hero: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    aspectRatio: 16 / 9,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.primaryLight,
  },
  heroPressed: { opacity: 0.9 },
  noTouch: { pointerEvents: 'none' },
  expand: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.md,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  // Spots without a photo: the category icon, as before.
  placeholder: { height: 200 },
  block: { paddingHorizontal: spacing.lg, gap: spacing.sm },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  card: {
    marginHorizontal: spacing.lg,
    padding: spacing.lg,
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  tip: {
    marginHorizontal: spacing.lg,
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.primaryLight,
  },
  tipText: { flex: 1, color: colors.primary, fontSize: 14 },
  footer: {
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footerInner: { flexDirection: 'row', gap: spacing.md, width: '100%', maxWidth: MAX_CONTENT_WIDTH - 2 * spacing.lg, alignSelf: 'center' },
  button: { flex: 1, paddingVertical: spacing.md, borderRadius: radius.md, alignItems: 'center' },
  primary: { backgroundColor: colors.primary },
  secondary: { backgroundColor: colors.primaryLight },
  buttonText: { fontSize: 16, fontWeight: '700' },
}));
