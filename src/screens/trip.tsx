import { useState } from 'preact/hooks';
import { get, now, set, setItem, setPerson, setTrip } from '../store';
import { back, closeSheet, go, type Route } from '../router';
import { useWeather } from '../live';
import { Art, BackTo, Bar, Bell, Card, Case, Check, CheckBtn, Go, H1, H2, Icon, Lead, Line, Main, NotFound, Plain, Round, Screen, Seg, Sheet, Svg, Tap, Toggle, TALL, WHITE, DIM, MUTE, bagName, itemPic, lookOf, Field } from '../ui/kit';
import { GROUPS, KINDS, SHARED, bareName, groupArt, groupLabel, itemName, tileName } from '../model/catalog';
import { about, bad, byPast, bagFit, bagOf, down, liters, shownUsed, up, type Fit } from '../model/fit';
import { fixesFor, options, together, undoFix, type Option } from '../model/fixes';
import { applyChanges, onlyLearned, plan, type Change, type Lesson } from '../model/list';
import { checkable, count, countdown, listOf, live, newId, own, people, stopDates, stopNames, tripName, when } from '../model/trip';
import { clock, dayNum, range, short, withDay } from '../model/dates';
import { ART_WORDS, dayArt, deg, forecastOpens, rainWords, stopWx, usualArt, toF } from '../model/weather';
import { outfitsFor, tips } from '../model/wear';
import { importantLeft } from '../model/reminder';
import { openCase, rollIcon, foldIcon } from '../art';
import { End, StopCard, modeIcon } from './plan';
import { cc, pieces, shapeOf, soon, tripChanges, view, whoseBag } from './helpers';
import { GUIDES } from './folding';
import { HowClosed } from './learn';
import type { Group, Item, Person, Trip, Where } from '../model/types';

const color = (ps: Person[], id: string) => ps.find(p => p.id === id)?.color || 'gray';
const nameOf = (i: Item) => itemName(i.kind, i.qty, i.custom ? i.name : undefined);
const s_ = (n: number) => n === 1 ? '' : 's';

function Hub({ t, on }: { t: Trip; on: 'Trip' | 'Lists' | 'Bags' }) {
  const b = `/trip/${t.id}`;
  return <><div class="top hub"><button type="button" class="tap back" aria-label="Back to Trips" onClick={() => back('/trips')}><Icon n="back" c={WHITE} /></button><H1 cls={tripName(t).length > 13 ? 'long' : ''}>{tripName(t)}</H1>
    {on === 'Lists' ? <Tap to={`${b}/share`} cls="chipbtn" label="Share a list"><Icon n="share" size={20} c={WHITE} /><span>Share</span></Tap> : <span class="count">{countdown(t, now())}</span>}</div>
    <nav class="hubtabs" aria-label="This trip">{([['Trip', b], ['Lists', b + '/lists'], ['Bags', b + '/bags']] as const).map(([l, h]) => <Tap to={h} replace cls={l === on ? 'on' : ''} current={l === on}><span>{l}</span></Tap>)}</nav></>;
}
const roomFor = (f: Fit) => down(f.room) >= 1 ? `${down(f.room)} L to spare` : 'no room to add';
const fitWords = (f: Fit, shop?: { liters: number }) => byPast(f) ? 'Too full, going by last time' : f.state === 'over' ? 'It won’t close like this' : f.state === 'risky' ? 'Very full. It may not close' : shop ? (down(f.room) >= shop.liters ? `Closes, with about ${down(f.room)} L for shopping` : `Closes, but only ${down(f.room)} L is left for shopping`) : f.state === 'snug' ? 'Snug, but it should close' : `Closes easily, ${roomFor(f)}`;

// ---------- the trip page ----------
export function TripPage({ t, r }: { t: Trip; r: Route }) {
  useWeather(t);
  const v = view(t), b = `/trip/${t.id}`, ch = tripChanges(t), w = when(t, now()), imp = importantLeft(t).length;
  let banner;
  const Ban = ({ pic, title, sub, warn, to, act, onClick }: { pic: any; title: string; sub: string; warn?: boolean; to?: string; act: string; onClick?: () => void }) => <div class="banner"><span class="pic">{pic}</span><div class="text"><h2>{title}</h2><span class={warn ? 'warn' : ''}>{sub}</span></div><Tap to={to} onClick={onClick} cls="act2"><span>{act}</span></Tap></div>;
  const suit = <Case look={{ type: 'carryon', colors: [v.ps[0]?.color || 'yellow'] }} h={72} dark />;
  if (t.status === 'done' && t.reviewed.length) banner = undefined;
  else if (w === 'home') banner = <Ban pic={suit} title="Welcome home" sub="What didn’t you wear?" to={`${b}/review`} act="Tell us" />;
  else if (ch.length) banner = <Ban pic={<Art n="partsun" size={48} />} title={ch.some(c => c.item.reasons.length) && t.stops.some(s => stopWx(s, stopDates(t, s)?.days)?.real) && !onlyLearned(v.s, t) ? 'The forecast is in' : onlyLearned(v.s, t) ? 'We learned something' : 'Plan changed'} sub={`${ch.length} list change${s_(ch.length)}`} to={`${b}/changes`} act={ch.length === 1 ? 'See it' : 'See them'} />;
  else if (v.over) banner = <Ban pic={<Case look={lookOf(v.over.bag, v.ps, v.over)} h={84} dark />} title={whoseBag(v.over.bag, v.ps)} sub={v.over.state === 'over' ? 'It won’t close' : 'It may not close'} warn to={`${b}/bags`} act={v.over.state === 'over' ? 'Fix it' : 'Make room'} />;
  else if (w === 'away' && !t.homeward) banner = <Ban pic={<Icon n="home" size={44} c={WHITE} />} title="Heading home?" sub="Check it all back in" act="Start" onClick={() => { setTrip(t.id, x => ({ ...x, homeward: true, items: x.items.map(i => ({ ...i, packed: false })) })); go(`${b}/lists`); }} />;
  else if (v.left && soon(t)) banner = <Ban pic={<Bell on size={44} c="#FFC42E" />} title="Last things" sub={`${v.left} left to pack`} to={`${b}/leave`} act="Pack them" />;
  else if (v.left) banner = <Ban pic={suit} title={v.left === v.all ? 'Ready to pack' : `${v.left} left to pack`} sub={v.left === v.all ? `${v.all} things in all` : `${v.all - v.left} of ${v.all} are in`} to={`${b}/lists`} act="Pack" />;
  else banner = <Ban pic={suit} title={t.homeward ? 'Nothing left behind' : 'All packed'} sub={`${v.all} of ${v.all} are in`} to={`${b}/lists`} act="See it" />;
  const sheet = r.q.s, del = () => { set(s => ({ ...s, trips: s.trips.filter(x => x.id !== t.id) })); go('/trips', true); };
  return <><Screen><Hub t={t} on="Trip" />{banner}
    {v.over && imp > 0 && soon(t) && !ch.length && <Tap to={`${b}/leave`} cls="strip"><Bell on size={22} c="#FFC42E" /><span>{imp} important thing{s_(imp)} still to pack</span><Go c={DIM} /></Tap>}
    <div class="route"><End n={modeIcon(t.mode)} l={`Leave ${v.s.home?.name || 'home'}`} r={(w === 'today' ? 'Today' : short(t.start!)) + ', ' + clock(t.leaveTime)} />
      {t.stops.map(s => { const x = stopWx(s, stopDates(t, s)?.days), d = x?.real && s.usual && s.usual.from === 'history' ? toF(x.hi) - toF(s.usual.hi) : 0; return <StopCard t={t} stop={s} to={`${b}/wear/${s.id}`} tag="What to wear" sub={d <= -5 ? 'cooler' : d >= 5 ? 'warmer' : undefined} />; })}
      {!t.stops.length && <Tap to={`${b}/place`} cls="addstop"><span class="mid"><Icon n="plus" size={22} c={WHITE} /></span><b>Add your first stop</b></Tap>}
      <End n="home" l="Home again" r={withDay(t.end!)} /></div>
    <Tap to={`${b}?s=edit`} cls="strip"><Icon n="edit" size={22} c={WHITE} /><span>Change this trip</span><Go c={DIM} /></Tap></Screen>
    {sheet === 'edit' && <Sheet title="Change this trip"><div class="menu">
      <Line title="People and bags" sub={listOf(v.ps.map(p => p.name))} to={`${b}/who`} end={<Go />} /><Line title="Dates and times" sub={range(t.start!, t.end!)} to={`${b}/when`} end={<Go />} /><Line title="Stops and plans" sub={stopNames(t)} to={`${b}/route`} end={<Go />} />
      <Line title="How we pack" sub={`${t.laundry ? 'With laundry' : 'No laundry'}${t.shopping ? ', room for shopping' : ''}`} to={`${b}/style`} end={<Go />} /><Line title="Name" sub={tripName(t)} to={`${b}?s=name`} end={<Go />} />
      {t.start! <= now() && <Line title="We’re back home" sub="End the trip and say what you wore" to={`${b}/review`} end={<Go />} />}<Line title="Delete this trip" to={`${b}?s=delete`} end={<Go />} /></div></Sheet>}
    {sheet === 'name' && <NameSheet t={t} />}
    {sheet === 'delete' && <Sheet title={`Delete ${tripName(t)}?`}><p class="sheetp">Its lists and check marks go too. You can’t undo this.</p><Main cls="danger" onClick={del}>Delete the trip</Main><Plain cls="ink" onClick={closeSheet}>Keep it</Plain></Sheet>}</>;
}
function NameSheet({ t }: { t: Trip }) {
  const [n, setN] = useState(t.name || tripName(t));
  return <Sheet title="Name this trip"><Field label="Name" value={n} max={24} onInput={setN} /><Main cls="mt16" disabled={!n.trim()} onClick={() => { setTrip(t.id, x => ({ ...x, name: n.trim() })); closeSheet(); }}>Save</Main></Sheet>;
}

