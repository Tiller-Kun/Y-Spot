import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, TextInput, View } from 'react-native';

import { Text } from '@/components/Text';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Chip } from '@/components/Chip';
import { ErrorState, LoadingState } from '@/components/ScreenStates';
import { SpotCard } from '@/components/SpotCard';
import { RibbonClear } from '@/components/RibbonBackground';
import { INTENT_OPTIONS } from '@/constants/labels';
import { radius, spacing } from '@/constants/theme';
import { CARD_GAP, useCardGrid } from '@/hooks/useCardGrid';
import { useNow } from '@/hooks/useNow';
import { useCampus, useFilters } from '@/state/AppProviders';
import { countAdvancedFilters, filterSpots } from '@/utils/filterSpots';
import { isOpenAt } from '@/utils/hours';
import { makeStyles, useTheme } from '@/state/ThemeProvider';

// DISCOVERY: the home screen shows where you can study right away, with no login or popups.
export default function DiscoverScreen() {
  const styles = useStyles();
  const { colors, font } = useTheme();
  const { spots, source, loading, error, reload } = useCampus();
  const { filters, updateFilters } = useFilters();
  const now = useNow();
  const grid = useCardGrid();
  // The sample-data notice starts as a popup; tapping it shrinks it to a small info icon (and back).
  const [noticeOpen, setNoticeOpen] = useState(true);
  const showNotice = source === 'sample';

  const results = useMemo(() => filterSpots(spots, filters, now), [spots, filters, now]);
  const openCount = useMemo(() => results.filter((s) => isOpenAt(s.hours, now)).length, [results, now]);
  const advancedCount = countAdvancedFilters(filters);

  const header = (
    <View style={styles.header}>
      <RibbonClear>
        <Text style={font.title}>Where Do You Want To Study?</Text>
      </RibbonClear>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        {INTENT_OPTIONS.map((option) => (
          <Chip
            key={option.value}
            label={option.label}
            selected={filters.intent === option.value}
            onPress={() => updateFilters({ intent: option.value })}
          />
        ))}
      </ScrollView>

      <View style={styles.search}>
        <Ionicons name="search" size={16} color={colors.textMuted} />
        <TextInput
          value={filters.query}
          onChangeText={(query) => updateFilters({ query })}
          placeholder="Search by name or 한글"
          placeholderTextColor={colors.textMuted}
          style={styles.searchInput}
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        <Chip
          label={advancedCount ? `Filters · ${advancedCount}` : 'Filters'}
          icon="options-outline"
          selected={advancedCount > 0}
          onPress={() => router.push('/filters')}
        />
        <Chip label="Open Now" icon="time-outline" selected={filters.openNow} onPress={() => updateFilters({ openNow: !filters.openNow })} />
      </ScrollView>

      {showNotice && noticeOpen && (
        <Pressable
          onPress={() => setNoticeOpen(false)}
          accessibilityRole="button"
          accessibilityLabel="Sample data notice. Tap to minimize."
          style={({ pressed }) => [styles.notice, pressed && styles.pressed]}>
          <Ionicons name="information-circle-outline" size={16} color={colors.primary} />
          <Text style={styles.noticeText}>Sample data. Hours and rooms are placeholders until confirmed on campus.</Text>
          <Ionicons name="chevron-up" size={16} color={colors.primary} />
        </Pressable>
      )}

      <View style={styles.captionRow}>
        <RibbonClear style={styles.captionText}>
          <Text style={font.caption}>
            {results.length} {results.length === 1 ? 'spot' : 'spots'} · {openCount} open now
          </Text>
        </RibbonClear>
        {showNotice && !noticeOpen && (
          <Pressable
            onPress={() => setNoticeOpen(true)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Show sample data notice"
            style={({ pressed }) => [styles.infoButton, pressed && styles.pressed]}>
            <Ionicons name="information-circle-outline" size={18} color={colors.primary} />
          </Pressable>
        )}
      </View>
    </View>
  );

  let body;
  if (loading) body = <LoadingState />;
  else if (error) body = <ErrorState message={error} onRetry={reload} />;
  else
    body = (
      <FlatList
        data={results}
        keyExtractor={(s) => s.id}
        key={grid.columns} // FlatList can't change numColumns on the fly
        numColumns={grid.columns}
        columnWrapperStyle={grid.columnWrapperStyle}
        renderItem={({ item }) => <SpotCard spot={item} now={now} style={grid.cardStyle} />}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <Pressable onPress={() => updateFilters({ intent: 'all', query: '', openNow: false, outlets: false })}>
            <Text style={styles.emptyText}>No spots match. Tap to clear the quick filters.</Text>
          </Pressable>
        }
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ height: CARD_GAP }} />}
        keyboardShouldPersistTaps="handled"
      />
    );

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {body}
    </SafeAreaView>
  );
}

const useStyles = makeStyles(({ colors, font }) => ({
  // Transparent so the ribbons drawn behind the tabs (see (tabs)/_layout.tsx) show through.
  screen: { flex: 1 },
  list: { padding: spacing.lg, paddingBottom: spacing.xl },
  header: { gap: spacing.md, marginBottom: spacing.md },
  chipRow: { gap: spacing.sm },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: { flex: 1, paddingVertical: spacing.md, fontSize: 15, color: colors.text },
  notice: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    shadowColor: colors.shadow,
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  noticeText: { flex: 1, fontSize: 13, color: colors.primary },
  pressed: { opacity: 0.6 },
  captionRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  captionText: { flex: 1 },
  infoButton: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
  },
  emptyText: { ...font.caption, textAlign: 'center', padding: spacing.xl },
}));
