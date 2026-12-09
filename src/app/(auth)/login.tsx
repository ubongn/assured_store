import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { useTheme } from '@/hooks/use-theme';
import { useSession } from '@/store/session';

export default function LoginScreen() {
  const router = useRouter();
  const theme = useTheme();
  const signIn = useSession((s) => s.signIn);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async () => {
    setError(null);

    if (!username.trim() || !password) {
      setError('Enter your username and password');
      return;
    }

    setBusy(true);
    try {
      await signIn(username, password);
    } catch (e) {
      console.error('[assured] sign-in failed:', e);
      setError(e instanceof Error ? e.message : 'Sign in failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ThemedView className="flex-1">
      <SafeAreaView className="flex-1 justify-center px-6">
        <View className="w-full max-w-[420px] gap-8 self-center">
          {/* Brand */}
          <View className="items-center gap-3">
            <View
              className="h-16 w-16 items-center justify-center rounded-3xl shadow-lift"
              style={{ backgroundColor: theme.primary }}>
              <MaterialCommunityIcons name="storefront" size={32} color={theme.primaryText} />
            </View>
            <View className="items-center gap-1">
              <ThemedText type="subtitle">Assured Store</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Sign in to continue
              </ThemedText>
            </View>
          </View>

          {/* Card */}
          <View
            className="gap-4 rounded-card border p-5 shadow-card"
            style={{ backgroundColor: theme.card, borderColor: theme.border }}>
            <TextField
              label="Username"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              placeholder="e.g. owner"
            />
            <TextField
              label="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              placeholder="••••••••"
            />

            {error ? (
              <View
                className="flex-row items-center gap-2 rounded-xl px-3 py-2.5"
                style={{ backgroundColor: 'rgba(220, 38, 38, 0.12)' }}>
                <MaterialCommunityIcons name="alert-circle" size={18} color={theme.danger} />
                <ThemedText type="small" themeColor="danger" className="flex-1">
                  {error}
                </ThemedText>
              </View>
            ) : null}

            <Button title="Sign in" className="rounded-full" onPress={onSubmit} loading={busy} />

            <Pressable
              onPress={() => router.push('/setup')}
              className="items-center py-1 active:opacity-70"
              accessibilityRole="button">
              <ThemedText type="small" themeColor="primary">
                No account yet? Create one
              </ThemedText>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    </ThemedView>
  );
}