// ---------- lists ----------
export function Lists({ t }: { t: Trip }) {
  const { ps, s } = view(t), b = `/trip/${t.id}`, all = checkable(t), shared = all.filter(i => i.pid === 'all'), sc = count(shared), c = count(all), ch = tripChanges(t);
  const gs = GROUPS.filter(g => all.some(i => i.pid !== 'all' && groupOf(i) === g)), nextP = ps.find(p => all.some(i => i.pid === p.id && !i.packed));
  const cols = ps.slice(0, 8);
  const foot = nextP ? <Main to={`${b}/list/${nextP.id}`}>{c.done ? 'Keep packing' : 'Start packing'}</Main> : sc.done < sc.all ? <Main to={`${b}/shared`}>Keep packing</Main> : <Main to={`${b}/packed`}>Everything’s in</Main>;
  const les = t.copied ? 0 : plan(s, t, cc()).lessons.filter(l => l.l.trips > 0).length;
  return <Screen foot={foot}><Hub t={t} on="Lists" />
    {ch.length > 0 && <Tap to={`${b}/changes`} cls="strip"><Art n="partsun" size={28} /><span>{ch.length} change{s_(ch.length)} to look at</span><Go c={DIM} /></Tap>}
    {les > 0 && <Tap to={`${b}/learned`} cls="strip learned"><Icon n="usual" size={26} c={WHITE} /><span>From past trips</span><em>{les} thing{s_(les)}</em><Go c={DIM} /></Tap>}
    <Card cls={`matrix n${cols.length}`}><div class="mrow head"><h2>Left to pack</h2>{cols.map(p => <Tap to={`${b}/list/${p.id}`} cls="mcol" label={`Open ${own(p.name)} list`}><Case look={{ type: 'carryon', colors: [p.color] }} h={36} /><span>{p.name}</span></Tap>)}</div>
      {gs.map(g => <div class="mrow"><Art n={groupPic(g, all)[0]} c={groupPic(g, all)[1]} size={28} /><b>{groupName(g, all)}</b>{cols.map(p => { const it = all.filter(i => i.pid === p.id && groupOf(i) === g), n = it.filter(i => !i.packed).length; return it.length ? <Tap to={`${b}/list/${p.id}?open=${encodeURIComponent(g)}`} cls="mcell" label={`${p.name}, ${groupName(g, all)}: ${n ? n + ' left' : 'all packed'}`}><i class={n ? '' : 'done'} style={n ? undefined : { background: `var(--${p.color})`, borderColor: `var(--${p.color})` }}>{n || <Icon n="check" size={20} w={3.2} />}</i></Tap> : <span class="mcell none" />; })}</div>)}</Card>
    <Tap to={`${b}/shared`} cls="strip"><Art n="sunscreen" size={32} /><span>One for everyone</span><em>{sc.all ? `${sc.done} of ${sc.all}` : 'Nothing yet'}</em><Go c={DIM} /></Tap></Screen>;
}
const inGroup = (g: Group, its: Item[]) => its.filter(i => i.qty > 0 && !i.custom && groupOf(i) === g).map(i => i.kind);
const groupName = (g: Group, its: Item[]) => groupLabel(g, inGroup(g, its)), groupPic = (g: Group, its: Item[]) => groupArt(g, inGroup(g, its));
export const groupOf = (i: Item): Group => i.where === 'day' ? 'Day bag' : i.custom ? i.custom.group : KINDS[i.kind].group === 'Day bag' ? 'Extras' : KINDS[i.kind].group;

