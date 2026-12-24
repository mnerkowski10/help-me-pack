import type { Item, Person, Place, State, Stop, Trip } from './types';
import { addDays, between, today } from './dates';

let n = 0;
export const newId = () => Date.now().toString(36) + (n++).toString(36) + Math.random().toString(36).slice(2, 6);

export const tripDays = (t: Pick<Trip, 'start' | 'end'>) => t.start && t.end ? between(t.start, t.end) + 1 : 0;
export const tripNights = (t: Pick<Trip, 'start' | 'end'>) => Math.max(0, tripDays(t) - 1);
export const nightsToPlan = (t: Trip) => Math.max(0, tripNights(t) - (t.overnight ? 1 : 0));
export const nightsPlanned = (t: Pick<Trip, 'stops'>) => t.stops.reduce((s, x) => s + x.nights, 0);
export const nightsLeft = (t: Trip) => nightsToPlan(t) - nightsPlanned(t);
export function stopDates(t: Trip, stop: Stop): { from: string; to: string; days: string[] } | undefined {
  if (!t.start) return undefined;
  let d = addDays(t.start, t.overnight ? 1 : 0);
  for (const s of t.stops) {
    const to = addDays(d, s.nights);
    if (s.id === stop.id) return { from: d, to, days: Array.from({ length: s.nights + 1 }, (_, i) => addDays(d, i)) };
    d = to;
  }
}
/** After the dates or stops change, keep the nights adding up: extra nights go to the last stop, missing ones come off the end. */
export function balance(t: Trip): Stop[] {
  if (!t.stops.length) return t.stops;
  const total = nightsToPlan(t), stops = t.stops.map(s => ({ ...s }));
  if (stops.length === 1) { stops[0].nights = total; return stops; }
  let extra = nightsPlanned({ stops }) - total;
  for (let i = stops.length - 1; i >= 0 && extra > 0; i--) { const cut = Math.min(extra, Math.max(0, stops[i].nights - 1)); stops[i].nights -= cut; extra -= cut; }
  for (let i = stops.length - 1; i >= 0 && extra > 0; i--) { const cut = Math.min(extra, stops[i].nights); stops[i].nights -= cut; extra -= cut; }
  return stops;
}
export function tripName(t: Trip): string {
  if (t.name) return t.name;
  const names = t.stops.map(s => s.place.name);
  if (!names.length) return 'New trip';
  if (names.length === 1) return names[0];
  const cc = new Set(t.stops.map(s => s.place.cc)), c = t.stops[0].place.country;
  if (cc.size === 1 && c && !/^(United States|USA)/.test(c) && c.length <= 14) return c;
  const st = new Set(t.stops.map(s => s.place.admin));
  if (cc.size === 1 && st.size === 1 && t.stops[0].place.admin && t.stops[0].place.admin!.length <= 14) return t.stops[0].place.admin!;
  return names.length === 2 ? `${names[0]} and ${names[1]}` : `${names[0]} and more`;
}
export const listOf = (a: string[]) => a.length <= 1 ? a[0] || '' : a.length === 2 ? `${a[0]} and ${a[1]}` : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;
export const stopNames = (t: Trip) => listOf(t.stops.map(s => s.place.name));
export const own = (name: string) => name + '’s';

export const people = (s: State, t: Trip): Person[] => t.people.map(id => s.people.find(p => p.id === id)).filter(Boolean) as Person[];
export const live = (t: Trip): Item[] => t.items.filter(i => i.qty > 0 && !i.removed);
/** Things that need a check mark. What you wear out the door doesn't. */
export const checkable = (t: Trip) => live(t).filter(i => i.where !== 'worn');
export const count = (items: Item[]) => ({ done: items.filter(i => i.packed).length, all: items.length });
export const ageNow = (p: Person, now = today()) => p.age + Math.max(0, Math.floor(between(p.ageOn, now) / 365.25));

export type When = 'later' | 'today' | 'away' | 'home';
export function when(t: Trip, now = today()): When {
  if (!t.start || !t.end) return 'later';
  if (now < t.start) return 'later';
  if (now === t.start) return 'today';
  return now <= t.end ? 'away' : 'home';
}
export function countdown(t: Trip, now = today()): string {
  const w = when(t, now);
  if (w === 'today') return 'You leave today';
  if (w === 'away') return `Day ${between(t.start!, now) + 1} of ${tripDays(t)}`;
  if (w === 'home') return 'You’re home';
  const d = between(now, t.start!);
  return d === 1 ? 'You leave tomorrow' : `${d} days to go`;
}
export const abroad = (t: Trip, home?: Place, guess?: string) => { const cc = home?.cc || guess; return t.stops.some(s => s.place.cc && cc && s.place.cc !== cc); };
/** State or country, whichever tells you it's the right town. */
export const whereIs = (p: Place, home?: Place) => (home?.cc && home.cc === p.cc && p.admin && p.admin !== p.name ? p.admin : p.country !== p.name ? p.country : '') || '';
export const placeLine = (p: Place) => [p.admin && p.admin !== p.name ? p.admin : '', p.country].filter(Boolean).join(', ');
