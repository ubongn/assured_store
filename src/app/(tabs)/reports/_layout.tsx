import { Redirect, Stack } from 'expo-router';

import { Montserrat } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useSession } from '@/store/session';

export default function ReportsLayout() {
  const theme = useTheme();
  const user = useSession((s) => s.user);

  // Admin-only section — cashiers never see reports or sales history.
  if (user && user.role !== 'admin') {
    return <Redirect href="/" />;
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.background },
        headerTitleStyle: { color: theme.text, fontFamily: Montserrat.semibold },
        headerTintColor: theme.primary,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: theme.background },
      }}>
      <Stack.Screen name="index" options={{ title: 'Reports' }} />
      <Stack.Screen name="history" options={{ title: 'Sales history' }} />
      <Stack.Screen name="detail" options={{ title: 'Sale' }} />
    </Stack>
  );
}
