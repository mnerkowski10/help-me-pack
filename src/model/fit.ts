// Turns the app's lists into the fit rule's terms. The numbers and the rule live in src/fit, copied from the fit research; change them there.
import data from '../fit/fit-data.json';
import { RULE, learn, lines, need, type Learned, type Line } from '../fit/fit.mjs';
import type { Bag, Item, Person, State, Trip } from './types';
import { isKid } from './catalog';

type Sizes = Pick<Person, 'age' | 'cut' | 'top' | 'bottom' | 'shoe'> & { knit?: 'thin' | 'thick' };
/** App item -> what it counts as. Several entries add up. x: times as big. */
const AS: Record<string, { item: string; by?: 'top' | 'bottom'; x?: number }[]> = {
  tee: [{ item: 'tshirt', by: 'top' }], longtee: [{ item: 'longtee', by: 'top' }], shirt: [{ item: 'dressshirt', by: 'top' }], sweater: [{ item: 'sweater', by: 'top' }],
  jeans: [{ item: 'jeans', by: 'bottom' }], pants: [{ item: 'pants', by: 'bottom' }], shorts: [{ item: 'shorts', by: 'bottom' }], dress: [{ item: 'dress', by: 'top' }],
  swimsuit: [{ item: 'swimsuit', by: 'top' }], trunks: [{ item: 'swimtrunks', by: 'bottom' }], runclothes: [{ item: 'tshirt', by: 'top' }, { item: 'shorts', by: 'bottom' }],
  briefs: [{ item: 'underwear', by: 'bottom' }], bra: [{ item: 'bra', by: 'top' }], socks: [{ item: 'socks', by: 'top' }], pj: [{ item: 'pajamas', by: 'top' }],
  jacket: [{ item: 'rainjacket', by: 'top' }], coat: [{ item: 'wintercoat', by: 'top' }], warmhat: [{ item: 'beanie', by: 'top' }], gloves: [{ item: 'gloves', by: 'top' }], sunhat: [{ item: 'sunhat', by: 'top' }],
  baselayer: [{ item: 'longtee', by: 'top' }, { item: 'leggings', by: 'bottom' }], washbag: [{ item: 'washbag' }],
  sunscreen: [{ item: 'sunscreen' }], firstaid: [{ item: 'firstaid' }], soap: [{ item: 'soap' }], medicine: [{ item: 'medicine' }], charger: [{ item: 'charger' }], adapter: [{ item: 'adapter' }], passport: [{ item: 'passport' }], sunglasses: [{ item: 'sunglasses' }], laptop: [{ item: 'laptop' }], book: [{ item: 'book' }], bottle: [{ item: 'waterbottle' }], teddy: [{ item: 'teddy' }],
  // Not in the research, so these borrow the closest thing that is.
  hoodie: [{ item: 'hoodie', by: 'top' }], leggings: [{ item: 'leggings', by: 'bottom' }], skirt: [{ item: 'skirt', by: 'bottom' }], scarf: [{ item: 'scarf', by: 'top' }], belt: [{ item: 'belt', by: 'top' }], makeup: [{ item: 'makeup' }], hairdryer: [{ item: 'hairdryer' }], tablet: [{ item: 'tablet' }],
  contacts: [{ item: 'sunglasses' }], razor: [{ item: 'adapter' }], camera: [{ item: 'tablet' }], pillow: [{ item: 'teddy', x: 1.5 }], goggles: [{ item: 'sunglasses' }], nightlight: [{ item: 'adapter' }],
  snowpants: [{ item: 'puffer', by: 'top' }], bugspray: [{ item: 'sunscreen' }], flashlight: [{ item: 'sunscreen' }], umbrella: [{ item: 'sunscreen', x: 2 }], toothbrush: [{ item: 'passport', x: 2 }], idcard: [{ item: 'passport' }],
  diapers: [{ item: 'tshirt', by: 'top', x: 1.2 }], wipes: [{ item: 'firstaid' }], blanket: [{ item: 'beachtowel' }], headphones: [{ item: 'book' }], sleepingbag: [{ item: 'beachtowel', x: 3 }]
};
const SHOES: Record<string, string> = { sneaker: 'sneakers', runshoe: 'sneakers', sandals: 'sandals', boot: 'boots', dressshoe: 'dress' };
const CUSTOM: Record<string, number> = { small: 0.3, medium: 2.8, large: 5.5 }; // like a phone, a sweater, a pair of boots
const known = new Set(data.sizes);
const BABY: Record<string, number> = { Newborn: 0.55, '6 months': 0.65, '12 months': 0.78, '18 months': 0.9 };

