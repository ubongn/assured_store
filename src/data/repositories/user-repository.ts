import type { Role, User, UUID } from '@/domain';

export type NewUser = {
  username: string;
  displayName: string;
  role: Role;
};

export type UserPatch = Partial<NewUser>;

/**
 * Users (admin / cashier).
 * The password hash lives in a separate credentials store — see AuthRepository —
 * so user records stay safe to sync to a backend later.
 */
export interface UserRepository {
  list(): Promise<User[]>;
  getById(id: UUID): Promise<User | null>;
  findByUsername(username: string): Promise<User | null>;
  count(): Promise<number>;

  create(data: NewUser): Promise<User>;
  update(id: UUID, patch: UserPatch): Promise<User>;
  delete(id: UUID): Promise<void>;
}

/**
 * Credentials — v1 hashes passwords locally with expo-crypto,
 * v2 swaps to the backend's auth provider (e.g. Supabase Auth).
 */
export interface AuthRepository {
  /** Returns the user if username+password match, otherwise null. */
  verifyCredentials(username: string, password: string): Promise<User | null>;
  setPassword(userId: UUID, password: string): Promise<void>;
}
