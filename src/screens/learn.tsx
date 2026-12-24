import { useState } from 'preact/hooks';
import { get, now, setItem, setPerson, setTrip } from '../store';
import { closeSheet, go, type Route } from '../router';
import { Art, BackTo, Bar, Card, Case, Check, Empty, Go, H1, H2, Icon, Lead, Line, Main, NotFound, Plain, Screen, Seg, Sheet, Tabs, Tap, WHITE, DIM, bagName, itemPic, lookOf } from '../ui/kit';
import { KINDS, bareName, tileName } from '../model/catalog';
import { live, own, people, tripDays, tripName } from '../model/trip';
import { seen, tripTotals, usuals, type Usual } from '../model/learn';
import { bagFit } from '../model/fit';
import { shortMonthYear } from '../model/dates';
import type { Item, Person, Trip } from '../model/types';
import { newTrip, sceneOf } from './helpers';

const HOW: [string, string][] = [['room', 'Easily'], ['just', 'Just about'], ['no', 'No']];
/** Asks how each bag closed. One real answer teaches us more than better numbers would. */
export function HowClosed({ t }: { t: Trip }) {
  const ps = people(get(), t);
  return <Card>{t.bags.map(b => { const f = bagFit(t, b, ps), v = t.closed?.[b.id]?.how; return <div class="line col"><span class="r l"><Case look={lookOf(b, ps)} h={34} /><b>{bagName(b, ps)}</b></span><Seg label={`Did ${own(bagName(b, ps))} bag close?`} opts={HOW} value={v} onPick={x => setTrip(t.id, y => ({ ...y, closed: { ...y.closed, [b.id]: { share: t.closed?.[b.id]?.share ?? f.share, how: x as 'room' } } }))} /></div>; })}</Card>;
}
export function Review({ t, pid }: { t: Trip; pid?: string }) {
  const s = get(), ps = people(s, t), b = `/trip/${t.id}`, asked = t.bags.every(x => t.closed?.[x.id]), [q, setQ] = useState(''), [adding, setAdding] = useState(false);
  const end = (reviewed: string[]) => { setTrip(t.id, x => ({ ...x, reviewed: [...new Set([...x.reviewed, ...reviewed])], status: 'done', finished: Date.now() })); };
  const i = pid ? ps.findIndex(x => x.id === pid) : asked ? 0 : -1, p = ps[i];
  if (pid && !p || !ps.length) return <NotFound />;
  if (!p) return <Screen foot={<><Main to={`${b}/review/${ps[0].id}`}>Next</Main><Plain onClick={() => { end([]); go('/trips', true); }}>Skip this time</Plain></>}><BackTo to={b} label={tripName(t)} /><H1>Welcome home</H1><Lead>A few taps, and your next list gets better. Did {t.bags.length > 1 ? 'the bags' : 'the bag'} close when you left?</Lead><div class="mt16"><HowClosed t={t} /></div></Screen>;
  const mine = live(t).filter(x => x.pid === p.id && (x.custom || x.rec === 0 || KINDS[x.kind].wearable) && !['bra', 'gloves', 'pj'].includes(x.kind)).sort((x, y) => Number(!!x.custom) - Number(!!y.custom)), nxt = ps[i + 1], missed = (t.missed || []).filter(m => m.pid === p.id);
  const tap = (x: Item) => setItem(t.id, x.id, y => ({ unworn: ((y.unworn || 0) + 1) % (y.qty + 1) }));
  const miss = (key: string, name?: string) => setTrip(t.id, x => ({ ...x, missed: x.missed?.some(m => m.pid === p.id && m.key === key) ? x.missed.filter(m => !(m.pid === p.id && m.key === key)) : [...(x.missed || []), { pid: p.id, key, name }] }));
  const typed = q.trim(), have = new Set(live(t).filter(x => x.pid === p.id).map(x => x.kind)), hits = typed ? Object.keys(KINDS).filter(k => (KINDS[k].many + ' ' + KINDS[k].one).toLowerCase().includes(typed.toLowerCase())).slice(0, 4) : ['sweater', 'jacket', 'tee', 'socks', 'swimsuit', 'umbrella', 'sandals', 'sunhat'].filter(k => k !== 'swimsuit' || p.cut === 'w').filter(k => !have.has(k) || k === 'tee' || k === 'socks').slice(0, 6);
  const next = () => { if (nxt) { setTrip(t.id, x => ({ ...x, reviewed: [...new Set([...x.reviewed, p.id])] })); go(`${b}/review/${nxt.id}`); } else { end([p.id]); go(`/usuals?p=${ps[0].id}&thanks=1`, true); } };
  const label = (x: Item) => { const u = x.unworn || 0, w = x.custom || !KINDS[x.kind].wearable ? 'used' : 'worn'; return !u ? cap(w) : x.qty === 1 ? `Not ${w}` : u >= x.qty ? `None ${w}` : `${u} not ${w}`; };
  return <Screen foot={<Main onClick={next}>{nxt ? `Next, ${nxt.name}` : 'Save'}</Main>}><BackTo to={i ? `${b}/review/${ps[i - 1].id}` : asked ? b : `${b}/review`} label={ps.length > 1 ? `${i + 1} of ${ps.length}` : tripName(t)} /><H1>What didn’t {p.name} wear?</H1><Lead>Tap what stayed in the bag. Tap again if there was more than one.</Lead>
    <div class="grid3 mt16">{mine.map(x => { const [a, c] = itemPic(x), u = x.unworn || 0, nm = tileName(x.kind, x.custom ? x.name : undefined, x.qty); return <button type="button" class={`tap worn ${u ? 'off' : ''}`} aria-label={`${nm}: ${label(x)}`} aria-pressed={u > 0} onClick={() => tap(x)}><Art n={a} c={c} size={50} /><b>{nm}</b><small>{label(x)}</small>{x.qty > 1 && <em>{x.qty}</em>}</button>; })}</div>
    <H2>Did {p.name} miss anything?</H2><div class="btns">{[...new Set([...hits, ...missed.map(m => m.key)])].map(k => { const on = missed.some(m => m.key === k); return <Tap key={k} cls={`pill ${on ? 'on' : ''}`} pressed={on} onClick={() => miss(k)}><span>{missed.find(m => m.key === k)?.name || (['tee', 'socks'].includes(k) && have.has(k) ? `More ${bareName(k)}${k === 'tee' ? 's' : ''}` : tileName(k, undefined, 1))}</span></Tap>; })}{!adding && <Tap cls="pill" onClick={() => setAdding(true)}><span>Something else</span></Tap>}</div>
    {adding && <div class="search"><input type="text" aria-label="What was missing?" placeholder="What was missing?" value={q} maxLength={32} autoComplete="off" onInput={e => setQ((e.target as HTMLInputElement).value)} onKeyDown={e => { if (e.key === 'Enter' && typed) { miss('c:' + typed.toLowerCase(), cap(typed)); setQ(''); } }} />{typed && <button type="button" class="tap x" aria-label={`Add ${typed}`} onClick={() => { miss('c:' + typed.toLowerCase(), cap(typed)); setQ(''); }}><Icon n="plus" size={24} /></button>}</div>}</Screen>;
}
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
export function Usuals({ r }: { r: Route }) {
  const s = get(), ps = s.people.filter(p => !p.gone), p = ps.find(x => x.id === r.q.p) || ps[0], n = s.trips.filter(t => t.status === 'done').length;
  const u = p ? usuals(s, p, now()) : [], one = u.find(x => x.key === r.q.k), nameOf = (x: Usual) => tileName(KINDS[x.key] ? x.key : 'custom', KINDS[x.key] ? undefined : x.name || cap(x.key.slice(2)), Math.max(x.next, x.packed, 1));
  const Dots = ({ a, k }: { a: number; k: number }) => <span class="dots" role="img" aria-label={`Wore ${k} of ${a}`}>{Array.from({ length: Math.min(a, 10) }, (_, i) => <i class={i < Math.round(k * Math.min(a, 10) / a) ? 'on' : ''} />)}{a > 10 && <em>{a}</em>}</span>;
  const pin = (k: string, v: string) => { const { [k]: _, ...rest } = p!.pins || {}; setPerson(p!.id, { pins: v === 'learn' ? rest : { ...rest, [k]: v as 'always' } }); };
  const news = (x: Usual) => !!(x.said || x.pin || x.note), changed = u.filter(news), same = u.filter(x => !news(x)), told = same.some(x => x.checked);
  const Row = ({ x, said }: { x: Usual; said?: boolean }) => { const k = KINDS[x.key]; return <Line pic={<Art n={k ? k.art : 'other'} c={k?.color} size={40} />} title={nameOf(x)} sub={said ? x.pin ? (x.pin === 'always' ? 'You always bring it' : 'You never bring it') : x.said || x.note : !x.packed ? 'Left at home' : x.checked ? <Dots a={x.packed} k={x.worn} /> : `Packed ${x.packed}`} end={<b class="pack">{x.next ? `Pack ${x.next}` : 'Skip it'}</b>} to={`/usuals?p=${p!.id}&k=${encodeURIComponent(x.key)}&s=one`} />; };
  return <><Screen tabs={<Tabs on="Usuals" />}><div class="r first"><H1>{p ? `${own(p.name)} usuals` : 'Usuals'}</H1>{ps.length > 1 && <Tap to={`/usuals?p=${p!.id}&s=who`} cls="switch" label="Change person"><Case look={{ type: 'carryon', colors: [p!.color] }} h={34} dark /><Icon n="down" size={18} c={WHITE} /></Tap>}</div>
    {u.length > 0 && <Lead>{r.q.thanks ? 'Got it. Next time we’ll go by this.' : 'Tap anything to correct it.'}</Lead>}
    {u.length ? <>{changed.length > 0 && <><H2>What we’ve learned</H2><Card>{changed.map(x => <Row x={x} said />)}</Card></>}
      {same.length > 0 && <><H2>{changed.length ? 'Everything else' : 'What you pack'}</H2>{told && <div class="legend"><span><i class="on" />Used</span><span><i />Stayed in the bag</span></div>}<Card>{same.map(x => <Row x={x} />)}</Card></>}
      <p class="credit">For a trip like your last one. Weather and length change the numbers.</p></> : <Empty title={n ? 'Nothing for this person yet' : 'We learn as you go'}>Change your list, or tell us after a trip what you didn’t wear. The next list starts from what you really take.</Empty>}
    <Tap to="/usuals/past" cls="strip mt12"><span>Past trips</span><em>{n}</em><Go c={DIM} /></Tap></Screen>
    {r.q.s === 'who' && <Sheet title="Whose usuals?"><div class="menu">{ps.map(x => <Line pic={<Case look={{ type: 'carryon', colors: [x.color] }} h={40} />} title={x.name} end={<Check on={x.id === p?.id} />} onClick={() => go(`/usuals?p=${x.id}`, true)} />)}</div></Sheet>}
    {r.q.s === 'one' && one && p && <One p={p} u={one} name={nameOf(one)} onPin={v => pin(one.key, v)} />}</>;
}
function One({ p, u, name, onPin }: { p: Person; u: Usual; name: string; onPin: (v: string) => void }) {
  const h = seen(get(), p.id, u.key, undefined, now()).slice(0, 5), fixed = ['passport', 'idcard'].includes(u.key);
  return <Sheet title={name}><p class="sheetp">{u.said ? `${u.said}.` : u.note ? `${u.note}. ${u.next === 1 ? 'If that happens again, we’ll leave it out.' : 'If that happens again, we’ll pack fewer.'}` : h.length ? 'You use what we suggest.' : 'No trips with it yet.'}</p>
    {h.length > 0 && <div class="menu hist">{h.map(x => <div class="line"><span class="text"><b>{tripName(x.trip)}</b><small>{shortMonthYear(x.trip.start!)}</small></span><span class="num">{x.missed && !x.packed ? 'Missed it' : !x.packed ? 'Left at home' : x.checked ? `Packed ${x.packed}, ${KINDS[x.key] && !KINDS[x.key].wearable || x.key.startsWith('c:') ? 'used' : 'wore'} ${x.worn}` : `Packed ${x.packed}`}</span></div>)}</div>}
    {!fixed && <><h2>Next time</h2><Seg label="Next time" opts={[['learn', 'Go by my trips'], ['always', 'Always'], ['never', 'Never']]} value={u.pin || 'learn'} onPick={onPin} /></>}
    {h.length > 0 && <Plain cls="ink" onClick={() => { setPerson(p.id, { forget: { ...p.forget, [u.key]: Date.now() } }); closeSheet(); }}>Forget what you learned here</Plain>}<Main cls="mt12" onClick={closeSheet}>Done</Main></Sheet>;
}
export function PastTrips() {
  const s = get(), done = s.trips.filter(t => t.status === 'done').sort((a, b) => (b.end || '').localeCompare(a.end || '')), T = done.map(t => tripTotals(t)), less = done.length >= 2 && T[0].packed > 0 && T[1].packed > 0 && T[0].unworn / T[0].packed < T[1].unworn / T[1].packed - 0.02;
  const again = (t: Trip) => { const id = newTrip(t); go(`/trip/${id}/when`); };
  return <Screen tabs={<Tabs on="Usuals" />}><BackTo to="/usuals" label="Usuals" /><H1>{less ? 'You’re packing less extra' : 'Past trips'}</H1>{less && <Lead>{T[1].unworn} thing{T[1].unworn === 1 ? '' : 's'} unworn in {shortMonthYear(done[1].end!).split(' ')[0]}, {T[0].unworn} in {shortMonthYear(done[0].end!).split(' ')[0]}.</Lead>}
    {!done.length && <Empty title="No past trips yet">When you’re home from a trip, it moves here. You can use its list again.</Empty>}
    <div class="past">{done.map((t, i) => <Card><div class="pastrow"><svg viewBox={t.stops[0] && sceneOf(t.stops[0]).kind === 'coast' ? '200 0 140 130' : '90 0 140 130'} preserveAspectRatio="xMidYMid slice" aria-hidden="true" dangerouslySetInnerHTML={{ __html: t.stops[0] ? sceneOf(t.stops[0]).inner : '' }} /><span class="text"><b class="nm">{tripName(t)}</b><small>{shortMonthYear(t.start!)}, {tripDays(t)} days</small><Bar value={T[i].packed ? T[i].worn / T[i].packed : 0} /><small class="ink">Used {T[i].worn} of {T[i].packed} things</small></span></div><Tap cls="line slim" onClick={() => again(t)}><span class="text"><b>Use this list again</b></span><Go /></Tap></Card>)}</div></Screen>;
}

