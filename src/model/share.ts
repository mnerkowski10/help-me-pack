// A copy of one list, carried whole inside a link. Nothing is stored anywhere, so a sent copy can't be taken back.
import type { Group, Item, Person, Trip } from './types';
import { KINDS, GROUPS } from './catalog';
import { live, tripDays, tripName } from './trip';

export type Copy = {
  from: string; days: number; place: string; start?: string; end?: string;
  person?: { age: number; cut: 'w' | 'm'; top: string; bottom: string; shoe: string };
  items: { kind: string; qty: number; name?: string; size?: 'small' | 'medium' | 'large'; group?: Group; day?: boolean }[];
};
export type ShareOpts = { medicine: boolean; sizes: boolean; dates: boolean };
export function makeCopy(t: Trip, p: Person, o: ShareOpts, age: number): Copy {
  const items = live(t).filter(i => i.pid === p.id && (o.medicine || !KINDS[i.kind]?.private && !/medic|pill|tablet|prescription|inhaler|insulin/i.test(i.name || '')));
  return {
    from: p.name, days: tripDays(t), place: tripName(t), ...(o.dates ? { start: t.start, end: t.end } : {}),
    ...(o.sizes ? { person: { age, cut: p.cut, top: p.top, bottom: p.bottom, shoe: p.shoe } } : {}),
    items: items.map(i => ({ kind: i.kind, qty: i.qty, ...(i.custom ? { name: i.name, size: i.custom.size, group: i.custom.group } : {}), ...(i.where === 'day' ? { day: true } : {}) }))
  };
}
const b64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s: string) => new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
export function encode(c: Copy): string {
  return b64(JSON.stringify([1, c.from, c.days, c.place, c.start || 0, c.end || 0, c.person ? [c.person.age, c.person.cut, c.person.top, c.person.bottom, c.person.shoe] : 0,
    c.items.map(i => i.name ? [i.kind, i.qty, i.day ? 1 : 0, i.name, i.size, GROUPS.indexOf(i.group!)] : i.day ? [i.kind, i.qty, 1] : [i.kind, i.qty])]));
}
const text = (x: unknown, max: number) => typeof x === 'string' ? x.slice(0, max) : '';
const num = (x: unknown, lo: number, hi: number) => typeof x === 'number' && isFinite(x) ? Math.min(hi, Math.max(lo, Math.round(x))) : lo;
/** Reads a link from outside, so every field is checked before it is used. */
export function decode(s: string): Copy | undefined {
  try {
    if (s.length > 20000) return undefined;
    const a = JSON.parse(unb64(s));
    if (!Array.isArray(a) || a[0] !== 1 || !Array.isArray(a[7])) return undefined;
    const day = (d: unknown) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : undefined;
    const p = Array.isArray(a[6]) ? { age: num(a[6][0], 0, 110), cut: a[6][1] === 'w' ? 'w' as const : 'm' as const, top: text(a[6][2], 12), bottom: text(a[6][3], 12), shoe: text(a[6][4], 12) } : undefined;
    const items = a[7].slice(0, 120).flatMap((x: any) => {
      if (!Array.isArray(x)) return [];
      if (x[3]) return [{ kind: 'custom', qty: num(x[1], 1, 30), day: !!x[2], name: text(x[3], 40), size: (['small', 'medium', 'large'].includes(x[4]) ? x[4] : 'small') as 'small', group: GROUPS[num(x[5], 0, GROUPS.length - 1)] }];
      return Object.prototype.hasOwnProperty.call(KINDS, x[0]) ? [{ kind: x[0] as string, qty: num(x[1], 1, 60), day: !!x[2] }] : [];
    });
    return items.length ? { from: text(a[1], 30) || 'A friend', days: num(a[2], 1, 120), place: text(a[3], 40), start: day(a[4]), end: day(a[5]), person: p, items } : undefined;
  } catch { return undefined; }
}
/** Refits a copied list to another number of days: clothes you change daily follow the days, everything else stays. */
export function refit(items: Copy['items'], fromDays: number, toDays: number): Copy['items'] {
  const daily = new Set(['tee', 'longtee', 'shirt', 'briefs', 'socks', 'jeans', 'pants', 'shorts', 'bra', 'runclothes', 'diapers']);
  const k = Math.max(1, toDays - 1) / Math.max(1, fromDays - 1);
  return items.map(i => daily.has(i.kind) ? { ...i, qty: Math.max(1, Math.round(i.qty * k)) } : i);
}
export function toItems(c: Copy, pid: string, toDays: number): Item[] {
  return refit(c.items, c.days, toDays).map((i, n) => {
    const k = KINDS[i.kind], day = i.day || k?.group === 'Day bag';
    return { id: i.name ? `${pid}:c${n}` : `${pid}:${i.kind}`, pid, kind: i.kind, ...(i.name ? { name: i.name, custom: { size: i.size!, group: i.group! } } : {}), qty: i.qty, base: i.qty, rec: i.qty, where: day ? 'day' : ['sneaker', 'coat'].includes(i.kind) ? 'worn' : 'bag', packed: false, important: k?.important, last: k?.last, reasons: [{ art: 'undo', text: `From ${c.from}’s list` }] } as Item;
  });
}
