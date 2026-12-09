import { getDatabase } from '@/data/db/database';
import { hashPassword, verifyPassword } from '@/data/db/password';
import { UserRow, toUser } from '@/data/db/rows';
import { newId, now } from '@/data/db/utils';
import type { User, UUID } from '@/domain';

import type { AuthRepository, NewUser, UserPatch, UserRepository } from '../user-repository';

export class SqliteUserRepository implements UserRepository {
  async list(): Promise<User[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<UserRow>(
      'SELECT * FROM users WHERE deleted = 0 ORDER BY display_name COLLATE NOCASE ASC',
    );
    return rows.map(toUser);
  }

  async getById(id: UUID): Promise<User | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<UserRow>(
      'SELECT * FROM users WHERE id = ? AND deleted = 0',
      [id],
    );
    return row ? toUser(row) : null;
  }

  async findByUsername(username: string): Promise<User | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<UserRow>(
      'SELECT * FROM users WHERE username = ? AND deleted = 0',
      [username],
    );
    return row ? toUser(row) : null;
  }

  async count(): Promise<number> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{ c: number }>(
      'SELECT COUNT(*) AS c FROM users WHERE deleted = 0',
    );
    return row?.c ?? 0;
  }

  async create(data: NewUser): Promise<User> {
    const db = await getDatabase();
    const id = newId();
    const ts = now();

    await db.runAsync(
      `INSERT INTO users (id, username, display_name, role, created_at, updated_at, synced, deleted)
       VALUES (?, ?, ?, ?, ?, ?, 0, 0)`,
      [id, data.username.trim(), data.displayName.trim(), data.role, ts, ts],
    );

    const created = await this.getById(id);
    if (!created) throw new Error('Failed to create user');
    return created;
  }

  async update(id: UUID, patch: UserPatch): Promise<User> {
    const db = await getDatabase();
    const existing = await this.getById(id);
    if (!existing) throw new Error('User not found');

    const merged = { ...existing, ...patch };
    const ts = now();

    await db.runAsync(
      'UPDATE users SET username = ?, display_name = ?, role = ?, updated_at = ? WHERE id = ?',
      [merged.username.trim(), merged.displayName.trim(), merged.role, ts, id],
    );

    const updated = await this.getById(id);
    if (!updated) throw new Error('Failed to update user');
    return updated;
  }

  async delete(id: UUID): Promise<void> {
    const db = await getDatabase();
    // Credentials go with the user; sales keep sold_by_id (row still exists).
    await db.withTransactionAsync(async () => {
      const ts = now();
      await db.runAsync('UPDATE users SET deleted = 1, updated_at = ? WHERE id = ?', [ts, id]);
      await db.runAsync('DELETE FROM user_credentials WHERE user_id = ?', [id]);
    });
  }
}

export class SqliteAuthRepository implements AuthRepository {
  async verifyCredentials(username: string, password: string): Promise<User | null> {
    const db = await getDatabase();

    const userRow = await db.getFirstAsync<UserRow>(
      'SELECT * FROM users WHERE username = ? AND deleted = 0',
      [username],
    );
    if (!userRow) {
      console.log(`[assured] login: no user row for "${username}"`);
      return null;
    }

    const credential = await db.getFirstAsync<{ password_hash: string }>(
      'SELECT password_hash FROM user_credentials WHERE user_id = ?',
      [userRow.id],
    );
    if (!credential) {
      console.log(`[assured] login: user ${userRow.id} exists but has NO credential row`);
      return null;
    }

    const valid = await verifyPassword(password, credential.password_hash);
    console.log(`[assured] login: hash check for ${userRow.id} → ${valid}`);
    return valid ? toUser(userRow) : null;
  }

  async setPassword(userId: UUID, password: string): Promise<void> {
    const db = await getDatabase();
    const hash = await hashPassword(password);
    const ts = now();

    await db.runAsync(
      `INSERT INTO user_credentials (user_id, password_hash, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         password_hash = excluded.password_hash,
         updated_at = excluded.updated_at`,
      [userId, hash, ts],
    );
    console.log(`[assured] setPassword: saved credential for ${userId}`);
  }
}
