import { describe, expect, it } from 'vitest';
import { F, june, nora, otis, person, state, stop, theo, trip, wx } from './sample';
import { KINDS, SHARED, guessSizes, sizeLists, itemName, KID_SIZES } from '../src/model/catalog';
import { allFits, bad, bagFit, chartSize, down, learnedFor, liters, marks, shownUsed, up } from '../src/model/fit';
import { applyChanges, changes, makeLists, onlyLearned, outfits, plan, suggest, syncPeople } from '../src/model/list';
import { applyFix, options, together, undoFix } from '../src/model/fixes';
import { context, learned, usuals } from '../src/model/learn';
import { balance, checkable, live, nightsLeft, stopDates, tripDays, tripName, whereIs } from '../src/model/trip';
import { decode, encode, makeCopy, refit, toStops } from '../src/model/share';
import { googleLink, icsFile, momentKey, reminderAt } from '../src/model/reminder';
import { rainWords, rankPlaces, summarize, usualArt, usualWeather, dayArt, daysArt, stopWx } from '../src/model/weather';
import { needsAdapter } from '../src/data/plugs';
import { hasArt } from '../src/art';
import { outfitsFor, tips } from '../src/model/wear';
import { addDays, between, clock, range, months } from '../src/model/dates';
import { sceneKind } from '../src/model/scene';
import type { State, Trip } from '../src/model/types';

const get = (t: Trip, id: string) => t.items.find(i => i.id === id);
const made = () => { const s = state(); const t = makeLists(s, s.trips[0]); return { s: { ...s, trips: [t] }, t }; };

describe('catalog', () => {
  it('has a volume, a picture and names for everything', () => {
    for (const [k, v] of Object.entries(KINDS)) {
      expect(liters({ kind: k }), k).toBeGreaterThan(0); expect(hasArt(v.art), v.art).toBe(true);
      expect(itemName(k, 1)).toMatch(/^[1A-Z]/); expect(itemName(k, 2)).toMatch(k === 'medicine' ? /^Medicine/ : /^2 /);
    }
  });
  it('guesses only sizes that can be picked', () => {
    for (let a = 0; a < 90; a++) for (const c of ['w', 'm'] as const) { const g = guessSizes(a, c), l = sizeLists(a, c); expect(l.top, `${a}`).toContain(g.top); expect(l.bottom, `${a}`).toContain(g.bottom); expect(l.shoe, `${a} ${g.shoe}`).toContain(g.shoe); }
  });
});

describe('fit', () => {
  const bagOf = (liters: number) => ({ id: 'b', type: 'carryon' as const, liters, people: ['n'] });
  const big = (qty: number) => ({ id: 'n:c', pid: 'n', kind: 'custom', name: 'x', custom: { size: 'large' as const, group: 'Extras' as const }, qty, base: qty, rec: qty, where: 'bag' as const, packed: false, reasons: [] });
  const at = (share: number) => bagFit({ bags: [bagOf(5.5 / share)], items: [big(1)] }, bagOf(5.5 / share), [nora]);
  it('adds up liters and keeps the lines from the research', () => {
    const { s, t } = made();
    for (const f of allFits(t, s.people)) { const sum = f.items.reduce((a, i) => a + i.qty * liters(i, s.people.find(p => p.id === i.pid)), 0); expect(f.used).toBeCloseTo(sum); expect(f.share).toBeCloseTo(sum / f.bag.liters); }
    expect(at(0.64).state).toBe('fits'); expect(at(0.66).state).toBe('snug'); expect(at(0.79).state).toBe('snug'); expect(at(0.81).state).toBe('risky'); expect(at(0.99).state).toBe('risky'); expect(at(1.01).state).toBe('over');
    const m = marks(); expect(m.fits).toBeCloseTo(0.65, 2); expect(m.over).toBeCloseTo(1, 2); expect(m.snug).toBeLessThan(0.88);
  });
  it('never shows room in a bag that may not close, or a won’t-close bag as below its size', () => { for (let x = 0.3; x < 1.6; x += 0.01) { const f = at(x); if (bad(f)) { expect(f.room).toBe(0); expect(f.out).toBeGreaterThan(0); } else expect(f.out).toBe(0); if (f.state === 'over') expect(shownUsed(f)).toBeGreaterThanOrEqual(f.bag.liters); } });
  it('matches the research’s numbers for the sample family’s sizes', () => {
    expect(liters({ kind: 'tee' }, theo)).toBeCloseTo(0.91); expect(liters({ kind: 'tee' }, nora)).toBeCloseTo(0.8 * 0.85); expect(liters({ kind: 'jeans' }, theo)).toBeCloseTo(2.6);
    expect(liters({ kind: 'sneaker' }, theo)).toBeCloseTo(5.0 * 1.15, 0); expect(liters({ kind: 'boot' }, theo)).toBeCloseTo(liters({ kind: 'sneaker' }, theo) * 1.5); expect(liters({ kind: 'washbag' }, theo)).toBeCloseTo(2.5 * 1.15);
    expect(liters({ kind: 'sweater', knit: 'thin' }, theo)).toBeCloseTo(1.82); expect(liters({ kind: 'sweater' }, { ...theo, knit: 'thin' })).toBeCloseTo(1.82); expect(liters({ kind: 'sweater' }, theo)).toBeCloseTo(3.19);
  });
  it('finds every size on the charts, for every age', () => {
    for (let a = 0; a < 90; a++) for (const cut of ['w', 'm'] as const) { const l = sizeLists(a, cut); for (const top of l.top) for (const shoe of [l.shoe[0], l.shoe[l.shoe.length - 1]]) for (const bottom of l.bottom) for (const k of ['tee', 'jeans', 'boot']) { const n = liters({ kind: k }, { age: a, cut, top, bottom, shoe }); expect(n).toBeGreaterThan(0.1); expect(n).toBeLessThan(16); } for (const shoe of l.shoe) expect(liters({ kind: 'sneaker' }, { age: a, cut, top: l.top[0], bottom: l.bottom[0], shoe })).toBeGreaterThan(0.25); }
    expect(chartSize('8', 'bottom', 'w', false).size).toBe('M'); expect(chartSize('8', 'bottom', 'w', true).size).toBe('8'); expect(chartSize('34', 'bottom', 'm', false).size).toBe('L'); expect(chartSize('Girls 12', 'bottom', 'w', false).size).toBe('12');
  });
  it('grows with size', () => { const up1 = (l: string[], f: (x: string) => number) => l.reduce((a, x) => { expect(f(x), x).toBeGreaterThanOrEqual(a - 0.011); return f(x); }, 0); up1(KID_SIZES, x => liters({ kind: 'tee' }, { ...otis, top: x })); up1(sizeLists(5, 'm').shoe, x => liters({ kind: 'sneaker' }, { ...otis, shoe: x })); up1(sizeLists(30, 'w').shoe, x => liters({ kind: 'sneaker' }, { ...nora, shoe: x })); up1(sizeLists(30, 'm').bottom, x => liters({ kind: 'jeans' }, { ...theo, bottom: x })); });
  it('rounds', () => { expect(up(3.1)).toBe(4); expect(up(0)).toBe(1); expect(down(5.9)).toBe(5); });
  it('learns from how a bag closed', () => {
    const t = (how: 'room' | 'just' | 'no', share: number) => trip({ id: how, closed: { bn: { share, how } } });
    expect(learnedFor(state([trip()]), ['n'])).toBeUndefined(); expect(marks(learnedFor(state([t('just', 0.97)]), ['n'])).snug).toBeGreaterThan(marks().snug); expect(marks(learnedFor(state([t('no', 0.7)]), ['n'])).over).toBeLessThan(marks().over); expect(learnedFor(state([t('no', 0.7)]), ['t'])).toBeUndefined();
  });
  it('leaves out what is worn or in the day bag', () => { const { s, t } = made(); expect(allFits(t, s.people).flatMap(f => f.items).every(i => i.where === 'bag')).toBe(true); });
});

