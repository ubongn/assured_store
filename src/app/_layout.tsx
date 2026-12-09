import { DarkTheme, DefaultTheme, Redirect, Stack, ThemeProvider, usePathname } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
// Import only the weights we use — importing from the package root would
// register all 18 Montserrat .ttf files (~6MB) as bundle assets.
import { Montserrat_400Regular } from '@expo-google-fonts/montserrat/400Regular';
import { Montserrat_500Medium } from '@expo-google-fonts/montserrat/500Medium';
import { Montserrat_600SemiBold } from '@expo-google-fonts/montserrat/600SemiBold';
import { Montserrat_700Bold } from '@expo-google-fonts/montserrat/700Bold';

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

  const [fontsLoaded, fontError] = useFonts({
    Montserrat_400Regular,
    Montserrat_500Medium,
    Montserrat_600SemiBold,
    Montserrat_700Bold,
  });
  const fontsSettled = fontsLoaded || fontError !== null;

  useEffect(() => {
    void useSession.getState().initialize();
  }, []);

  // Hold the splash until Montserrat is loaded AND the session is known, so
  // the first visible frame is already typeset in Montserrat.
  useEffect(() => {
    if (fontsSettled && status !== 'initializing') {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsSettled, status]);

  if (status === 'initializing' || !fontsSettled) return null;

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
