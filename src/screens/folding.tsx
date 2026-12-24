import type { Route } from '../router';
import { back } from '../router';
import { get } from '../store';
import { Art, BackTo, Card, Go, H1, H2, Lead, Line, Main, NotFound, Screen, Svg, Tabs, Tap } from '../ui/kit';
import { STEPS } from '../art/guides.js';
import { openCase } from '../art';
import { itemName, KINDS } from '../model/catalog';
import { live, tripName } from '../model/trip';
import { isUp } from './helpers';

// Which? packed the same clothes four ways and rolling didn't fit more, so nothing here promises extra room.
type Guide = { name: string; sub: string; short: string; title: string; intro: string; steps: string[]; tip: string; art: string; color?: string };
export const GUIDES: Record<string, Guide> = {
  tee: { name: 'T-shirts', sub: 'Roll them so you see every one', short: 'Roll it up', title: 'Roll a T-shirt', intro: 'Rolls sit side by side, so you see every one.', steps: ['Lay it face down and smooth it out.', 'Fold one side to the middle, then the sleeve back.', 'Do the same with the other side.', 'Roll it from the hem to the collar.'], tip: 'Rolling means fewer creases and no digging. It doesn’t make more room, so pack the same number either way.', art: 'tee', color: 'teal' },
  jeans: { name: 'Jeans', sub: 'Start at the waist', short: 'Roll them up', title: 'Roll a pair of jeans', intro: 'Start at the waist, the thickest part. It works for pants and shorts too.', steps: ['Lay them flat with the pockets empty.', 'Fold one leg over the other.', 'Tuck in the point at the seat.', 'Roll from the waist to the hems.'], tip: 'Wear your heaviest pair to travel. That does free up room.', art: 'jeans', color: 'denim' },
  sweater: { name: 'Sweaters', sub: 'Roll thin ones, fold thick ones', short: 'Fold it flat', title: 'Pack a sweater', intro: 'Thick ones fold flat, thin ones roll.', steps: ['Lay it face down and smooth it out.', 'Fold both sleeves across the back.', 'Thick knit? Fold it in half, hem to neck.', 'Thin knit? Roll it from hem to neck instead.'], tip: 'Wear the thickest one to travel. It’s one of the biggest things you pack.', art: 'sweater', color: 'pink' },
  shirt: { name: 'Dress shirts', sub: 'Keep the collar in shape', short: 'Fold it neatly', title: 'Fold a dress shirt', intro: 'Smooth it by hand after every fold.', steps: ['Close the buttons and lay it face down.', 'Fold each sleeve straight across the back.', 'Fold both sides in to the middle.', 'Bring the tail up to the collar.'], tip: 'Packing two? Put the collars at opposite ends so they don’t get crushed.', art: 'dressshirt' },
  dress: { name: 'Dresses', sub: 'Fold once, near the top', short: 'Fold it once', title: 'Fold a dress', intro: 'Tissue paper keeps the folds soft.', steps: ['Lay it face down and smooth it out.', 'Lay tissue paper on the back.', 'Fold in the sides of the skirt, so the edges are straight.', 'Fold it in half, hem to top.'], tip: 'Pack it near the top, with nothing heavy on it.', art: 'dress', color: 'red' },
  socks: { name: 'Socks and small things', sub: 'Tuck them into the corners', short: 'Roll them in pairs', title: 'Roll a pair of socks', intro: 'Small rolls tuck in around the shoes.', steps: ['Slide one sock inside the other.', 'Roll them from the toes to the cuff.', 'Fold the outer cuff over the roll.', 'Push the roll into a shoe.'], tip: 'The inside of a shoe is empty room. Socks and chargers go there first.', art: 'socks', color: 'grey' }
};
const LOAD: [string, string][] = [['Shoes by the wheels', 'The weight stays low when it stands up'], ['Socks around the shoes', 'And inside them'], ['Rolls above them', 'T-shirts, jeans and shorts'], ['Flat things on the other side', 'Sweaters, dresses and shirts'], ['Washbag and pouches last', 'Easy to reach when you get there']];
const demo = (marks = false) => openCase('yellow', [...['white', 'teal', 'red', 'navy', 'grey', 'denim', 'sand', 'olive'].map(c => ({ k: 'roll' as const, c })), { k: 'fold', c: 'pink' }, { k: 'fold', c: 'denim' }, { k: 'pouch', c: 'teal' }, { k: 'pouch', c: 'yellow' }, { k: 'sock', c: 'white' }, { k: 'sock', c: 'navy' }, { k: 'sock', c: 'grey' }, { k: 'shoe', c: 'brown' }, { k: 'shoe', c: 'navy' }], { marks });