describe('lists', () => {
  it('matches the outfit count in the design', () => { expect(outfits(10, true)).toBe(5); expect(outfits(10, false)).toBe(9); expect(outfits(3, true)).toBe(2); expect(outfits(1, false)).toBe(1); expect(outfits(30, true)).toBe(7); });
  it('gives the Portugal family a sensible list', () => {
    const { t } = made();
    expect(get(t, 'n:passport')).toMatchObject({ where: 'day', important: true }); expect(get(t, 'n:adapter')).toBeTruthy(); expect(get(t, 'n:swimsuit')).toBeTruthy(); expect(get(t, 't:trunks')).toBeTruthy();
    expect(get(t, 'o:teddy')).toBeTruthy(); expect(get(t, 't:teddy')).toBeUndefined(); expect(get(t, 'j:charger')).toBeUndefined(); expect(get(t, 'n:coat')).toBeUndefined();
    expect(get(t, 'n:jacket')).toBeTruthy(); expect(get(t, 'all:sunscreen')?.bagId).toBeTruthy(); expect(get(t, 'n:dress')).toBeTruthy(); expect(get(t, 't:shirt')).toBeTruthy();
    expect(t.items.every(i => i.reasons.length > 0)).toBe(true); expect(new Set(t.items.map(i => i.id)).size).toBe(t.items.length);
  });
  it('packs for the cold', () => {
    const s = state([trip({ stops: [stop('a', 'Breckenridge', 4, ['snow'], wx(28, 8, 0.4, 0.5), 'US', 'United States')], overnight: false, start: '2027-01-10', end: '2027-01-14' })]), t = makeLists(s, s.trips[0]);
    for (const k of ['coat', 'boot', 'gloves', 'warmhat', 'snowpants', 'baselayer']) expect(get(t, 'n:' + k), k).toBeTruthy();
    expect(get(t, 'n:coat')?.where).toBe('worn'); expect(get(t, 'n:shorts')).toBeUndefined(); expect(get(t, 'n:passport')).toBeUndefined(); expect(get(t, 'n:idcard')).toBeTruthy(); expect(get(t, 'j:idcard')).toBeUndefined();
  });
  it('packs for the heat', () => {
    const s = state([trip({ stops: [stop('a', 'Cancun', 9, ['beach', 'swim'], wx(90, 77, 0.3), 'MX', 'Mexico')], overnight: false })]), t = makeLists(s, s.trips[0]);
    expect(get(t, 'n:sweater')).toBeUndefined(); expect(get(t, 'n:jeans')).toBeUndefined(); expect(get(t, 'n:longtee')).toBeUndefined(); expect(get(t, 'n:shorts')!.qty).toBeGreaterThan(0); expect(get(t, 'n:adapter')).toBeUndefined();
  });
  it('light packs no more than normal, and normal no more than heavy', () => {
    for (const days of [2, 3, 5, 8, 14, 25]) for (const laundry of [true, false]) {
      const n = (['light', 'normal', 'heavy'] as const).map(st => { const t0 = trip({ laundry, end: addDays('2027-04-10', days - 1), styles: { n: st, t: st, j: st, o: st } }), s = state([t0]); return makeLists(s, t0).items.reduce((a, i) => a + i.qty * liters(i, s.people.find(p => p.id === i.pid)), 0); });
      expect(n[0], `${days}`).toBeLessThanOrEqual(n[1]); expect(n[1]).toBeLessThanOrEqual(n[2]);
    }
  });
  it('laundry never adds clothes', () => { for (const days of [5, 7, 10, 16]) { const a = trip({ laundry: true, end: addDays('2027-04-10', days - 1) }), b = { ...a, laundry: false }, s = state([a]); const A = makeLists(s, a), B = makeLists(s, b); for (const i of A.items) if (KINDS[i.kind].wearable) expect(i.qty, i.id + days).toBeLessThanOrEqual(get(B, i.id)?.qty ?? 99); } });
  it('works for every age, trip length and weather without odd numbers', () => {
    for (const age of [0, 1, 2, 3, 5, 8, 12, 13, 17, 30, 75]) for (const cut of ['w', 'm'] as const) for (const days of [1, 2, 4, 9, 30]) for (const [hi, lo] of [[95, 78], [70, 55], [45, 33], [15, -5]]) {
      const p = person({ id: 'x', name: 'X', age, cut, ageOn: '2027-04-10' }), t0 = trip({ people: ['x'], overnight: false, bags: [{ id: 'b', type: 'large', liters: 100, people: ['x'] }], end: addDays('2027-04-10', days - 1), stops: [stop('a', 'Here', days - 1, ['beach', 'hike', 'city', 'dinner', 'event', 'work', 'run', 'camp'], wx(hi, lo))] });
      const s = { ...state([t0]), people: [p] }, t = makeLists(s, t0);
      for (const i of t.items) { expect(Number.isInteger(i.qty), i.id).toBe(true); expect(i.qty).toBeGreaterThan(0); expect(i.qty).toBeLessThan(45); }
      const clothes = t.items.filter(i => ['tee', 'longtee', 'shirt'].includes(i.kind)).reduce((a, i) => a + i.qty, 0); expect(clothes).toBeGreaterThan(0);
      if (age >= 3) expect(get(t, 'x:briefs')!.qty).toBeGreaterThanOrEqual(outfits(days, true)); else expect(get(t, 'x:diapers')).toBeTruthy();
    }
  });
  it('shared things go to the grown-up’s bag with the most room', () => { const { s, t } = made(); const f = allFits(t, s.people).filter(x => x.bag.people.some(id => s.people.find(p => p.id === id)!.age >= 16)).sort((a, b) => b.room - a.room)[0]; expect(t.items.filter(i => i.pid === 'all' && i.where === 'bag').every(i => i.bagId === f.bag.id)).toBe(true); });
  it('drawn outfits only use what is on the list', () => { const { t } = made(); for (const st of t.stops) for (const p of t.people) for (const o of outfitsFor(t, p, st, stopWx(st)!)) { expect(o.items.length).toBeGreaterThan(1); expect(o.items.every(i => t.items.includes(i) && i.pid === p)).toBe(true); } });
});

