import { db } from '@/db/db';
import { DEFAULT_PREFERENCES } from '@/db/seed';
import { usePinStore } from '@/stores/usePinStore';
import { syncNow } from './cloudSyncService';

export const PIN_LENGTH = 6;
const PBKDF2_ITERATIONS = 100_000;

export function isValidPinFormat(pin: string): boolean {
  return /^\d{6}$/.test(pin);
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  const out = new Uint8Array(Math.floor(clean.length / 2));
  for (let i = 0; i < out.length; i += 1) {
    out[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function generateSaltHex(): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return bytesToHex(bytes);
}

function constantTimeEquals(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function deriveHashHex(pin: string, saltHex: string): Promise<string> {
  const subtle = typeof crypto !== 'undefined' ? crypto.subtle : undefined;
  const encoder = new TextEncoder();

  if (subtle) {
    const saltBytes = hexToBytes(saltHex);
    const keyMaterial = await subtle.importKey(
      'raw',
      encoder.encode(`safa-pin-v1:${pin}`),
      'PBKDF2',
      false,
      ['deriveBits']
    );
    const derived = await subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: saltBytes.buffer as ArrayBuffer,
        iterations: PBKDF2_ITERATIONS,
        hash: 'SHA-256'
      },
      keyMaterial,
      256
    );
    return bytesToHex(new Uint8Array(derived));
  }

  // Fallback deterministic mixing ONLY if Web Crypto subtle is unavailable (e.g. non-HTTPS dev)
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  const input = `${saltHex}:${pin}:safa-pin-fallback`;
  for (let round = 0; round < 64; round += 1) {
    for (let i = 0; i < input.length; i += 1) {
      const c = input.charCodeAt(i) ^ round;
      h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
      h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
    }
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

/**
 * Produces a salted cryptographic hash string (`v1:<saltHex>:<hashHex>`).
 * Raw PIN digits are NEVER stored in IndexedDB or Supabase.
 */
export async function hashPin(pin: string): Promise<string> {
  if (!isValidPinFormat(pin)) {
    throw new Error('PIN harus terdiri dari 6 digit angka.');
  }
  const saltHex = generateSaltHex();
  const hashHex = await deriveHashHex(pin, saltHex);
  return `v1:${saltHex}:${hashHex}`;
}

/**
 * Verifies a user-entered 6-digit PIN against a stored salted hash string.
 */
export async function verifyPin(pin: string, storedHash: string | null | undefined): Promise<boolean> {
  if (!storedHash || !isValidPinFormat(pin)) return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'v1') return false;
  const [, saltHex, expectedHashHex] = parts;
  if (!saltHex || !expectedHashHex) return false;
  const computed = await deriveHashHex(pin, saltHex);
  return constantTimeEquals(computed, expectedHashHex);
}

/**
 * Enables or updates the 6-digit PIN locally (Dexie) and triggers cloud sync to Supabase.
 */
export async function savePinLock(newPin: string): Promise<void> {
  const hashed = await hashPin(newPin);
  const now = Date.now();
  const existing = (await db.preferences.get('profile')) ?? DEFAULT_PREFERENCES;

  await db.preferences.put({
    ...existing,
    pinEnabled: true,
    pinHash: hashed,
    pinUpdatedAt: now,
    updatedAt: now
  });

  usePinStore.getState().setPinEnabled(true);
  usePinStore.getState().setLocked(false);

  // Push silently to Supabase profiles when signed in & online
  void syncNow({ silent: true });
}

/**
 * Disables the PIN lock locally and syncs the disabled state to Supabase.
 */
export async function disablePinLock(): Promise<void> {
  const now = Date.now();
  const existing = (await db.preferences.get('profile')) ?? DEFAULT_PREFERENCES;

  await db.preferences.put({
    ...existing,
    pinEnabled: false,
    pinHash: null,
    pinUpdatedAt: now,
    updatedAt: now
  });

  usePinStore.getState().setPinEnabled(false);
  usePinStore.getState().setLocked(false);

  void syncNow({ silent: true });
}