const Flag = ({ t, i }: { t: Trip; i: Item }) => <button type="button" class="tap flag" aria-pressed={!!i.important} aria-label={i.important ? `${nameOf(i)}: important` : `Mark ${nameOf(i)} as important`} onClick={() => setItem(t.id, i.id, { important: !i.important })}><Bell on={!!i.important} size={23} c={i.important ? '#0A2E2A' : '#6F857E'} /></button>;
export function ItemRow({ t, i, from }: { t: Trip; i: Item; from: string }) {
  const [a, c] = itemPic(i);
  return <div class="itemrow"><Tap to={`/trip/${t.id}/item/${encodeURIComponent(i.id)}?from=${from}`} cls="itemopen"><Art n={a} c={c} size={40} /><span class="text"><b>{nameOf(i)}</b>{i.reasons[0] && <small>{i.reasons[0].text}</small>}</span></Tap>
    {i.where === 'worn' ? <span class="checkbtn" title="Worn, not packed"><Icon n="wear" size={24} c={MUTE} /></span> : <><Flag t={t} i={i} /><CheckBtn on={i.packed} label={`${nameOf(i)} packed`} onClick={() => setItem(t.id, i.id, { packed: !i.packed })} /></>}</div>;
}
export function PersonList({ t, pid, r }: { t: Trip; pid: string; r: Route }) {
  const { ps, fits, shop: sb, s } = view(t), p = ps.find(x => x.id === pid), b = `/trip/${t.id}`;
  const mine = live(t).filter(i => i.pid === pid), todo = mine.filter(i => i.where !== 'worn'), gs = GROUPS.filter(g => todo.some(i => groupOf(i) === g)), c = count(todo);
  const firstOpen = () => (r.q.open as Group) || gs.find(g => todo.some(i => groupOf(i) === g && !i.packed)) || '';
  const [open, setOpen] = useState<string>(firstOpen);
  if (!p) return <NotFound />;
  const bag = t.bags.find(x => x.people.includes(pid)), f = bag && fits.find(x => x.bag.id === bag.id), sharedBag = !!bag && bag.people.length > 1, worn = mine.filter(i => i.where === 'worn'), i = ps.indexOf(p), nxt = [...ps.slice(i + 1), ...ps.slice(0, i)].find(q => checkable(t).some(x => x.pid === q.id && !x.packed));
  const dropped = t.copied ? [] : plan(s, t, cc()).lessons.filter(l => l.pid === pid && l.l.change === 'drop' && !mine.some(m => m.kind === l.key)).map(l => ({ key: l.key, why: l.l.reason?.text || '', rec: l.l.rec })), gone = [...dropped, ...t.items.filter(x => x.pid === pid && !x.custom && x.removed && !dropped.some(d => d.key === x.kind)).map(x => ({ key: x.kind, why: 'You took it off', rec: x.rec }))];
  const bring = (k: string, rec: number) => setTrip(t.id, x => { const id = `${pid}:${k}`, old = x.items.find(z => z.id === id), it: Item = old ? { ...old, qty: Math.max(1, old.base), removed: false, packed: false } : { id, pid, kind: k, qty: Math.max(1, rec), base: 0, rec, where: KINDS[k].group === 'Day bag' ? 'day' : 'bag', packed: false, reasons: [{ art: 'undo', text: 'You put it back' }] }; return { ...x, items: old ? x.items.map(z => z.id === id ? it : z) : [...x.items, it] }; });
  const inBag = mine.filter(x => x.where === 'bag'), ghost = inBag.filter(x => !x.packed).length;
  const shop = t.shopping && f && sb?.bag.id === f.bag.id, no = !!f && bad(f);
  return <div class="screen split"><main class="body"><div class="top hub"><button type="button" class="tap back" aria-label="Back to Lists" onClick={() => back(b + '/lists')}><Icon n="back" c={WHITE} /></button><H1>{own(p.name)} {sharedBag ? 'list' : 'bag'}</H1><span class="count" aria-live="polite">{c.done} of {c.all} packed</span></div>
    <div class="opencase"><Svg d={openCase(p.color, pieces(inBag), { dark: true, shape: shapeOf(bag) })} label={`${own(p.name)} open suitcase. ${ghost ? `Faint shapes show ${ghost} thing${s_(ghost)} still to pack.` : 'Everything is in.'}`} /></div>
    <div class="paper">{f && <Tap to={no ? `${b}/fix/${f.bag.id}` : `${b}/bags`} cls="fitline"><span class="r"><b class={no ? 'bad' : ''}>{f.state === 'over' ? 'It won’t close' : f.state === 'risky' ? 'It may not close' : f.state === 'snug' ? 'Snug, should close' : 'It all fits'}</b><span class={no ? 'bad' : ''}>{no ? 'See fixes' : shop ? `About ${down(f.room)} L for shopping` : `About ${shownUsed(f)} of ${f.bag.liters} L`}</span></span><Bar f={f} /></Tap>}
      {gs.map(g => { const it = todo.filter(x => groupOf(x) === g), k = count(it), on = open === g; return <section class={on ? 'open' : ''}><button type="button" class="tap sec" aria-expanded={on} onClick={() => setOpen(on ? '' : g)}><h2>{groupName(g, todo)}</h2><span>{k.done === k.all ? '' : `${k.done} of ${k.all}`}</span><Icon n={k.done === k.all && !on ? 'check' : on ? 'up' : 'down'} size={20} w={k.done === k.all && !on ? 3 : 2.2} /></button>{on && it.map(x => <ItemRow t={t} i={x} from={pid} />)}</section>; })}
      {worn.length > 0 && <section class={open === 'worn' ? 'open' : ''}><button type="button" class="tap sec" aria-expanded={open === 'worn'} onClick={() => setOpen(open === 'worn' ? '' : 'worn')}><h2>Wear to travel</h2><span>{worn.length}</span><Icon n={open === 'worn' ? 'up' : 'down'} size={20} /></button>{open === 'worn' && worn.map(x => <ItemRow t={t} i={x} from={pid} />)}</section>}
      {gone.length > 0 && <section class={open === 'gone' ? 'open' : ''}><button type="button" class="tap sec" aria-expanded={open === 'gone'} onClick={() => setOpen(open === 'gone' ? '' : 'gone')}><h2>Left at home</h2><span>{gone.length}</span><Icon n={open === 'gone' ? 'up' : 'down'} size={20} /></button>{open === 'gone' && gone.map(g => <div class="itemrow"><span class="itemopen"><Art n={KINDS[g.key].art} c={KINDS[g.key].color} size={40} /><span class="text"><b>{tileName(g.key, undefined, g.rec || 1)}</b><small>{g.why}</small></span></span><button type="button" class="tap checkbtn" aria-label={`Bring ${tileName(g.key)}`} onClick={() => bring(g.key, g.rec)}><Icon n="plus" size={24} /></button></div>)}</section>}
      <Tap to={`${b}/add/${pid}`} cls="addline"><Icon n="plus" size={22} /><span>Add something</span></Tap>
      {c.done === c.all && c.all > 0 && <div class="donebox"><span class="tick"><Icon n="check" size={24} w={3.2} /></span><b>{p.name} is packed</b></div>}
      <div class="paperfoot">{c.done === c.all ? nxt ? <Main to={`${b}/list/${nxt.id}`} replace>{own(nxt.name)} turn</Main> : <Main to={`${b}/packed`}>Everything’s in</Main> : <Main onClick={() => back(b + '/lists')}>Done for now</Main>}</div></div></main></div>;
}

