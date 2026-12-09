import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { Montserrat } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useSession } from '@/store/session';
import { useLoadDemoData } from './use-load-demo-data';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

export function MoreScreen() {
  const router = useRouter();
  const theme = useTheme();
  const user = useSession((s) => s.user);
  const signOut = useSession((s) => s.signOut);
  const onLoadDemoData = useLoadDemoData();

  const isAdmin = user?.role === 'admin';
  const roleLabel = user?.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : '—';

  return (
    <ThemedView className="flex-1">
      <ScrollView contentContainerClassName="gap-3 p-4 pb-8">
        {/* Profile card */}
        <View
          className="flex-row items-center gap-3 rounded-card border p-4 shadow-card"
          style={{ backgroundColor: theme.card, borderColor: theme.border }}>
          <View
            className="h-14 w-14 items-center justify-center rounded-full"
            style={{ backgroundColor: theme.primary }}>
            <ThemedText type="subtitle" style={{ color: theme.primaryText }}>
              {(user?.displayName ?? '?').charAt(0).toUpperCase()}
            </ThemedText>
          </View>
          <View className="flex-1 gap-0.5">
            <ThemedText type="smallBold" className="text-base">
              {user?.displayName ?? 'Unknown user'}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              @{user?.username ?? '—'}
            </ThemedText>
          </View>
          <View
            className="rounded-full px-3 py-1"
            style={{ backgroundColor: theme.backgroundElement }}>
            <ThemedText
              type="small"
              themeColor="primary"
              style={{ fontFamily: Montserrat.semibold }}>
              {roleLabel}
            </ThemedText>
          </View>
        </View>

        <ThemedText type="small" themeColor="textSecondary" className="mt-2 pl-1">
          STORE
        </ThemedText>

        {isAdmin ? (
          <Row
            icon="account-group"
            label="Users & roles"
            hint="Create and remove staff accounts"
            onPress={() => router.push('/more/users')}
          />
        ) : null}

        <Row
          icon="database-plus-outline"
          label="Load demo data"
          hint="Sample catalogue + a week of sales"
          onPress={onLoadDemoData}
        />

        <View className="mt-4">
          <Button title="Sign out" variant="danger" className="rounded-full" onPress={() => void signOut()} />
        </View>

        <ThemedText
          type="small"
          themeColor="textSecondary"
          className="mt-2 text-center opacity-60">
          Assured Store v1.0.0
        </ThemedText>
      </ScrollView>
    </ThemedView>
  );
}

function Row({
  icon,
  label,
  hint,
  onPress,
}: {
  icon: IconName;
  label: string;
  hint?: string;
  onPress: () => void;
}) {
  const theme = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className="flex-row items-center gap-3 rounded-card border p-4 active:opacity-70"
      style={{ backgroundColor: theme.card, borderColor: theme.border }}>
      <View
        className="h-10 w-10 items-center justify-center rounded-xl"
        style={{ backgroundColor: theme.backgroundElement }}>
        <MaterialCommunityIcons name={icon} size={20} color={theme.primary} />
      </View>
      <View className="flex-1 gap-0.5">
        <ThemedText type="smallBold" className="text-[15px]">
          {label}
        </ThemedText>
        {hint ? (
          <ThemedText type="small" themeColor="textSecondary">
            {hint}
          </ThemedText>
        ) : null}
      </View>
      <MaterialCommunityIcons name="chevron-right" size={22} color={theme.textSecondary} />
    </Pressable>
  );
}
