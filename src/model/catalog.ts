import type { Activity, BagType, Group, Person } from './types';

export type Kind = {
  one: string; many: string; art: string; color?: string; group: Group;
  piece?: 'roll' | 'fold' | 'pouch' | 'sock' | 'shoe'; per?: number; // per: how many share one drawn piece
  guide?: string; last?: boolean; important?: boolean; private?: boolean; wearable?: boolean; tile?: string; everyday?: boolean;
};
const k = (one: string, many: string, art: string, color: string | undefined, group: Group, more: Partial<Kind> = {}): Kind => ({ one, many, art, color, group, ...more });

export const KINDS: Record<string, Kind> = {
  tee: k('T-shirt', 'T-shirts', 'tee', 'teal', 'Tops', { piece: 'roll', guide: 'tee', wearable: true }),
  longtee: k('long-sleeve top', 'long-sleeve tops', 'longtee', 'grey', 'Tops', { piece: 'roll', guide: 'tee', wearable: true, tile: 'Long sleeves' }),
  shirt: k('dress shirt', 'dress shirts', 'dressshirt', undefined, 'Tops', { piece: 'fold', guide: 'shirt', wearable: true }),
  sweater: k('sweater', 'sweaters', 'sweater', 'pink', 'Tops', { piece: 'fold', guide: 'sweater', wearable: true }),
  hoodie: k('hoodie', 'hoodies', 'hoodie', 'grey', 'Tops', { piece: 'fold', guide: 'sweater', wearable: true }),
  baselayer: k('set of thermals', 'sets of thermals', 'baselayer', 'navy', 'Tops', { piece: 'roll', wearable: true, tile: 'Thermals' }),
  jeans: k('pair of jeans', 'pairs of jeans', 'jeans', 'denim', 'Bottoms', { piece: 'roll', guide: 'jeans', wearable: true, tile: 'Jeans' }),
  pants: k('pair of light pants', 'pairs of light pants', 'pants', 'sand', 'Bottoms', { piece: 'roll', guide: 'jeans', wearable: true, tile: 'Light pants' }),
  shorts: k('pair of shorts', 'pairs of shorts', 'shorts', 'olive', 'Bottoms', { piece: 'roll', guide: 'jeans', wearable: true, tile: 'Shorts' }),
  leggings: k('pair of leggings', 'pairs of leggings', 'leggings', 'black', 'Bottoms', { piece: 'roll', guide: 'jeans', wearable: true, tile: 'Leggings' }),
  skirt: k('skirt', 'skirts', 'skirt', 'pink', 'Bottoms', { piece: 'roll', wearable: true }),
  snowpants: k('pair of snow pants', 'pairs of snow pants', 'snowpants', 'navy', 'Bottoms', { piece: 'fold', wearable: true, tile: 'Snow pants' }),
  dress: k('dress', 'dresses', 'dress', 'red', 'Dress, swim', { piece: 'fold', guide: 'dress', wearable: true }),
  swimsuit: k('swimsuit', 'swimsuits', 'swimsuit', 'teal', 'Dress, swim', { piece: 'pouch', wearable: true }),
  trunks: k('pair of swim trunks', 'pairs of swim trunks', 'trunks', 'teal', 'Dress, swim', { piece: 'pouch', wearable: true, tile: 'Swim trunks' }),
  runclothes: k('running outfit', 'running outfits', 'runclothes', 'olive', 'Dress, swim', { piece: 'roll', wearable: true, tile: 'Running outfit' }),
  briefs: k('pair of underwear', 'pairs of underwear', 'briefs', 'pink', 'Underwear', { piece: 'sock', per: 3, guide: 'socks', wearable: true, tile: 'Underwear', everyday: true }),
  bra: k('bra', 'bras', 'bra', 'grey', 'Underwear', { piece: 'pouch', per: 3, wearable: true }),
  socks: k('pair of socks', 'pairs of socks', 'socks', 'grey', 'Underwear', { piece: 'sock', per: 2, guide: 'socks', wearable: true, tile: 'Socks', everyday: true }),
  pj: k('pair of pajamas', 'pairs of pajamas', 'pj', 'lilac', 'Underwear', { piece: 'fold', wearable: true, tile: 'Pajamas' }),
  jacket: k('rain jacket', 'rain jackets', 'jacket', 'yellow', 'Coat, shoes', { piece: 'fold', wearable: true }),
  coat: k('warm coat', 'warm coats', 'coat', 'navy', 'Coat, shoes', { piece: 'fold', wearable: true }),
  sneaker: k('pair of walking shoes', 'pairs of walking shoes', 'sneaker', 'navy', 'Coat, shoes', { piece: 'shoe', wearable: true, tile: 'Walking shoes' }),
  sandals: k('pair of sandals', 'pairs of sandals', 'sandals', 'brown', 'Coat, shoes', { piece: 'shoe', wearable: true, tile: 'Sandals' }),
  boot: k('pair of boots', 'pairs of boots', 'boot', 'brown', 'Coat, shoes', { piece: 'shoe', wearable: true, tile: 'Boots' }),
  dressshoe: k('pair of dress shoes', 'pairs of dress shoes', 'dressshoe', 'brown', 'Coat, shoes', { piece: 'shoe', wearable: true, tile: 'Dress shoes' }),
  runshoe: k('pair of running shoes', 'pairs of running shoes', 'runshoe', 'red', 'Coat, shoes', { piece: 'shoe', wearable: true, tile: 'Running shoes' }),
  warmhat: k('warm hat', 'warm hats', 'warmhat', 'red', 'Coat, shoes', { piece: 'sock', wearable: true }),
  gloves: k('pair of gloves', 'pairs of gloves', 'gloves', 'navy', 'Coat, shoes', { piece: 'sock', wearable: true, tile: 'Gloves' }),
  scarf: k('scarf', 'scarves', 'scarf', 'red', 'Coat, shoes', { piece: 'roll', wearable: true }),
  belt: k('belt', 'belts', 'belt', 'brown', 'Coat, shoes', { piece: 'sock', wearable: true }),
  washbag: k('washbag', 'washbags', 'washbag', 'teal', 'Bathroom', { piece: 'pouch' }),
  toothbrush: k('toothbrush', 'toothbrushes', 'toothbrush', 'teal', 'Bathroom', { last: true }),
  diapers: k('diaper', 'diapers', 'diapers', undefined, 'Bathroom', { piece: 'pouch', per: 12 }),
  wipes: k('pack of wipes', 'packs of wipes', 'wipes', undefined, 'Bathroom', { piece: 'pouch' }),
  contacts: k('glasses or contacts', 'glasses or contacts', 'glasses', undefined, 'Bathroom', { piece: 'pouch', important: true, last: true }),
  makeup: k('makeup bag', 'makeup bags', 'makeup', 'pink', 'Bathroom', { piece: 'pouch' }),
  razor: k('razor', 'razors', 'razor', 'teal', 'Bathroom', { piece: 'sock' }),
  hairdryer: k('hair dryer', 'hair dryers', 'hairdryer', 'red', 'Bathroom', { piece: 'pouch' }),
  passport: k('passport', 'passports', 'passport', 'navy', 'Day bag', { important: true, last: true }),
  idcard: k('photo ID', 'photo IDs', 'idcard', undefined, 'Day bag', { important: true, last: true }),
  medicine: k('medicine, if you take any', 'medicines', 'pills', undefined, 'Day bag', { important: true, private: true, tile: 'Medicine' }),
  charger: k('phone charger', 'phone chargers', 'charger', 'white', 'Day bag', { last: true }),
  adapter: k('plug adapter', 'plug adapters', 'adapter', 'white', 'Day bag'),
  headphones: k('pair of headphones', 'pairs of headphones', 'headphones', 'black', 'Day bag'),
  laptop: k('laptop and charger', 'laptops and chargers', 'laptop', undefined, 'Day bag', { last: true }),
  sunglasses: k('pair of sunglasses', 'pairs of sunglasses', 'sunglasses', undefined, 'Day bag'),
  sunhat: k('sun hat', 'sun hats', 'sunhat', 'sand', 'Day bag', { wearable: true }),
  bottle: k('water bottle', 'water bottles', 'bottle', 'teal', 'Day bag'),
  tablet: k('tablet or e-reader', 'tablets', 'tablet', undefined, 'Day bag', { last: true }),
  camera: k('camera', 'cameras', 'camera', 'black', 'Day bag'),
  pillow: k('travel pillow', 'travel pillows', 'pillow', 'denim', 'Day bag'),
  book: k('book or game', 'books or games', 'book', 'red', 'Day bag'),
  teddy: k('favorite toy', 'favorite toys', 'teddy', undefined, 'Day bag', { important: true, last: true }),
  blanket: k('small blanket', 'small blankets', 'blanket', 'yellow', 'Day bag'),
  goggles: k('pair of swim goggles', 'pairs of swim goggles', 'swim', undefined, 'Dress, swim', { piece: 'pouch', tile: 'Swim goggles' }),
  nightlight: k('night light', 'night lights', 'nightlight', undefined, 'Extras', { piece: 'pouch' }),
  sleepingbag: k('sleeping bag', 'sleeping bags', 'sleepingbag', 'olive', 'Extras', { piece: 'roll' }),
  flashlight: k('flashlight', 'flashlights', 'flashlight', undefined, 'Extras', { piece: 'pouch' }),
  // one for everyone
  sunscreen: k('sunscreen', 'sunscreens', 'sunscreen', undefined, 'Bathroom', { piece: 'pouch' }),
  firstaid: k('first-aid kit', 'first-aid kits', 'firstaid', undefined, 'Bathroom', { piece: 'pouch' }),
  soap: k('laundry soap', 'laundry soaps', 'soap', undefined, 'Bathroom', { piece: 'pouch' }),
  bugspray: k('bug spray', 'bug sprays', 'bugspray', undefined, 'Bathroom', { piece: 'pouch' }),
  umbrella: k('umbrella', 'umbrellas', 'umbrella', 'blue', 'Extras', { piece: 'pouch' })
};
export const SHARED = ['sunscreen', 'firstaid', 'soap', 'bugspray', 'umbrella'];
const NO_NUMBER = new Set(['washbag', 'toothbrush', 'passport', 'idcard', 'medicine', 'charger', 'adapter', 'laptop', 'sunhat', 'teddy', 'blanket', 'sunscreen', 'firstaid', 'soap', 'bugspray', 'umbrella', 'bottle', 'book', 'sleepingbag', 'flashlight', 'headphones', 'sunglasses', 'contacts', 'makeup', 'razor', 'hairdryer', 'tablet', 'camera', 'pillow', 'goggles', 'nightlight', 'belt', 'scarf']);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const plain = (kind: string) => { const x = KINDS[kind]; return x.one.replace(/^(pair|set|pack) of /, ''); };
export const GROUPS: Group[] = ['Tops', 'Bottoms', 'Dress, swim', 'Underwear', 'Coat, shoes', 'Bathroom', 'Day bag', 'Extras'];
export const GROUP_ART: Record<Group, [string, string?]> = {
  Tops: ['tee', 'teal'], Bottoms: ['jeans', 'denim'], 'Dress, swim': ['swimsuit', 'red'], Underwear: ['briefs', 'pink'],
  'Coat, shoes': ['jacket', 'yellow'], Bathroom: ['washbag', 'navy'], 'Day bag': ['passport', 'navy'], Extras: ['other']
};
/** "4 T-shirts", "1 pair of jeans", "Passport", "2 passports" */
export function itemName(kind: string, qty: number, custom?: string): string {
  if (custom) return qty > 1 ? `${qty} × ${custom}` : custom;
  const x = KINDS[kind];
  if (kind === 'medicine') return qty > 1 ? 'Medicine' : cap(x.one);
  if (NO_NUMBER.has(kind) && qty === 1) return cap(plain(kind));
  return `${qty} ${qty === 1 ? x.one : x.many}`;
}
/** Bare name for tiles and sentences: "T-shirts", "Jeans" */
export const tileName = (kind: string, custom?: string, n = NO_NUMBER.has(kind) ? 1 : 2) => custom || KINDS[kind].tile || cap(n === 1 ? KINDS[kind].one : KINDS[kind].many);
export const bareName = (kind: string, custom?: string) => (custom || plain(kind)).toLowerCase().replace(/^t-shirt/, 'T-shirt');

