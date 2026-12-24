// Learns what each person really takes. Every trip leaves evidence: what the rules suggested, what the person
// changed, what they packed, what they wore and what they missed. Trips like the one being planned count more.
import type { Item, Person, Reason, State, Trip } from './types';
import { KINDS, bareName } from './catalog';
import { legs, type Leg } from './legs';
import { tripDays, live } from './trip';
import { deg } from './weather';
import { today } from './dates';

/** What a trip was like, in Fahrenheit. */
export type Ctx = { days: number; hi: number; lo: number; rain: number; acts: string[]; with: string[]; start: string };
export function context(t: Trip): Ctx {
  const L: Leg[] = legs(t), avg = (f: (l: Leg) => number) => L.reduce((a, l) => a + l.share * f(l), 0);
  return { days: tripDays(t), hi: L.length ? avg(l => l.hi) : 68, lo: L.length ? Math.min(...L.map(l => l.lo)) : 52, rain: avg(l => l.rain), acts: [...new Set(L.flatMap(l => l.stop.activities as string[]))], with: [...t.people].sort(), start: t.start || '' };
}
const WEATHER = new Set(['tee', 'longtee', 'sweater', 'hoodie', 'baselayer', 'jeans', 'pants', 'shorts', 'leggings', 'skirt', 'dress', 'jacket', 'coat', 'sandals', 'warmhat', 'gloves', 'scarf', 'sunhat', 'sunglasses', 'umbrella', 'sunscreen']);
/** Things you bring because of what you do there. */
const ACTIVE = new Set(['swimsuit', 'trunks', 'goggles', 'sandals', 'boot', 'runclothes', 'runshoe', 'dress', 'dressshoe', 'shirt', 'laptop', 'snowpants', 'baselayer', 'sunhat', 'jacket']);
/** Which of these people like is partly taste, so a trip in other weather still says something. */
const TASTE = new Set(['jeans', 'pants', 'leggings', 'skirt']);
const bell = (d: number, w: number) => Math.exp(-0.5 * (d / w) ** 2);
/** How much one past trip says about this one, 0 to 1. */
export function likeness(now: Ctx, then: Ctx, key: string): number {
  const years = Math.abs((Date.parse(now.start) || 0) - (Date.parse(then.start) || 0)) / 31557600000, recent = Math.pow(0.8, Math.min(6, years || 0));
  const own = key.startsWith('c:'), sky = bell(now.hi - then.hi, 11) * bell(now.lo - then.lo, 13), wet = bell(now.rain - then.rain, 0.35), weather = key === 'umbrella' ? wet : WEATHER.has(key) ? Math.max(TASTE.has(key) && Math.abs(now.hi - then.hi) < 45 ? 0.25 : 0.02, sky) : own ? 0.5 + 0.5 * sky : 1;
  const length = Math.exp(-0.35 * Math.abs(Math.log(Math.max(1, now.days) / Math.max(1, then.days))));
  const both = now.acts.filter(a => then.acts.includes(a)).length, any = new Set([...now.acts, ...then.acts]).size, floor = ACTIVE.has(key) || own ? 0.55 : 0.85, doing = any ? floor + (1 - floor) * both / any : 1;
  const crew = now.with.join() === then.with.join() ? 1 : 0.85;
  return recent * weather * length * doing * crew;
}

export const keyOf = (i: Pick<Item, 'kind' | 'custom' | 'name'>) => i.custom ? 'c:' + (i.name || '').trim().toLowerCase() : i.kind;
/** One trip's evidence about one thing. want: how many turned out right. */
export type Seen = { trip: Trip; key: string; rec: number; packed: number; worn: number; want: number; by: 'rules' | 'hand'; off: boolean; missed: boolean; sure: number; checked: boolean };

