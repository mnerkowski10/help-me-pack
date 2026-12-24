// Works out what each person should bring. Every number here has a reason the app can show.
import type { Activity, Bag, Item, Person, Place, Reason, State, Style, Trip } from './types';
import { KINDS, SHARED, isKid, tileName } from './catalog';
import { ageNow, people as tripPeople, stopDates, tripDays } from './trip';
import { deg } from './weather';
import { monthName, today } from './dates';
import { needsAdapter } from '../data/plugs';
import { TEAMS, context, extras, learned, teamed, type Learned } from './learn';
import { legs, type Leg } from './legs';
import { allFits, bagFit } from './fit';

export { legs, type Leg };
/** Clean outfits to carry. You wear one, so a 10-day trip needs 9, or about half that with a wash in the middle. */
export function outfits(days: number, laundry: boolean): number {
  const need = Math.max(1, days - 1);
  return laundry && need > 3 ? Math.min(7, Math.ceil(need / 2)) : need;
}
export function washDay(t: Trip): { date: string; place: string } | undefined {
  if (!t.start || !t.stops.length) return undefined;
  const mid = Math.floor(tripDays(t) / 2);
  for (const s of t.stops) { const d = stopDates(t, s); if (!d) continue; const all = d.days; const target = addTo(t.start, mid); if (all.includes(target)) return { date: target, place: s.place.name }; }
  const last = t.stops[t.stops.length - 1]; return { date: addTo(t.start, mid), place: last.place.name };
}
const addTo = (d: string, n: number) => new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) + n * 86400000).toISOString().slice(0, 10);

type Want = { kind: string; qty: number; reasons: Reason[]; where?: 'bag' | 'day' | 'worn'; };
const r = (art: string, text: string, color?: string): Reason => ({ art, text, color });
const does = (l: Leg, ...a: Activity[]) => l.stop.activities.some(x => a.includes(x));