export const ACTIVITIES: [Activity, string][] = [
  ['beach', 'Beach'], ['swim', 'Swimming'], ['boat', 'Boat trip'], ['hike', 'Hiking'], ['city', 'City walks'], ['dinner', 'Nice dinner'],
  ['museum', 'Museums'], ['run', 'Running'], ['work', 'Work'], ['snow', 'Snow'], ['camp', 'Camping'], ['event', 'Big event']
];
/** In the cold months the winter things come first. Goes by the date and the map, so nothing moves while the weather loads. */
export function activitiesFor(p: { lat?: number; elev?: number }, date?: string): [Activity, string][] {
  const m = date ? +date.slice(5, 7) : 0, lat = p.lat ?? 0, winter = lat > 0 ? m >= 11 || m > 0 && m <= 3 : m >= 6 && m <= 9;
  if (!winter || !(Math.abs(lat) > 46 || Math.abs(lat) > 34 && (p.elev || 0) > 900)) return ACTIVITIES;
  const order = ['snow', 'city', 'dinner', 'museum', 'hike', 'swim', 'work', 'run', 'event', 'boat', 'camp', 'beach'];
  return [...ACTIVITIES].sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]));
}
export const activityName = (a: Activity) => ACTIVITIES.find(x => x[0] === a)![1];