describe('changes after the plan moves', () => {
  it('suggests nothing when nothing moved', () => { const { s, t } = made(); expect(changes(s, t)).toEqual([]); });
  it('a cold forecast adds warm things, and hand edits stay', () => {
    const { s, t } = made(); const edited = { ...t, items: t.items.map(i => i.id === 'n:longtee' ? { ...i, qty: i.qty + 2 } : i) };
    const cold = { ...edited, stops: edited.stops.map(x => ({ ...x, usual: wx(44, 34, 0.5) })) }, s2 = { ...s, trips: [cold] }, c = changes(s2, cold);
    expect(c.some(x => x.id === 'n:coat' && x.kind === 'add')).toBe(true);
    const done = applyChanges(s2, cold, c.map(x => x.id)); expect(get(done, 'n:coat')!.qty).toBe(1);
    const fresh = suggest(s2, cold).find(i => i.id === 'n:longtee')!; expect(get(done, 'n:longtee')!.qty).toBe(fresh.qty + 2); expect(changes(s2, done)).toEqual([]);
  });
  it('saying no is remembered', () => {
    const { s, t } = made(); const cold = { ...t, stops: t.stops.map(x => ({ ...x, usual: wx(44, 34, 0.5) })) }, s2 = { ...s, trips: [cold] };
    const no = applyChanges(s2, cold, []); expect(live(no).map(i => i.id + i.qty).sort()).toEqual(live(t).map(i => i.id + i.qty).sort()); expect(changes(s2, no)).toEqual([]);
  });
  it('a check mark comes off when more is needed', () => {
    const { s, t } = made(); const p = { ...t, items: t.items.map(i => ({ ...i, packed: true })), laundry: false }, s2 = { ...s, trips: [p] }, c = changes(s2, p), d = applyChanges(s2, p, c.map(x => x.id));
    expect(get(d, 't:tee')!.qty).toBeGreaterThan(get(t, 't:tee')!.qty); expect(get(d, 't:tee')!.packed).toBe(false); expect(get(d, 't:toothbrush')!.packed).toBe(true);
  });
  it('someone leaving the trip takes their list along, someone new gets one', () => {
    const { s, t } = made(); const less = syncPeople(s, { ...t, people: ['n', 't', 'j'] }); expect(less.items.some(i => i.pid === 'o')).toBe(false);
    const back = syncPeople(s, { ...less, people: t.people }); expect(back.items.filter(i => i.pid === 'o').length).toBe(t.items.filter(i => i.pid === 'o').length);
  });
});

describe('fixes', () => {
  const tight = () => { const s = state(); let t = trip({ laundry: false, bags: [{ id: 'bn', type: 'carryon', liters: 38, people: ['n'] }, { id: 'bt', type: 'carryon', liters: 24, people: ['t'] }, { id: 'bk', type: 'medium', liters: 65, people: ['j', 'o'] }], stops: trip().stops.map((x, i) => i ? x : { ...x, activities: ['beach', 'hike'] }) }); t = makeLists(s, t); return { s: { ...s, trips: [t] }, t, bag: t.bags[1] }; };
  it('every promise is what really happens, and undo puts everything back', () => {
    const { s, t, bag } = tight(), before = bagFit(t, bag, s.people); expect(bad(before)).toBe(true);
    const o = options(s, t, bag); expect(o.length).toBeGreaterThan(3);
    for (const f of o) { const n = applyFix(t, f), after = bagFit(n, n.bags.find(b => b.id === bag.id)!, s.people); expect(!bad(after), f.title).toBe(f.solves); expect((before.used - after.used) + (after.cap - before.cap)).toBeCloseTo(f.frees); const u = undoFix(n, f.id); expect(u.items).toEqual(t.items); expect(u.bags).toEqual(t.bags); expect(u.laundry).toBe(t.laundry); }
  });
  it('wearing the boots puts the walking shoes in the bag', () => { const { s, t, bag } = tight(), f = options(s, t, bag).find(x => /^Wear .*boots/.test(x.title))!; const n = applyFix(t, f); expect(get(n, 't:boot')!.where).toBe('worn'); expect(get(n, 't:sneaker')!.where).toBe('bag'); expect(f.frees).toBeLessThan(liters({ kind: 'boot' }, theo)); });
  it('several together are measured together', () => {
    const { s, t, bag } = tight(), o = options(s, t, bag).filter(x => !x.bag);
    for (let m = 1; m < 1 << o.length; m++) { const pick = o.filter((_, i) => m >> i & 1), r = together(t, bag, pick, s.people); expect(r.fit.used).toBeLessThanOrEqual(bagFit(t, bag, s.people).used + 1e-9); expect(r.trip.items.every(i => i.qty >= 1 && Number.isInteger(i.qty))).toBe(true); let u = r.trip; for (const f of [...r.used].reverse()) u = undoFix(u, f.id); expect(u.items).toEqual(t.items); }
  });
  it('never fixes one bag by breaking another', () => { const { s, t, bag } = tight(); for (const f of options(s, t, bag)) for (const b of t.bags) if (b.id !== bag.id && !bad(bagFit(t, b, s.people))) { const n = applyFix(t, f); expect(bad(bagFit(n, n.bags.find(x => x.id === b.id)!, s.people))).toBe(false); } });
});

