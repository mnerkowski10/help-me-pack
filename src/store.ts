import { useEffect, useState } from 'preact/hooks';
import type { Item, Person, State, Trip } from './model/types';
import { today } from './model/dates';

/** Where the app keeps its data. Swap this one object when the app moves into a store build. */
export const disk = {
  read: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  write: (k: string, v: string) => { try { localStorage.setItem(k, v); return true; } catch { return false; } }
};
const KEY = 'help-me-pack', BACK = 'help-me-pack.previous';
export const regionCC = (): string | undefined => { try { return new Intl.Locale(navigator.language).region || (/^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Boise|Detroit|Anchorage)/.test(Intl.DateTimeFormat().resolvedOptions().timeZone) ? 'US' : undefined); } catch { return undefined; } };
const fresh = (): State => ({ v: 1, people: [], trips: [], units: ['US', 'LR', 'KY', 'BS', 'BZ', 'PW', undefined].includes(regionCC()) ? 'F' : 'C' });

/** Checks a saved copy before trusting it. Returns undefined when it isn't ours or is damaged. */
export function parse(raw: string | null): State | undefined {
  if (!raw) return undefined;
  try {
    const s = JSON.parse(raw);
    if (s?.v !== 1 || !Array.isArray(s.people) || !Array.isArray(s.trips)) return undefined;
    if (!s.people.every((p: any) => typeof p?.id === 'string' && typeof p.name === 'string' && typeof p.age === 'number' && p.bag?.liters > 0)) return undefined;
    if (!s.trips.every((t: any) => typeof t?.id === 'string' && Array.isArray(t.items) && Array.isArray(t.stops) && Array.isArray(t.bags) && Array.isArray(t.people) && Array.isArray(t.fixes) && Array.isArray(t.reviewed))) return undefined;
    return { ...s, units: s.units === 'C' ? 'C' : 'F' };
  } catch { return undefined; }
}
let state: State = parse(disk.read(KEY)) || parse(disk.read(BACK)) || fresh();
let saveFailed = false;
const subs = new Set<() => void>();
const tell = () => subs.forEach(f => f());
export const get = () => state;
export const isFull = () => saveFailed;
export function set(fn: (s: State) => State) {
  const next = fn(state);
  if (next === state) return;
  const old = disk.read(KEY);
  if (parse(old)) disk.write(BACK, old!);
  state = next;
  saveFailed = !disk.write(KEY, JSON.stringify(state));
  tell();
}
export function replaceAll(s: State) { set(() => s); }
export function wipe() { state = fresh(); disk.write(KEY, JSON.stringify(state)); disk.write(BACK, ''); tell(); }
/** Another tab changed something: take it over, so two open tabs never fight. */
if (typeof window !== 'undefined') window.addEventListener('storage', e => { if (e.key === KEY) { const s = parse(e.newValue); if (s) { state = s; tell(); } } });

export function useStore(): State {
  const [, bump] = useState(0);
  useEffect(() => { const f = () => bump(n => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
  return state;
}
export const setTrip = (id: string, fn: (t: Trip, s: State) => Trip) => set(s => ({ ...s, trips: s.trips.map(t => t.id === id ? fn(t, s) : t) }));
export const setPerson = (id: string, o: Partial<Person>) => set(s => ({ ...s, people: s.people.map(p => p.id === id ? { ...p, ...o } : p) }));
export const setItem = (tid: string, iid: string, o: Partial<Item> | ((i: Item) => Partial<Item>)) => setTrip(tid, t => ({ ...t, items: t.items.map(i => i.id === iid ? { ...i, ...(typeof o === 'function' ? o(i) : o) } : i) }));

/** "Today" can be moved in tests with ?today=2027-04-10 on a development build. */
export const now = (): string => (globalThis as any).__today || today();