export const BAGS: Record<BagType, { name: string; liters: number; note: string; sub: string; min: number; max: number }> = {
  backpack: { name: 'Backpack', liters: 25, note: 'Under the seat', sub: 'A usual school or day backpack', min: 10, max: 60 },
  carryon: { name: 'Carry-on', liters: 38, note: '22 x 14 x 9 inches', sub: 'Allowed on most big U.S. airlines', min: 20, max: 50 },
  medium: { name: 'Medium', liters: 65, note: 'About 25 inches tall', sub: 'You check it in at the airport', min: 45, max: 85 },
  large: { name: 'Large', liters: 100, note: 'About 29 inches tall', sub: 'You check it in at the airport', min: 75, max: 140 }
};

// ---------- sizes ----------
export const KID_SIZES = ['Newborn', '6 months', '12 months', '18 months', '2T', '3T', '4T', '5', '6', '7', '8', '10', '12', '14', '16'];
export const ADULT_TOPS = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'];
export const W_BOTTOMS = ['0', '2', '4', '6', '8', '10', '12', '14', '16', '18', '20', '22', '24'];
export const M_BOTTOMS = ['28', '29', '30', '31', '32', '33', '34', '36', '38', '40', '42', '44', '46', '48'];
const half = (a: number, b: number) => Array.from({ length: (b - a) * 2 + 1 }, (_, i) => String(a + i / 2));
export const W_SHOES = half(5, 13), M_SHOES = half(6, 15);
export const KID_SHOES = ['Baby 0', 'Baby 1', 'Baby 2', 'Baby 3', 'Baby 4', ...Array.from({ length: 9 }, (_, i) => 'Kids ' + (i + 5)), ...Array.from({ length: 7 }, (_, i) => 'Youth ' + (i + 1))];
export const isKid = (age: number) => age < 13;
export function sizeLists(age: number, cut: 'w' | 'm') {
  if (isKid(age)) return { top: KID_SIZES, bottom: KID_SIZES, shoe: KID_SHOES };
  // Teens can be in kids' or adult sizes, so both are offered.
  const teen = age < 18;
  const top = teen ? ['12', '14', '16', ...ADULT_TOPS] : ADULT_TOPS;
  return cut === 'w' ? { top, bottom: teen ? ['Girls 12', 'Girls 14', 'Girls 16', ...W_BOTTOMS] : W_BOTTOMS, shoe: W_SHOES } : { top, bottom: teen ? ['Boys 12', 'Boys 14', 'Boys 16', ...M_BOTTOMS] : M_BOTTOMS, shoe: M_SHOES };
}
/** A starting point from age alone. The person can change every one. */
export function guessSizes(age: number, cut: 'w' | 'm') {
  if (age < 13) {
    const byAge = ['6 months', '18 months', '2T', '3T', '4T', '5', '6', '7', '8', '10', '10', '12', '14'][age];
    const shoe = ['Baby 2', 'Kids 5', 'Kids 7', 'Kids 9', 'Kids 10', 'Kids 11', 'Kids 12', 'Kids 13', 'Youth 1', 'Youth 2', 'Youth 3', 'Youth 4', 'Youth 5'][age];
    return { top: byAge, bottom: byAge, shoe };
  }
  if (age < 16) return cut === 'w' ? { top: 'S', bottom: '2', shoe: '7.5' } : { top: 'S', bottom: '29', shoe: '8.5' };
  return cut === 'w' ? { top: 'M', bottom: '8', shoe: '8.5' } : { top: 'L', bottom: '34', shoe: '10.5' };
}
export const sizeLine = (p: Pick<Person, 'top' | 'shoe'>) => `Clothes ${p.top}, shoes ${p.shoe.replace(/^(Kids|Youth|Baby) /, '')}`;