export function Folding() {
  const s = get(), t = s.trips.filter(x => x.status === 'active' && !isUp(x)).sort((a, b) => (a.start || '').localeCompare(b.start || ''))[0];
  const n = (g: string) => t ? live(t).filter(i => i.where === 'bag' && KINDS[i.kind]?.guide === g).reduce((a, i) => a + i.qty, 0) : 0;
  const order = Object.keys(GUIDES), top = t ? [...order].filter(g => g !== 'socks' && n(g)).sort((a, b) => n(b) - n(a)).slice(0, 2) : ['tee', 'jeans'], use = top.length === 2 ? top : ['tee', 'jeans'], rest = order.filter(g => !use.includes(g)), d = demo();
  return <Screen tabs={<Tabs on="Folding" />}><H1 cls="first">Folding guides</H1><H2>{t && top.length === 2 ? `Most on your ${tripName(t)} list` : 'Start here'}</H2>
    <div class="grid2">{use.map(g => <Tap to={`/folding/${g}`} cls="bigtile"><Art n={GUIDES[g].art} c={GUIDES[g].color} size={88} /><b>{GUIDES[g].name}</b></Tap>)}</div>
    <Card cls="mt12"><Line pic={<Svg d={{ ...d, w: 46, h: 36 }} />} title="Load the suitcase" sub="What goes in first" to="/folding/load" end={<Go />} />{rest.map(g => <Line pic={<Art n={GUIDES[g].art} c={GUIDES[g].color} size={44} />} title={GUIDES[g].name} sub={GUIDES[g].sub} to={`/folding/${g}`} end={<Go />} />)}</Card></Screen>;
}
export function GuidePage({ g, r }: { g: string; r: Route }) {
  const from = r.q.from, iid = from ? decodeURIComponent(from.split('/').pop()!.split('?')[0]) : '', t = from ? get().trips.find(x => from.startsWith(`/trip/${x.id}/`)) : undefined, it = t?.items.find(i => i.id === iid), up = it ? from : '/folding', label = it ? itemName(it.kind, it.qty) : 'Folding guides';
  if (g === 'load') return <Screen foot={<Main onClick={() => back(up)}>Done</Main>}><BackTo to={up} label={label} /><H1>Load the suitcase</H1><Lead>Open it flat, wheels toward you. Both sides get filled.</Lead><Card cls="mt16 pad"><Svg cls="wide" d={demo(true)} label="An open suitcase from above. One side has shoes by the wheels, socks around them and rolled clothes above. The other side has flat clothes and pouches." /></Card>
    <Card cls="mt12"><ol class="load">{LOAD.map(([a, b], i) => <li><i>{i + 1}</i><span class="text"><b>{a}</b><small>{b}</small></span></li>)}</ol></Card></Screen>;
  const x = GUIDES[g];
  if (!x) return <NotFound />;
  const art = (STEPS as unknown as Record<string, Record<number, string>>)[g];
  return <Screen foot={<Main onClick={() => back(up)}>Done</Main>}><BackTo to={up} label={label} /><H1>{x.title}</H1><Lead>{x.intro}</Lead>
    <ol class="stepsgrid">{x.steps.map((w, i) => <li><div><svg viewBox="0 0 150 120" aria-hidden="true" dangerouslySetInnerHTML={{ __html: art[i + 1] }} /><i>{i + 1}</i></div><p>{w}</p></li>)}</ol><div class="panel"><p class="tip">{x.tip}</p></div></Screen>;
}
