import { Animated, Pressable, ScrollView, View } from 'react-native';
import { useEffect, useRef } from 'react';

import { ThemedText } from '@/components/themed-text';
import { Montserrat } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type TabItem = {
  key: string;
  label: string;
};

type Props = {
  tabs: TabItem[];
  value: string;
  onChange: (key: string) => void;
  className?: string;
};

/**
 * shadcn-style tab bar: an underline row with an indicator that slides
 * between tabs. Scrolls horizontally when there are more tabs than fit.
 */
export function TabBar({ tabs, value, onChange, className }: Props) {
  const theme = useTheme();

  const indicatorX = useRef(new Animated.Value(0)).current;
  const indicatorWidth = useRef(new Animated.Value(0)).current;
  const layouts = useRef<Record<string, { x: number; width: number }>>({});

  const animateTo = (key: string) => {
    const layout = layouts.current[key];
    if (!layout) return;
    Animated.parallel([
      Animated.timing(indicatorX, {
        toValue: layout.x,
        duration: 220,
        useNativeDriver: false,
      }),
      Animated.timing(indicatorWidth, {
        toValue: layout.width,
        duration: 220,
        useNativeDriver: false,
      }),
    ]).start();
  };

  // Slide to the newly selected tab.
  useEffect(() => {
    animateTo(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const handleLayout = (key: string, x: number, width: number) => {
    layouts.current[key] = { x, width };
    if (key === value) animateTo(key);
  };

  return (
    <View className="border-b" style={{ borderBottomColor: theme.border }}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName={`px-4 ${className ?? ''}`}>
        <View className="relative flex-row">
        {tabs.map((tab) => {
          const active = tab.key === value;

          return (
            <Pressable
              key={tab.key}
              onPress={() => onChange(tab.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onLayout={(event) =>
                handleLayout(tab.key, event.nativeEvent.layout.x, event.nativeEvent.layout.width)
              }
              className="px-3.5 py-3 active:opacity-70">
              <ThemedText
                type="small"
                style={{
                  color: active ? theme.primary : theme.textSecondary,
                  // `style` beats className in NativeWind, so weight lives here.
                  fontFamily: active ? Montserrat.bold : Montserrat.medium,
                }}>
                {tab.label}
              </ThemedText>
            </Pressable>
          );
        })}

        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            height: 3,
            borderRadius: 3,
            backgroundColor: theme.primary,
            transform: [{ translateX: indicatorX }],
            width: indicatorWidth,
          }}
        />
        </View>
      </ScrollView>
    </View>
  );
}