/** Things to tap on someone's first trip: "What do you always bring?" */
export const ALWAYS = (age: number, cut: 'w' | 'm'): string[] => age < 3 ? ['nightlight', 'book', 'hoodie'] : age < 13 ? ['tablet', 'nightlight', 'goggles', 'hoodie', 'pillow', 'contacts', 'camera', ...(cut === 'w' ? ['leggings', 'skirt'] : ['belt'])]
  : ['contacts', 'hoodie', 'tablet', 'laptop', 'book', 'razor', 'pillow', 'camera', ...(cut === 'w' ? ['makeup', 'hairdryer', 'leggings', 'skirt'] : ['belt', 'goggles']), 'scarf'];

/** The mixed group is called after what is really in it, and shows it: "Dresses", "Swim" or "Dress, swim". */
export function groupLabel(g: Group, kinds: string[]): string {
  if (g !== 'Dress, swim') return g;
  const m = [...new Set(kinds.filter(k => KINDS[k]).map(k => k === 'dress' ? 'Dresses' : k === 'runclothes' ? 'Running' : 'Swim'))].sort();
  return m.length < 2 ? m[0] || g : m.map((x, i) => i ? x.toLowerCase() : x.replace('Dresses', 'Dress')).join(', ');
}
export const groupArt = (g: Group, kinds: string[]): [string, string?] => { const k = g === 'Dress, swim' ? KINDS[kinds.find(x => KINDS[x]) || ''] : undefined; return k ? [k.art, k.color] : GROUP_ART[g]; };
