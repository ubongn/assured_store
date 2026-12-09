import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, View } from 'react-native';

import { getRepositories } from '@/data';
import type { Role, User } from '@/domain';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useSession } from '@/store/session';

/** Admin-only: create, view and remove staff accounts. */
export function UsersScreen() {
  const theme = useTheme();
  const currentUser = useSession((s) => s.user);

  const [users, setUsers] = useState<User[]>([]);
  const [adding, setAdding] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('cashier');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setUsers(await getRepositories().users.list());
    } catch (err) {
      console.error('Failed to load users', err);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const resetForm = () => {
    setDisplayName('');
    setUsername('');
    setPassword('');
    setRole('cashier');
    setError(null);
    setAdding(false);
  };

  const onCreate = async () => {
    setError(null);

    if (!displayName.trim() || !username.trim() || !password) {
      setError('Fill in name, username and password');
      return;
    }
    if (password.length < 4) {
      setError('Password must be at least 4 characters');
      return;
    }

    setBusy(true);
    try {
      const repos = getRepositories();
      const existing = await repos.users.findByUsername(username.trim());
      if (existing) {
        setError('That username is already taken');
        return;
      }

      const created = await repos.users.create({
        username: username.trim(),
        displayName: displayName.trim(),
        role,
      });
      await repos.auth.setPassword(created.id, password);

      await load();
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create user');
    } finally {
      setBusy(false);
    }
  };

  const onDelete = (user: User) => {
    if (user.id === currentUser?.id) {
      Alert.alert('Not allowed', 'You cannot delete your own account.');
      return;
    }

    Alert.alert('Delete user', `Remove access for ${user.displayName}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            try {
              await getRepositories().users.delete(user.id);
              await load();
            } catch (err) {
              console.error('Failed to delete user', err);
            }
          })();
        },
      },
    ]);
  };

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={users}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View
            style={[styles.row, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={[styles.rowAvatar, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText type="smallBold">
                {item.displayName.charAt(0).toUpperCase()}
              </ThemedText>
            </View>
            <View style={styles.rowInfo}>
              <ThemedText type="smallBold">{item.displayName}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                @{item.username} · {item.role}
              </ThemedText>
            </View>
            {item.id === currentUser?.id ? (
              <ThemedText type="small" themeColor="textSecondary">
                You
              </ThemedText>
            ) : (
              <Pressable
                onPress={() => onDelete(item)}
                accessibilityLabel={`Delete ${item.displayName}`}
                hitSlop={8}>
                <MaterialCommunityIcons name="trash-can-outline" size={20} color={theme.danger} />
              </Pressable>
            )}
          </View>
        )}
        ListFooterComponent={
          adding ? (
            <View style={[styles.form, { backgroundColor: theme.backgroundElement }]}>
              <TextField
                label="Name"
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="e.g. Jane Doe"
              />
              <TextField
                label="Username"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                placeholder="e.g. jane"
              />
              <TextField
                label="Password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoCapitalize="none"
                placeholder="At least 4 characters"
              />
              <View style={styles.fieldGroup}>
                <ThemedText type="smallBold" style={styles.fieldLabel}>
                  Role
                </ThemedText>
                <View style={styles.chipRow}>
                  <Chip
                    label="Cashier"
                    active={role === 'cashier'}
                    onPress={() => setRole('cashier')}
                  />
                  <Chip label="Admin" active={role === 'admin'} onPress={() => setRole('admin')} />
                </View>
              </View>
              {error ? (
                <ThemedText type="small" themeColor="danger">
                  {error}
                </ThemedText>
              ) : null}
              <View style={styles.formActions}>
                <Button title="Create user" onPress={onCreate} loading={busy} />
                <Button title="Cancel" variant="secondary" onPress={resetForm} />
              </View>
            </View>
          ) : undefined
        }
      />

      {adding ? null : (
        <Button title="+ Add user" onPress={() => setAdding(true)} />
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  list: {
    padding: Spacing.four,
    gap: Spacing.two,
    paddingBottom: Spacing.four,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Spacing.two,
    padding: Spacing.three,
  },
  rowAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowInfo: {
    flex: 1,
    gap: 1,
  },
  form: {
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.two,
    marginTop: Spacing.two,
  },
  fieldGroup: {
    gap: Spacing.two,
  },
  fieldLabel: {
    marginLeft: Spacing.one,
  },
  chipRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  formActions: {
    gap: Spacing.two,
  },
});
