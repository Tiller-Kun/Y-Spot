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
  /** Smaller text and padding, no icon: for SpotCard rows, which must stay on one line. */
  compact?: boolean;
}

/** Short few-word label like "Quiet" or "Power outlets". */
export function Badge({ label, tone = 'neutral', icon, palette, compact = false }: Props) {
  const { bg, fg, border }: { bg: string; fg: string; border?: string } = palette ?? toneColors[tone];
  return (
    <View
      style={[
        styles.badge,
        compact && styles.compact,
        { backgroundColor: bg },
        border ? [compact ? styles.compactBordered : styles.bordered, { borderColor: border }] : null,
      ]}
    >
      {icon && !compact && <Ionicons name={icon} size={16} color={fg} />}
      <Text style={[styles.label, compact && styles.compactLabel, { color: fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** Noise level badge: violet at rising strength, with a speaker icon. */
export function NoiseBadge({ noise, compact }: { noise: NoiseLevel; compact?: boolean }) {
  const style = noiseStyles[toNoiseDisplay(noise)];
  return <Badge label={style.label} icon={style.icon} palette={style.dark} compact={compact} />;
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
  // Can shrink, so on very narrow phones a long label ends in "…" instead of being cut off.
  compact: { paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: 6, flexShrink: 1, minWidth: 0 },
  compactBordered: { borderWidth: 1, paddingHorizontal: spacing.sm - 1, paddingVertical: 2 },
  compactLabel: { fontSize: 12 },
});
