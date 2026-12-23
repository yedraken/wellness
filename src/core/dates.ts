/** All days are local calendar days, "2026-12-23". Never derived from UTC, so evenings land on the right day. */
const p = (n: number) => String(n).padStart(2, '0');
export const dayKey = (d: Date | number = new Date()): string => {
  const x = new Date(d);
  return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`;
};
export const fromKey = (k: string): Date => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};
/** Calendar arithmetic, so clock changes don't shift anything. */
export const addDays = (k: string, n: number): string => {
  const d = fromKey(k);
  d.setDate(d.getDate() + n);
  return dayKey(d);
};
export const daysBetween = (a: string, b: string): number => {
  const [x, y] = [a, b].map((k) => { const [Y, M, D] = k.split('-').map(Number); return Date.UTC(Y, M - 1, D); });
  return Math.round((y - x) / 86_400_000);
};
/** Weeks start on Monday. */
export const weekStart = (k: string): string => addDays(k, -((fromKey(k).getDay() + 6) % 7));
export const at = (k: string, hhmm: string): Date => {
  const d = fromKey(k);
  const [h, m] = hhmm.split(':').map(Number);
  d.setHours(h, m, 0, 0);
  return d;
};
export const mins = (hhmm: string): number => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
export const hhmm = (m: number): string => `${p(Math.floor((((m % 1440) + 1440) % 1440) / 60))}:${p((((m % 1440) + 1440) % 1440) % 60)}`;
export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const niceDay = (k: string, today = dayKey()): string => {
  const n = daysBetween(today, k);
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n === -1) return 'Yesterday';
  return fromKey(k).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
};
export const clock = (secs: number): string => `${Math.floor(Math.max(0, secs) / 60)}:${p(Math.max(0, Math.floor(secs)) % 60)}`;
