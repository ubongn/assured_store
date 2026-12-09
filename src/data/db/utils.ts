import { randomUUID } from 'expo-crypto';

import type { Timestamp, UUID } from '@/domain';

/** ISO-8601 UTC "now". */
export function now(): Timestamp {
  return new Date().toISOString();
}

/** New record ID (UUID v4). */
export function newId(): UUID {
  return randomUUID();
}

/** SQLite has no booleans — store 0/1, map back with these. */
export function toDbBool(value: boolean): number {
  return value ? 1 : 0;
}

export function fromDbBool(value: number): boolean {
  return value !== 0;
}