// Made-up histories: the lists for each past trip come from the app itself, then someone edits, packs and wears.
type Past = { id: string; start: string; days?: number; hi: number; lo: number; acts?: any[]; people?: string[]; edit?: Record<string, number>; own?: Record<string, string>; unworn?: Record<string, number>; missed?: Trip['missed']; review?: boolean };
const plan1 = (id: string, start: string, days: number, hi: number, lo: number, acts: any[] = ['city'], ppl = ['n', 't', 'j', 'o']) => trip({ id, start, end: addDays(start, days - 1), overnight: false, laundry: false, people: ppl, stops: [stop('x' + id, 'Town ' + id, days - 1, acts, wx(hi, lo, 0.1), 'US', 'United States')] });
/** Lives through the trips one after another, so each list already knows the ones before. */
function live1(hist: Past[]): State {
  let s = state([]);
  for (const h of hist) {
    const t0 = plan1(h.id, h.start, h.days ?? 5, h.hi, h.lo, h.acts, h.people); s = { ...s, trips: [...s.trips, t0] };
    let t = makeLists(s, t0);
    for (const [id, q] of Object.entries(h.edit || {})) { const [pid, kind] = id.split(':'), i = get(t, id); t = { ...t, items: i ? t.items.map(x => x.id === id ? { ...x, qty: q || x.qty, removed: q === 0 } : x) : q ? [...t.items, { id, pid, kind, qty: q, base: 0, rec: 0, where: 'bag', packed: false, reasons: [] }] : t.items }; }
    for (const [name, pid] of Object.entries(h.own || {})) if (!get(t, `${pid}:c:${name.toLowerCase()}`)) t = { ...t, items: [...t.items, { id: `${pid}:c${h.id}${name}`, pid, kind: 'custom', name, custom: { size: 'medium', group: 'Extras' }, qty: 1, base: 0, rec: 0, where: 'bag', packed: false, reasons: [] }] };
    t = { ...t, status: 'done', finished: Date.parse(t.end!), missed: h.missed, reviewed: h.review === false ? [] : t.people, items: t.items.map(i => ({ ...i, packed: true, unworn: Math.min(i.qty, h.unworn?.[i.id] || 0) })) };
    s = { ...s, trips: s.trips.map(x => x.id === t.id ? t : x) };
  }
  return s;
}
const next1 = (s: State, days: number, hi: number, lo: number, acts: any[] = ['city'], ppl = ['n', 't', 'j', 'o'], start = '2027-05-10') => { const t0 = plan1('next', start, days, hi, lo, acts, ppl), S = { ...s, trips: [...s.trips.filter(x => x.id !== 'next'), t0] }; const t = makeLists(S, t0); return { t, s: { ...S, trips: S.trips.map(x => x.id === 'next' ? t : x) }, q: (id: string) => { const i = get(t, id); return i ? i.qty : 0; }, why: (id: string) => get(t, id)?.reasons[0]?.text }; };
const blank = (days: number, hi: number, lo: number, acts?: any[], ppl?: string[]) => next1(state([]), days, hi, lo, acts, ppl);

