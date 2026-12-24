// What to wear at a stop: advice from the weather, plus local habits only where we have sources for them.
import type { Activity, Item, Trip, Units } from './types';
import { activityName } from './catalog';
import { deg, toF, type Wx } from './weather';
import type { Stop } from './types';

export type Tip = { art: string; color?: string; text: string };
// Local notes gathered during design from oladaniela.com, juliedawnfox.com, portoalities.com, fullsuitcase.com and travelfashiongirl.com.
const LOCAL: Record<string, Tip[]> = {
  'PT:faro': [{ art: 'swimsuit', color: 'teal', text: 'Swimwear is for the beach. Cover up for shops and restaurants.' }],
  'PT:lisbon': [{ art: 'jeans', color: 'denim', text: 'Jeans, a simple top and sneakers. Heels are rare here.' }, { art: 'sneaker', color: 'navy', text: 'Shoes with grip. The stone paving gets slippery in the rain.' }],
  'PT:porto': [{ art: 'sweater', color: 'pink', text: 'Jeans and a cozy sweater. It’s cooler and wetter than Lisbon.' }]
};
export function tips(stop: Stop, w: Wx, u: Units): { local: boolean; list: Tip[] } {
  const local = LOCAL[`${stop.place.cc}:${stop.place.name.toLowerCase()}`];
  const hi = toF(w.hi), lo = toF(w.lo), H = deg(w.hi, u), N = deg(w.lo, u), out: Tip[] = [];
  const fits = (local || []).filter(x => (x.art !== 'swimsuit' || hi >= 64) && (x.art !== 'jeans' || hi < 84));
  const has = (...a: Activity[]) => stop.activities.some(x => a.includes(x));
  if (hi >= 85) out.push({ art: 'tee', color: 'teal', text: `It’s hot, near ${H}. Loose, light clothes and a hat for the sun.` });
  else if (hi >= 72) out.push({ art: 'tee', color: 'teal', text: lo < 60 ? `Short sleeves by day at ${H}, and a layer once it drops to ${N}.` : `Short sleeves all day. It stays above ${N} at night.` });
  else if (hi >= 60) out.push({ art: 'sweater', color: 'pink', text: `Mild days near ${H}, cool nights near ${N}. Dress in layers you can take off.` });
  else if (hi >= 45) out.push({ art: 'sweater', color: 'pink', text: `Cool all day, near ${H}. Long sleeves, long pants and a sweater.` });
  else out.push({ art: 'coat', color: 'navy', text: `Cold, near ${H} at best. A warm coat over a sweater, with a hat and gloves.` });
  if (w.snow >= 0.25) out.push({ art: 'boot', color: 'brown', text: 'Snow is likely. Boots, and socks you can swap when they get wet.' });
  else if (has('snow') && hi >= 45) out.push({ art: 'snowpants', color: 'navy', text: `At ${H}, snow won’t last in town. Check the snow report before you pack for it.` });
  else if (has('snow')) out.push({ art: 'boot', color: 'brown', text: 'For the snow: boots, and socks you can swap when they get wet.' });
  else if (w.rain >= 0.25 && hi < 40 && hi >= 33) out.push({ art: 'umbrella', color: 'blue', text: 'Rain or wet snow. Bring an umbrella, and wear shoes that can get wet.' });
  else if (w.rain >= 0.25) out.push({ art: 'jacket', color: 'yellow', text: 'Keep a rain jacket in your day bag, and wear shoes that can get wet.' });
  else if (w.wind >= 35) out.push({ art: 'jacket', color: 'yellow', text: 'It’s windy. A jacket helps more than a second sweater.' });
  if (has(...(hi < 60 ? ['swim'] : ['beach', 'swim']) as Activity[]) && hi < 68) out.push({ art: 'sweater', color: 'pink', text: 'Bring a warm layer to the water. It feels colder when you’re wet.' });
  if (has('hike')) out.push({ art: 'socks', color: 'grey', text: 'Wear your boots at home for a few days first, so they don’t rub.' });
  if (!fits.length) return { local: false, list: out.slice(0, 3) };
  return { local: true, list: [...fits, ...out].slice(0, 3) };
}

export type Outfit = { name: string; items: Item[] };
const TOP = ['tee', 'longtee', 'shirt', 'sweater'];
/** Outfits made only from what is on this person's list. */
export function outfitsFor(t: Trip, pid: string, stop: Stop, w: Wx): Outfit[] {
  const hi = toF(w.hi), lo = toF(w.lo), mine = t.items.filter(i => i.pid === pid && i.qty > 0 && !i.removed);
  const pick = (...kinds: string[]) => { for (const k of kinds) { const i = mine.find(x => x.kind === k); if (i) return i; } };
  const top = hi >= 66 ? pick('tee', 'longtee') : pick('longtee', 'tee'), low = hi >= 74 ? pick('shorts', 'pants', 'jeans') : pick('jeans', 'pants', 'shorts');
  const layer = hi < 50 || lo < 36 ? pick('coat', 'jacket') : hi < 72 || lo < 58 ? pick('sweater', 'jacket') : undefined;
  const wet = w.rain >= 0.3 ? pick('jacket', 'coat') : undefined, walk = pick('sneaker', 'boot');
  const set = (...a: (Item | undefined)[]) => a.filter((x, i, l) => x && l.indexOf(x) === i).slice(0, 4) as Item[];
  const by: Record<Activity, () => Item[]> = {
    beach: () => hi < 60 ? set(top, low, layer, walk) : set(pick('swimsuit', 'trunks'), hi >= 64 ? pick('tee') || top : pick('sweater') || top, pick('shorts') || low, pick('sandals') || walk),
    swim: () => set(pick('swimsuit', 'trunks'), top, pick('shorts') || low, pick('sandals') || walk),
    boat: () => set(top, low, pick('jacket') || layer, walk),
    hike: () => set(pick('tee', 'longtee'), hi >= 74 ? pick('shorts') || low : pick('pants', 'jeans'), pick('jacket') || layer, pick('boot') || walk),
    city: () => set(top, low, wet || layer, walk),
    dinner: () => set(...(pick('dress') ? [pick('dress')] : [pick('shirt') || top, pick('pants') || low]), pick('sweater'), pick('dressshoe') || walk),
    museum: () => set(top, pick('jeans', 'pants') || low, layer, walk),
    run: () => set(pick('runclothes'), pick('runshoe') || walk),
    work: () => set(pick('shirt') || top, pick('pants') || low, layer, pick('dressshoe') || walk),
    snow: () => set(pick('baselayer') || top, pick('snowpants') || low, pick('coat'), pick('boot') || walk),
    camp: () => set(pick('longtee') || top, pick('jeans', 'pants') || low, pick('sweater') || layer, pick('boot') || walk),
    event: () => set(...(pick('dress') ? [pick('dress')] : [pick('shirt') || top, pick('pants') || low]), hi < 60 ? layer : undefined, pick('dressshoe') || walk)
  };
  const out: Outfit[] = stop.activities.map(a => ({ name: activityName(a), items: by[a]() }));
  if (!stop.activities.some(a => a === 'dinner' || a === 'event') || out.length < 2) out.push({ name: stop.activities.length ? 'Evenings' : 'Every day', items: set(lo < 66 ? pick('longtee') || top : top, pick('jeans', 'pants') || low, lo < 42 ? pick('coat', 'jacket', 'sweater') : lo < 62 ? pick('sweater') || layer : undefined, walk) });
  return out.filter(o => o.items.length > 0);
}
export { TOP };