const pastTrips = (s: State, pid: string, skip?: string) => s.trips.filter(t => t.id !== skip && t.status !== 'draft' && t.listed && t.people.includes(pid)).sort((a, b) => (b.start || '').localeCompare(a.start || ''));
export function seen(s: State, pid: string, key: string, skip?: string, now = today()): Seen[] {
  const p = s.people.find(x => x.id === pid), since = p?.forget?.[key] || 0;
  return pastTrips(s, pid, skip).flatMap((t): Seen[] => {
    if ((t.finished || t.made) < since) return [];
    const i = t.items.find(x => x.pid === pid && keyOf(x) === key), missed = !!t.missed?.some(m => m.pid === pid && m.key === key), checked = t.reviewed.includes(pid), over = checked || (t.end || '') < now;
    const left = t.dropped?.find(d => d.pid === pid && d.key === key);
    // We left it out and nobody asked for it back: that was right.
    if (!i && left && over) return [{ trip: t, key, rec: left.rec, packed: 0, worn: 0, want: missed ? 1 : 0, by: 'rules', off: false, missed, sure: checked ? 1 : 0.7, checked }];
    if (!i) return missed ? [{ trip: t, key, rec: 0, packed: 0, worn: 0, want: 1, by: 'hand', off: false, missed, sure: 1, checked }] : [];
    const packed = i.removed ? 0 : i.qty, worn = checked ? Math.max(0, packed - (i.unworn || 0)) : packed, changed = packed !== i.base;
    // A trip that hasn't happened yet only teaches us through changes made by hand.
    if (!over && !changed) return [];
    return [{ trip: t, key, rec: i.rec, packed, worn, want: worn + (missed ? 1 : 0), by: changed ? 'hand' : 'rules', off: packed === 0 && i.base > 0, missed, sure: checked || packed === 0 ? 1 : over ? 0.7 : 0.6, checked }];
  });
}

const ALWAYS_KEEP = new Set(['passport', 'idcard']); // forgetting these ruins a trip, so they are never learned away
const PRIOR = 1; // the rules count as one very similar trip, so a single odd trip can't take over
const AMOUNT = 0.8; // amounts move a little sooner than dropping a thing altogether
export type Learned = { qty: number; rec: number; change: 'same' | 'less' | 'more' | 'drop' | 'add'; reason?: Reason; trips: number; note?: Reason };
const why = (text: string): Reason => ({ art: 'undo', text });
const times = (n: number) => n === 1 ? 'on your last trip' : `on ${n} trips like this`;

/** Mixes the rules' number with this person's own record. */
export function learned(s: State, p: Person, key: string, rec: number, ctx: Ctx, skip?: string, now?: string): Learned {
  const pin = p.pins?.[key], k = KINDS[key], name = key.startsWith('c:') ? key.slice(2) : bareName(key), same = (o: Partial<Learned> = {}): Learned => ({ qty: rec, rec, change: 'same', trips: 0, ...o });
  if (pin === 'never' && !ALWAYS_KEEP.has(key)) return { qty: 0, rec, change: rec ? 'drop' : 'same', reason: why('You said never to pack it'), trips: 0 };
  const h = seen(s, p.id, key, skip, now).slice(0, 8).map(x => ({ ...x, w: x.sure * likeness(ctx, context(x.trip), key) })).filter(x => x.w > 0.04);
  const floor = pin === 'always' ? 1 : 0, sum = (f: (x: typeof h[number]) => number) => h.reduce((a, x) => a + x.w * f(x), 0), W = sum(() => 1), last = h[0];
  if (rec === 0) {
    // Things the rules never thought of: bring them back if they were useful on trips like this one.
    const mine = h.filter(x => x.rec === 0 && x.want > 0), all = others(s, p.id, key, skip, ctx, now);
    const yes = mine.reduce((a, x) => a + x.w, 0), share = yes / (0.55 + yes + all);
    if (share < 0.5 && !floor) return same();
    const qty = Math.max(1, Math.round(mine.length ? mine.reduce((a, x) => a + x.w * x.want, 0) / yes : 1));
    return { qty, rec, change: 'add', trips: mine.length, reason: pin === 'always' ? why('You always bring it') : why(mine[0].missed ? 'You missed it on your last trip' : coldLine(s, p.id, key, skip, now) || `You brought it ${times(mine.length)}`) };
  }
  if (!h.length) return same({ qty: Math.max(rec, floor) });
  // Did it earn its place? Taking it off by hand says more than leaving it unworn once.
  const used = h.reduce((a, x) => a + (x.want > 0 ? x.w * (x.missed ? 3 : 1) : 0), 0), not = h.reduce((a, x) => a + (x.want > 0 ? 0 : x.w * (x.off ? 3 : 1)), 0), keep = (PRIOR + used) / (PRIOR + used + not);
  if (keep < 0.45 && !ALWAYS_KEEP.has(key) && !k?.everyday && !floor) return { qty: 0, rec, change: 'drop', trips: h.length, reason: why(last.off ? 'You took it off your last list' : !h.some(x => x.packed) ? 'You’ve been fine without it' : `You packed it ${h.filter(x => x.packed > 0).length === 1 ? 'once' : h.filter(x => x.packed > 0).length + ' times'} and didn’t use it`) };
  if (!k?.wearable && k) return same({ trips: h.length });
  const R = h.filter(x => x.rec > 0), rate = (AMOUNT + R.reduce((a, x) => a + x.w * x.want / x.rec, 0)) / (AMOUNT + R.reduce((a, x) => a + x.w, 0)), raw = rec * rate;
  let qty = rate < 1 ? Math.floor(raw + 0.5 - 1e-6) : Math.floor(raw + 0.5);
  qty = Math.max(1, Math.min(rec + 4, qty));
  if (k?.everyday && qty < rec - 1) qty = rec - 1; // clean underwear and socks never drop far
  // Nothing changed yet, but say what we saw, so it never looks ignored.
  if (qty === rec) return same({ trips: h.length, note: last.checked && last.packed > last.worn && last.packed > 0 ? why(last.worn ? `You wore ${last.worn} of ${last.packed} last time` : 'You didn’t wear it last time') : undefined });
  const P = R.length > 1 ? avg(R, x => x.packed) : last.packed, U = R.length > 1 ? avg(R, x => x.worn) : last.worn;
  void sum; void W;
  const text = last.missed && qty > rec ? `You ran short of ${name} last time` : R.length === 1 && P && !U ? `You didn’t wear ${P > 1 || k?.tile ? 'them' : 'it'} last time`: U < P ? (R.length > 1 ? `You usually pack ${P} and wear ${U}` : `Last time you packed ${P} and wore ${U}`) : qty > rec ? (R.length > 1 ? `You usually take ${P}` : `You took ${P} last time`) : `You took ${P} last time, and it was enough`;
  return { qty, rec, change: qty < rec ? 'less' : 'more', trips: R.length, reason: why(text) };
}

