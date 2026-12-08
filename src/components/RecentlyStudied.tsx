import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { Text } from '@/components/Text';
import { radius, spacing } from '@/constants/theme';
import { useCampus } from '@/state/AppProviders';
import { useRecent, type StudyVisit } from '@/state/RecentProvider';
import { timeAgo } from '@/utils/time';
import { makeStyles, useTheme } from '@/state/ThemeProvider';

/** "Recently studied" on the Activity tab: a small card per spot with a personal ranking and notes. */
export function RecentlyStudied({ now }: { now: Date }) {
  const styles = useStyles();
  const { font } = useTheme();
  const { visits } = useRecent();
  if (visits.length === 0) return null;

  return (
    <View style={styles.section}>
      <Text style={font.heading}>Recently Studied</Text>
      {visits.map((visit) => (
        <VisitCard key={visit.spotId} visit={visit} now={now} />
      ))}
    </View>
  );
}

function VisitCard({ visit, now }: { visit: StudyVisit; now: Date }) {
  const styles = useStyles();
  const { colors, font } = useTheme();
  const { getSpot } = useCampus();
  const { updateVisit, removeVisit } = useRecent();
  const [open, setOpen] = useState(false);
  const spot = getSpot(visit.spotId);
  if (!spot) return null;

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <Pressable
          style={styles.titles}
          onPress={() => router.push({ pathname: '/spot/[id]', params: { id: spot.id } })}
          accessibilityRole="button"
          accessibilityLabel={`Open ${spot.name}`}
        >
          <Text style={styles.name} numberOfLines={1}>
            {spot.name}
          </Text>
          <Text style={font.caption}>Studied {timeAgo(visit.studiedAt, now)}</Text>
        </Pressable>
        <Pressable
          onPress={() => setOpen((o) => !o)}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={open ? 'Hide notes' : 'Add notes'}
        >
          <Ionicons
            name={open ? 'chevron-up' : visit.notes ? 'document-text-outline' : 'create-outline'}
            size={20}
            color={colors.primary}
          />
        </Pressable>
      </View>

      <View style={styles.stars} accessibilityLabel={visit.rating ? `Your ranking: ${visit.rating} of 5` : 'Not ranked yet'}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable
            key={n}
            hitSlop={4}
            // Tapping the current ranking clears it.
            onPress={() => updateVisit(spot.id, { rating: visit.rating === n ? null : n })}
            accessibilityRole="button"
            accessibilityLabel={`Rank ${n} of 5`}
          >
            <Ionicons
              name={visit.rating != null && n <= visit.rating ? 'star' : 'star-outline'}
              size={22}
              color={visit.rating != null && n <= visit.rating ? colors.accent : colors.textMuted}
            />
          </Pressable>
        ))}
        {visit.rating == null && <Text style={[font.caption, { marginLeft: spacing.sm }]}>Rank this spot</Text>}
      </View>

      {open ? (
        <View style={{ gap: spacing.sm }}>
          <TextInput
            value={visit.notes}
            onChangeText={(notes) => updateVisit(spot.id, { notes })}
            placeholder="Notes: outlets, noise, best seats…"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            multiline
          />
          <Pressable
            style={styles.remove}
            onPress={() => removeVisit(spot.id)}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${spot.name} from recently studied`}
          >
            <Ionicons name="trash-outline" size={16} color={colors.danger} />
            <Text style={styles.removeText}>Remove</Text>
          </Pressable>
        </View>
      ) : visit.notes ? (
        <Text style={font.caption} numberOfLines={2}>
          {visit.notes}
        </Text>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  section: { gap: spacing.md, marginBottom: spacing.xl },
  card: {
    padding: spacing.md,
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  titles: { flex: 1 },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  stars: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  input: {
    minHeight: 64,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 15,
    color: colors.text,
    textAlignVertical: 'top',
  },
  remove: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, alignSelf: 'flex-end' },
  removeText: { fontSize: 13, color: colors.danger },
}));