// ---------- one item ----------
export function ItemPage({ t, iid, r }: { t: Trip; iid: string; r: Route }) {
  const { ps, know } = view(t), i = t.items.find(x => x.id === iid), b = `/trip/${t.id}`;
  if (!i) return <NotFound />;
  const p = ps.find(x => x.id === i.pid), from = r.q.from || i.pid, up_ = from === 'leave' ? `${b}/leave` : i.pid === 'all' ? `${b}/shared` : `${b}/list/${i.pid}`;
  const [a, c] = itemPic(i), k = KINDS[i.kind], one = liters(i, p), bag = bagOf(t, i), g = k?.guide && GUIDES[k.guide], name = bareName(i.kind, i.custom ? i.name : undefined);
  const qty = (n: number) => setItem(t.id, i.id, x => ({ qty: Math.max(0, n), removed: n <= 0, packed: x.packed && n <= x.qty && n > 0 }));
  const where = (w: Where) => setItem(t.id, i.id, { where: w, packed: false });
  return <><Screen foot={<Main onClick={() => back(up_)}>Done</Main>}><BackTo to={up_} label={from === 'leave' ? 'Before you leave' : p ? own(p.name) + ' list' : 'One for everyone'} />
    <div class="hero"><Art n={a} c={c} size={112} /></div>
    <div class="stepper"><Round big n="minus" label="One less" disabled={i.qty <= 0} onClick={() => qty(i.qty - 1)} /><H1>{i.qty ? nameOf(i) : `No ${name}`}</H1><Round big n="plus" label="One more" disabled={i.qty >= 60} onClick={() => qty(i.qty + 1)} /></div>
    <Lead cls="center sm">{!i.qty ? 'We’ll leave it off your list.' : i.where === 'bag' ? `${i.qty === 1 ? 'It takes' : 'They take'} ${about(one * i.qty)} of the bag.` : i.where === 'worn' ? 'Worn, so it takes no room.' : 'Goes in the day bag.'}</Lead>
    {i.reasons.length > 0 && i.qty > 0 && <Card cls="mt16 why"><h2>{i.custom || i.qty === 1 && !i.reasons[1] ? 'Why it’s here' : `Why ${i.base === i.qty ? i.qty : i.base}?`}</h2>{i.reasons.slice(0, 4).map(x => <Line pic={x.art === 'undo' ? <Icon n="undo" size={26} /> : x.art === 'plane' ? <Icon n="plane" size={26} /> : <Art n={x.art} c={x.color} size={32} />} title={x.text} />)}{i.base !== i.qty && !i.custom && <Line pic={<Icon n="edit" size={24} />} title={`You changed it to ${i.qty}`} />}</Card>}
    {i.qty > 0 && <Card cls="mt12">{i.where !== 'worn' && <><Line pic={<Bell on={!!i.important} size={28} />} title="Important" sub={i.important ? 'First on your last-morning list' : 'For the last-morning list'} end={<Toggle on={!!i.important} label="Important" onClick={() => setItem(t.id, i.id, { important: !i.important })} />} />
      <Line pic={<Icon n="clock" size={28} />} title="Pack it last" sub="For the day you leave" end={<Toggle on={!!i.last} label="Pack it last" onClick={() => setItem(t.id, i.id, { last: !i.last })} />} /></>}
      {i.pid !== 'all' && <div class="line col"><span class="text"><b>Where it goes</b></span><Seg label="Where it goes" opts={[['bag', 'Suitcase'], ['day', 'Day bag'], ...(k?.wearable ? [['worn', 'Wear it'] as [string, string]] : [])]} value={i.where} onPick={w => where(w as Where)} /></div>}
      {i.where === 'bag' && t.bags.length > 1 && bag && <Line pic={<Case look={lookOf(bag, ps)} h={36} />} title={`In ${whoseBag(bag, ps)}`} sub="Tap to move it" to={`${b}/item/${encodeURIComponent(i.id)}?from=${from}&s=bag`} end={<Go />} />}</Card>}
    {i.kind === 'sweater' && i.qty > 0 && <Card cls="mt12"><div class="line col"><span class="text"><b>How thick {i.qty === 1 ? 'is it' : 'are they'}?</b><small>A thick knit takes almost twice the room</small></span><Seg label="How thick" opts={[['thin', 'Thin'], ['thick', 'Thick']]} value={i.knit || p?.knit || 'thick'} onPick={v => { setItem(t.id, i.id, { knit: v as 'thin' }); if (p) setPerson(p.id, { knit: v as 'thin' }); }} /></div></Card>}
    {g && i.qty > 0 && <Tap to={`/folding/${k.guide}?from=${encodeURIComponent(`${b}/item/${i.id}`)}`} cls="strip tall"><Svg d={k.piece === 'fold' ? foldIcon(k.color || 'denim', 50) : rollIcon(k.color || 'teal', 50)} /><span class="text"><b>{g.short}</b><small>4 steps with pictures</small></span><Go c={DIM} /></Tap>}
    {i.custom && i.qty > 0 && <Plain onClick={() => { setTrip(t.id, x => ({ ...x, items: x.items.filter(y => y.id !== i.id) })); back(up_); }}>Delete it</Plain>}
  </Screen>{r.q.s === 'bag' && <Sheet title="Which bag?"><div class="menu">{t.bags.map(x => { const f = bagFit(t, x, ps, know(x)); return <Line pic={<Case look={lookOf(x, ps)} h={44} />} title={whoseBag(x, ps)} sub={fitWords(f)} end={<Check on={x.id === bag?.id} />} onClick={() => { setItem(t.id, i.id, y => ({ bagId: x.id, packed: x.id === bag?.id ? y.packed : false })); closeSheet(); }} />; })}</div></Sheet>}</>;
}

// ---------- one for everyone ----------
export function SharedPage({ t }: { t: Trip }) {
  const { ps } = view(t), b = `/trip/${t.id}`, it = live(t).filter(i => i.pid === 'all');
  return <Screen foot={<Main onClick={() => back(b + '/lists')}>Done</Main>}><BackTo to={b + '/lists'} label="Lists" /><H1>One for everyone</H1><Lead>Bring one, and see whose bag it’s in.</Lead>
    {it.length > 0 && <Card cls="mt16">{it.map(i => { const [a, c] = itemPic(i), g = bagOf(t, i); return <div class="itemrow big"><Tap to={`${b}/item/${encodeURIComponent(i.id)}`} cls="itemopen"><Art n={a} c={c} size={44} /><span class="text"><b>{nameOf(i)}</b><small class="whose">{g ? <><Case look={lookOf(g, ps)} h={22} />{i.packed ? 'In' : 'Goes in'} {whoseBag(g, ps)}</> : 'Goes in a day bag'}</small></span></Tap><CheckBtn on={i.packed} label={`${nameOf(i)} packed`} onClick={() => setItem(t.id, i.id, { packed: !i.packed })} /></div>; })}</Card>}
    <Tap to={`${b}/add/all`} cls="add"><Icon n="plus" size={22} c={WHITE} /><span>Add something</span></Tap></Screen>;
}