/** Everything the rules want for one person, before learning. */
export function wants(t: Trip, p: Person, home: Place | undefined, homeCC: string | undefined, units: 'F' | 'C'): Want[] {
  const L = legs(t), days = tripDays(t), age = ageNow(p, t.start), kid = isKid(age), small = age < 6, baby = age < 3;
  const style: Style = t.styles[p.id] || p.style, light = style === 'light', heavy = style === 'heavy';
  const O = outfits(days, t.laundry), out: Want[] = [];
  const add = (kind: string, qty: number, reasons: (Reason | false | undefined)[] = [], where?: Want['where']) => { if (qty > 0) out.push({ kind, qty, reasons: reasons.filter(Boolean) as Reason[], where }); };
  const at = (l: Leg) => l.stop.place.name;
  const some = (f: (l: Leg) => boolean) => L.filter(f);
  const share = (f: (l: Leg) => number) => L.reduce((s, l) => s + l.share * f(l), 0);
  const D = (f: number) => deg((f - 32) * 5 / 9, units);
  const coldest = [...L].sort((a, b) => a.lo - b.lo)[0], warmest = [...L].sort((a, b) => b.hi - a.hi)[0], coolest = [...L].sort((a, b) => a.hi - b.hi)[0];
  const wash = t.laundry && days > 4 ? r('soap', `You’ll do laundry halfway`) : r('tee', `${days} days, and you wear one outfit to travel`, 'teal');

  const beach = some(l => does(l, 'swim') || (does(l, 'beach') && l.hi >= 60)), // nobody swims off a beach at 50°
     snow = some(l => does(l, 'snow')), hike = some(l => does(l, 'hike', 'camp')), boat = some(l => does(l, 'boat'));
  const dinner = some(l => does(l, 'dinner')), event = some(l => does(l, 'event')), work = some(l => does(l, 'work')), run = some(l => does(l, 'run'));

  // ---- tops
  let tops = light ? Math.max(1, Math.ceil(O * 0.8)) : O + (O <= 2 ? 1 : 0) + (heavy ? 2 : 0);
  if (small) tops += 1;
  const workDays = kid ? 0 : Math.min(5, O, work.reduce((s, l) => s + l.nights, 0));
  const shirts = kid ? (event.length && p.cut === 'm' ? 1 : 0) : workDays + (p.cut === 'm' && (dinner.length || event.length) ? 1 : 0);
  if (shirts) add('shirt', Math.min(shirts, tops), [workDays > 0 && r('work', `For work in ${at(work[0])}`), dinner.length > 0 && p.cut === 'm' && !kid && r('dinner', `For dinner in ${at(dinner[0])}`), event.length > 0 && p.cut === 'm' && r('event', `For the event in ${at(event[0])}`)]);
  const dresses = p.cut === 'w' && age >= 3 && (event.length || (dinner.length && dinner[0].hi >= 58)) ? 1 : 0;
  const plain = Math.max(1, tops - Math.min(shirts, tops - 1) - (dresses && tops > 2 ? 1 : 0));
  const warmShare = share(l => l.hi >= 74 ? 1 : l.hi >= 66 ? 0.65 : l.hi >= 58 ? 0.35 : 0);
  let tee = Math.round(plain * warmShare), long = plain - tee;
  if (warmShare >= 0.9) { tee = plain; long = 0; }
  if (coldest.lo < 60 && long === 0 && plain > 2 && warmShare < 0.9) { long = 1; tee = plain - 1; }
  const smallNote = small && r('teddy', 'Little ones spill, so there’s a spare');
  add('tee', tee, [r(warmest.hi >= 74 ? 'sun' : 'partsun', `Days reach ${D(warmest.hi)} in ${at(warmest)}`), wash, smallNote]);
  add('longtee', long, [r('cloud', coolest.hi < 66 ? `Days stay near ${D(coolest.hi)} in ${at(coolest)}` : `Evenings drop to ${D(coldest.lo)} in ${at(coldest)}`), wash, smallNote]);
  const cold = coldest.lo < 38 || coolest.hi < 46 || snow.length > 0;
  if (snow.length || coolest.hi < 34) add('baselayer', light || O < 3 ? 1 : 2, [snow.length ? r('snow', 'Under your snow clothes') : r('snowing', `It only reaches ${D(coolest.hi)} in ${at(coolest)}`)]);
  if (coldest.lo < 62) add('sweater', 1 + (coldest.lo < 45 && O >= 5 && !light ? 1 : 0) + (heavy ? 1 : 0), [r('moon', `${at(coldest)} nights drop to ${D(coldest.lo)}`)]);

  // ---- bottoms
  const B = small ? Math.max(1, Math.ceil(O / 2)) + (heavy ? 1 : 0) : light ? Math.max(1, Math.ceil(O / 4)) : heavy ? Math.ceil(O / 2) + 1 : Math.max(1, Math.ceil(O / 3));
  const hotShare = share(l => l.hi >= 80 ? 0.85 : l.hi >= 72 ? 0.6 : l.hi >= 66 && does(l, 'beach', 'swim', 'boat') ? 0.5 : 0);
  let shorts = Math.min(B, Math.round(B * hotShare));
  if (beach.some(l => l.hi >= 64) && !shorts) shorts = 1;
  const smart = (dinner.length || event.length || work.length) && !small ? Math.max(1, Math.min(2, Math.ceil(workDays / 3))) : 0;
  let rest = Math.max(shorts >= B && smart ? 0 : 1, B - shorts - smart);
  const mild = share(l => l.lo >= 64 ? 1 : 0) > 0.6; // warm nights: denim is too hot
  const needSnow = snow.length > 0;
  if (needSnow) add('snowpants', 1, [r('snow', `For the snow in ${at(snow[0])}`)]);
  add('shorts', shorts, [beach.length ? r('beach', `For the ${does(beach[0], 'beach') ? 'beach' : 'water'} in ${at(beach[0])}`) : r('sun', `Days reach ${D(warmest.hi)} in ${at(warmest)}`), wash]);
  const lightPants = smart + (mild ? rest : 0);
  add('pants', lightPants, [smart > 0 && (work.length ? r('work', `For work in ${at(work[0])}`) : dinner.length ? r('dinner', `For dinner in ${at(dinner[0])}`) : r('event', `For the event in ${at(event[0])}`)), mild && r('moon', `Warm nights, about ${D(coldest.lo)}`)]);
  if (!mild) add('jeans', rest, [coldest.hi < 45 ? r('moon', `For the cold in ${at(coldest)}`) : r(coldest.lo < 50 ? 'moon' : 'partsun', `For cool nights in ${at(coldest)}`), wash]);

  // ---- dress, swim, running
  if (dresses) add('dress', 1, [event.length ? r('event', `For the event in ${at(event[0])}`) : r('dinner', `For dinner in ${at(dinner[0])}`)]);
  if (beach.length) {
    const n = beach.reduce((s, l) => s + l.nights, 0);
    add(p.cut === 'w' ? 'swimsuit' : 'trunks', (kid || heavy || (n >= 4 && !light)) ? 2 : 1, [r(does(beach[0], 'beach') ? 'beach' : 'swim', `For the ${does(beach[0], 'beach') ? 'beach' : 'water'} in ${at(beach[0])}`), (kid || (n >= 4 && !light)) && r('swim', 'One dries while the other is worn')]);
  }
  if (run.length && age >= 10) {
    add('runclothes', Math.min(3, Math.max(1, Math.ceil(run.reduce((s, l) => s + l.nights, 0) / (t.laundry ? 4 : 3)))), [r('run', `For running in ${at(run[0])}`)]);
    add('runshoe', 1, [r('run', `For running in ${at(run[0])}`)]);
  }

  // ---- underwear
  if (!baby) add('briefs', O + (light ? 0 : 1) + (heavy ? 1 : 0) + (small ? 1 : 0), [r('briefs', 'One for each day', 'pink'), wash, !light && r('undo', 'And one spare')]);
  if (p.cut === 'w' && age >= 13) add('bra', light ? 1 : Math.min(3, Math.max(1, Math.ceil(O / 4)) + (heavy ? 1 : 0)), [r('bra', 'You wear one and wash it on the way', 'grey')]);
  const closed = share(l => l.hi >= 78 && does(l, 'beach', 'swim') ? 0.5 : 1);
  add('socks', Math.max(1, Math.round(O * closed)) + (hike.length || snow.length ? 1 : 0), [r('sneaker', 'One for each day in closed shoes', 'navy'), wash, (hike.length > 0 || snow.length > 0) && r(hike.length ? 'hike' : 'snow', 'And a dry pair')]);
  add('pj', (days >= 8 && !light && !t.laundry) || small ? 2 : 1, [r('moon', 'For sleeping'), smallNote]);

  // ---- coat, shoes
  const wet = some(l => l.rain >= 0.25).sort((a, b) => b.rain - a.rain)[0];
  if (cold) add('coat', 1, [snow.length ? r('snow', `For the snow in ${at(snow[0])}`) : r('snowing', `It drops to ${D(coldest.lo)} in ${at(coldest)}`), r('plane', 'Wear or carry it, since it’s the biggest thing you have')], 'worn');
  if ((wet && !(cold && wet.hi < 40)) || boat.length || (hike.length && !cold) || (!cold && coolest.hi < 58)) add('jacket', 1, [wet ? r('rain', `It rains in ${at(wet)}`) : boat.length ? r('boat', `It’s windy on the water in ${at(boat[0])}`) : hike.length ? r('hike', `Weather turns fast on a hike`) : r('wind', `Days stay near ${D(coolest.hi)} in ${at(coolest)}`)]);
  if (age >= 1) add('sneaker', 1, [r('sneaker', 'Wear them to travel', 'navy')], 'worn');
  if (age >= 1 && (beach.length || warmest.hi >= 80)) add('sandals', 1, [beach.length ? r(does(beach[0], 'beach') ? 'beach' : 'swim', `For the ${does(beach[0], 'beach') ? 'beach' : 'pool'} in ${at(beach[0])}`) : r('sun', `Days reach ${D(warmest.hi)}`)]);
  if (age >= 2 && (snow.length || hike.length)) add('boot', 1, [snow.length ? r('snow', `For the snow in ${at(snow[0])}`) : r('hike', `For ${does(hike[0], 'hike') ? 'hiking' : 'camping'} in ${at(hike[0])}`)]);
  if (age >= 3 && (event.length || (!kid && work.length && !light))) add('dressshoe', 1, [event.length ? r('event', `For the event in ${at(event[0])}`) : r('work', `For work in ${at(work[0])}`)]);
  if (cold) { add('warmhat', 1, [r('snowing', `It drops to ${D(coldest.lo)}`)]); add('gloves', 1, [r('snowing', `It drops to ${D(coldest.lo)}`)]); }

  // ---- bathroom
  if (age >= 1) add('toothbrush', 1, [r('moon', 'You need it the last morning')]);
  add('washbag', 1, [r('washbag', kid ? 'Soap, shampoo and a hairbrush' : 'Soap, shampoo, deodorant and a hairbrush', 'navy')]);
  if (baby) { add('diapers', Math.min(days, 3) * (age < 1 ? 8 : 6), [r('diapers', days > 3 ? 'Enough for 3 days. Buy more there' : 'Enough for every day')]); add('wipes', 1, [r('wipes', 'For diapers and sticky hands')]); }

  // ---- day bag
  const cc = home?.cc || homeCC, far = L.filter(l => l.stop.place.cc && cc && l.stop.place.cc !== cc);
  if (far.length) add('passport', 1, [r('passport', `You’re crossing into ${far[0].stop.place.country || 'another country'}`, 'navy')], 'day');
  else if (age >= 18 && t.mode !== 'car') add('idcard', 1, [r(t.mode === 'plane' ? 'plane' : 'city', t.mode === 'plane' ? 'They check it at the airport' : 'Some trains check it')], 'day');
  if (age >= 18) add('medicine', 1, [r('pills', 'Keep it with you, never in a checked bag')], 'day');
  if (age >= 13) add('charger', 1, [r('charger', 'You need it the last morning', 'white')], 'day');
  if (age >= 13 && far.length) {
    const no = far.map(l => needsAdapter(cc, l.stop.place.cc)), hit = no.findIndex(x => x === true);
    if (hit >= 0) add('adapter', 1, [r('adapter', `Plugs are different in ${far[hit].stop.place.country}`, 'white')], 'day');
    else if (no.some(x => x === undefined)) add('adapter', 1, [r('adapter', 'Plugs may be different there. Check before you go', 'white')], 'day');
  }
  if (!kid && work.length) add('laptop', 1, [r('work', `For work in ${at(work[0])}`)], 'day');
  if (age >= 6 && t.mode !== 'car') add('headphones', 1, [r(t.mode === 'plane' ? 'plane' : 'city', `For the ${t.mode}`)], 'day');
  const sunny = some(l => (l.hi >= 64 && l.rain < 0.45) || does(l, 'beach', 'snow', 'boat'))[0];
  if (sunny && age >= 3) add('sunglasses', 1, [r('sun', `For ${at(sunny)}`)], 'day');
  const hat = some(l => l.hi >= 74 || (l.hi >= 62 && does(l, 'beach', 'boat', 'hike')))[0];
  if (hat) add('sunhat', 1, [r('sun', `For the sun in ${at(hat)}`)], 'day');
  if (age >= 3) add('bottle', 1, [r('bottle', t.mode === 'plane' ? 'Take it empty through security' : 'For the way there', 'teal')], 'day');
  if (kid && age >= 3) add('book', 1, [r('book', 'For the way there', 'red')], 'day');
  if (age <= 7) add('teddy', 1, [r('teddy', 'For sleeping somewhere new')], 'day');
  if (baby) add('blanket', 1, [r('blanket', 'For naps on the way', 'yellow')], 'day');
  if (some(l => does(l, 'camp')).length) { const c = some(l => does(l, 'camp'))[0]; add('sleepingbag', 1, [r('camp', `For camping in ${at(c)}`)]); if (age >= 4) add('flashlight', 1, [r('camp', `For camping in ${at(c)}`)]); }
  return out;
}

