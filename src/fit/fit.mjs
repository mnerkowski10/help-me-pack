// The fit rule for Help Me Pack. No dependencies. data = fit-data.json
// "share" = liters the list needs / liters on the bag's label.
// closePoint = the share at which a bag just closes. sd = how far that moves between people and bags.
export const RULE = {
  hardExtra: 1.15,                       // hard things (shoes, washbag, chargers) also waste the corners around them
  closePoint: 0.88, sd: 0.12,            // nine reported closing points, see README
  fitsAt: -1.92, wontAt: 1,              // the two lines, in sd from the closing point: 0.65 and 1.00 before any learning
};
export const lines = ({ closePoint, sd } = RULE) => ({ fitsUpTo: closePoint + RULE.fitsAt * sd, wontCloseFrom: closePoint + RULE.wontAt * sd });

export function pairLiters(data, type, chart, size) {
  const f = data.footwear, cm = f.footCm[chart]?.[size];
  if (cm === undefined) throw Error(`unknown shoe size ${chart} ${size}`);
  return f.pairFactor * (cm + f.addCm) ** 3 / 1000 * f.types[type].factor;
}
export function itemLiters(data, x, { womensCut = false } = {}) {
  if (x.shoes) return pairLiters(data, x.shoes, x.chart, x.size);
  const it = data.items[x.item]; if (!it) throw Error('unknown item ' + x.item);
  const l = typeof it.liters === 'number' ? it.liters : it.liters[x.size];
  if (l === undefined) throw Error(`unknown size ${x.size} for ${x.item}`);
  return (x.womensCut ?? womensCut) && data.womensCut.applies.includes(it.group) ? l * data.womensCut.factor : l;
}
// list: [{ item, size, n }] or [{ shoes, chart, size, n }]. worn: true leaves a line out of the bag.
export function need(data, list, opts) {
  return list.reduce((sum, x) => x.worn ? sum : sum + (x.n ?? 1) * itemLiters(data, x, opts) * (x.shoes || data.items[x.item].body === 'hard' ? data.rule.hardExtra : 1), 0);
}
// learned: what learn() returned for this person, or nothing
export function fit(data, list, bagLiters, { learned, ...opts } = {}) {
  const liters = need(data, list, opts), share = liters / bagLiters, l = lines(learned);
  return { liters, share, answer: share <= l.fitsUpTo ? 'fits' : share < l.wontCloseFrom ? 'tight' : 'wont-close', ...l };
}
// After a trip: seen = [{ share, how: 'room' | 'just' | 'no' }]. Bayes on a grid; moves the lines toward this person's own packing.
export function learn(seen, { closePoint, sd } = RULE, noise = 0.12) {
  const up = z => 1 / (1 + Math.exp(-1.7 * z)); let w = 0, m = 0, q = 0;
  for (let c = 0.4; c <= 1.5; c += 0.005) {
    let p = Math.exp(-0.5 * ((c - closePoint) / sd) ** 2);
    for (const { share, how } of seen) p *= how === 'just' ? Math.exp(-0.5 * ((c - share) / noise) ** 2) : up((how === 'no' ? share - c : c - share) / noise);
    w += p; m += p * c; q += p * c * c;
  }
  m /= w; return { closePoint: m, sd: Math.max(0.05, Math.sqrt(q / w - m * m)) };
}