// ---------- add something ----------
const SIZES: [('small' | 'medium' | 'large'), string, string][] = [['small', 'Small', 'Like a phone'], ['medium', 'Medium', 'Like a sweater'], ['large', 'Large', 'Like a pair of boots']];
export function AddItem({ t, pid }: { t: Trip; pid: string }) {
  const { ps } = view(t), p = ps.find(x => x.id === pid), b = `/trip/${t.id}`, upTo = pid === 'all' ? `${b}/shared` : `${b}/list/${pid}`;
  const [q, setQ] = useState(''), [size, setSize] = useState<'small' | 'medium' | 'large'>('small'), [where, setW] = useState<'bag' | 'day'>('bag');
  if (!p && pid !== 'all') return <NotFound />;
  const have = new Set(live(t).filter(i => i.pid === pid).map(i => i.kind)), can = Object.keys(KINDS).filter(k => !have.has(k) && (pid === 'all' ? SHARED.includes(k) : !SHARED.includes(k)) && !(p && p.cut === 'm' && ['bra', 'swimsuit'].includes(k)) && !(p && p.cut === 'w' && k === 'trunks') && (!p || p.age < 4 || !['diapers', 'wipes'].includes(k)));
  // Ideas suit the weather, and things they have brought before come first.
  const W = t.stops.flatMap(x => { const w = stopWx(x); return w ? [w] : []; }), hot = Math.max(...W.map(w => w.hi)), cold = Math.min(...W.map(w => w.lo)), any = !W.length;
  const fits = (k: string) => any || !(['snowpants', 'baselayer', 'gloves', 'warmhat'].includes(k) ? cold > 4 : ['shorts', 'sandals', 'sunhat', 'swimsuit', 'trunks', 'goggles'].includes(k) ? hot < 19 : k === 'coat' && cold > 10);
  const past = pid === 'all' ? [] : get().trips.filter(x => x.id !== t.id && x.status !== 'draft'), took = (k: string) => past.filter(x => x.items.some(i => i.pid === pid && i.kind === k && i.qty > 0 && !i.removed)).length;
  const typed = q.trim(), hits = can.filter(k => typed ? (KINDS[k].many + ' ' + KINDS[k].one).toLowerCase().includes(typed.toLowerCase()) : fits(k)).sort((x, y) => typed ? 0 : took(y) - took(x)).slice(0, typed ? 4 : 8);
  const addKind = (k: string) => { setTrip(t.id, x => { const id = `${pid}:${k}`, old = x.items.find(i => i.id === id), it: Item = old ? { ...old, qty: Math.max(1, old.base), removed: false, packed: false } : { id, pid, kind: k, qty: 1, base: 0, rec: 0, where: KINDS[k].group === 'Day bag' ? 'day' : 'bag', packed: false, important: KINDS[k].important, last: KINDS[k].last, reasons: [{ art: 'undo', text: 'You added it' }] }; return { ...x, items: old ? x.items.map(i => i.id === id ? it : i) : [...x.items, it] }; }); back(upTo); };
  const addOwn = () => { setTrip(t.id, x => ({ ...x, items: [...x.items, { id: `${pid}:c${newId()}`, pid, kind: 'custom', name: typed.charAt(0).toUpperCase() + typed.slice(1), custom: { size, group: where === 'day' ? 'Day bag' : 'Extras' }, qty: 1, base: 0, rec: 0, where, packed: false, reasons: [{ art: 'undo', text: 'You added it' }] }] })); back(upTo); };
  return <Screen foot={<Main disabled={!typed} onClick={addOwn}>{typed ? `Add ${typed.length > 18 ? 'it' : typed}` : 'Add it'}</Main>}><BackTo to={upTo} label={p ? own(p.name) + ' list' : 'One for everyone'} /><H1>Add something</H1>
    <div class="search"><input type="text" aria-label="What are you bringing?" placeholder="What are you bringing?" value={q} maxLength={32} autoComplete="off" onInput={e => setQ((e.target as HTMLInputElement).value)} />{q && <button type="button" class="tap x" aria-label="Clear" onClick={() => setQ('')}><Icon n="close" size={20} /></button>}</div>
    {typed && <><H2>How big is it?</H2><div class="grid3">{SIZES.map(([k, l, d]) => <button type="button" class={`tap act ${size === k ? 'on' : ''}`} aria-pressed={size === k} onClick={() => setSize(k)}><Art n={k === 'small' ? 'charger' : k === 'medium' ? 'sweater' : 'boot'} c={k === 'small' ? 'white' : k === 'medium' ? 'pink' : 'brown'} size={42} /><b>{l}</b><small>{d}</small></button>)}</div>
      {pid !== 'all' && <div class="mt16"><Seg label="Where it goes" opts={[['bag', 'Suitcase'], ['day', 'Day bag']]} value={where} onPick={v => setW(v as 'bag' | 'day')} /></div>}</>}
    {hits.length > 0 && <><H2>{typed ? 'Did you mean' : 'Not on the list yet'}</H2><Card>{hits.map(k => <Line pic={<Art n={KINDS[k].art} c={KINDS[k].color} size={36} />} title={tileName(k, undefined, 1)} end={<Icon n="plus" size={22} />} onClick={() => addKind(k)} />)}</Card></>}</Screen>;
}