export function sharedWants(t: Trip, ps: Person[]): Want[] {
  const L = legs(t), out: Want[] = [], at = (l: Leg) => l.stop.place.name;
  const sun = L.find(l => l.hi >= 70 || does(l, 'beach', 'boat', 'snow') || (does(l, 'hike') && l.hi >= 58));
  if (sun) out.push({ kind: 'sunscreen', qty: 1, reasons: [r('sun', `For ${at(sun)}`)] });
  if (tripDays(t) >= 3 || ps.some(p => isKid(ageNow(p, t.start)))) out.push({ kind: 'firstaid', qty: 1, reasons: [r('firstaid', 'Bandages, fever medicine and a thermometer')] });
  if (t.laundry && tripDays(t) > 4) { const w = washDay(t); out.push({ kind: 'soap', qty: 1, reasons: [r('soap', w ? `For the wash in ${w.place}` : 'For the wash')] }); }
  const bugs = L.find(l => does(l, 'hike', 'camp') && l.lo >= 45);
  if (bugs) out.push({ kind: 'bugspray', qty: 1, reasons: [r('hike', `For ${at(bugs)}`)] });
  const wet = L.find(l => l.rain >= 0.3 && l.hi >= 33 && does(l, 'city', 'museum', 'dinner', 'work'));
  if (wet) out.push({ kind: 'umbrella', qty: 1, reasons: [r('rain', `It rains in ${at(wet)}`)] });
  return out;
}

