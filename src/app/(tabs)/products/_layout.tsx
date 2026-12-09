import { Stack } from 'expo-router';

import { useTheme } from '@/hooks/use-theme';

export default function ProductsLayout() {
  const theme = useTheme();

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.background },
        headerTitleStyle: { color: theme.text, fontWeight: '600' },
        headerTintColor: theme.primary,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: theme.background },
      }}>
      <Stack.Screen name="index" options={{ title: 'Products' }} />
      <Stack.Screen name="form" options={{ title: 'Product' }} />
    </Stack>
  );
}
