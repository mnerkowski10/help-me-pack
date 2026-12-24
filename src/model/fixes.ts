// Ways to make a bag close. Every fix is a real change to the lists or the bag, and its effect is measured, not assumed.
import type { Bag, Fix, Item, Patch, Person, State, Trip } from './types';
import { BAGS, KINDS, bareName, tileName } from './catalog';
import { bad, bagFit as rawFit, bagOf, knowing, liters, type Fit, type Know } from './fit';
import { newId, own, people as tripPeople } from './trip';
import { outfits, suggest } from './list';
import { tripDays } from './trip';

const patchItems = (items: Item[], patches: Patch[], dir: 'to' | 'from') =>
  items.map(i => { const p = patches.filter(x => x.id === i.id); return p.length ? Object.assign({}, i, ...(dir === 'to' ? p : [...p].reverse()).map(x => x[dir])) : i; });

export function applyFix(t: Trip, f: Fix): Trip {
  return {
    ...t, items: patchItems(t.items, f.patches, 'to'), laundry: f.laundry ? true : t.laundry,
    bags: f.bag ? t.bags.map(b => b.id === f.bagId ? { ...b, ...f.bag!.to } : b) : t.bags,
    fixes: [...t.fixes.filter(x => x.id !== f.id), f]
  };
}
export function undoFix(t: Trip, id: string): Trip {
  const f = t.fixes.find(x => x.id === id);
  if (!f) return t;
  return {
    ...t, items: patchItems(t.items, f.patches, 'from'), laundry: f.laundry ? false : t.laundry,
    bags: f.bag ? t.bags.map(b => b.id === f.bagId ? { ...b, ...f.bag!.from } : b) : t.bags,
    fixes: t.fixes.filter(x => x.id !== id)
  };
}
export type Option = Fix & { frees: number; solves: boolean; state: Fit['state'] };
const SHOES = ['sneaker', 'boot', 'dressshoe', 'runshoe'];
const WEAR = ['coat', 'jacket', 'sweater', 'jeans'];
const setP = (i: Item, to: Partial<Item>): Patch => ({ id: i.id, to, from: Object.fromEntries(Object.keys(to).map(k => [k, (i as any)[k]])) as Partial<Item> });

