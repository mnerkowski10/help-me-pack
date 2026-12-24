import type { ComponentChildren } from 'preact';
import { get, now, regionCC, set, setTrip } from '../store';
import { allFits, bad, bagOf, knowing, shoppingBag, type Fit, type Know } from '../model/fit';
import { changes, makeLists } from '../model/list';
import { addDays } from '../model/dates';
import { checkable, count, newId, own, people, stopDates, tripName } from '../model/trip';
import { sceneFor, type CaseShape, type Piece, type SceneKind } from '../art';
import { KINDS } from '../model/catalog';
import type { Bag, Item, Person, State, Stop, Trip } from '../model/types';
import { stopWx, toF } from '../model/weather';
import { bagName } from '../ui/kit';

export const findTrip = (id?: string) => get().trips.find(t => t.id === id);
export const cc = () => regionCC();

export function sceneKind(s: Stop): SceneKind {
  const a = s.activities, w = stopWx(s);
  if (a.includes('snow') || (w && toF(w.hi) < 34)) return 'snow';
  if (a.includes('beach') || a.includes('boat')) return 'coast';
  if (a.includes('hike') || a.includes('camp')) return 'mountains';
  if (a.includes('city') || a.includes('museum') || a.includes('work')) return 'city';
  return 'town';
}
export const sceneOf = (s: Stop) => { const k = sceneKind(s); return { inner: sceneFor(s.place.name, s.place.cc, k), kind: k }; };

export function newTrip(from?: Trip): string {
  const s = get(), id = newId();
  const old = s.trips.find(t => t.status === 'draft');
  if (!from && old) return old.id;
  const ps = s.people.filter(p => !p.gone), who = from ? from.people.filter(x => ps.some(p => p.id === x)) : ps.map(p => p.id);
  const t: Trip = {
    id, status: 'draft', people: who, bags: [], leaveTime: from?.leaveTime || '09:00', backTime: from?.backTime || '17:00', mode: from?.mode || 'plane', overnight: from?.overnight || false,
    stops: from ? from.stops.map(x => ({ id: newId(), place: x.place, nights: x.nights, activities: x.activities })) : [], styles: from ? Object.fromEntries(who.map(p => [p, from.styles[p]]).filter(x => x[1])) : {},
    laundry: from?.laundry || false, shopping: from?.shopping || 0, reminder: from?.reminder || '3h', items: [], fixes: [], reviewed: [], made: Date.now(), name: from?.name
  };
  t.bags = defaultBags(s.people, who, from?.bags);
  set(x => ({ ...x, trips: [...x.trips.filter(y => y.status !== 'draft' || from === undefined), t] }));
  return id;
}
/** One bag each from everyone's usual bag, with people who share put together. */
export function defaultBags(all: Person[], who: string[], from?: Bag[]): Bag[] {
  const kept = (from || []).map(b => ({ ...b, people: b.people.filter(p => who.includes(p)) })).filter(b => b.people.length);
  const out: Bag[] = kept.map(b => ({ ...b }));
  const home = (id: string) => out.find(b => b.people.includes(id));
  for (const id of who) {
    const p = all.find(x => x.id === id);
    if (!p || home(id) || (p.shareWith && who.includes(p.shareWith))) continue;
    out.push({ id: newId(), type: p.bag.type, liters: p.bag.liters, opens: p.bag.opens, people: [id] });
  }
  for (const id of who) { if (home(id)) continue; const p = all.find(x => x.id === id)!, b = home(p.shareWith!); b ? b.people.push(id) : out.push({ id: newId(), type: p.bag.type, liters: p.bag.liters, people: [id] }); }
  return out;
}
export const planOk = (t: Trip) => ({ who: t.people.length > 0, when: !!t.start && !!t.end, where: t.stops.length > 0 });
/** The first-trip question is only for people we know nothing about. */
export const toAsk = (t: Trip) => people(get(), t).filter(p => !p.always && !get().trips.some(x => x.id !== t.id && x.listed && x.people.includes(p.id)));
export function finishPlan(id: string) { setTrip(id, (t, s) => ({ ...makeLists(s, t, cc()), status: 'active' })); }
export const tripChanges = (t: Trip) => changes(get(), t, cc());

export type View = { know: Know; s: State; t: Trip; ps: Person[]; fits: Fit[]; over?: Fit; shop?: Fit; left: number; all: number };
export function view(t: Trip): View {
  const s = get(), ps = people(s, t), know = knowing(s, t.id), fits = allFits(t, ps, know), c = count(checkable(t));
  return { know, s, t, ps, fits, over: fits.filter(bad).sort((a, b) => b.share - a.share)[0], shop: t.shopping ? shoppingBag(fits.filter(f => !bad(f))) : undefined, left: c.all - c.done, all: c.all };
}
export const inBagOf = (t: Trip, i: Item) => bagOf(t, i);
export const whoseBag = (b: Bag, ps: Person[]) => own(bagName(b, ps)) + ' bag';
export const titleOf = tripName;

const ROLLS = ['white', 'teal', 'red', 'navy', 'grey', 'olive', 'pink', 'yellow'];
/** Turns a list into pieces for the open-suitcase picture. Packed things are solid, the rest are outlines. */
export function pieces(items: Item[], allSolid = false): Piece[] {
  const out: Piece[] = []; let n = 0;
  for (const i of items) {
    const k = KINDS[i.kind], type = i.custom ? 'pouch' as const : k.piece;
    if (!type) continue;
    const many = Math.max(1, Math.ceil(i.qty / (k?.per || 1)));
    for (let j = 0; j < Math.min(many, 14); j++) out.push({ k: type, c: ['tee'].includes(i.kind) ? ROLLS[n++ % ROLLS.length] : type === 'sock' ? ['white', 'grey', 'navy', 'pink'][j % 4] : i.custom ? 'yellow' : k.color || PIECE[i.kind] || 'teal', ghost: !allSolid && !i.packed });
  }
  return out;
}
const PIECE: Record<string, string> = { shirt: 'denim', sunscreen: 'yellow', firstaid: 'red', soap: 'denim', bugspray: 'olive', diapers: 'white', wipes: 'teal', flashlight: 'black' };
export const isUp = (t: Trip) => !!t.end && now() > t.end;
export const soon = (t: Trip) => !!t.start && now() >= addDays(t.start, -1) && now() <= t.start;
export const datesOf = stopDates;
export type Children = ComponentChildren;
export const shapeOf = (b?: { type: string; opens?: string }): CaseShape => !b ? 'half' : b.type === 'backpack' ? 'backpack' : b.opens === 'top' ? 'top' : 'half';