// ---------- things that stand in for each other ----------
/** Jeans, light pants and leggings do the same job. If one stays in the bag while another gets worn, the worn one takes its place. */
export const TEAMS: { kinds: string[]; name: string; whole: boolean }[] = [{ kinds: ['jeans', 'pants', 'leggings', 'skirt'], name: 'bottoms', whole: true }, { kinds: ['sweater', 'hoodie'], name: 'warm layers', whole: false }];
const these = (k: string) => bareName(k) + (KINDS[k].tile || k === 'sweater' || k === 'hoodie' || k === 'skirt' ? '' : 's');
export function teamed(s: State, p: Person, team: typeof TEAMS[number], rules: Record<string, number>, ctx: Ctx, skip?: string, now?: string): Record<string, Learned> {
  const kinds = team.kinds, rec = (k: string) => rules[k] || 0, T = kinds.reduce((a, k) => a + rec(k), 0), pin = (k: string) => p.pins?.[k], out: Record<string, Learned> = {};
  if (!T) return out;
  const H = Object.fromEntries(kinds.map(k => [k, seen(s, p.id, k, skip, now).slice(0, 8).map(x => ({ ...x, w: x.sure * likeness(ctx, context(x.trip), k) })).filter(x => x.w > 0.04)]));
  const worn = (k: string) => H[k].reduce((a, x) => a + (x.want > 0 ? x.w * (x.missed ? 3 : 1) : 0), 0), left = (k: string) => H[k].reduce((a, x) => a + (x.want > 0 ? 0 : x.w * (x.off ? 3 : 1)), 0);
  const plan: Record<string, number> = Object.fromEntries(kinds.map(k => [k, rec(k)])), text: Record<string, string> = {};
  // How many in all: what they wore of the whole group, against what the rules asked for.
  const trips = [...new Set(kinds.flatMap(k => H[k].map(x => x.trip.id)))].map(id => { const xs = kinds.flatMap(k => H[k].filter(x => x.trip.id === id)); return { w: Math.max(...xs.map(x => x.w)), rec: xs.reduce((a, x) => a + x.rec, 0), want: xs.reduce((a, x) => a + x.want, 0), packed: xs.reduce((a, x) => a + x.packed, 0), worn: xs.reduce((a, x) => a + x.worn, 0) }; }).filter(x => x.rec > 0);
  if (!team.whole) { for (const k of kinds) if (rec(k)) { const l = learned(s, p, k, rec(k), ctx, skip, now); plan[k] = l.qty; if (l.reason && l.qty !== rec(k)) text[k] = l.reason.text; } }
  else if (trips.length) {
    const rate = (AMOUNT + trips.reduce((a, x) => a + x.w * x.want / x.rec, 0)) / (AMOUNT + trips.reduce((a, x) => a + x.w, 0)), raw = T * rate, all = Math.max(1, Math.min(T + 3, rate < 1 ? Math.floor(raw + 0.5 - 1e-6) : Math.floor(raw + 0.5)));
    for (let n = T; n > all; n--) { const k = kinds.filter(x => plan[x] > 0 && pin(x) !== 'always').sort((a, b) => (left(b) - worn(b)) - (left(a) - worn(a)) || plan[b] - plan[a])[0]; if (!k) break; plan[k]--; const h = H[k].filter(x => x.packed > 0); text[k] = h.length && h[0].packed && !h[0].worn ? `You didn’t wear ${KINDS[k].tile ? 'them' : 'it'} last time` : h.length && h[0].worn < h[0].packed ? `Last time you packed ${h[0].packed} and wore ${h[0].worn}` : `You wore ${trips[0].worn} of ${trips[0].packed} pants and skirts last time`.replace('pants and skirts', 'bottoms'); }
    for (let n = T; n < all; n++) { const k = [...kinds].filter(x => pin(x) !== 'never').sort((a, b) => worn(b) - worn(a))[0]; plan[k]++; text[k] = `You took ${H[k][0]?.packed || plan[k]} last time`; }
  }
  for (const b of kinds) {
    if (!plan[b] || pin(b) === 'always') continue;
    const g = kinds.filter(k => k !== b && pin(k) !== 'never' && (worn(k) > left(k) || pin(k) === 'always')).sort((x, y) => worn(y) - worn(x))[0], out1 = pin(b) === 'never';
    const to = g || (out1 ? kinds.find(k => k !== b && pin(k) !== 'never') : undefined), n = out1 ? plan[b] : g && left(b) > worn(b) ? Math.min(plan[b], Math.round(plan[b] * left(b) / (0.7 + left(b)))) : 0;
    if (out1) text[b] = 'You said never to pack it';
    if (!n || !to) { if (out1) plan[b] = 0; continue; }
    plan[b] -= n; plan[to] += n;
    if (!out1) { text[b] = `You didn’t wear ${KINDS[b].tile ? 'them' : 'it'} last time`; text[to] = `You wore ${KINDS[to].tile ? 'these' : 'this'} and not the ${these(b)}`; } else text[to] = `In place of the ${these(b)}`;
  }
  for (const k of kinds) if (pin(k) === 'always' && !plan[k] && rec(k)) plan[k] = 1;
  for (const k of kinds) if (rec(k) || plan[k]) {
    const q = plan[k], r0 = rec(k), h = H[k], last = h[0];
    out[k] = { qty: q, rec: r0, change: q === r0 ? 'same' : !q ? 'drop' : !r0 ? 'add' : q < r0 ? 'less' : 'more', trips: h.length, reason: q !== r0 ? why(text[k] || 'From your past trips') : undefined, note: q === r0 && last?.checked && last.packed > last.worn ? why(last.worn ? `You wore ${last.worn} of ${last.packed} last time` : 'You didn’t wear it last time') : undefined };
  }
  return out;
}
const avg = (a: Seen[], f: (x: Seen) => number) => Math.round(a.reduce((s, x) => s + f(x), 0) / a.length);
/** Weight of similar trips where this thing was not brought. */
function others(s: State, pid: string, key: string, skip: string | undefined, ctx: Ctx, now = today()): number {
  const since = s.people.find(x => x.id === pid)?.forget?.[key] || 0;
  return pastTrips(s, pid, skip).slice(0, 8).filter(t => (t.finished || t.made) >= since && ((t.end || '') < now || t.reviewed.includes(pid)) && !t.missed?.some(m => m.pid === pid && m.key === key) && !t.items.some(i => i.pid === pid && keyOf(i) === key && i.qty > (i.unworn || 0) && !i.removed)).reduce((a, t) => a + likeness(ctx, context(t), key), 0);
}
/** "You bring it when days stay under 60°", said only when every trip so far agrees. */
function coldLine(s: State, pid: string, key: string, skip?: string, now?: string): string | undefined {
  const all = pastTrips(s, pid, skip).filter(t => (t.end || '') < (now || today())).map(t => ({ hi: context(t).hi, has: seen(s, pid, key, skip, now).some(x => x.trip.id === t.id && x.want > 0) })), yes = all.filter(x => x.has), no = all.filter(x => !x.has);
  if (yes.length < 2 || !no.length || !WEATHER.has(key)) return undefined;
  const top = Math.max(...yes.map(x => x.hi)), low = Math.min(...no.map(x => x.hi)), bottom = Math.min(...yes.map(x => x.hi)), high = Math.max(...no.map(x => x.hi)), D = (f: number) => deg((Math.round(f / 5) * 5 - 32) * 5 / 9, s.units);
  if (top + 4 < low) return `You bring it when days stay under ${D((top + low) / 2)}`;
  if (bottom - 4 > high) return `You bring it when days go over ${D((bottom + high) / 2)}`;
}
/** Things this person brought before that the rules know nothing about. */
export function extras(s: State, p: Person, known: Set<string>, ctx: Ctx, skip?: string, now?: string): { key: string; item?: Item; name?: string; l: Learned }[] {
  const keys = new Map<string, { item?: Item; name?: string }>();
  for (const k of Object.keys(p.pins || {})) if (p.pins![k] === 'always') keys.set(k, {});
  for (const t of pastTrips(s, p.id, skip)) {
    for (const i of t.items) if (i.pid === p.id && i.rec === 0 && i.qty > 0 && !i.removed && !keys.get(keyOf(i))?.item) keys.set(keyOf(i), { item: i });
    for (const m of t.missed || []) if (m.pid === p.id && !keys.has(m.key)) keys.set(m.key, { name: m.name });
  }
  return [...keys].filter(([k]) => !known.has(k) && (k.startsWith('c:') || KINDS[k])).map(([key, v]) => ({ key, ...v, l: learned(s, p, key, 0, ctx, skip, now) })).filter(x => x.l.qty > 0);
}

