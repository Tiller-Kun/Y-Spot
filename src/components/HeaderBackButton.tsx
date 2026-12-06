import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { Text } from '@/components/Text';
import { colors, spacing } from '@/constants/theme';

/**
 * Our own back button. The system one ignores `headerTintColor` on some iOS versions
 * and shows up dark on the dark header, so this one is always white.
 */
export function HeaderBackButton() {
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

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', paddingRight: spacing.md },
  label: { fontSize: 17, color: colors.text },
});
