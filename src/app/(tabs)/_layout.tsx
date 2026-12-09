import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';

import { Montserrat } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useSession } from '@/store/session';

type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

const TABS = [
  { name: 'index', title: 'POS', icon: 'cart' as IconName, header: true },
  // The products tab renders its own nested stack (list → form).
  { name: 'products', title: 'Products', icon: 'package-variant' as IconName, header: false },
  { name: 'reports', title: 'Reports', icon: 'chart-bar' as IconName, header: false, adminOnly: true },
  { name: 'more', title: 'More', icon: 'dots-horizontal-circle' as IconName, header: true },
];

export default function TabsLayout() {
  const theme = useTheme();
  const user = useSession((s) => s.user);
  const isAdmin = user?.role === 'admin';

  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        headerShadowVisible: false,
        headerStyle: { backgroundColor: theme.background },
        headerTitleStyle: { color: theme.text, fontFamily: Montserrat.semibold },
        tabBarStyle: { backgroundColor: theme.background },
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textSecondary,
      }}>
      {TABS.map(({ name, title, icon, header, adminOnly }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            headerShown: header,
            // Hide admin-only tabs from cashiers (href: null = not shown).
            href: adminOnly && !isAdmin ? null : undefined,
            tabBarIcon: ({ color, size }) => (
              <MaterialCommunityIcons
                name={icon}
                color={color == null || typeof color === 'number' ? undefined : color}
                size={size}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
