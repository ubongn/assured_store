import { Stack } from 'expo-router';

import { Montserrat } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export default function ProductsLayout() {
  const theme = useTheme();

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.background },
        headerTitleStyle: { color: theme.text, fontFamily: Montserrat.semibold },
        headerTintColor: theme.primary,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: theme.background },
      }}>
      <Stack.Screen name="index" options={{ title: 'Products' }} />
      <Stack.Screen name="form" options={{ title: 'Product' }} />
    </Stack>
  );
}
