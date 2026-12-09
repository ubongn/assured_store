import { Pressable } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Montserrat } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ChipProps = {
  label: string;
  active?: boolean;
  onPress: () => void;
  /** Extra Tailwind classes (NativeWind) merged after the base pill styles. */
  className?: string;
};

/** Selectable pill used for category filters, payment methods, reasons, … */
export function Chip({ label, active = false, onPress, className }: ChipProps) {
  const theme = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      className={`rounded-full border px-3.5 py-2 active:opacity-80 ${className ?? ''}`}
      style={{
        backgroundColor: active ? theme.primary : theme.backgroundElement,
        borderColor: active ? theme.primary : theme.border,
      }}>
      <ThemedText
        type="small"
        style={{
          color: active ? theme.primaryText : theme.text,
          fontFamily: Montserrat.semibold,
        }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}