// ---------- bags ----------
export function Bags({ t }: { t: Trip }) {
  const { ps, fits, shop, s, know } = view(t), b = `/trip/${t.id}`, over = fits.filter(bad).sort((x, y) => y.share - x.share), ok = fits.filter(f => !bad(f)), fixed = t.fixes.length > 0 && !over.length;
  const all = count(checkable(t));
  return <Screen foot={!over.length ? <Main to={all.done < all.all ? `${b}/lists` : `${b}/packed`}>{all.done < all.all ? 'Keep packing' : 'Everything’s in'}</Main> : undefined}><Hub t={t} on="Bags" />
    {fixed && <div class="closes"><span class="tick"><Icon n="check" size={24} w={3.2} /></span><h2>{fits.length > 1 ? 'Every bag should close' : 'It should close'}</h2></div>}
    {[...over, ...ok].map(f => { const no = bad(f), best = no ? options(s, t, f.bag, cc()).filter(o => o.solves)[0] : undefined, done = fixesFor(t, f.bag.id), sh = shop?.bag.id === f.bag.id ? { liters: t.shopping } : undefined;
      return <Card cls="bagcard"><Tap to={`${b}/bag/${f.bag.people[0]}?from=bags`} cls="bagrow" label={`${bagName(f.bag, ps)}: about ${shownUsed(f)} of ${f.bag.liters} liters. Change this bag`}><span class="bagpic"><Case look={lookOf(f.bag, ps, f)} h={Math.round(84 * TALL[f.bag.type])} /></span><span class="text"><span class="r"><b class="nm">{bagName(f.bag, ps)}</b><span>About {shownUsed(f)} of {f.bag.liters} L</span></span><Bar f={f} /><span class={no ? 'bad' : 'soft'}>{fitWords(f, sh)}</span></span></Tap>
        {no && <div class="fixbtns">{best ? <><Main cls="slim" onClick={() => setTrip(t.id, x => together(x, x.bags.find(y => y.id === f.bag.id)!, [best], people(get(), x), know).trip)}>{best.title}</Main><Plain cls="ink" to={`${b}/fix/${f.bag.id}`}>See other fixes</Plain></> : <Main cls="slim" to={`${b}/fix/${f.bag.id}`}>Make it fit</Main>}</div>}
        {done.map(x => <div class="undo"><Art n={x.art} c={x.color} size={28} /><span>{x.done}</span><Tap cls="textbtn" onClick={() => setTrip(t.id, y => undoFix(y, x.id))}><span>Undo</span></Tap></div>)}</Card>; })}
    {shop && down(shop.room) < t.shopping && !over.length && <div class="note mt12"><p>You wanted {t.shopping} L for shopping. The most room is about {down(shop.room)} L, in {whoseBag(shop.bag, ps)}.</p></div>}
    <p class="credit">Liters are estimates, and people pack differently. Try a snug bag the night before.</p></Screen>;
}
export function FixPage({ t, bagId }: { t: Trip; bagId: string }) {
  const { ps, s, know } = view(t), bag = t.bags.find(x => x.id === bagId), b = `/trip/${t.id}`;
  const [list] = useState<Option[]>(() => bag ? options(s, t, bag, cc()) : []), [on, setOn] = useState<string[]>(() => { const x = list.find(o => o.solves); return x ? [x.id] : []; });
  if (!bag) return <NotFound />;
  const f = bagFit(t, bag, ps, know(bag)), picked = list.filter(o => on.includes(o.id)), res = together(t, bag, picked, ps, know), who = ps.find(p => p.id === bag.people[0]);
  if (!bad(f)) return <Screen foot={<Main onClick={() => back(b + '/bags')}>Back to bags</Main>}><BackTo to={b + '/bags'} label="Bags" /><Empty2 t={bagName(bag, ps)} /></Screen>;
  const big = f.items.filter(i => pieces([i]).length).sort((x, y) => liters(y, ps.find(p => p.id === y.pid)) - liters(x, ps.find(p => p.id === x.pid)))[0];
  const flip = (id: string) => setOn(on.includes(id) ? on.filter(x => x !== id) : list.find(o => o.id === id)?.bag ? [id] : [...on.filter(x => !list.find(o => o.id === x)?.bag), id]);
  const good = picked.length > 0 && !bad(res.fit);
  return <Screen foot={<><p class={`verdict ${good ? 'good' : ''}`} aria-live="polite">{!picked.length ? `Take out about ${up(f.out)} L. Pick one or more.` : good ? (res.fit.state === 'snug' ? 'Then it should close with a push.' : 'Then it closes easily.') : `Still about ${up(res.fit.out)} L too much. Add another.`}</p><Main disabled={!picked.length} onClick={() => { setTrip(t.id, () => res.trip); back(b + '/bags'); }}>{picked.length > 1 ? 'Use these fixes' : 'Use this fix'}</Main></>}>
    <BackTo to={b + '/bags'} label="Bags" /><H1>{whoseBag(bag, ps)} {f.state === 'over' ? 'won’t close' : 'may not close'}</H1><Lead>About {shownUsed(f)} L of things in a {bag.liters} L bag.{byPast(f) ? ' That’s too full, going by last time.' : f.state === 'risky' ? ' Clothes need some air, so that’s very full.' : ''}</Lead>
    <div class="opencase"><Svg d={openCase(who?.color || 'gray', pieces(f.items.filter(i => i !== big), true), { dark: true, shape: shapeOf(bag), over: big ? pieces([big], true)[0] : undefined })} label="An open suitcase, full, with something that doesn’t fit" /></div>
    <H2>Pick a fix</H2><div class="fixes">{list.map(o => { const yes = on.includes(o.id); return <button type="button" class={`tap fix ${yes ? 'on' : ''}`} aria-pressed={yes} onClick={() => flip(o.id)}><span class="pic"><Art n={o.art} c={o.color} size={42} /></span><span class="text"><b>{o.title}</b><small>Frees {o.frees < 1 ? 'under 1' : Math.floor(o.frees + 0.05)} L{o.detail ? `. ${o.detail}` : ''}</small></span><Check on={yes} /></button>; })}</div></Screen>;
}
const Empty2 = ({ t }: { t: string }) => <div class="closes big"><span class="tick"><Icon n="check" size={28} w={3.2} /></span><H1>{own(t)} bag closes</H1></div>;

// ---------- changes to the lists ----------
export function Changes({ t }: { t: Trip }) {
  const { ps, s, know } = view(t), b = `/trip/${t.id}`, list = tripChanges(t), [off, setOff] = useState<string[]>([]);
  if (!list.length) return <Screen foot={<Main onClick={() => back(b)}>Back to the trip</Main>}><BackTo to={b} label={tripName(t)} /><div class="closes big"><span class="tick"><Icon n="check" size={28} w={3.2} /></span><H1>Your lists are up to date</H1></div></Screen>;
  const yes = list.filter(c => !off.includes(c.id)), after = applyChanges(s, t, yes.map(c => c.id), cc()), was = t.bags.map(x => bagFit(t, x, ps, know(x))), will = after.bags.map(x => bagFit(after, x, ps, know(x))), over = will.find((f, i) => bad(f) && !bad(was[i])), still = will.some(bad);
  const w = t.stops.map(x => ({ x, now: stopWx(x, stopDates(t, x)?.days) })).find(z => z.now?.real && z.x.usual && z.x.usual.from === 'history'), diff = w ? toF(w.now!.hi) - toF(w.x.usual!.hi) : 0;
  const wise = !w && onlyLearned(s, t);
  const words = (c: Change) => { const n = Math.abs(c.delta), k = KINDS[c.item.kind], nm = c.item.custom ? c.item.name! : itemName(c.item.kind, n); return c.kind === 'add' ? nm : c.kind === 'more' ? `${n} more ${n === 1 ? k.one : k.many}` : c.kind === 'less' ? `${n} fewer ${n === 1 ? k.one : k.many}` : `Leave out ${c.item.custom ? c.item.name : tileName(c.item.kind, undefined, n).toLowerCase().replace(/^t-shirt/, 'T-shirt')}`; };
  // The same change for several people is one line.
  const rows = [...list.reduce((m, c) => m.set(words(c), [...(m.get(words(c)) || []), c]), new Map<string, Change[]>())];
  const save = (ids: string[]) => { setTrip(t.id, (x, st) => applyChanges(st, x, ids, cc())); back(b); };
  return <Screen foot={<><Main onClick={() => save(yes.map(c => c.id))} disabled={!yes.length}>{yes.length === 1 ? 'Make this change' : 'Make these changes'}</Main><Plain onClick={() => save([])}>Leave my lists alone</Plain></>}><BackTo to={b} label={tripName(t)} />
    <H1>{w && Math.abs(diff) >= 5 ? `${w.x.place.name} looks ${diff < 0 ? 'cooler' : 'warmer'}` : w ? 'The forecast is in' : wise ? 'We learned from your last trip' : 'Your plan changed'}</H1><Lead>{w || wise ? 'Here’s what we’d do about it.' : rows.length === 1 ? 'So we’d change one thing on your lists.' : 'So we’d change a few things on your lists.'}</Lead>
    {w && Math.abs(diff) >= 5 && <div class="compare"><div><span>Usually</span><p><Art n={usualArt(w.x.usual!)} size={40} /><b>{deg(w.x.usual!.hi, s.units)}</b></p></div><div class="now"><span>Forecast</span><p><Art n={dayArt(w.x.forecast!.days[0])} size={40} /><b>{deg(w.now!.hi, s.units)}</b></p></div></div>}
    <Card cls="mt16">{rows.map(([w1, cs]) => { const [a, col] = itemPic(cs[0].item), ids = cs.map(c => c.id), on = ids.every(i => !off.includes(i)), who = cs.map(c => ps.find(x => x.id === c.item.pid)).filter(Boolean) as Person[]; return <div class="itemrow big"><span class="itemopen"><Art n={a} c={col} size={42} /><span class="text"><b>{w1}</b><small class="whose">{who.length ? <><span class="cases">{who.map(p => <Case look={{ type: 'carryon', colors: [p.color] }} h={22} />)}</span><span>{who.length > 1 ? (who.length === ps.length ? 'Everyone' : listOf(who.map(p => p.name))) : who[0].name}</span></> : cs[0].kind === 'add' && cs[0].item.reasons[0]?.text || 'For everyone'}</small></span></span><CheckBtn on={on} label={w1 + (who.length ? ' for ' + listOf(who.map(p => p.name)) : '')} onClick={() => setOff(on ? [...off, ...ids] : off.filter(x => !ids.includes(x)))} /></div>; })}</Card>
    <Lead cls="sm mt12">{over ? `Then ${whoseBag(over.bag, ps)} ${over.state === 'over' ? 'won’t close' : 'may not close'}. We’ll help you fix it.` : still ? 'They don’t make any bag worse than it is.' : 'Every bag should still close.'}</Lead></Screen>;
}