describe('learning', () => {
  it('someone who never wears the second jeans stops getting them', () => {
    const base = blank(8, 62, 45).q('t:jeans'); expect(base).toBeGreaterThanOrEqual(2);
    const s = live1([{ id: 'a', start: '2026-09-05', days: 8, hi: 63, lo: 46, unworn: { 't:jeans': 1 } }, { id: 'b', start: '2026-11-05', days: 8, hi: 60, lo: 44, unworn: { 't:jeans': 1 } }]), n = next1(s, 8, 62, 45);
    expect(n.q('t:jeans')).toBeLessThan(base); expect(n.q('t:jeans')).toBeGreaterThan(0); expect(n.why('t:jeans')).toMatch(/pack|wore|took/); expect(n.q('n:jeans')).toBe(blank(8, 62, 45).q('n:jeans'));
  });
  it('someone who always adds a hoodie below 60 gets it on cool trips and not on hot ones', () => {
    const H = { 'n:hoodie': 1 }, s = live1([{ id: 'a', start: '2026-03-05', hi: 55, lo: 40, edit: H }, { id: 'b', start: '2026-07-05', hi: 88, lo: 70 }, { id: 'c', start: '2026-10-20', hi: 57, lo: 42, edit: H }]);
    const cool = next1(s, 5, 54, 41), hot = next1(s, 5, 87, 70); expect(cool.q('n:hoodie')).toBe(1); expect(hot.q('n:hoodie')).toBe(0); expect(cool.why('n:hoodie')).toMatch(/stay under \d\d°/); expect(cool.q('t:hoodie')).toBe(0);
  });
  it('one odd trip does not swing the list', () => {
    const base = blank(6, 70, 55).q('t:tee'), ok = (id: string, start: string): Past => ({ id, start, days: 6, hi: 70, lo: 55 });
    const s = live1([ok('a', '2026-05-01'), ok('b', '2026-07-01'), ok('c', '2026-09-01'), { ...ok('d', '2026-11-01'), unworn: { 't:tee': 9, 't:jeans': 9, 't:sweater': 1, 't:longtee': 9 } }]), n = next1(s, 6, 70, 55);
    expect(Math.abs(n.q('t:tee') - base)).toBeLessThanOrEqual(1); expect(n.q('t:jeans')).toBeGreaterThan(0); expect(n.q('t:sweater')).toBe(1);
  });
  it('edits on the first trip already shape the second', () => {
    const base = blank(7, 75, 60), s = live1([{ id: 'a', start: '2026-12-01', days: 7, hi: 75, lo: 60, edit: { 't:tee': base.q('t:tee') + 3, 't:pj': 0, 't:pillow': 1 } }]), n = next1(s, 7, 75, 60);
    expect(n.q('t:tee')).toBeGreaterThan(base.q('t:tee')); expect(n.q('t:pj')).toBe(0); expect(n.q('t:pillow')).toBe(1); expect(n.why('t:pillow')).toBe('You brought it on your last trip');
  });
  it('edits count before the first trip has even happened', () => {
    const t0 = plan1('up', '2027-04-20', 7, 75, 60), s0 = state([t0]), t = makeLists(s0, t0), s = { ...s0, trips: [{ ...t, status: 'active' as const, items: t.items.map(i => i.id === 't:pj' ? { ...i, removed: true } : i) }] };
    expect(next1(s, 7, 75, 60).q('t:pj')).toBe(0);
  });
  it('brings back what they missed', () => {
    const s = live1([{ id: 'a', start: '2026-12-01', hi: 80, lo: 65, missed: [{ pid: 'j', key: 'umbrella' }, { pid: 'j', key: 'c:kite', name: 'Kite' }, { pid: 'j', key: 'socks' }] }]), n = next1(s, 5, 80, 65);
    expect(n.why('j:umbrella')).toBe('You missed it on your last trip'); expect(n.t.items.find(i => i.name === 'Kite')).toMatchObject({ pid: 'j', qty: 1 }); expect(n.q('j:socks')).toBeGreaterThanOrEqual(blank(5, 80, 65).q('j:socks'));
  });
  it('their own things come back, until left unused', () => {
    const s = live1([{ id: 'a', start: '2026-10-01', hi: 80, lo: 65, own: { Snorkel: 'n' } }]), n = next1(s, 5, 80, 65); expect(n.t.items.filter(i => i.name === 'Snorkel').length).toBe(1);
    const u = { ...s, trips: s.trips.map(t => ({ ...t, items: t.items.map(i => i.name === 'Snorkel' ? { ...i, unworn: 1 } : i) })) }; expect(next1(u, 5, 80, 65).t.items.some(i => i.name === 'Snorkel')).toBe(false);
  });
  it('winter trips say little about a beach week', () => {
    const cold = (id: string, start: string): Past => ({ id, start, hi: 30, lo: 15, acts: ['snow'], unworn: { 'n:tee': 9 } }), s = live1([cold('a', '2026-01-10'), cold('b', '2026-02-10'), cold('c', '2026-12-01')]);
    expect(next1(s, 7, 85, 72, ['beach']).q('n:tee')).toBe(blank(7, 85, 72, ['beach']).q('n:tee'));
  });
  it('long trips scale what short trips taught', () => {
    const s = live1([{ id: 'a', start: '2026-09-01', days: 4, hi: 75, lo: 60, unworn: { 't:tee': 1 } }, { id: 'b', start: '2026-11-01', days: 4, hi: 75, lo: 60, unworn: { 't:tee': 1 } }]);
    const four = next1(s, 4, 75, 60).q('t:tee'), eight = next1(s, 8, 75, 60).q('t:tee'); expect(eight).toBeGreaterThan(four); expect(eight).toBeLessThan(blank(8, 75, 60).q('t:tee'));
  });
  it('never drops a passport, and never leaves anyone short of underwear', () => {
    const u = { 'n:idcard': 1, 'n:briefs': 9, 'n:socks': 9, 'n:dress': 1 }, s = live1([{ id: 'a', start: '2026-03-01', hi: 70, lo: 55, acts: ['dinner'], unworn: u }, { id: 'b', start: '2026-09-01', hi: 70, lo: 55, acts: ['dinner'], unworn: u }, { id: 'c', start: '2026-12-01', hi: 70, lo: 55, acts: ['dinner'], unworn: u }]), n = next1(s, 5, 70, 55, ['dinner']), b = blank(5, 70, 55, ['dinner']);
    expect(b.q('n:dress')).toBe(1); expect(n.q('n:dress')).toBe(0); expect(n.q('n:idcard')).toBe(1); expect(n.q('n:briefs')).toBeGreaterThanOrEqual(b.q('n:briefs') - 1); expect(n.q('n:socks')).toBeGreaterThanOrEqual(b.q('n:socks') - 1);
    const p = trip({ id: 'pt' }), S = { ...s, people: s.people.map(x => ({ ...x, pins: { passport: 'never' as const } })), trips: [...s.trips, p] }; expect(suggest(S, p).some(i => i.id === 'n:passport')).toBe(true);
  });
  it('does what it is told: always, never and forget', () => {
    const s = live1([{ id: 'a', start: '2026-12-01', hi: 70, lo: 55, edit: { 't:pj': 0 } }]), who = (o: object) => ({ ...s, people: s.people.map(p => p.id === 't' ? { ...p, ...o } : p) }); expect(next1(s, 5, 70, 55).q('t:pj')).toBe(0);
    expect(next1(who({ pins: { pj: 'always' } }), 5, 70, 55).q('t:pj')).toBe(1); expect(next1(who({ forget: { pj: Date.parse('2027-01-01') } }), 5, 70, 55).q('t:pj')).toBe(1); expect(next1(who({ pins: { sweater: 'never' } }), 5, 70, 55).q('t:sweater')).toBe(0); expect(next1(who({ pins: { book: 'always' } }), 5, 70, 55).q('t:book')).toBe(1);
  });
  it('a finished trip updates a list that was already made', () => {
    const a = live1([{ id: 'a', start: '2027-04-01', hi: 70, lo: 55 }]), n = next1({ ...a, trips: a.trips.map(t => ({ ...t, status: 'active' as const, reviewed: [], finished: undefined })) }, 5, 70, 55); expect(n.q('t:pj')).toBe(1); expect(changes(n.s, n.t)).toEqual([]);
    const s = { ...n.s, trips: n.s.trips.map(t => t.id === 'a' ? { ...t, status: 'done' as const, finished: Date.now(), reviewed: t.people, items: t.items.map(i => i.id === 't:tee' ? { ...i, unworn: i.qty - 1 } : i) } : t) }; expect(changes(s, n.t).some(c => c.id === 't:tee' && c.kind === 'less')).toBe(true); expect(onlyLearned(s, n.t)).toBe(true);
  });
  it('what was dropped stays dropped while nobody asks for it', () => { const d = (id: string, start: string): Past => ({ id, start, hi: 70, lo: 55, acts: ['dinner'], unworn: { 'n:dress': 1 } }), s = live1([d('a', '2024-03-01'), d('b', '2024-06-01'), d('c', '2024-09-01'), d('d', '2025-06-01'), d('e', '2026-03-01'), d('f', '2026-12-01')]); expect(next1(s, 5, 70, 55, ['dinner']).q('n:dress')).toBe(0); const m = { ...s, trips: s.trips.map(t => t.id === 'f' ? { ...t, missed: [{ pid: 'n', key: 'dress' }] } : t) }; expect(next1(m, 5, 70, 55, ['dinner']).q('n:dress')).toBe(1); });
  const sumB = (n: ReturnType<typeof next1>, p: string) => ['jeans', 'pants', 'leggings', 'skirt'].reduce((a, k) => a + n.q(p + ':' + k), 0);
  it('the pants they wore take the place of the jeans they didn’t', () => {
    const one: Past = { id: 'a', start: '2026-12-01', days: 7, hi: 45, lo: 30, acts: ['city', 'dinner'], unworn: { 't:jeans': 9 } }, s = live1([one]), b = blank(7, 34, 24), n = next1(s, 7, 34, 24);
    expect(get(s.trips[0], 't:pants')!.qty).toBeGreaterThan(0); expect(b.q('t:pants')).toBe(0); expect(b.q('t:jeans')).toBe(2);
    expect(n.q('t:pants')).toBeGreaterThan(0); expect(n.q('t:jeans')).toBeLessThan(2); expect(sumB(n, 't')).toBeGreaterThan(0); expect(sumB(n, 't')).toBeLessThanOrEqual(2); expect(n.why('t:pants')).toBe('You wore these and not the jeans'); expect(plan(n.s, n.t).lessons.find(l => l.pid === 't' && l.key === 'jeans')!.l.reason!.text).toBe('You didn’t wear them last time');
    const two = next1(live1([{ ...one, id: 'z', start: '2026-10-20' }, one]), 7, 34, 24); expect(two.q('t:jeans')).toBeLessThanOrEqual(1); expect(two.q('t:pants')).toBeGreaterThanOrEqual(two.q('t:jeans'));
  });
  it('one of two sweaters left unworn is noticed, in the number or in words', () => {
    const n = next1(live1([{ id: 'a', start: '2026-12-01', days: 7, hi: 40, lo: 25, unworn: { 't:sweater': 1 } }]), 7, 38, 24); expect(blank(7, 38, 24).q('t:sweater')).toBe(2); expect(n.q('t:sweater')).toBe(1); expect(n.why('t:sweater')).toBe('Last time you packed 2 and wore 1');
    const far = next1(live1([{ id: 'a', start: '2024-12-05', days: 9, hi: 44, lo: 32, unworn: { 't:sweater': 1 } }]), 9, 34, 22); expect(far.q('t:sweater')).toBe(2); expect(get(far.t, 't:sweater')!.reasons.some(r => /wore 1 of 2/.test(r.text))).toBe(true);
  });
  it('never leaves anyone without something for their legs', () => { for (const pins of [{ jeans: 'never' }, { pants: 'never' }, { jeans: 'never', pants: 'never' }] as any[]) for (const acts of [['city'], ['dinner']]) { const s0 = { ...state([]), people: state([]).people.map(p => ({ ...p, pins })) }, n = next1(s0, 7, 50, 38, acts); expect(sumB(n, 't') + n.q('t:shorts'), JSON.stringify(pins)).toBeGreaterThan(0); if (pins.jeans) expect(n.q('t:jeans')).toBe(0); if (pins.pants) expect(n.q('t:pants')).toBe(0); } });
  it('someone who brings leggings along gets them back without a bigger pile', () => { const s = live1([{ id: 'a', start: '2026-12-01', days: 9, hi: 60, lo: 45, edit: { 'n:leggings': 1 } }]), n = next1(s, 9, 60, 45); expect(n.q('n:leggings')).toBe(1); expect(sumB(n, 'n')).toBeLessThanOrEqual(sumB(blank(9, 60, 45), 'n') + 1); });
  it('settles down: following the list exactly changes nothing', () => { const h = ['2026-02-01', '2026-05-01', '2026-08-01', '2026-11-01'].map((start, i): Past => ({ id: 'q' + i, start, hi: 68, lo: 52 })), n = next1(live1(h), 5, 68, 52), b = blank(5, 68, 52); expect(n.t.items.map(i => i.id + i.qty)).toEqual(b.t.items.map(i => i.id + i.qty)); expect(plan(n.s, n.t).lessons).toEqual([]); });
  it('keeps to what they wear instead of drifting lower every trip', () => { let q = 99; const hist: Past[] = []; for (let i = 0; i < 6; i++) { hist.push({ id: 'z' + i, start: addDays('2025-10-01', i * 80), days: 8, hi: 75, lo: 60 }); const s = live1(hist.map(h => ({ ...h }))), n = s.trips.map(t => ({ ...t, items: t.items.map(x => x.id === 't:tee' ? { ...x, unworn: Math.max(0, x.qty - 4) } : x) })); q = next1({ ...s, trips: n }, 8, 75, 60).q('t:tee'); } expect(q).toBeGreaterThanOrEqual(4); expect(q).toBeLessThanOrEqual(5); });
  it('a mild trip still says something about a cold one', () => {
    const n = next1(live1([{ id: 'a', start: '2026-12-01', days: 8, hi: 60, lo: 47, unworn: { 't:jeans': 1 } }]), 8, 30, 15); expect(n.q('t:jeans')).toBe(blank(8, 30, 15).q('t:jeans')); expect(get(n.t, 't:jeans')!.reasons.some(r => /wear them last time|wore 2 of 3/.test(r.text))).toBe(true);
  });
  it('the usuals page says what the next list will do', () => {
    const s = live1([{ id: 'a', start: '2026-12-01', days: 8, hi: 60, lo: 47, unworn: { 't:jeans': 1 } }]), n = next1(s, 8, 60, 47), u = usuals(s, s.people[1]);
    for (const k of ['jeans', 'pants']) expect(u.find(x => x.key === k)?.next ?? 0).toBe(n.q('t:' + k));
    const plain = live1([{ id: 'a', start: '2026-12-01', days: 8, hi: 60, lo: 47 }]); plain.trips[0].reviewed = []; expect(usuals(plain, plain.people[1]).some(x => x.checked)).toBe(false);
  });
  it('shared things go in a grown-up’s bag', () => { const { t, s } = made() as any, kids = new Set(s.people.filter((p: any) => p.age < 16).map((p: any) => p.id)); for (const i of t.items) if (i.pid === 'all' && i.bagId) expect(t.bags.find((b: any) => b.id === i.bagId).people.every((p: string) => kids.has(p))).toBe(false); });
  it('shows it all on the usuals page', () => { const s = live1([{ id: 'a', start: '2026-12-01', days: 8, hi: 75, lo: 60, unworn: { 't:tee': 2 }, own: { Snorkel: 't' } }]), u = usuals(s, s.people[1]), tee = u.find(x => x.key === 'tee')!; expect(tee.worn).toBe(tee.packed - 2); expect(tee.next).toBeGreaterThan(0); expect(tee.said).toMatch(/wore/); expect(u.find(x => x.key === 'c:snorkel')).toMatchObject({ name: 'Snorkel', next: 1 }); expect(context(s.trips[0]).days).toBe(8); expect(learned(s, s.people[1], 'tee', 7, context(s.trips[0])).qty).toBeLessThan(7); });
});

