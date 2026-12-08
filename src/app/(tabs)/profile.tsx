import Constants from 'expo-constants';
import { ScrollView, View } from 'react-native';

import { AppSwitch } from '@/components/AppSwitch';
import { Chip } from '@/components/Chip';
import { Text } from '@/components/Text';

import { radius, spacing, type ThemeName } from '@/constants/theme';
import { useCampus, usePrivacy, type PrivacyPrefs } from '@/state/AppProviders';
import { makeStyles, useSetTheme, useTheme } from '@/state/ThemeProvider';

const PRIVACY_ROWS: { key: keyof PrivacyPrefs; title: string; body: string }[] = [
  {
    key: 'shareRecommendations',
    title: 'Share My Recommended Spots',
    body: 'Let other students see spots you recommend.',
  },
  {
    key: 'shareLocationWithFriends',
    title: 'Friend Location',
    body: 'Let friends see which study spot you’re at.',
  },
];

const THEME_OPTIONS: { name: ThemeName; label: string; icon: 'moon-outline' | 'sunny-outline' }[] = [
  { name: 'dark', label: 'Dark', icon: 'moon-outline' },
  { name: 'light', label: 'Light', icon: 'sunny-outline' },
];

export default function ProfileScreen() {
  const styles = useStyles();
  const { name: themeName, font } = useTheme();
  const setTheme = useSetTheme();
  const { source } = useCampus();
  const { prefs, setPref } = usePrivacy();

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={font.heading}>Appearance</Text>
        {/* Each option has an icon and a word, and the chosen one is filled in, so it doesn't rely on color. */}
        <View style={styles.options} accessibilityRole="radiogroup">
          {THEME_OPTIONS.map((o) => (
            <Chip key={o.name} label={o.label} icon={o.icon} selected={themeName === o.name} onPress={() => setTheme(o.name)} />
          ))}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={font.heading}>Privacy</Text>
        <Text style={font.caption}>Everything is off unless you turn it on. These features aren’t live yet, so nothing is shared.</Text>
        {PRIVACY_ROWS.map((row) => (
          <View key={row.key} style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={font.body}>{row.title}</Text>
              <Text style={font.caption}>{row.body}</Text>
            </View>
            <AppSwitch value={prefs[row.key]} onValueChange={(v) => setPref(row.key, v)} label={row.title} />
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={font.heading}>About Y-Spot</Text>
        {/* TODO: final vision statement and slogan. */}
        <Text style={font.body}>Find your study spot on campus.</Text>
        <Text style={font.caption}>
          Built for students new to Yonsei Sinchon campus, especially exchange and international students.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={font.heading}>Data</Text>
        <Text style={font.caption}>
          Source: {source === 'supabase' ? 'Y-Spot database' : 'Sample data bundled with the app'}
        </Text>
        <Text style={font.caption}>Busyness is an estimated typical pattern, not live data.</Text>
        <Text style={font.caption}>Version {Constants.expoConfig?.version ?? '—'}</Text>
      </View>
    </ScrollView>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  content: { padding: spacing.lg, gap: spacing.lg },
  card: {
    padding: spacing.lg,
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingTop: spacing.sm },
  options: { flexDirection: 'row', gap: spacing.sm, paddingTop: spacing.xs },
}));
