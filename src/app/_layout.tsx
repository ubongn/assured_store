import { DarkTheme, DefaultTheme, Redirect, Stack, ThemeProvider, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { useSession } from '@/store/session';

SplashScreen.preventAutoHideAsync().catch(() => {});

/**
 * Session gate:
 *  - initializing   → keep the native splash up
 *  - signed out     → (auth): login, or setup when no users exist yet
 *  - signed in      → (tabs)
 */
export default function RootLayout() {
  const colorScheme = useColorScheme();
  const status = useSession((s) => s.status);
  const needsSetup = useSession((s) => s.needsSetup);
  const pathname = usePathname();

  useEffect(() => {
    useSession
      .getState()
      .initialize()
      .finally(() => {
        SplashScreen.hideAsync().catch(() => {});
      });
  }, []);

  if (status === 'initializing') return null;

  const onAuthScreen = pathname === '/login' || pathname === '/setup';

  if (status === 'signedOut' && !onAuthScreen) {
    return <Redirect href={needsSetup ? '/setup' : '/login'} />;
  }
  if (status === 'signedIn' && onAuthScreen) {
    return <Redirect href="/" />;
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="scan" options={{ presentation: 'modal' }} />
      </Stack>
    </ThemeProvider>
  );
}