/** Every fix worth offering for this bag, best first. */
export function options(s: State, t: Trip, bag: Bag, homeCC?: string): Option[] {
  const know = knowing(s, t.id), bagFit = (x: Trip, b: Bag, p: Person[]) => rawFit(x, b, p, know(b));
  const ps = tripPeople(s, t), before = bagFit(t, bag, ps), mine = bag.people.length ? bag.people : [];
  const of = (i: Item) => ps.find(p => p.id === i.pid), who = (i: Item) => of(i)?.name || '';
  const out: Option[] = [], many = mine.length > 1;
  const push = (f: Omit<Fix, 'id' | 'bagId'>) => {
    const fix: Fix = { id: newId(), bagId: bag.id, ...f }, next = applyFix(t, fix), after = bagFit(next, next.bags.find(b => b.id === bag.id)!, ps);
    // a fix may never push another bag over
    if (next.bags.some(b => b.id !== bag.id && bad(bagFit(next, b, ps)) && !bad(bagFit(t, t.bags.find(x => x.id === b.id)!, ps)))) return;
    const frees = (before.used - after.used) + (after.cap - before.cap);
    if (frees < 0.4) return;
    out.push({ ...fix, frees, solves: !bad(after), state: after.state });
  };
  const name = (i: Item) => bareName(i.kind, i.custom ? i.name : undefined);
  const color = (i: Item) => i.custom ? undefined : KINDS[i.kind].color, art = (i: Item) => i.custom ? 'other' : KINDS[i.kind].art;
  const travel = t.mode === 'plane' ? 'on the plane' : t.mode === 'train' ? 'on the train' : 'in the car';
  const inBag = before.items;

  // wear the biggest shoes and the thickest layer
  for (const i of inBag) {
    const p = of(i); if (!p) continue;
    if (SHOES.includes(i.kind) && i.where === 'bag') {
      const on = t.items.find(x => x.pid === p.id && x.where === 'worn' && SHOES.includes(x.kind) && x.qty > 0);
      if (i.kind === 'runshoe' || i.kind === 'dressshoe') continue;
      push({ art: art(i), color: color(i), title: `Wear ${many ? own(p.name) : 'the'} ${name(i)} ${travel}`, done: `${many ? own(p.name) + ' ' + name(i) : cap(name(i))} go ${travel}`, detail: on ? `The ${name(on)} go in the bag` : undefined, patches: [setP(i, { where: 'worn', packed: false }), ...(on ? [setP(on, { where: 'bag', packed: false })] : [])] });
    }
    if (WEAR.includes(i.kind) && i.qty === 1) push({ art: art(i), color: color(i), title: `Wear ${many ? own(p.name) : 'the'} ${name(i)} ${travel}`, done: `${many ? own(p.name) + ' ' + name(i) : cap(name(i))} ${/s$/.test(name(i)) ? 'go' : 'goes'} ${travel}`, patches: [setP(i, { where: 'worn', packed: false })] });
  }
  // move the biggest things to a bag with room
  const target = t.bags.filter(b => b.id !== bag.id).map(b => bagFit(t, b, ps)).sort((a, b) => b.room - a.room)[0];
  if (target && target.room > 0) {
    const toName = target.bag.people.map(id => ps.find(p => p.id === id)?.name).filter(Boolean) as string[];
    const label = toName.length ? own(toName.join(' and ')) + ' bag' : 'the other bag';
    const big = inBag.map(i => ({ i, l: i.qty * liters(i, of(i)) })).filter(x => x.l <= target.room && !['toothbrush', 'washbag', 'diapers'].includes(x.i.kind)).sort((a, b) => b.l - a.l);
    const enough = [...big].reverse().find(x => x.l >= before.out);
    for (const x of [enough, big[0]].filter((x, i, a) => x && a.indexOf(x) === i) as typeof big)
      push({ art: art(x.i), color: color(x.i), title: `Move the ${x.i.qty > 1 && !x.i.custom ? tileName(x.i.kind).toLowerCase().replace(/^t-shirt/, 'T-shirt') : name(x.i)} to ${label}`, done: `${cap(name(x.i))} moved to ${label}`, patches: [setP(x.i, { bagId: target.bag.id, packed: false })] });
  }
  // take one fewer
  for (const i of inBag) if (i.qty >= 2 && ['sweater', 'jeans', 'pants', 'tee', 'longtee', 'pj', 'shorts'].includes(i.kind)) {
    push({ art: art(i), color: color(i), title: `Take one fewer ${singular(i)}${many ? ` for ${who(i)}` : ''}`, done: `One fewer ${singular(i)}`, detail: `${i.qty - 1}, not ${i.qty}`, patches: [setP(i, { qty: i.qty - 1 })] });
  }
  // wash on the way
  if (!t.laundry && outfits(tripDays(t), true) < outfits(tripDays(t), false)) {
    const wash = suggest(s, { ...t, laundry: true }, homeCC), patches: Patch[] = [];
    for (const i of t.items) { const w = wash.find(x => x.id === i.id); if (w && w.qty < i.base && i.qty > 1) { const q = Math.max(1, i.qty - (i.base - w.qty)); if (q < i.qty) patches.push(setP(i, { qty: q, base: w.qty, reasons: w.reasons })); } }
    if (patches.length) push({ art: 'soap', title: 'Do laundry halfway', done: 'You’ll do laundry halfway', detail: 'Everyone packs less', patches, laundry: true });
  }
  // a bigger bag
  const order = ['backpack', 'carryon', 'medium', 'large'] as const, at = order.indexOf(bag.type);
  if (at < order.length - 1) { const n = order[at + 1]; push({ art: '@bag:' + n, title: `Use a ${n === 'carryon' ? 'carry-on' : n + ' suitcase'}`, done: `Now a ${n === 'carryon' ? 'carry-on' : n + ' suitcase'}`, detail: `It holds ${BAGS[n].liters} L`, patches: [], bag: { from: { type: bag.type, liters: bag.liters }, to: { type: n, liters: BAGS[n].liters } } }); }

  const rank = (o: Option) => (o.solves ? 0 : 100) + (o.bag ? 50 : 0) + (o.laundry ? 20 : 0) + (o.patches[0]?.to.where === 'worn' ? 0 : o.patches[0]?.to.bagId ? 5 : 10) + (o.solves ? o.frees * 0.1 : -o.frees);
  const best = out.sort((a, b) => rank(a) - rank(b)), kept: Option[] = [], used = new Map<string, number>();
  for (const o of best) {
    const type = o.bag ? 'bag' : o.laundry ? 'wash' : o.patches[0].to.where === 'worn' ? 'wear' : o.patches[0].to.bagId ? 'move' : 'less', n = used.get(type) || 0;
    if (n >= 2) continue;
    used.set(type, n + 1); kept.push(o);
  }
  return kept.slice(0, 7);
}
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const singular = (i: Item) => KINDS[i.kind].one;

/** Tries several fixes together and says what really happens. Fixes that touch the same item don't clash: the first one wins. */
export function together(t: Trip, bag: Bag, picked: Fix[], ps: Person[], know?: Know): { trip: Trip; fit: Fit; used: Fix[] } {
  let trip = t; const touched = new Set<string>(), used: Fix[] = [];
  // Laundry rewrites many counts, so it goes first and single changes land on top of it.
  for (const f of [...picked].sort((a, b) => Number(!!b.laundry) - Number(!!a.laundry))) {
    const patches = f.patches.filter(p => !touched.has(p.id)).map(p => { const i = trip.items.find(x => x.id === p.id)!; const to = p.to.qty !== undefined && !f.laundry ? { ...p.to, qty: Math.max(1, i.qty - 1) } : p.to; return setP(i, to); });
    if (!f.laundry) f.patches.forEach(p => touched.add(p.id));
    const g: Fix = { ...f, patches }; trip = applyFix(trip, g); used.push(g);
  }
  return { trip, fit: rawFit(trip, trip.bags.find(b => b.id === bag.id)!, ps, know?.(bag)), used };
}
export const fixesFor = (t: Trip, bagId: string) => t.fixes.filter(f => f.bagId === bagId);
export { bagOf };
