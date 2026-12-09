import { getRepositories } from '@/data';
import { SettingKeys, getSetting, setSetting } from '@/data/settings';
import type { User } from '@/domain';

export type SessionSnapshot = {
  /** No users exist yet → first-run admin setup. */
  needsSetup: boolean;
  /** Restored user (from the last session on this device), or null. */
  user: User | null;
};

export type AdminSetupInput = {
  storeName: string;
  displayName: string;
  username: string;
  password: string;
};

/** Runs on app launch: detect first run and restore the last session. */
export async function loadSession(): Promise<SessionSnapshot> {
  const repos = getRepositories();

  const userCount = await repos.users.count();
  if (userCount === 0) {
    console.log('[assured] loadSession: no users found → first-run setup');
    return { needsSetup: true, user: null };
  }

  const lastUserId = await getSetting(SettingKeys.lastUserId);
  const user = lastUserId ? await repos.users.getById(lastUserId) : null;

  console.log(
    `[assured] loadSession: users=${userCount} lastUserId=${lastUserId || 'none'} restored=${user?.username ?? 'none'}`,
  );
  return { needsSetup: false, user };
}

export async function signIn(username: string, password: string): Promise<User> {
  const user = await getRepositories().auth.verifyCredentials(username.trim(), password);
  if (!user) throw new Error('Invalid username or password');

  await setSetting(SettingKeys.lastUserId, user.id);
  return user;
}

export async function signOut(): Promise<void> {
  await setSetting(SettingKeys.lastUserId, '');
}

/** First-run: creates the store owner (admin) account and signs them in. */
export async function createAdmin(input: AdminSetupInput): Promise<User> {
  const repos = getRepositories();
  const username = input.username.trim();

  if (!input.storeName.trim()) throw new Error('Store name is required');
  if (!username) throw new Error('Username is required');
  if (input.password.length < 4) throw new Error('Password must be at least 4 characters');

  const existing = await repos.users.findByUsername(username);
  if (existing) throw new Error('That username is already taken');

  const user = await repos.users.create({
    username,
    displayName: input.displayName.trim() || username,
    role: 'admin',
  });
  console.log(`[assured] setup: user created ${user.id}`);

  await repos.auth.setPassword(user.id, input.password);
  console.log('[assured] setup: password saved');

  await setSetting('store_name', input.storeName.trim());
  await setSetting(SettingKeys.lastUserId, user.id);
  console.log('[assured] setup: complete');

  return user;
}