/** Clothing size on the research's chart, and a factor for baby sizes it doesn't have. */
export function chartSize(size: string, by: 'top' | 'bottom', cut: 'w' | 'm', kid: boolean): { size: string; x: number } {
  if (size in BABY) return { size: '2T', x: BABY[size] };
  const s = size.replace(/^(Girls|Boys) /, '');
  if (s !== size || kid || by === 'top') return { size: known.has(s) ? s : 'M', x: 1 };
  const n = +size, at = (steps: [number, string][]) => steps.find(z => n <= z[0])?.[1] || '3XL';
  return { size: cut === 'w' ? at([[2, 'XS'], [6, 'S'], [10, 'M'], [14, 'L'], [18, 'XL'], [22, '2XL']]) : at([[28, 'XS'], [30, 'S'], [33, 'M'], [36, 'L'], [40, 'XL'], [44, '2XL']]), x: 1 };
}
function shoeLine(kind: string, shoe: string, cut: 'w' | 'm'): Line & { x?: number } {
  const m = shoe.match(/^(Baby|Kids|Youth) (\d+)/), type = SHOES[kind];
  if (!m) return { shoes: type, chart: cut === 'w' ? 'womens' : 'mens', size: shoe };
  if (m[1] === 'Baby') return { shoes: type, chart: 'kidsToddler', size: '5', x: 0.55 + +m[2] * 0.09 };
  return { shoes: type, chart: m[1] === 'Kids' ? 'kidsToddler' : 'kidsBig', size: m[2] };
}
const REF: Sizes = { age: 30, cut: 'm', top: 'M', bottom: '32', shoe: '9' };
/** Liters one of this item takes in a bag for this person, including the 15% that hard things waste around them. */
export function liters(item: Pick<Item, 'kind' | 'custom' | 'knit'>, p: Sizes = REF): number {
  if (item.custom) return CUSTOM[item.custom.size];
  const kid = isKid(p.age), womensCut = p.cut === 'w' && p.age >= 13;
  if (SHOES[item.kind]) { const { x = 1, ...l } = shoeLine(item.kind, p.shoe, p.cut); return x * need(data, [l]); }
  const as = AS[item.kind];
  if (!as) throw new Error('No volume for ' + item.kind);
  return as.reduce((sum, a) => {
    const name = item.kind === 'sweater' && (item.knit || p.knit) === 'thin' ? 'cardigan' : a.item;
    if (!a.by) return sum + (a.x || 1) * (item.kind === 'washbag' && kid ? 0.5 : 1) * need(data, [{ item: name }]);
    const c = chartSize(a.by === 'top' ? p.top : p.bottom, a.by, p.cut, kid);
    return sum + (a.x || 1) * c.x * need(data, [{ item: name, size: c.size }], { womensCut });
  }, 0);
}

export const bagOf = (trip: Pick<Trip, 'bags'>, item: Pick<Item, 'pid' | 'bagId' | 'where'>): Bag | undefined =>
  item.where !== 'bag' ? undefined
    : trip.bags.find(b => b.id === item.bagId) || trip.bags.find(b => b.people.includes(item.pid)) || trip.bags[0];

export type FitState = 'fits' | 'snug' | 'risky' | 'over';
/**
 * fits: about 19 bags in 20 close. snug: about 3 in 4 or better, with a push. risky: could go either way or worse. over: it won't close.
 * room: liters you can still add and expect it to close. out: liters to take out until it should close.
 */
export type Fit = { bag: Bag; used: number; share: number; cap: number; room: number; out: number; state: FitState; items: Item[] };
export const bad = (f: Pick<Fit, 'state'>) => f.state === 'over' || f.state === 'risky';
export const marks = (l: Learned = RULE) => { const x = lines(l); return { fits: x.fitsUpTo, snug: l.closePoint - 0.67 * l.sd, over: x.wontCloseFrom }; };

/** What we learned about how these people pack, from bags that did or didn't close. */
export function learnedFor(s: Pick<State, 'trips'>, ids: string[], skip?: string): Learned | undefined {
  const seen = s.trips.filter(t => t.id !== skip && t.closed).flatMap(t => t.bags.filter(b => b.people.some(p => ids.includes(p)) && t.closed![b.id]).map(b => t.closed![b.id]));
  return seen.length ? learn(seen.slice(-6)) : undefined;
}
export function bagFit(trip: Pick<Trip, 'bags' | 'items'>, bag: Bag, people: Person[], learned?: Learned): Fit {
  const items = trip.items.filter(i => i.qty > 0 && bagOf(trip, i)?.id === bag.id);
  const used = items.reduce((s, i) => s + i.qty * liters(i, people.find(p => p.id === i.pid)), 0), share = used / bag.liters, m = marks(learned);
  return { bag, used, share, cap: bag.liters, room: Math.max(0, m.snug * bag.liters - used), out: Math.max(0, used - m.snug * bag.liters), items, state: share <= m.fits ? 'fits' : share <= m.snug ? 'snug' : share < m.over ? 'risky' : 'over' };
}
export type Know = (b: Bag) => Learned | undefined;
export const knowing = (s: Pick<State, 'trips'>, skip?: string): Know => b => learnedFor(s, b.people, skip);
export const allFits = (trip: Pick<Trip, 'bags' | 'items'>, people: Person[], know?: Know) => trip.bags.map(b => bagFit(trip, b, people, know?.(b)));

/** It has room on paper, but bags like it didn't close before. */
export const byPast = (f: Fit) => f.state === 'over' && f.share < 0.985;
/** Rounded liters for people. A bag that won't close is never shown as having room, unless that comes from earlier trips. */
export const shownUsed = (f: Fit) => f.state === 'over' && !byPast(f) ? Math.max(Math.round(f.used), f.bag.liters) : Math.round(f.used);
export const up = (n: number) => Math.max(1, Math.ceil(n - 1e-6));
export const down = (n: number) => Math.max(0, Math.floor(n + 1e-6));
export const about = (n: number) => n < 0.75 ? 'less than 1 L' : `about ${Math.round(n)} L`;
export const shoppingBag = (fits: Fit[]): Fit | undefined => [...fits].sort((a, b) => b.room - a.room)[0];
