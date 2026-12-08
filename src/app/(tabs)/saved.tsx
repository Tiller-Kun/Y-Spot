import { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, TextInput, View } from 'react-native';

import { Text } from '@/components/Text';

import { EmptyState } from '@/components/ScreenStates';
import { RecentlyStudied } from '@/components/RecentlyStudied';
import { SpotCard } from '@/components/SpotCard';
import { radius, spacing } from '@/constants/theme';
import { CARD_GAP, useCardGrid } from '@/hooks/useCardGrid';
import { useNow } from '@/hooks/useNow';
import { submitSpotSuggestion } from '@/services/suggestions';
import { useCampus, useSaved } from '@/state/AppProviders';
import { makeStyles, useTheme } from '@/state/ThemeProvider';

export default function SavedScreen() {
  const styles = useStyles();
  const { font } = useTheme();
  const { spots } = useCampus();
  const { savedIds } = useSaved();
  const now = useNow();
  const grid = useCardGrid();
  const savedSpots = spots.filter((s) => savedIds.includes(s.id));

  return (
    <FlatList
      data={savedSpots}
      keyExtractor={(s) => s.id}
      key={grid.columns} // FlatList can't change numColumns on the fly
      numColumns={grid.columns}
      columnWrapperStyle={grid.columnWrapperStyle}
      renderItem={({ item }) => <SpotCard spot={item} now={now} style={grid.cardStyle} />}
      ItemSeparatorComponent={() => <View style={{ height: CARD_GAP }} />}
      ListHeaderComponent={
        <>
          <RecentlyStudied now={now} />
          {savedSpots.length > 0 && <Text style={[font.heading, styles.heading]}>Saved Spots</Text>}
        </>
      }
      ListEmptyComponent={
        <EmptyState icon="star-outline" title="No Saved Spots Yet" body="Tap the star on any spot to keep it here." />
      }
      ListFooterComponent={<ShareSpotCard />}
      contentContainerStyle={styles.list}
      keyboardShouldPersistTaps="handled"
    />
  );
}

/** "Tell us about a spot we missed." Suggestions go to the team for review. */
function ShareSpotCard() {
  const styles = useStyles();
  const { colors, font } = useTheme();
  const [name, setName] = useState('');
  const [details, setDetails] = useState('');
  const [sending, setSending] = useState(false);

  async function send() {
    setSending(true);
    try {
      const result = await submitSpotSuggestion({ name: name.trim(), details: details.trim() });
      Alert.alert(
        result === 'sent' ? 'Thanks!' : 'Not sent yet',
        result === 'sent'
          ? 'We’ll check it out and add it if it fits.'
          : 'Suggestions will start working once the backend is connected.',
      );
      if (result === 'sent') {
        setName('');
        setDetails('');
      }
    } catch {
      Alert.alert('Something went wrong', 'Please try again in a moment.');
    } finally {
      setSending(false);
    }
  }

  return (
    <View style={styles.share}>
      <Text style={font.heading}>Share A Spot</Text>
      <Text style={font.caption}>Tell us about a spot we missed.</Text>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Spot name or building"
        placeholderTextColor={colors.textMuted}
        style={styles.input}
      />
      <TextInput
        value={details}
        onChangeText={setDetails}
        placeholder="What's it like? Floor, noise, outlets…"
        placeholderTextColor={colors.textMuted}
        style={[styles.input, styles.multiline]}
        multiline
      />
      <Pressable
        style={[styles.send, (!name.trim() || sending) && { opacity: 0.5 }]}
        disabled={!name.trim() || sending}
        onPress={send}
        accessibilityRole="button"
      >
        {sending ? <ActivityIndicator color={colors.surface} /> : <Text style={styles.sendText}>Send</Text>}
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  list: { padding: spacing.lg, flexGrow: 1 },
  heading: { marginBottom: spacing.md },
  share: {
    marginTop: spacing.xl,
    padding: spacing.lg,
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 15,
    color: colors.text,
  },
  multiline: { minHeight: 72, textAlignVertical: 'top' },
  send: { alignSelf: 'flex-end', backgroundColor: colors.primary, borderRadius: radius.md, paddingHorizontal: spacing.xl, paddingVertical: spacing.sm },
  sendText: { color: colors.surface, fontWeight: '700' },
}));
