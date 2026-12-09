import * as Crypto from 'expo-crypto';

/**
 * Password hashing for LOCAL auth (v1).
 *
 * Format: sha256i$<iterations>$<saltHex>$<hashHex>
 * (iterated salted SHA-256 — expo-crypto exposes no PBKDF2/bcrypt.)
 *
 * This only guards a single-device app database. When the backend arrives (v2),
 * authentication moves to the backend's auth provider and this file goes away.
 */

const SCHEME = 'sha256i';
const ITERATIONS = 5000;
const SALT_BYTES = 16;

export async function hashPassword(password: string): Promise<string> {
  const saltHex = bytesToHex(Crypto.getRandomBytes(SALT_BYTES));
  const hashHex = await stretch(password, saltHex, ITERATIONS);
  return `${SCHEME}$${ITERATIONS}$${saltHex}$${hashHex}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length !== 4 || parts[0] !== SCHEME) return false;

  const iterations = Number(parts[1]);
  if (!Number.isInteger(iterations) || iterations < 1 || iterations > 1_000_000) return false;

  const actual = await stretch(password, parts[2], iterations);
  return constantTimeEquals(actual, parts[3]);
}

async function stretch(password: string, saltHex: string, iterations: number): Promise<string> {
  let data = `${saltHex}:${password}`;
  for (let i = 0; i < iterations; i++) {
    data = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, data, {
      encoding: Crypto.CryptoEncoding.HEX,
    });
  }
  return data;
}

function bytesToHex(bytes: Uint8Array): string {
  let hex = '';
  for (const byte of bytes) hex += byte.toString(16).padStart(2, '0');
  return hex;
}

function constantTimeEquals(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
