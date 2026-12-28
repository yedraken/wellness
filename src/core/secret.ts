import type { SyncDoc } from './merge';

/**
 * Backups locked with a password. The password is stretched (PBKDF2, 600,000 rounds, the OWASP figure for SHA-256) into a
 * key for AES-GCM, which also notices if anything has been changed. There's no other way in: a forgotten password means a
 * lost backup, and the app says so before it saves one.
 */
export interface Locked { app: 'wellness'; locked: 1; rounds: number; salt: string; iv: string; data: string }
const ROUNDS = 600_000;
export const MIN_PASSWORD = 8;
const b64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };
const raw = (t: string) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
async function key(password: string, salt: Uint8Array<ArrayBuffer>, rounds: number, use: 'encrypt' | 'decrypt') {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, base, { name: 'AES-GCM', length: 256 }, false, [use]);
}
export const canLock = () => typeof crypto !== 'undefined' && !!crypto.subtle;
export async function lock(doc: SyncDoc, password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(password, salt, ROUNDS, 'encrypt'), new TextEncoder().encode(JSON.stringify(doc)));
  return JSON.stringify({ app: 'wellness', locked: 1, rounds: ROUNDS, salt: b64(salt), iv: b64(iv), data: b64(new Uint8Array(data)) } satisfies Locked);
}
/** Is this one of ours, and does it need a password? */
export function readLocked(text: string): Locked | null {
  try {
    const d = JSON.parse(text) as Partial<Locked>;
    return d?.app === 'wellness' && d.locked === 1 && typeof d.data === 'string' && typeof d.salt === 'string' && typeof d.iv === 'string' && Number.isInteger(d.rounds) && d.rounds! >= 1000 && d.rounds! <= 5_000_000 ? (d as Locked) : null;
  } catch { return null; }
}
/** Gives back the text of the backup inside. A wrong password and a damaged file look the same from here. */
export async function unlock(l: Locked, password: string): Promise<string> {
  try { return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw(l.iv) }, await key(password, raw(l.salt), l.rounds, 'decrypt'), raw(l.data))); }
  catch { throw new Error('That password didn’t open it. Check it, or the file may be damaged.'); }
}
