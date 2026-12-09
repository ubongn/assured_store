import { Platform, StyleSheet, Text, type TextProps } from 'react-native';

import { Fonts, Montserrat, ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedTextProps = TextProps & {
  type?: 'default' | 'title' | 'small' | 'smallBold' | 'subtitle' | 'link' | 'linkPrimary' | 'code';
  themeColor?: ThemeColor;
  /** Tailwind classes (NativeWind). */
  className?: string;
};

export function ThemedText({
  style,
  type = 'default',
  themeColor,
  className,
  ...rest
}: ThemedTextProps) {
  const theme = useTheme();

  return (
    <Text
      className={className}
      style={[{ color: theme[themeColor ?? 'text'] }, styles[type], style]}
      {...rest}
    />
  );
}

// Each type maps to a Montserrat weight via `fontFamily` (never `fontWeight`,
// which would trigger faux-bold on Android when combined with a custom family).
const styles = StyleSheet.create({
  small: {
    fontSize: 14,
    lineHeight: 20,
    fontFamily: Montserrat.medium,
  },
  smallBold: {
    fontSize: 14,
    lineHeight: 20,
    fontFamily: Montserrat.bold,
  },
  default: {
    fontSize: 16,
    lineHeight: 24,
    fontFamily: Montserrat.medium,
  },
  title: {
    fontSize: 48,
    fontFamily: Montserrat.semibold,
    lineHeight: 52,
  },
  subtitle: {
    fontSize: 32,
    lineHeight: 44,
    fontFamily: Montserrat.semibold,
  },
  link: {
    lineHeight: 30,
    fontSize: 14,
    fontFamily: Montserrat.regular,
  },
  linkPrimary: {
    lineHeight: 30,
    fontSize: 14,
    fontFamily: Montserrat.regular,
    color: '#3c87f7',
  },
  code: {
    fontFamily: Fonts.mono,
    fontWeight: Platform.select({ android: 700 }) ?? 500,
    fontSize: 12,
  },
});