const itemOf = (pid: string, w: Want, rec: number, qty: number, more: Reason[], note?: Reason): Item => {
  const k = KINDS[w.kind];
  return { id: `${pid}:${w.kind}`, pid, kind: w.kind, qty, base: qty, rec, where: w.where || (k.group === 'Day bag' ? 'day' : 'bag'), packed: false, important: k.important || undefined, last: k.last || undefined, reasons: [...more, ...w.reasons, ...(note ? [note] : [])] };
};

export type Lesson = { pid: string; key: string; name?: string; l: Learned };
/** The full suggested list: the rules for this trip, corrected by each person's own record. */
export function plan(s: State, t: Trip, homeCC?: string): { items: Item[]; lessons: Lesson[] } {
  if (!t.stops.length) return { items: [], lessons: [] };
  const ps = tripPeople(s, t), items: Item[] = [], lessons: Lesson[] = [], ctx = context(t);
  for (const p of ps) {
    const W = wants(t, p, s.home, homeCC, s.units), known = new Set(W.map(w => w.kind));
    const team: Record<string, Learned> = Object.assign({}, ...TEAMS.map(g => teamed(s, p, g, Object.fromEntries(W.filter(w => g.kinds.includes(w.kind)).map(w => [w.kind, w.qty])), ctx, t.id)));
    // A stand-in the rules didn't think of joins the list for the same reasons as the thing it replaces.
    for (const [kind, l] of Object.entries(team)) if (!W.some(w => w.kind === kind)) { W.push({ kind, qty: 0, reasons: [] }); known.add(kind); void l; }
    if (W.some(w => TEAMS[0].kinds.includes(w.kind))) for (const e of extras(s, p, known, ctx, t.id)) if (TEAMS[0].kinds.includes(e.key)) {
      // They bring this one themselves: it takes the place of another, unless they really used more in all.
      const k = TEAMS[0].kinds.filter(x => team[x]?.qty).sort((a, b) => team[b].qty - team[a].qty)[0], n = Math.min(e.l.qty, Math.max(0, (team[k]?.qty || 0) - 1));
      if (k && n) { const q = team[k].qty - n; team[k] = { ...team[k], qty: q, change: q === team[k].rec ? 'same' : q < team[k].rec ? 'less' : 'more', reason: q === team[k].rec ? undefined : team[k].reason || { art: 'undo', text: `You bring your ${tileName(e.key).toLowerCase()} too` } }; }
    }
    for (const w of W) {
      const l = team[w.kind] || learned(s, p, w.kind, w.qty, ctx, t.id);
      if (l.change !== 'same') lessons.push({ pid: p.id, key: w.kind, l });
      if (l.qty > 0) items.push(itemOf(p.id, w, w.qty, l.qty, l.reason && l.change !== 'same' ? [l.reason] : [], l.note));
    }
    for (const x of extras(s, p, known, ctx, t.id)) {
      lessons.push({ pid: p.id, key: x.key, name: x.item?.name || x.name, l: x.l });
      const why = x.l.reason ? [x.l.reason] : [];
      if (x.key.startsWith('c:')) { const c = x.item?.custom || { size: 'small' as const, group: 'Extras' as const }; items.push({ id: `${p.id}:${x.key}`, pid: p.id, kind: 'custom', name: x.item?.name || x.name || x.key.slice(2), custom: c, qty: x.l.qty, base: x.l.qty, rec: 0, where: x.item?.where === 'worn' ? 'bag' : x.item?.where || (c.group === 'Day bag' ? 'day' : 'bag'), packed: false, important: x.item?.important, last: x.item?.last, reasons: why }); }
      else items.push(itemOf(p.id, { kind: x.key, qty: x.l.qty, reasons: why, where: x.item?.where }, 0, x.l.qty, []));
    }
  }
  for (const w of sharedWants(t, ps)) items.push(itemOf('all', w, w.qty, w.qty, []));
  return { items, lessons };
}
const gone = (l: Lesson[]) => l.filter(x => x.l.change === 'drop').map(x => ({ pid: x.pid, key: x.key, rec: x.l.rec }));
export const suggest = (s: State, t: Trip, homeCC?: string): Item[] => plan(s, t, homeCC).items;