// ---------- what the Usuals page shows ----------
export type Usual = { key: string; name?: string; packed: number; worn: number; next: number; trips: number; checked: boolean; said?: string; note?: string; pin?: 'always' | 'never' };
export function usuals(s: State, p: Person, now?: string): Usual[] {
  const T = pastTrips(s, p.id).filter(t => (t.end || '') < (now || today()) || t.reviewed.includes(p.id));
  const ref = T[0], ctx = ref ? context(ref) : undefined, keys = new Map<string, Item | undefined>();
  for (const t of T) for (const i of t.items) if (i.pid === p.id && !keys.has(keyOf(i)) && (i.custom || i.rec === 0 || KINDS[i.kind].wearable || i.removed)) keys.set(keyOf(i), i);
  for (const t of T) for (const m of t.missed || []) if (m.pid === p.id && !keys.has(m.key)) keys.set(m.key, undefined);
  for (const k of Object.keys(p.pins || {})) if (!keys.has(k)) keys.set(k, undefined);
  // The same swaps the lists make: jeans nobody wore give way to the pants they did.
  const swaps: Record<string, Learned> = {};
  if (ref && ctx) for (const team of TEAMS) Object.assign(swaps, teamed(s, p, team, Object.fromEntries(team.kinds.map(k => [k, ref.items.find(i => i.pid === p.id && i.kind === k)?.rec || 0])), ctx, undefined, now));
  const out = [...keys].map(([key, i]) => {
    const h = seen(s, p.id, key, undefined, now).filter(x => T.includes(x.trip)), had = h.filter(x => x.packed > 0), rec = i?.rec ?? 0, l = !ctx ? undefined : rec && swaps[key] || learned(s, p, key, rec, ctx, undefined, now);
    return { key, name: i?.name || T.flatMap(t => t.missed || []).find(m => m.key === key)?.name, packed: had.length ? Math.max(1, avg(had, x => x.packed)) : 0, worn: had.length ? avg(had, x => x.worn) : 0, next: p.pins?.[key] === 'never' ? 0 : l ? l.qty : p.pins?.[key] === 'always' ? 1 : 0, trips: h.length, checked: had.some(x => x.checked), said: l?.reason?.text, note: l?.note?.text, pin: p.pins?.[key] };
  });
  const order = Object.keys(KINDS);
  return out.filter(u => u.trips > 0 || u.pin).sort((a, b) => (order.indexOf(a.key) + 1 || 999) - (order.indexOf(b.key) + 1 || 999));
}
export function tripTotals(t: Trip, pid?: string) {
  const it = live(t).filter(i => (pid ? i.pid === pid : i.pid !== 'all') && (i.custom || KINDS[i.kind].wearable)), packed = it.reduce((a, i) => a + i.qty, 0), unworn = it.reduce((a, i) => a + Math.min(i.qty, i.unworn || 0), 0);
  return { packed, unworn, worn: packed - unworn };
}
