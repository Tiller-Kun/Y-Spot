import { Switch } from 'react-native';

import { useTheme } from '@/state/ThemeProvider';

/**
 * The app's on/off switch. On and off differ in brightness as well as hue (bright track vs
 * dim track in dark mode, dark vs light in light mode) and in where the knob sits, so the
 * state reads without telling colors apart. `label` names the switch for screen readers.
 */
export function AppSwitch({ value, onValueChange, label }: { value: boolean; onValueChange: (v: boolean) => void; label: string }) {
  const { colors } = useTheme();
  return (
    <Switch
      value={value}
      onValueChange={onValueChange}
      trackColor={{ true: colors.primary, false: colors.switchOff }}
      ios_backgroundColor={colors.switchOff}
      thumbColor="#FFFFFF"
      accessibilityLabel={label}
    />
  );
}
