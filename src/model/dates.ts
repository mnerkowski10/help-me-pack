// Dates are plain 'YYYY-MM-DD' strings, so a time zone can never move a day.
const MS = 86400000;
const toMs = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
const fromMs = (n: number) => new Date(n).toISOString().slice(0, 10);
export const addDays = (d: string, n: number) => fromMs(toMs(d) + n * MS);
export const between = (a: string, b: string) => Math.round((toMs(b) - toMs(a)) / MS);
const two = (n: number) => String(n).padStart(2, '0');
export const iso = (y: number, m: number, d: number) => `${y}-${two(m)}-${two(d)}`;
export const today = (now = new Date()) => iso(now.getFullYear(), now.getMonth() + 1, now.getDate());
const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { ...o, timeZone: 'UTC' }).format(new Date(toMs(d)));
export const short = (d: string) => fmt(d, { month: 'short', day: 'numeric' });
export const withDay = (d: string) => fmt(d, { weekday: 'short', month: 'short', day: 'numeric' });
export const longDay = (d: string) => fmt(d, { weekday: 'long', month: 'long', day: 'numeric' });
export const dayNum = (d: string) => fmt(d, { weekday: 'short' }) + ' ' + +d.slice(8, 10);
export const monthName = (d: string) => fmt(d, { month: 'long' });
export const monthYear = (d: string) => fmt(d, { month: 'long', year: 'numeric' });
export const shortMonthYear = (d: string) => fmt(d, { month: 'short', year: 'numeric' });
export const weekday = (d: string) => new Date(toMs(d)).getUTCDay();
export const range = (a: string, b: string) => a === b ? short(a) : a.slice(0, 7) === b.slice(0, 7) ? `${short(a)} to ${+b.slice(8, 10)}` : `${short(a)} to ${short(b)}`;
export function clock(t: string): string {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}:${two(m)} ${h < 12 ? 'AM' : 'PM'}`;
}
export const months = (d: string, n: number) => { const y = +d.slice(0, 4), m = +d.slice(5, 7) - 1 + n; return iso(y + Math.floor(m / 12), ((m % 12) + 12) % 12 + 1, 1); };
export const daysIn = (d: string) => new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7), 0)).getUTCDate();