describe('dates and nights', () => {
  it('counts across months, years and clock changes', () => { expect(between('2027-03-10', '2027-03-20')).toBe(10); expect(addDays('2026-12-30', 3)).toBe('2027-01-02'); expect(addDays('2028-02-28', 1)).toBe('2028-02-29'); expect(months('2026-12-01', 2)).toBe('2027-02-01'); expect(months('2027-01-01', -1)).toBe('2026-12-01'); expect(clock('00:05')).toBe('12:05 AM'); expect(clock('12:00')).toBe('12:00 PM'); expect(range('2027-04-11', '2027-04-14')).toBe('Apr 11 to 14'); });
  it('follows the design trip', () => { const t = trip(); expect(tripDays(t)).toBe(10); expect(nightsLeft(t)).toBe(0); expect(stopDates(t, t.stops[2])).toMatchObject({ from: '2027-04-17', to: '2027-04-19' }); expect(tripName(t)).toBe('Portugal'); });
  it('keeps nights adding up', () => { const t = trip({ end: '2027-04-14' }), b = balance(t); expect(b.reduce((s, x) => s + x.nights, 0)).toBeLessThanOrEqual(3); expect(b.every(x => x.nights >= 0)).toBe(true); expect(balance({ ...t, stops: [t.stops[0]] })[0].nights).toBe(3); });
});