/** Everything the lists depend on. If this changes, the lists may be out of date. */
export function fingerprint(s: State, t: Trip): string {
  return JSON.stringify([t.start, t.end, t.mode, t.overnight, t.laundry, t.people, t.styles, s.home?.cc,
    tripPeople(s, t).map(p => [p.age, p.cut]),
    legs(t).map(l => [l.stop.place.name, l.stop.place.cc, l.nights, [...l.stop.activities].sort(), Math.round(l.hi / 2), Math.round(l.lo / 2), Math.round(l.rain * 5), l.known]),
    [s.trips.filter(x => x.id !== t.id && x.finished && x.finished > t.made).map(x => [x.id, x.finished]), tripPeople(s, t).map(p => [p.forget, p.pins])]]);
}
/** True when only what we learned moved, not the plan or the weather. */
export function onlyLearned(s: State, t: Trip): boolean {
  try { const a = JSON.parse(t.listed || '[]'), b = JSON.parse(fingerprint(s, t)); return JSON.stringify(a.slice(0, -1)) === JSON.stringify(b.slice(0, -1)); } catch { return false; }
}

/** Shared things go in a grown-up's bag where there is one, the bag with the most room first. */
export function placeShared(t: Trip, items: Item[], ps: Person[]): Item[] {
  const out = items.map(i => ({ ...i }));
  for (const i of out) if (i.pid === 'all' && i.where === 'bag' && !t.bags.some(b => b.id === i.bagId)) {
    const others = out.filter(o => o !== i && (o.pid !== 'all' || o.bagId));
    const adult = (b: Bag) => b.people.some(id => (ps.find(p => p.id === id)?.age ?? 0) >= 16), fits = t.bags.map(b => bagFit({ bags: t.bags, items: others }, b, ps)).sort((a, b) => (b.room - b.out) - (a.room - a.out)), best = fits.find(f => adult(f.bag) && f.room >= 2) || fits[0];
    i.bagId = best?.bag.id;
  }
  return out;
}
export function makeLists(s: State, t: Trip, homeCC?: string): Trip {
  const p = plan(s, t, homeCC);
  return { ...t, items: placeShared(t, p.items, tripPeople(s, t)), dropped: gone(p.lessons), fixes: [], listed: fingerprint(s, t) };
}

