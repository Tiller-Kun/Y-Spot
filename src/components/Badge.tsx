import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/Text';

import { noiseStyles, toNoiseDisplay } from '@/constants/labels';
import { colors, radius, spacing } from '@/constants/theme';
import type { NoiseLevel } from '@/types/spot';

export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

const toneColors: Record<BadgeTone, { bg: string; fg: string }> = {
  neutral: { bg: colors.background, fg: colors.textMuted },
  info: { bg: colors.primaryLight, fg: colors.primary },
  success: { bg: colors.successBg, fg: colors.success },
  warning: { bg: colors.warningBg, fg: colors.warning },
  danger: { bg: colors.dangerBg, fg: colors.danger },
};

interface Props {
  label: string;
  tone?: BadgeTone;
  icon?: keyof typeof Ionicons.glyphMap;
  /** Custom colors instead of a tone. A border keeps the badge the same outer size. */
  palette?: { bg: string; fg: string; border?: string };
}

/** Short few-word label like "Quiet" or "Power outlets". */
export function Badge({ label, tone = 'neutral', icon, palette }: Props) {
  const { bg, fg, border }: { bg: string; fg: string; border?: string } = palette ?? toneColors[tone];
  return (
    <View style={[styles.badge, { backgroundColor: bg }, border ? [styles.bordered, { borderColor: border }] : null]}>
      {icon && <Ionicons name={icon} size={16} color={fg} />}
      <Text style={[styles.label, { color: fg }]}>{label}</Text>
    </View>
  );
}

/** Noise level badge: violet at rising strength, with a speaker icon. */
export function NoiseBadge({ noise }: { noise: NoiseLevel }) {
  const style = noiseStyles[toNoiseDisplay(noise)];
  return <Badge label={style.label} icon={style.icon} palette={style.dark} />;
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.sm,
  },
  // 1px border, with 1px less padding so the badge doesn't grow.
  bordered: { borderWidth: 1, paddingHorizontal: spacing.md - 1, paddingVertical: 5 },
  label: { fontSize: 14, fontWeight: '600' },
});
