import { getDatabase } from './db/database';

/** Key/value settings stored in the `settings` table (store name, counters, …). */
export async function getSetting(key: string): Promise<string | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    [key],
  );
  return row?.value ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const db = await getDatabase();
  const ts = new Date().toISOString();

  await db.runAsync(
    `INSERT INTO settings (key, value, updated_at, synced) VALUES (?, ?, ?, 0)
     ON CONFLICT(key) DO UPDATE SET
       value = excluded.value,
       updated_at = excluded.updated_at`,
    [key, value, ts],
  );
}

/** Well-known setting keys. */
export const SettingKeys = {
  storeName: 'store_name',
  lastUserId: 'last_user_id',
} as const;
