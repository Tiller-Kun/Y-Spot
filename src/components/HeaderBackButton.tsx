import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable } from 'react-native';

import { RibbonClear } from '@/components/RibbonBackground';
import { Text } from '@/components/Text';
import { spacing } from '@/constants/theme';
import { makeStyles, useTheme } from '@/state/ThemeProvider';

/**
 * Our own back button. The system one ignores `headerTintColor` on some iOS versions
 * and can come out the wrong color on our header, so this one always matches the text.
 */
export function HeaderBackButton() {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={() => (router.canGoBack() ? router.back() : router.navigate('/'))}
      hitSlop={12}
      style={({ pressed }) => [styles.button, pressed && { opacity: 0.5 }]}
      accessibilityRole="button"
      accessibilityLabel="Back"
    >
      <Ionicons name="chevron-back" size={24} color={colors.text} />
      <Text style={styles.label}>Back</Text>
    </Pressable>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  button: { flexDirection: 'row', alignItems: 'center', paddingRight: spacing.md },
  label: { fontSize: 17, color: colors.text },
  title: { fontSize: 17, fontWeight: '600', color: colors.text },
}));

/**
 * Header title on a soft backdrop, so the ribbons behind transparent headers don't cross it.
 * `large` uses the page-title style (as on Discover), for the main tabs.
 */
export function HeaderTitle({ children, large = false }: { children: string; large?: boolean }) {
  const styles = useStyles();
  const { font } = useTheme();
  return (
    <RibbonClear>
      <Text style={large ? font.title : styles.title} numberOfLines={1} accessibilityRole="header">
        {children}
      </Text>
    </RibbonClear>
  );
}