// ---------- what past trips changed on these lists ----------
export function LearnedPage({ t }: { t: Trip }) {
  const { ps, s } = view(t), b = `/trip/${t.id}`, les = plan(s, t, cc()).lessons;
  const head = (l: Lesson) => { const n = l.key.startsWith('c:') ? l.name || l.key.slice(2) : tileName(l.key), q = l.l; return q.change === 'drop' ? `No ${bareName(l.key)}` : q.change === 'add' ? n : `${n}: ${q.qty}, not ${q.rec}`; };
  return <Screen foot={<Main onClick={() => back(b + '/lists')}>Done</Main>}><BackTo to={b + '/lists'} label="Lists" /><H1>From past trips</H1><Lead>What we changed because of how you really pack. Tap one to correct it.</Lead>
    {ps.map(p => { const mine = les.filter(l => l.pid === p.id); return mine.length > 0 && <><H2>{p.name}</H2><Card>{mine.map(l => { const k = KINDS[l.key]; return <Line pic={<Art n={k ? k.art : 'other'} c={k?.color} size={40} />} title={head(l)} sub={l.l.reason?.text} to={`/usuals?p=${p.id}&k=${encodeURIComponent(l.key)}&s=one`} end={<Go />} />; })}</Card></>; })}</Screen>;
}

// ---------- what to wear ----------
export function Wear({ t, sid, r }: { t: Trip; sid: string; r: Route }) {
  const { ps, s } = view(t), stop = t.stops.find(x => x.id === sid), plan = r.q.plan === '1', b = `/trip/${t.id}`;
  useWeather(t);
  if (!stop) return <NotFound />;
  const d = stopDates(t, stop), w = stopWx(stop, d?.days), pid = r.q.p || ps[0]?.id, p = ps.find(x => x.id === pid) || ps[0], upTo = plan ? `${b}/stop/${sid}` : b, D = (c: number) => deg(c, s.units);
  if (!w) return <Screen><BackTo to={upTo} label={plan ? stop.place.name : tripName(t)} /><H1>What to wear in {stop.place.name}</H1><div class="note mt16"><p>We don’t have the weather yet.</p><Tap cls="pill" to={`${b}/stop/${sid}`}><span>Set it yourself</span></Tap></div></Screen>;
  const real = stop.forecast?.days.filter(x => d?.days.includes(x.date)) || [], T = tips(stop, w, s.units), outs = !plan && p ? outfitsFor(t, p.id, stop, w) : [], ch = plan ? [] : tripChanges(t);
  const need = [...new Map(outs.flatMap(o => o.items).filter(i => i.where !== 'worn' && !i.packed).map(i => [i.id, i])).values()], mine = stop.usual?.from === 'you';
  const Col = ({ n, big, small }: { n: string; big: string; small: string }) => <div><Art n={n} size={34} label={ART_WORDS[n]} /><b>{big}</b><small>{small}</small></div>;
  return <><Screen foot={plan ? <Main onClick={() => back(upTo)}>Done</Main> : undefined}><BackTo to={upTo} label={plan ? stop.place.name : tripName(t)} /><H1 cls="s28">What to wear in {stop.place.name}</H1>
    <Card cls="mt12 wxcard">{w.real ? <div class={`cols ${real.length > 4 ? 'many' : ''}`}>{real.map(x => <Col n={dayArt(x)} big={D(x.hi)} small={dayNum(x.date)} />)}</div> : <div class="cols"><Col n={usualArt({ ...w, years: 0, from: 'history' })} big={D(w.hi)} small="Day" /><Col n="moon" big={D(w.lo)} small="Night" /><Col n={w.snow >= 0.25 ? 'snowing' : toF(w.hi) < 40 ? 'sleet' : 'rain'} big={rainWords(w.rain)} small={w.snow >= 0.25 || toF(w.hi) < 40 ? 'Snow or rain' : 'Rain'} /></div>}
      {ch.length > 0 && w.real ? <Tap to={`${b}/changes`} cls="line slim"><span class="text"><b>See {ch.length} change{s_(ch.length)} to your lists</b></span><Go /></Tap> : <p>{w.real ? `The real forecast. Nights near ${D(w.lo)}.` : mine ? 'The weather you picked.' : d && forecastOpens(d.from) > now() ? `Usual weather. Forecast from ${short(forecastOpens(d.from))}.` : 'Usual weather for these dates.'}</p>}</Card>
    <H2>{T.local ? 'What people wear' : 'Dress for the weather'}</H2><div class="tips">{T.list.map(x => <div><Art n={x.art} c={x.color} size={32} /><p>{x.text}</p></div>)}</div>
    {!plan && p && <><div class="r mt12"><H2 cls="m0">From {own(p.name)} list</H2>{ps.length > 1 && <Tap to={`${b}/wear/${sid}?s=who&p=${p.id}`} cls="switch" label="Change person"><Case look={{ type: 'carryon', colors: [p.color] }} h={30} dark /><Icon n="down" size={16} c={WHITE} /></Tap>}</div>
      <Card cls="mt4">{outs.map(o => <div class="outfit"><b>{o.name}</b><span>{o.items.map(i => { const [a, c] = itemPic(i); return <Art n={a} c={c} size={40} label={bareName(i.kind)} />; })}</span></div>)}</Card>
      {need.length > 0 ? <Card cls="mt12 still"><b>Still to pack</b><div>{need.slice(0, 6).map(i => { const [a, c] = itemPic(i); return <button type="button" class="tap" aria-label={`Mark ${nameOf(i)} packed`} aria-pressed={false} onClick={() => setItem(t.id, i.id, { packed: true })}><Art n={a} c={c} size={32} /><Check on={false} size={26} /></button>; })}{need.length > 6 && <span>+{need.length - 6}</span>}</div></Card> : outs.length > 0 && <div class="closes sm"><span class="tick"><Icon n="check" size={20} w={3.2} /></span><b>All of this is packed</b></div>}</>}
    {!mine && <p class="credit">Weather by <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo.com</a>{w.real ? '' : `, average of ${stop.usual?.years || 10} years`}</p>}
  </Screen>{r.q.s === 'who' && <Sheet title="Whose outfits?"><div class="menu">{ps.map(x => <Line pic={<Case look={{ type: 'carryon', colors: [x.color] }} h={40} />} title={x.name} end={<Check on={x.id === p?.id} />} onClick={() => go(`${b}/wear/${sid}?p=${x.id}`, true)} />)}</div></Sheet>}</>;
}