/** Someone joined or left after the lists were made: their list arrives whole, or goes with them. */
export function syncPeople(s: State, t: Trip, homeCC?: string): Trip {
  if (!t.listed) return t;
  const had = new Set(t.items.map(i => i.pid)), fresh = suggest(s, t, homeCC).filter(i => i.pid !== 'all' && !had.has(i.pid));
  const keep = t.items.filter(i => i.pid === 'all' || t.people.includes(i.pid)).map(i => i.bagId && !t.bags.some(b => b.id === i.bagId) ? { ...i, bagId: undefined } : i);
  return { ...t, items: placeShared(t, [...keep, ...fresh], tripPeople(s, t)), fixes: t.fixes.filter(f => t.bags.some(b => b.id === f.bagId) && f.patches.every(p => keep.some(i => i.id === p.id))) };
}

export type Change = { id: string; item: Item; delta: number; kind: 'add' | 'more' | 'less' | 'drop' };
/** What we'd change now that the plan or the forecast moved. Keeps everything the person changed by hand. */
export function changes(s: State, t: Trip, homeCC?: string): Change[] {
  if (t.copied || !t.stops.length || !t.listed || t.listed === fingerprint(s, t)) return [];
  const next = suggest(s, t, homeCC), out: Change[] = [];
  for (const n of next) {
    const cur = t.items.find(i => i.id === n.id);
    if (!cur) { out.push({ id: n.id, item: n, delta: n.qty, kind: 'add' }); continue; }
    const d = n.qty - cur.base;
    if (!d) continue;
    if (cur.removed || cur.qty === 0) { if (cur.base === 0 && n.qty > 0) out.push({ id: n.id, item: n, delta: n.qty, kind: 'add' }); continue; }
    const q = Math.max(0, cur.qty + d);
    if (q !== cur.qty) out.push({ id: n.id, item: { ...n, qty: q }, delta: q - cur.qty, kind: q === 0 ? 'drop' : q > cur.qty ? 'more' : 'less' });
  }
  for (const c of t.items) if (!c.custom && !c.removed && c.qty > 0 && c.base > 0 && !next.some(n => n.id === c.id) && (c.pid === 'all' || t.people.includes(c.pid))) out.push({ id: c.id, item: { ...c, qty: 0 }, delta: -c.qty, kind: 'drop' });
  return out;
}
/** Applies the picked changes. The rest are remembered as answered, so we don't ask twice. */
export function applyChanges(s: State, t: Trip, picked: string[], homeCC?: string): Trip {
  const p = plan(s, t, homeCC), next = p.items, list = changes(s, t, homeCC);
  let items = t.items.filter(i => i.pid === 'all' || t.people.includes(i.pid)).map(i => {
    const n = next.find(x => x.id === i.id), c = list.find(x => x.id === i.id), yes = c && picked.includes(c.id);
    const base = n ? n.qty : i.custom ? i.base : 0;
    if (!yes) return { ...i, base, rec: n ? n.rec : i.rec, reasons: n ? n.reasons : i.reasons };
    const qty = c.item.qty;
    return { ...i, base, rec: n ? n.rec : i.rec, qty, removed: false, packed: i.packed && qty <= i.qty && qty > 0, reasons: n ? n.reasons : i.reasons };
  });
  for (const c of list) if (c.kind === 'add' && !items.some(i => i.id === c.id)) items.push(picked.includes(c.id) ? c.item : { ...c.item, qty: 0 });
  items = placeShared(t, items.filter(i => i.qty > 0 || i.base > 0), tripPeople(s, t));
  return { ...t, items, dropped: gone(p.lessons), listed: fingerprint(s, t), fixes: t.fixes.filter(f => t.bags.some(b => b.id === f.bagId)) };
}
export const weatherNote = (t: Trip) => t.start ? `Usual ${monthName(t.start)} weather` : 'Usual weather';
export const isShared = (kind: string) => SHARED.includes(kind);
export { allFits, today };