describe('reminder', () => {
  it('lands at the right time', () => { const t = trip(); expect(momentKey(reminderAt(t))).toBe('2027-04-10T15:40'); expect(momentKey(reminderAt(t, 'evening'))).toBe('2027-04-09T20:00'); expect(momentKey(reminderAt({ ...t, leaveTime: '02:00' }))).toBe('2027-04-09T23:00'); expect(momentKey(reminderAt({ ...t, leaveTime: '06:00' }, 'morning'))).toBe('2027-04-10T05:00'); expect(reminderAt(t, 'none')).toBeUndefined(); });
  it('makes a calendar file with an alarm and no names', () => {
    const { t } = made(), f = icsFile(t, reminderAt(t)!, 'https://example.org/app/#/trip/trip/leave'); expect(f).toContain('DTSTART:20270410T154000\r\n'); expect(f).toContain('BEGIN:VALARM'); expect(f).not.toMatch(/Nora|Theo|medicine/i);
    for (const l of f.split('\r\n')) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75); expect(googleLink(t, reminderAt(t)!, 'https://e.org/#/x', 'America/Denver')).toContain('20270410T154000%2F20270410T155500');
  });
});

describe('sharing', () => {
  it('survives the trip through a link', () => { const { t } = made(), c = makeCopy(t, otis, { medicine: false, sizes: false, dates: false }, 4), d = decode(encode(c)); expect(d).toEqual({ ...c, start: undefined, end: undefined, person: undefined, items: c.items.map(i => ({ day: false, ...i })) }); expect(encode(c).length).toBeLessThan(1500); });
  it('leaves out private things unless asked', () => { const { t } = made(), med = { ...t, items: [...t.items, { ...t.items[0], id: 'n:c9', kind: 'custom', name: 'Allergy medicine', custom: { size: 'small' as const, group: 'Day bag' as const } }] }; const no = makeCopy(med, nora, { medicine: false, sizes: false, dates: false }, 38); expect(JSON.stringify(no)).not.toMatch(/medicine/i); expect(no.start).toBeUndefined(); expect(no.person).toBeUndefined(); expect(JSON.stringify(makeCopy(med, nora, { medicine: true, sizes: true, dates: true }, 38))).toMatch(/medicine/); });
  it('rejects broken or hostile links', () => { for (const x of ['', 'abc', '%%%', encode({ from: 'x', days: 1, place: '', items: [] }), btoa('[1,2]'), btoa(JSON.stringify([1, 'a', 3, 'b', 0, 0, 0, [['constructor', 1], ['__proto__', 2]]]))]) expect(decode(x)).toBeUndefined(); });
  it('brings its places, so the copy gets its own weather', () => {
    const { t } = made(), c = decode(encode(makeCopy(t, otis, { medicine: false, sizes: false, dates: false }, 4)))!, at = (days: number) => { const n = { ...t, stops: [], start: '2027-06-01', end: addDays('2027-06-01', days - 1), overnight: false }; return toStops(c, n); };
    expect(c.stops!.map(s => s.place.name)).toEqual(t.stops.map(s => s.place.name)); expect(c.stops![0].place.lat).toBeCloseTo(t.stops[0].place.lat!, 1);
    for (const d of [1, 2, 3, 10, 20]) expect(at(d).reduce((s, x) => s + x.nights, 0)).toBe(d - 1); expect(at(10).length).toBe(t.stops.length);
    const bad = decode(btoa(JSON.stringify([1, 'a', 3, 'b', 0, 0, 0, [['tee', 1]], [['Rome', 2, '<x>', 0, 0, 999, 5, 'x', -4], 7, [3]]])))!; expect(bad.stops).toEqual([{ nights: 2, place: { name: 'Rome' } }]);
    expect(makeCopy({ ...t, name: 'Surprise for Theo' }, otis, { medicine: false, sizes: false, dates: false }, 4).place).not.toMatch(/Surprise/);
  });
  it('carries Polish names', () => { const c = { from: 'Małgosia', days: 3, place: 'Kraków', items: [{ kind: 'tee', qty: 1 }] }; expect(decode(encode(c))!.place).toBe('Kraków'); });
  it('refits to fewer days', () => { const r = refit([{ kind: 'tee', qty: 6 }, { kind: 'boot', qty: 1 }], 10, 5); expect(r[0].qty).toBe(3); expect(r[1].qty).toBe(1); });
});

