import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { AppSwitch } from '@/components/AppSwitch';
import { Text } from '@/components/Text';

import { Chip } from '@/components/Chip';
import { RibbonBackground } from '@/components/RibbonBackground';
import { NOISE_DISPLAY_LEVELS, noiseStyles } from '@/constants/labels';
import { radius, spacing } from '@/constants/theme';
import { useNow } from '@/hooks/useNow';
import { useCampus, useFilters } from '@/state/AppProviders';
import { filterSpots, MAX_GROUP_SIZE, type SpotFilters } from '@/utils/filterSpots';
import { makeStyles, useTheme } from '@/state/ThemeProvider';

type AmenityKey = keyof Pick<SpotFilters, 'outlets' | 'restroom' | 'food' | 'discussionRooms'>;

const AMENITY_ROWS: { key: AmenityKey; label: string }[] = [
  { key: 'outlets', label: 'Power outlets' },
  { key: 'restroom', label: 'Restroom nearby' },
  { key: 'food', label: 'Food nearby' },
  { key: 'discussionRooms', label: 'Discussion rooms' },
];

// DECISION: narrow down to the spot that fits my situation.
export default function FiltersScreen() {
  const styles = useStyles();
  const { font } = useTheme();
  const { spots } = useCampus();
  const { filters, updateFilters, resetFilters } = useFilters();
  const now = useNow();

  const departments = useMemo(() => [...new Set(spots.flatMap((s) => s.departments))].sort(), [spots]);
  const matchCount = filterSpots(spots, filters, now).length;
  const groupSize = Math.min(filters.groupSize, MAX_GROUP_SIZE);

  return (
    <View style={styles.screen}>
      <View style={styles.body}>
        <RibbonBackground />
        <ScrollView contentContainerStyle={styles.content}>
          <Section title="Noise Level" hint="Show spots up to this loud">
            <View style={styles.wrap}>
              {NOISE_DISPLAY_LEVELS.map(({ level, maxNoise }) => (
                <Chip
                  key={level}
                  label={noiseStyles[level].label}
                  selected={filters.maxNoise === maxNoise}
                  onPress={() => updateFilters({ maxNoise })}
                />
              ))}
            </View>
          </Section>

          <Section title="Group Size">
            <View style={styles.stepper}>
              <StepButton
                label="−"
                disabled={groupSize <= 1}
                onPress={() => updateFilters({ groupSize: Math.max(1, groupSize - 1) })}
              />
              <Text style={styles.stepValue}>{groupSize >= MAX_GROUP_SIZE ? `${MAX_GROUP_SIZE}+` : groupSize}</Text>
              <StepButton
                label="+"
                disabled={groupSize >= MAX_GROUP_SIZE}
                onPress={() => updateFilters({ groupSize: Math.min(MAX_GROUP_SIZE, groupSize + 1) })}
              />
            </View>
          </Section>

          <Section title="Amenities">
            {AMENITY_ROWS.map((row) => (
              <View key={row.key} style={styles.switchRow}>
                <Text style={font.body}>{row.label}</Text>
                <AppSwitch value={filters[row.key]} onValueChange={(value) => updateFilters({ [row.key]: value })} label={row.label} />
              </View>
            ))}
          </Section>

          {departments.length > 0 && (
            <Section title="Nearby Department">
              <View style={styles.wrap}>
                <Chip label="Any" selected={filters.department === null} onPress={() => updateFilters({ department: null })} />
                {departments.map((d) => (
                  <Chip key={d} label={d} selected={filters.department === d} onPress={() => updateFilters({ department: d })} />
                ))}
              </View>
            </Section>
          )}

          <Pressable onPress={resetFilters} accessibilityRole="button">
            <Text style={styles.reset}>Reset All Filters</Text>
          </Pressable>
        </ScrollView>
      </View>

      <View style={styles.footer}>
        <Pressable
          style={styles.primaryButton}
          // Opened via a deep link there's nothing to go back to, so land on Discover.
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          accessibilityRole="button"
        >
          <Text style={styles.primaryButtonText}>
            Show {matchCount} {matchCount === 1 ? 'spot' : 'spots'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  const styles = useStyles();
  const { font } = useTheme();
  return (
    <View style={styles.section}>
      <Text style={font.heading}>{title}</Text>
      {hint && <Text style={font.caption}>{hint}</Text>}
      {children}
    </View>
  );
}

function StepButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled: boolean }) {
  const styles = useStyles();
  return (
    <Pressable
      style={[styles.stepButton, disabled && styles.stepButtonDisabled]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label === '+' ? 'Increase' : 'Decrease'}
      accessibilityState={{ disabled }}
    >
      <Text style={styles.stepButtonText}>{label}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.surface },
  body: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.xl },
  section: { gap: spacing.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  stepButton: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepButtonDisabled: { opacity: 0.35 },
  stepButtonText: { fontSize: 20, color: colors.primary, fontWeight: '600' },
  stepValue: { fontSize: 18, fontWeight: '700', minWidth: 32, textAlign: 'center', color: colors.text },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.xs },
  reset: { color: colors.primary, fontWeight: '600', textAlign: 'center' },
  footer: { padding: spacing.lg, borderTopWidth: 1, borderTopColor: colors.border },
  primaryButton: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: spacing.md, alignItems: 'center' },
  primaryButtonText: { color: colors.surface, fontSize: 16, fontWeight: '700' },
}));