// ---------- the last morning ----------
export function Leave({ t }: { t: Trip }) {
  const { ps, left } = view(t), b = `/trip/${t.id}`, items = checkable(t), who = (i: Item) => i.pid === 'all' ? 'Everyone' : ps.find(p => p.id === i.pid)?.name || '';
  const imp = items.filter(i => i.important), last = items.filter(i => i.last && !i.important), worn = live(t).filter(i => i.where === 'worn' && !['sneaker'].includes(i.kind)), rest = items.filter(i => !i.packed && !i.important && !i.last).length;
  const group = (list: Item[]) => { const m = new Map<string, Item[]>(); for (const i of list) { const k = i.custom ? i.id : i.kind; m.set(k, [...(m.get(k) || []), i]); } return [...m.values()]; };
  const Row = ({ g }: { g: Item[] }) => { const [a, c] = itemPic(g[0]), on = g.every(i => i.packed), n = g.length, nm = n > 1 ? itemName(g[0].kind, n) : g[0].custom ? nameOf(g[0]) : itemName(g[0].kind, g[0].qty), names = listOf(g.map(who));
    return <div class="itemrow big"><Tap to={`${b}/item/${encodeURIComponent(g[0].id)}?from=leave`} cls="itemopen"><Art n={a} c={c} size={40} /><span class="text"><b>{nm}</b><small>{names}{n > 1 && !on && g.some(i => i.packed) ? `. ${listOf(g.filter(i => !i.packed).map(who))} to go` : ''}</small></span></Tap><CheckBtn on={on} label={`${nm} packed`} onClick={() => setTrip(t.id, x => ({ ...x, items: x.items.map(i => g.some(y => y.id === i.id) ? { ...i, packed: !on } : i) }))} /></div>; };
  return <Screen foot={left ? <Main to={rest && !imp.concat(last).some(i => !i.packed) ? `${b}/lists` : undefined} onClick={rest && !imp.concat(last).some(i => !i.packed) ? undefined : () => { const ids = new Set(imp.concat(last).map(i => i.id)); setTrip(t.id, x => ({ ...x, items: x.items.map(i => ids.has(i.id) ? { ...i, packed: true } : i) })); go(rest ? `${b}/lists` : `${b}/packed`); }}>{!imp.concat(last).some(i => !i.packed) ? `Pack the other ${rest}` : 'These are all in'}</Main> : <Main to={`${b}/packed`}>All packed</Main>}>
    <BackTo to={b} label={tripName(t)} /><H1>Before you leave</H1><Lead>{left ? `${left} left to pack.` : 'Everything’s in.'} You leave {when(t, now()) === 'today' ? 'at' : withDay(t.start!) + ' at'} {clock(t.leaveTime)}.</Lead>
    <div class="sech"><Bell on size={22} c={WHITE} /><H2 cls="m0">Important</H2></div>{imp.length ? <Card>{group(imp).map(g => <Row g={g} />)}</Card> : <Lead cls="sm">Mark things with a bell and they show up here.</Lead>}
    {(last.length > 0 || worn.length > 0) && <><H2>Pack these last</H2><Card>{group(last).map(g => <Row g={g} />)}{worn.map(i => { const [a, c] = itemPic(i); return <div class="itemrow big"><span class="itemopen"><Art n={a} c={c} size={40} /><span class="text"><b>{ps.length > 1 ? `${own(who(i))} ${bareName(i.kind)}` : tileName(i.kind)}</b><small>Worn, not packed</small></span></span><span class="checkbtn"><Icon n="wear" size={24} c={MUTE} /></span></div>; })}</Card></>}
    {rest > 0 && imp.concat(last).some(i => !i.packed) && <Tap to={`${b}/lists`} cls="strip"><span>And {rest} other thing{s_(rest)} on your lists</span><Go c={DIM} /></Tap>}
    <Tap to={`${b}/remind?from=leave`} cls="strip ghost"><span>{t.reminder === 'none' ? 'No reminder set' : 'Reminder'}</span><b>Change</b><Icon n="next" size={18} c={WHITE} /></Tap></Screen>;
}
export function Packed({ t }: { t: Trip }) {
  const { ps, fits, left, all } = view(t), b = `/trip/${t.id}`, worn = live(t).filter(i => i.where === 'worn').length;
  if (left) return <Screen foot={<Main to={`${b}/lists`} replace>Keep packing</Main>}><BackTo to={b} label={tripName(t)} /><H1>{left} still to pack</H1><Lead>{left <= 5 ? 'Almost there.' : 'Tick each thing as it goes in.'}</Lead></Screen>;
  const asked = !t.homeward;
  return <Screen cls="party" foot={<Main onClick={() => back(b)}>{t.homeward ? 'Let’s go home' : 'Let’s go'}</Main>}><BackTo to={b} label={tripName(t)} /><div class="shelf">{fits.slice(0, 5).map(f => <Case look={lookOf(f.bag, ps)} h={Math.round((fits.length > 3 ? 110 : 150) * TALL[f.bag.type])} dark />)}</div>
    <div class="closes big"><span class="tick"><Icon n="check" size={28} w={3.2} /></span><H1>You’re packed</H1></div><Lead cls="l18">{t.homeward ? `All ${all} things are back in. Nothing stays behind.` : `All ${all} things are in${worn ? `, and you wear ${worn} more` : ''}. Have a great trip.`}</Lead>{asked && <><H2>Did {fits.length > 1 ? 'the bags' : 'the bag'} close?</H2><HowClosed t={t} /><p class="credit">Your answer teaches us how full you can pack.</p></>}</Screen>;
}