describe('places', () => {
  const P = (name: string, admin: string, cc: string, lat: number, lon: number, pop: number, capital = false) => ({ name, admin, cc, country: cc, lat, lon, pop, capital }), first = (l: any[], t: string, h?: any) => { const p = rankPlaces(l, t, h)[0]; return p.admin; };
  const denver = P('Denver', 'Colorado', 'US', 39.74, -104.98, 715000), boston = P('Boston', 'Massachusetts', 'US', 42.36, -71.06, 650000);
  it('puts the ski town first, from Denver, Boston or nowhere', () => { const l = [P('Vail', 'Arizona', 'US', 32.05, -110.71, 10208), P('Vail', 'Iowa', 'US', 42.06, -95.2, 430), P('Vail', 'Colorado', 'US', 39.64, -106.37, 5483)]; for (const h of [denver, boston, undefined]) expect(first(l, 'Vail', h)).toBe('Colorado'); });
  it('keeps the famous city ahead of its small namesakes', () => { for (const h of [denver, boston, undefined]) { expect(first([P('Lisbon', 'Maine', 'US', 44.03, -70.1, 9000), P('Lisbon', 'Lisbon District', 'PT', 38.72, -9.13, 517802, true)], 'lisbon', h)).toBe('Lisbon District'); expect(first([P('Paris', 'Texas', 'US', 33.66, -95.55, 24800), P('Paris', 'Île-de-France', 'FR', 48.85, 2.35, 2138551, true)], 'Paris', h)).toBe('Île-de-France'); expect(first([P('Warsaw', 'Indiana', 'US', 41.24, -85.85, 14900), P('Warsaw', 'Masovian', 'PL', 52.23, 21.01, 1702139, true)], 'Warsaw', h)).toBe('Masovian'); } });
  it('says which town it is', () => { expect(whereIs(denver as any, boston as any)).toBe('Colorado'); expect(whereIs(P('Porto', 'Porto', 'PT', 41, -8, 1) as any, boston as any)).toBe('PT'); });
});
describe('winter', () => {
  const st = (hi: number, acts: any[], o: any = {}, u: any = {}) => ({ ...stop('w', 'Warsaw', 4, acts, { ...wx(hi, hi - 10, 0.45), ...u }, 'PL', 'Poland'), place: { name: 'Warsaw', cc: 'PL', country: 'Poland', pop: 1700000, elev: 113, ...o } });
  it('draws a winter city, and mountains only for mountains', () => { expect(sceneKind(st(34, ['city']))).toBe('winter'); expect(sceneKind(st(34, []))).toBe('winter'); expect(sceneKind(st(30, ['snow'], { pop: 5000, elev: 2500 }))).toBe('snow'); expect(sceneKind(st(70, ['city']))).toBe('city'); });
  it('shows snow or a mix near freezing, never plain rain', () => { expect(usualArt(st(34, []).usual!)).toBe('sleet'); expect(usualArt({ ...st(34, []).usual!, snow: 0.3 })).toBe('snowing'); expect(usualArt(st(60, []).usual!)).toBe('rain'); expect(dayArt({ code: 63, wind: 5, hi: 1 })).toBe('sleet'); expect(hasArt('sleet')).toBe(true); });
  it('an umbrella tip comes with an umbrella', () => { for (const hi of [34, 37, 45]) { const x = st(hi, ['city']), t: Trip = { ...trip(), stops: [x], start: '2027-01-20', end: '2027-01-24' }, got = makeLists(state([t]), t).items.some(i => i.kind === 'umbrella'), said = tips(x, stopWx(x)!, 'F').list.some(l => /umbrella/.test(l.text)); expect(got).toBe(true); if (said) expect(hi).toBeLessThan(40); } });
  it('says snow is likely only when the weather says so', () => { const say = (hi: number, snow = 0) => { const x = st(hi, ['snow'], {}, { snow }); return tips(x, stopWx(x)!, 'F').list.map(l => l.text).join(' '); }; expect(say(63)).not.toMatch(/Snow is likely/); expect(say(63)).toMatch(/won’t last/); expect(say(30, 0.4)).toMatch(/Snow is likely/); });
});
describe('weather', () => {
  it('averages the years and counts wet days', () => { const u = summarize([{ temperature_2m_max: [20, 22, null], temperature_2m_min: [10, 12, null], precipitation_sum: [0, 5, null], snowfall_sum: [0, 0], wind_speed_10m_max: [10, 20] }]); expect(u).toMatchObject({ hi: 21, lo: 11, rain: 0.5 }); expect(() => summarize([{ temperature_2m_max: [] }])).toThrow(); });
  it('asks only for days the archive has', async () => {
    const seen: string[] = []; const old = globalThis.fetch; globalThis.fetch = (async (u: string) => { seen.push(u); return { ok: true, json: async () => ({ daily: { temperature_2m_max: [20], temperature_2m_min: [10], precipitation_sum: [0], snowfall_sum: [0], wind_speed_10m_max: [9] } }) }; }) as any;
    await usualWeather({ name: 'x', lat: 1, lon: 2 }, '2027-01-02', '2027-01-09', '2026-12-24'); globalThis.fetch = old;
    expect(seen.length).toBe(10); for (const u of seen) { expect(u.match(/end_date=([\d-]+)/)![1] < '2026-12-17').toBe(true); }
  });
  it('says rain in plain words', () => { expect(rainWords(0.2)).toBe('1 day in 5'); expect(rainWords(0.33)).toBe('1 day in 3'); expect(rainWords(0)).toBe('Rare'); expect(rainWords(1)).toBe('Most days'); expect(rainWords(0.5)).toBe('1 day in 2'); });
  it('draws a forecast the way its days look', () => {
    const d = (code: number, rain: number, hi = 15) => ({ date: '2027-04-11', hi, lo: 9, rain, code, wind: 10 });
    expect(dayArt(d(51, 0.15))).toBe('cloud'); expect(dayArt(d(51, 0.5))).toBe('rain'); expect(daysArt([d(51, 0.15), d(3, 0.3), d(3, 0.3)])).toBe('cloud');
    expect(daysArt([d(63, 0.9), d(0, 0), d(63, 0.8), d(1, 0)])).toBe('rain'); expect(daysArt([d(63, 0.9), d(0, 0), d(0, 0), d(3, 0)])).toBe('sun');
  });
  it('uses the real forecast only once it covers the stop', () => { const st = { ...trip().stops[0], forecast: { at: 1, for: '', days: [{ date: '2027-04-11', hi: F(61), lo: F(52), rain: 0.1, code: 3, wind: 40 }] } }; expect(stopWx(st, ['2027-04-11', '2027-04-12', '2027-04-13', '2027-04-14'])!.real).toBe(false); expect(stopWx(st, ['2027-04-11'])!.real).toBe(true); expect(dayArt({ code: 1, wind: 40, hi: 20 })).toBe('wind'); });
  it('only claims local habits where there is a source', () => { const w = stopWx(trip().stops[1])!; expect(tips(trip().stops[1], w, 'F').local).toBe(true); expect(tips(stop('x', 'Warsaw', 2, []), w, 'F').local).toBe(false); });
});
it('knows plugs', () => { expect(needsAdapter('US', 'PT')).toBe(true); expect(needsAdapter('US', 'MX')).toBe(false); expect(needsAdapter('PL', 'PT')).toBe(false); expect(needsAdapter('US', 'GB')).toBe(true); expect(needsAdapter('US', 'ZZ')).toBeUndefined(); });
it('counts only what needs a check', () => { const { t } = made(); expect(checkable(t).some(i => i.where === 'worn')).toBe(false); expect(SHARED.length).toBeGreaterThan(3); });
