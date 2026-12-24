import { useEffect, useRef, useState } from 'preact/hooks';
import { get, now, set, setPerson, setTrip } from '../store';
import { back, closeSheet, go, type Route } from '../router';
import { useWeather, refresh, wxStatus } from '../live';
import { Art, BackTo, Bar, Bell, Card, Case, Check, Field, Go, H1, H2, Icon, INK, Lead, Line, Main, NotFound, Plain, Round, Screen, Seg, Sheet, Steps, Svg, Tap, Toggle, TALL, WHITE, DIM } from '../ui/kit';
import { ACTIVITIES, activitiesFor, ALWAYS, BAGS, KINDS, sizeLine, tileName } from '../model/catalog';
import { addDays, between, clock, daysIn, iso, monthYear, months, range, weekday, withDay, short, longDay, monthName } from '../model/dates';
import { ageNow, balance, newId, nightsLeft, nightsPlanned, nightsToPlan, own, people, placeLine, whereIs, stopDates, tripDays, tripName } from '../model/trip';
import { outfits, syncPeople, washDay } from '../model/list';
import { byHand, BY_HAND, deg, findPlaces, stopWx, wxArt, toF } from '../model/weather';
import { reminderAt, momentWords, NAMES } from '../model/reminder';
import type { Bag, BagType, Mode, Person, Place, Stop, Style, Trip } from '../model/types';
import { sticker, bagArt, openCase } from '../art';
import { ReminderScreen } from './remind';
import { cc, defaultBags, finishPlan, planOk, sceneOf, shapeOf, toAsk } from './helpers';

const editing = (t: Trip) => t.status !== 'draft';
const Head = ({ t, n, prev }: { t: Trip; n: number; prev: string }) => editing(t) ? <BackTo to={`/trip/${t.id}`} label={tripName(t)} /> : <Steps to={prev} n={n} />;
const next = (t: Trip, to: string) => editing(t) ? back(`/trip/${t.id}`) : go(to);
const word = (t: Trip) => editing(t) ? 'Save' : 'Next';

// ---------- who ----------
export function Who({ t }: { t: Trip }) {
  const s = get(), all = s.people.filter(p => !p.gone), base = `/trip/${t.id}`;
  const flip = (p: Person) => setTrip(t.id, (x, st) => {
    const who = x.people.includes(p.id) ? x.people.filter(i => i !== p.id) : [...x.people, p.id];
    if (!who.length) return x;
    return syncPeople(st, { ...x, people: who, bags: defaultBags(st.people, who, x.bags) }, cc());
  });
  const bagLine = (p: Person) => { const b = t.bags.find(x => x.people.includes(p.id)); if (!b) return ''; return b.people.length > 1 ? `Shared ${b.type === 'backpack' ? 'backpack' : 'suitcase'}, ${b.liters} L` : `${BAGS[b.type].name}, ${b.liters} L`; };
  return <Screen foot={<Main onClick={() => next(t, base + '/when')} disabled={!t.people.length}>{word(t)}</Main>}>
    <Head t={t} n={1} prev="/trips" /><H1>Who’s packing?</H1>
    <div class="people">{all.map(p => { const on = t.people.includes(p.id); return <div class={`person ${on ? '' : 'off'}`} style={{ background: `var(--${p.color})` }}>
      <span class="face"><Case look={{ type: t.bags.find(b => b.people.includes(p.id))?.type || p.bag.type, colors: ['white'] }} h={ageNow(p) < 13 ? 52 : 66} /></span>
      <div class="text"><h2>{p.name} <span>{ageNow(p)}</span></h2><span class="sz">{sizeLine(p)}</span>{on ? <Tap to={`${base}/bag/${p.id}`} cls="mini" label={`Change ${own(p.name)} bag: ${bagLine(p)}`}><span>{bagLine(p)}</span><Icon n="next" size={18} w={2.8} /></Tap> : <span class="mini off">Staying home</span>}</div>
      <button type="button" class="tap checkbtn" role="checkbox" aria-checked={on} aria-label={`${p.name} is packing`} onClick={() => flip(p)}><Check on={on} size={32} /></button></div>; })}</div>
    <Tap to={`/family/add?trip=${t.id}`} cls="add"><Icon n="plus" size={22} c={WHITE} /><span>Add someone</span></Tap>
  </Screen>;
}

// ---------- bag ----------
const TYPES: BagType[] = ['backpack', 'carryon', 'medium', 'large'];
export function BagPick({ t, pid, r }: { t: Trip; pid: string; r: Route }) {
  const s = get(), p = s.people.find(x => x.id === pid), b = t.bags.find(x => x.people.includes(pid));
  if (!p || !b) return <NotFound />;
  const others = t.people.filter(x => x !== pid).map(x => s.people.find(y => y.id === x)!).filter(Boolean), mates = b.people.filter(x => x !== pid), look = BAGS[b.type];
  const upd = (o: Partial<Bag>) => { setTrip(t.id, x => ({ ...x, bags: x.bags.map(y => y.id === b.id ? { ...y, ...o } : y), fixes: x.fixes.filter(f => !(f.bag && f.bagId === b.id)) })); b.people.forEach(id => { const q = { ...b, ...o }; setPerson(id, { bag: { type: q.type, liters: q.liters, opens: q.opens } }); }); };
  const join = (id: string) => {
    const on = b.people.includes(id);
    setTrip(t.id, (x, st) => {
      let bags = x.bags.map(y => ({ ...y, people: y.people.filter(z => z !== id) }));
      if (on) { const q = st.people.find(z => z.id === id)!; bags.push({ id: newId(), type: q.bag.type, liters: q.bag.liters, people: [id] }); }
      else bags = bags.map(y => y.id === b.id ? { ...y, people: [...y.people, id] } : y);
      bags = bags.filter(y => y.people.length);
      const items = x.items.map(i => i.bagId && !bags.some(y => y.id === i.bagId) ? { ...i, bagId: bags[0].id } : i);
      return { ...x, bags, items, fixes: x.fixes.filter(f => bags.some(y => y.id === f.bagId)) };
    });
    setPerson(id, { shareWith: on ? undefined : pid });
    if (p.shareWith === id) setPerson(pid, { shareWith: undefined });
  };
  const names = b.people.map(id => s.people.find(x => x.id === id)!.name);
  const upTo = r.q.from === 'bags' ? `/trip/${t.id}/bags` : `/trip/${t.id}/who`;
  return <><Screen foot={<Main onClick={() => back(upTo)}>Use this bag</Main>}>
    <BackTo to={upTo} label={r.q.from === 'bags' ? 'Bags' : 'Who’s packing'} /><H1>{mates.length ? 'Which bag is theirs?' : `Which bag is ${own(p.name)}?`}</H1>
    {mates.length > 0 && <Lead>{names.length > 2 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names.join(' and ')} share it.</Lead>}
    <Card cls="sizes">{TYPES.map(k => <button type="button" class="tap size" role="radio" aria-checked={b.type === k} aria-label={`${BAGS[k].name}, ${BAGS[k].liters} liters`} onClick={() => b.type !== k && upd({ type: k, liters: BAGS[k].liters })}>
      <Svg d={bagArt({ type: k, colors: b.type === k ? b.people.map(i => s.people.find(x => x.id === i)!.color) : ['gray'] }, Math.round(100 * TALL[k]))} /><b class={b.type === k ? 'on' : ''}>{BAGS[k].name}</b><small>{b.type === k ? b.liters : BAGS[k].liters} L</small><Check on={b.type === k} /></button>)}</Card>
    <Card cls="mt12"><Line title={look.note} sub={look.sub} />
      <div class="line"><span class="text"><b>Holds {b.liters} L</b><small>Check the label or the shop’s page</small></span><Round light n="minus" label="One liter less" disabled={b.liters <= look.min} onClick={() => upd({ liters: b.liters - 1 })} /><Round light n="plus" label="One liter more" disabled={b.liters >= look.max} onClick={() => upd({ liters: b.liters + 1 })} /></div></Card>
    {b.type !== 'backpack' && <><H2>How does it open?</H2><div class="grid2">{([['half', 'In half', 'Two sides to fill'], ['top', 'Like a box', 'One deep side']] as const).map(([k, l, d]) => { const on = shapeOf(b) === k; return <button type="button" class={`tap act open2 ${on ? 'on' : ''}`} role="radio" aria-checked={on} onClick={() => upd({ opens: k })}><Svg d={{ ...openCase('white', [], { shape: k }), w: 104, h: 82 }} /><b>{l}</b><small>{d}</small>{on && <Check on size={24} />}</button>; })}</div></>}
    {others.length > 0 && <><H2>Who else packs in it?</H2><Card>{others.map(o => { const on = b.people.includes(o.id); return <Line pic={<Case look={{ type: 'carryon', colors: [o.color] }} h={38} />} title={o.name} sub={on ? 'Shares this bag' : 'Has another bag'} end={<Toggle on={on} label={`${o.name} shares this bag`} onClick={() => join(o.id)} />} />; })}</Card></>}
  </Screen></>;
}

// ---------- when ----------
function Calendar({ t, half, setHalf }: { t: Trip; half?: string; setHalf: (d?: string) => void }) {
  const today = now(), [m, setM] = useState((t.start && t.start >= today ? t.start : today).slice(0, 7) + '-01');
  const lead = weekday(m), total = daysIn(m), y = +m.slice(0, 4), mo = +m.slice(5, 7);
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: total }, (_, i) => iso(y, mo, i + 1))];
  while (cells.length % 7) cells.push(null);
  // A trip keeps its old dates until both new ones are picked, so going back halfway changes nothing.
  const pick = (d: string) => {
    const from = half || (t.end ? undefined : t.start);
    if (!from || d < from) return t.end ? setHalf(d) : setTrip(t.id, x => ({ ...x, start: d }));
    setHalf(undefined); setTrip(t.id, x => { 
      const n = { ...x, start: from, end: d }, stops = balance(n), more = x.end && nightsLeft(x) === 0 ? nightsLeft({ ...n, stops }) : 0;
      return { ...n, stops: more > 0 ? stops.map((s, i) => i === stops.length - 1 ? { ...s, nights: s.nights + more } : s) : stops }; // a longer trip means longer at the last stop
    });
  };
  const first = today.slice(0, 7) + '-01';
  return <Card cls="cal"><div class="calhead"><Tap cls="nav" label="Month before" disabled={m <= first && !(t.start && t.start < first)} onClick={() => setM(months(m, -1))}><Icon n="back" size={20} w={2.6} /></Tap><h2 aria-live="polite">{monthYear(m)}</h2><Tap cls="nav" label="Next month" onClick={() => setM(months(m, 1))}><Icon n="next" size={20} w={2.6} /></Tap></div>
    <div class="week" aria-hidden="true">{['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(d => <span>{d}</span>)}</div>
    <div class="days">{cells.map((d, i) => {
      if (!d) return <span />;
      const a = half || t.start, z = half ? undefined : t.end, inR = a && z && d >= a && d <= z, end = d === a || d === z, L = d === a || (inR && i % 7 === 0), R = d === z || (inR && i % 7 === 6);
      return <button type="button" class={`tap day ${inR ? 'in' : ''} ${L ? 'l' : ''} ${R ? 'r' : ''} ${end ? 'end' : ''} ${d === today ? 'today' : ''}`} disabled={d < today && d !== a && d !== z} aria-pressed={!!(inR || end)} aria-label={longDay(d) + (d === a ? ', leaving' : d === z ? ', back home' : '')} onClick={() => pick(d)}><i>{+d.slice(8)}</i></button>;
    })}</div></Card>;
}
export function When({ t }: { t: Trip }) {
  const [half, setHalf] = useState<string>(), ok = planOk(t).when && !half, d = tripDays(t), base = `/trip/${t.id}`;
  const Time = ({ k, label }: { k: 'leaveTime' | 'backTime'; label: string }) => <input class="time" type="time" aria-label={label} value={t[k]} onChange={e => { const v = (e.target as HTMLInputElement).value; if (/^\d\d:\d\d$/.test(v)) setTrip(t.id, x => ({ ...x, [k]: v })); }} />;
  return <Screen foot={<Main disabled={!ok} onClick={() => { void refresh(t.id); next(t, base + '/route'); }}>{word(t)}</Main>}>
    <Head t={t} n={2} prev={base + '/who'} /><H1>When are you going?</H1>
    <Lead>{ok ? `${d} day${d === 1 ? '' : 's'}, ${range(t.start!, t.end!)}` : half || t.start ? 'Now tap the day you’re back.' : 'Tap the day you leave.'}</Lead>
    <Calendar t={t} half={half} setHalf={setHalf} />
    {ok && <Card cls="mt12"><Line pic={<Icon n={t.mode === 'plane' ? 'plane' : 'bag'} />} title="Leave home" sub={withDay(t.start!)} end={<Time k="leaveTime" label="Time you leave home" />} />
      <Line pic={<Icon n="home" />} title="Back home" sub={withDay(t.end!)} end={<Time k="backTime" label="Time you’re back" />} />
      <Line pic={<Bell on={false} />} title="Reminder" sub={t.reminder === 'none' ? 'Off' : 'Before you go'} to={`${base}/remind`} end={<span class="chip"><span>{NAMES.find(x => x[0] === t.reminder)![1].replace('The ', '').replace(/^./, c => c.toUpperCase())}</span></span>} label="Change the reminder" /></Card>}
  </Screen>;
}

// ---------- where ----------
const MODES: [Mode, string][] = [['plane', 'Plane'], ['car', 'Car'], ['train', 'Train']];
export function StopCard({ t, stop, to, tag, sub }: { t: Trip; stop: Stop; to: string; tag?: string; sub?: string }) {
  const s = get(), d = stopDates(t, stop), w = stopWx(stop, d?.days), st = wxStatus(t.id, stop.id), sc = sceneOf(stop), acts = stop.activities;
  const pic = w ? wxArt(w) : '';
  return <div class="stoprow"><div class="rail"><i /><Svg d={sticker(sc.inner, sc.kind)} /><i class="grow" /></div>
    <Tap to={to} cls="stop" label={`${stop.place.name}${tag ? ', ' + tag.toLowerCase() : ''}`}><span class="r"><span class="text"><b>{stop.place.name}</b>{whereIs(stop.place, s.home) && <small class="wh">{whereIs(stop.place, s.home)}</small>}<small><span class="keep">{d ? range(d.from, d.to) : `${stop.nights} nights`}</span>{sub ? ', ' + sub : ''}</small></span>
      <span class="wx">{w ? <><span><Art n={pic} size={24} /><b>{deg(w.hi, s.units)} / {deg(w.lo, s.units)}</b></span></> : <small>{st === 'loading' ? 'Checking weather' : st === 'failed' ? 'No weather yet' : ''}</small>}{tag && <em>{tag}<Icon n="next" size={14} w={3} /></em>}</span></span>
      <span class="acts">{acts.length ? acts.slice(0, 2).map(a => <span><Art n={a} size={26} />{ACTIVITIES.find(x => x[0] === a)![1]}</span>) : <span class="none">Add what you’ll do there</span>}{acts.length > 2 && <span>+{acts.length - 2}</span>}</span></Tap></div>;
}
export const End = ({ n, l, r }: { n: string; l: string; r: string }) => <div class="end"><span class="mid"><Icon n={n} size={22} c={WHITE} /></span><b>{l}</b><span>{r}</span></div>;
export const modeIcon = (m: Mode) => m === 'plane' ? 'plane' : m === 'car' ? 'car' : 'train';
export function RoutePage({ t }: { t: Trip }) {
  const s = get(), base = `/trip/${t.id}`, left = nightsLeft(t), last = t.stops[t.stops.length - 1], total = tripDays(t) - 1;
  useWeather(t);
  const setT = (f: (x: Trip) => Trip) => setTrip(t.id, f);
  return <Screen foot={<Main disabled={!t.stops.length} onClick={() => next(t, base + '/style')}>{word(t)}</Main>}>
    <Head t={t} n={3} prev={base + '/when'} /><H1>Where are you going?</H1>
    <Seg label="How you travel" opts={MODES} value={t.mode} onPick={v => setT(x => { const n = { ...x, mode: v as Mode, overnight: v === 'car' ? false : x.overnight }; return { ...n, stops: balance(n) }; })} />
    <div class="route"><div class="end"><span class="mid"><Icon n={modeIcon(t.mode)} size={22} c={WHITE} /></span><Tap to={`${base}/place?home=1`} cls="homelink" label="Change where you leave from">{s.home ? <b>Leave {s.home.name}</b> : <em>Add your town</em>}</Tap><span>{t.start ? withDay(t.start) : ''}</span></div>
      {t.stops.map(x => <StopCard t={t} stop={x} to={`${base}/stop/${x.id}`} />)}
      <Tap to={`${base}/place`} cls="addstop" ><span class="mid"><Icon n="plus" size={22} c={WHITE} /></span><b>{t.stops.length ? 'Add a stop' : 'Add your first stop'}</b></Tap>
      <End n="home" l="Home again" r={t.end ? withDay(t.end) : ''} /></div>
    {t.stops.length > 0 && left > 0 && <div class="note"><p><b>{left} night{left === 1 ? '' : 's'} still open</b></p><div class="btns"><Tap cls="pill" onClick={() => setT(x => ({ ...x, stops: x.stops.map(y => y.id === last.id ? { ...y, nights: y.nights + left } : y) }))}><span>Stay longer in {last.place.name}</span></Tap>{!t.overnight && t.mode !== 'car' && <Tap cls="pill" onClick={() => setT(x => ({ ...x, overnight: true }))}><span>We travel overnight</span></Tap>}</div></div>}
    {left < 0 && <div class="note warn"><p><b>{-left} night{left === -1 ? '' : 's'} too many</b> for {total} night{total === 1 ? '' : 's'} away.</p><Tap cls="pill" onClick={() => setT(x => ({ ...x, stops: balance(x) }))}><span>Shorten the last stop</span></Tap></div>}
    {t.overnight && <div class="note"><p>You spend the first night on the {t.mode === 'train' ? 'train' : 'plane'}.</p><Tap cls="pill" onClick={() => setT(x => { const n = { ...x, overnight: false }; return { ...n, stops: x.stops.map((y, i) => i === 0 ? { ...y, nights: y.nights + 1 } : y) }; })}><span>Change that</span></Tap></div>}
    {t.stops.length > 0 && <p class="credit">Usual weather for your dates, from the last 10 years, or the forecast once it’s close. Tap a stop to change it.</p>}
  </Screen>;
}

// ---------- place search ----------
export function PlacePick({ t, r }: { t: Trip; r: Route }) {
  const home = r.q.home === '1', [q, setQ] = useState(''), [res, setRes] = useState<Place[]>([]), [st, setSt] = useState<'idle' | 'busy' | 'none' | 'failed'>('idle'), box = useRef<HTMLInputElement>(null), run = useRef(0);
  const up = `/trip/${t.id}/route`;
  useEffect(() => { box.current?.focus(); }, []);
  useEffect(() => {
    const name = q.trim(), id = ++run.current;
    if (name.length < 2) { setRes([]); setSt('idle'); return; }
    setSt('busy');
    const w = setTimeout(() => findPlaces(name, home ? undefined : get().home).then(x => { if (id !== run.current) return; setRes(x); setSt(x.length ? 'idle' : 'none'); }, () => { if (id === run.current) { setRes([]); setSt('failed'); } }), 280);
    return () => clearTimeout(w);
  }, [q]);
  const pick = (p: Place) => {
    if (home) { set(s => ({ ...s, home: p })); back(up); return; }
    const id = newId();
    setTrip(t.id, x => { const open = Math.max(0, nightsToPlan(x) - nightsPlanned(x)), n: Trip = { ...x, stops: [...x.stops, { id, place: p, nights: x.stops.length && !open ? 1 : open, activities: [] }] }; return { ...n, stops: fitNew(n) }; });
    void refresh(t.id); go(`/trip/${t.id}/stop/${id}`, true);
  };
  const typed = q.trim();
  return <Screen><BackTo to={up} label="Your route" /><H1>{home ? 'Where do you live?' : 'Where to?'}</H1>
    {home && <Lead>So we know if you need passports or a plug adapter.</Lead>}
    <div class="search"><input ref={box} type="text" aria-label={home ? 'Your town' : 'Town or city'} placeholder="Town or city" value={q} autoComplete="off" autoCapitalize="words" maxLength={60} onInput={e => setQ((e.target as HTMLInputElement).value)} />{q && <button type="button" class="tap x" aria-label="Clear" onClick={() => { setQ(''); box.current?.focus(); }}><Icon n="close" size={20} /></button>}</div>
    {res.length > 0 && <Card cls="mt12" >{res.map(p => <Line title={p.name} sub={placeLine(p)} end={<Go />} onClick={() => pick(p)} />)}</Card>}
    {st === 'busy' && !res.length && <Lead cls="mt16">Looking for {typed}</Lead>}
    {(st === 'none' || st === 'failed') && <div class="note mt16"><p>{st === 'none' ? <>No town called <b>{typed}</b> on our map. Check the spelling, or try a bigger town nearby.</> : <>We can’t reach the map right now. You can still add the place.</>}</p>{!home && <Tap cls="pill" onClick={() => pick({ name: typed })}><span>Use “{typed.length > 18 ? typed.slice(0, 17) + '…' : typed}” anyway</span></Tap>}{home && <Tap cls="pill" onClick={() => pick({ name: typed, cc: cc() })}><span>Use it anyway</span></Tap>}</div>}
    {typed.length < 2 && !home && <p class="credit">You can add more stops after this one.</p>}
  </Screen>;
}
/** A new stop with no open nights takes one from the longest stop. */
function fitNew(t: Trip): Stop[] {
  const n = nightsToPlan(t);
  if (!t.nightsSet && n >= t.stops.length) { const each = Math.floor(n / t.stops.length), more = n % t.stops.length; return t.stops.map((s, i) => ({ ...s, nights: each + (i < more ? 1 : 0) })); }
  const over = nightsPlanned(t) - nightsToPlan(t);
  if (over <= 0) return t.stops;
  const st = t.stops.map(s => ({ ...s })), big = st.slice(0, -1).sort((a, b) => b.nights - a.nights)[0];
  if (big && big.nights > 1) big.nights -= over; else st[st.length - 1].nights = 0;
  return st;
}

// ---------- one stop ----------
export function WxByHand({ t, stop }: { t: Trip; stop: Stop }) {
  const s = get(), cur = stop.usual?.from === 'you' ? BY_HAND.find(b => b.hi === stop.usual!.hi)?.id : undefined, wet = (stop.usual?.from === 'you' && stop.usual.rain > 0.3) || false;
  const put = (id: string, rain: boolean) => setTrip(t.id, x => ({ ...x, stops: x.stops.map(y => y.id === stop.id ? { ...y, usual: byHand(id, rain) } : y) }));
  return <><div class="four" role="radiogroup" aria-label="Weather">{BY_HAND.map(b => <button type="button" class={`tap act ${cur === b.id ? 'on' : ''}`} role="radio" aria-checked={cur === b.id} onClick={() => put(b.id, wet)}><Art n={b.art} size={38} /><b>{b.name}</b><small>{deg(b.hi, s.units)}</small></button>)}</div>
    {cur && <Card cls="mt12"><Line pic={<Art n="rain" size={34} />} title="Rainy too" end={<Toggle on={wet} label="Rainy too" onClick={() => put(cur, !wet)} />} /></Card>}</>;
}
export function StopPage({ t, sid }: { t: Trip; sid: string }) {
  const s = get(), stop = t.stops.find(x => x.id === sid), base = `/trip/${t.id}`;
  useWeather(t);
  if (!stop) return <NotFound />;
  const i = t.stops.indexOf(stop), d = stopDates(t, stop), w = stopWx(stop, d?.days), st = wxStatus(t.id, sid), sc = sceneOf(stop), left = nightsLeft(t);
  const upd = (f: (x: Stop) => Stop) => setTrip(t.id, x => ({ ...x, stops: x.stops.map(y => y.id === sid ? f(y) : y) }));
  const move = (by: number) => setTrip(t.id, x => { const a = [...x.stops]; a.splice(i, 1); a.splice(i + by, 0, stop); return { ...x, stops: a }; });
  /** With every night planned, one more here comes off the longest other stop. */
  const giver = (x: Trip) => x.stops.filter(y => y.id !== sid && y.nights > 1).sort((a, b) => b.nights - a.nights)[0];
  const nights = (by: number) => setTrip(t.id, x => { const from = by > 0 && nightsLeft(x) <= 0 ? giver(x) : undefined; if (by > 0 && nightsLeft(x) <= 0 && !from) return x; return { ...x, nightsSet: true, stops: x.stops.map(y => y.id === sid ? { ...y, nights: Math.max(0, y.nights + by) } : y.id === from?.id ? { ...y, nights: y.nights - 1 } : y) }; });
  const noMap = stop.place.lat === undefined;
  return <Screen foot={<Main onClick={() => back(base + '/route')}>Save {stop.place.name.length > 16 ? 'this stop' : stop.place.name}</Main>}>
    <BackTo to={base + '/route'} label="Your route" /><div class="scene"><svg viewBox="0 18 342 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true" dangerouslySetInnerHTML={{ __html: sc.inner }} /></div>
    <div class="stophead"><div><H1>{stop.place.name}</H1><p class="lead sm">{whereIs(stop.place, s.home) && <span class="keep">{whereIs(stop.place, s.home) + (d ? ', ' : '')}</span>}{d && <span class="keep">{stop.nights ? range(d.from, d.to) : `${short(d.from)}, just the day`}</span>}</p></div>
      {t.stops.length > 1 || t.overnight ? <div class="nights"><Round n="minus" label="One night less" disabled={stop.nights <= 0} onClick={() => nights(-1)} /><b aria-live="polite">{stop.nights} night{stop.nights === 1 ? '' : 's'}</b><Round n="plus" label="One night more" disabled={left <= 0 && !giver(t)} onClick={() => nights(1)} /></div> : <b class="fixed">{stop.nights} night{stop.nights === 1 ? '' : 's'}</b>}</div>
    {w && !(noMap || stop.usual?.from === 'you') ? <Card cls="mt12"><Line pic={<Art n={wxArt(w)} size={36} />} title="What to wear there" sub={`${w.real ? 'Forecast' : 'Usually'} ${deg(w.hi, s.units)} day, ${deg(w.lo, s.units)} night`} end={<Go />} to={`${base}/wear/${sid}?plan=1`} /></Card>
      : st === 'loading' ? <Card cls="mt12"><Line pic={<Art n="partsun" size={36} />} title="Checking the weather" sub="From the last 10 years" /></Card>
      : <><H2>{noMap ? 'What’s the weather like then?' : 'We couldn’t get the weather'}</H2>{!noMap && <Lead cls="sm mb8">Pick it yourself, or <button type="button" class="tap inline" onClick={() => void refresh(t.id, true)}>try again</button>.</Lead>}<WxByHand t={t} stop={stop} /></>}
    <H2>What will you do there?</H2>
    <div class="grid3">{activitiesFor(stop.place, d?.from || t.start).map(([a, l]) => { const on = stop.activities.includes(a); return <button type="button" class={`tap act ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => upd(x => ({ ...x, activities: on ? x.activities.filter(y => y !== a) : [...x.activities, a] }))}><Art n={a} size={46} /><b>{l}</b>{on && <Check on size={24} />}</button>; })}</div>
    <div class="links">{i > 0 && <Tap cls="pill" onClick={() => move(-1)}><span>Move earlier</span></Tap>}{i < t.stops.length - 1 && <Tap cls="pill" onClick={() => move(1)}><span>Move later</span></Tap>}
      <Tap cls="pill" onClick={() => { setTrip(t.id, x => { const n = { ...x, stops: x.stops.filter(y => y.id !== sid) }; return { ...n, stops: n.stops.length === 1 ? balance(n) : n.stops }; }); back(base + '/route'); }}><span>Remove this stop</span></Tap></div>
  </Screen>;
}

// ---------- style ----------
const STYLES: [Style, string, number][] = [['light', 'Light', 0.35], ['normal', 'Normal', 0.65], ['heavy', 'Heavy', 1]];
export function StylePage({ t, r }: { t: Trip; r: Route }) {
  const s = get(), base = `/trip/${t.id}`, ps = people(s, t), of = (p: Person) => t.styles[p.id] || p.style, all = ps.every(p => of(p) === of(ps[0])) ? of(ps[0]) : undefined;
  const [each, setEach] = useState(!all), d = tripDays(t), wash = washDay({ ...t }), O = outfits(d, t.laundry), without = outfits(d, false), canWash = d > 4;
  useWeather(t);
  const put = (ids: string[], v: Style) => setTrip(t.id, x => ({ ...x, styles: { ...x.styles, ...Object.fromEntries(ids.map(i => [i, v])) } }));
  const unknown = t.stops.filter(x => !stopWx(x, stopDates(t, x)?.days)), busy = unknown.some(x => wxStatus(t.id, x.id) === 'loading');
  const [wait, setWait] = useState(false);
  const make = () => { if (toAsk(t).length) return go(`${base}/always`); finishPlan(t.id); go(`${base}/lists`); };
  useEffect(() => { if (wait && !busy) { setWait(false); unknown.length ? go(`${base}/style?s=wx`) : make(); } }, [wait, busy]);
  const done = () => { if (editing(t)) return back(base); if (busy) return setWait(true); if (unknown.length) return go(`${base}/style?s=wx`); make(); };
  return <><Screen foot={<Main onClick={done} disabled={wait}>{editing(t) ? 'Save' : wait ? 'Checking the weather' : 'Make our lists'}</Main>}>
    <Head t={t} n={4} prev={base + '/route'} /><H1>How should we pack?</H1>
    {!each && <div class="grid3 mt16">{STYLES.map(([k, l, f]) => <button type="button" class={`tap act tall ${all === k ? 'on' : ''}`} aria-pressed={all === k} onClick={() => put(t.people, k)}><Case look={{ type: 'carryon', colors: [ps[0]?.color || 'yellow'], fill: f }} h={68} /><b>{l}</b>{all === k && <Check on size={24} />}</button>)}</div>}
    {each && <Card cls="mt16">{ps.map(p => <div class="line"><span class="pic"><Case look={{ type: 'carryon', colors: [p.color] }} h={38} /></span><span class="text"><b>{p.name}</b></span><Seg label={`How ${p.name} packs`} opts={STYLES.map(x => [x[0], x[1]])} value={of(p)} onPick={v => put([p.id], v as Style)} /></div>)}</Card>}
    {ps.length > 1 && <Plain cls="left" onClick={() => { if (each) put(t.people, of(ps[0])); setEach(!each); }}>{each ? 'Same for everyone' : 'Choose for each person'}</Plain>}
    <Card cls="mt12">{canWash && <Line pic={<Art n="soap" size={44} />} title="Do laundry" sub={wash ? `Around ${short(wash.date)}, in ${wash.place}` : 'Halfway through'} end={<Toggle on={t.laundry} label="Laundry on the trip" onClick={() => setTrip(t.id, x => ({ ...x, laundry: !x.laundry }))} />} />}
      <Line pic={<Art n="shopbag" size={44} />} title="Leave room" sub={t.shopping ? 'We keep it free in one bag' : 'For things you buy there'} end={<Toggle on={t.shopping > 0} label="Room for shopping" onClick={() => setTrip(t.id, x => ({ ...x, shopping: x.shopping ? 0 : 5 }))} />} />
      {t.shopping > 0 && <div class="line"><span class="text"><b>{t.shopping} L</b><small>{t.shopping <= 5 ? 'A few small gifts' : t.shopping <= 10 ? 'Like a shoebox or two' : 'Like a full daypack'}</small></span><Round light n="minus" label="Less room" disabled={t.shopping <= 2} onClick={() => setTrip(t.id, x => ({ ...x, shopping: Math.max(2, x.shopping - (x.shopping > 5 ? 5 : 3)) }))} /><Round light n="plus" label="More room" disabled={t.shopping >= 20} onClick={() => setTrip(t.id, x => ({ ...x, shopping: x.shopping < 5 ? 5 : x.shopping + 5 }))} /></div>}</Card>
    <div class="panel"><h2>{d} day{d === 1 ? '' : 's'}, {O} outfit{O === 1 ? '' : 's'} each</h2><p>{t.laundry && canWash ? `Without laundry, it would be ${without}.` : d <= 2 ? 'Plus the one you wear.' : 'Plus the one you travel in.'}</p></div>
  </Screen>{r.q.s === 'wx' && <Sheet title="What’s the weather like?">{unknown.length ? unknown.slice(0, 1).map(x => <><p class="sheetp">We couldn’t get it for {x.place.name}. Pick the closest.</p><WxByHand t={t} stop={x} /></>) : <p class="sheetp">Got it.</p>}<Main cls="mt16" disabled={unknown.length > 0} onClick={() => { if (toAsk(t).length) return go(`${base}/always`, true); finishPlan(t.id); go(`${base}/lists`, true); }}>Make our lists</Main></Sheet>}</>;
}

// ---------- the first trip: what do you always bring? ----------
export function AlwaysPage({ t, r }: { t: Trip; r: Route }) {
  const [ids] = useState(() => toAsk(t).map(p => p.id)), n = Math.min(ids.length, +(r.q.n || 0) || 0), s = get(), p = s.people.find(x => x.id === ids[n]), base = `/trip/${t.id}`;
  const end = () => { ids.forEach(i => setPerson(i, { always: true })); finishPlan(t.id); go(`${base}/lists`, true); };
  useEffect(() => { if (!p) end(); }, []);
  if (!p) return null;
  const pins = p.pins || {}, flip = (k: string) => setPerson(p.id, { pins: pins[k] === 'always' ? Object.fromEntries(Object.entries(pins).filter(x => x[0] !== k)) : { ...pins, [k]: 'always' } });
  const step = () => { if (n < ids.length - 1) { go(`${base}/always?n=${n + 1}`); window.scrollTo(0, 0); } else end(); };
  const some = ALWAYS(ageNow(p), p.cut).some(k => pins[k] === 'always'), nxt = s.people.find(x => x.id === ids[n + 1]);
  return <Screen foot={<><Main onClick={step}>{nxt ? `Next, ${nxt.name}` : 'Make our lists'}</Main><Plain onClick={end}>Skip this</Plain></>}><div class="top"><button type="button" class="tap back" aria-label="Back" onClick={() => n ? history.back() : back(base + '/style')}><Icon n="back" c={WHITE} /></button><span class="crumb">{ids.length > 1 ? `${n + 1} of ${ids.length}` : 'Almost there'}</span></div>
    <div class="ask"><Case look={{ type: 'carryon', colors: [p.color] }} h={64} dark /><H1>What does {p.name} always bring?</H1></div><Lead>Clothes and basics are covered. Tap anything extra, and it’s on every list from now on.</Lead>
    <div class="grid3 mt16">{ALWAYS(ageNow(p), p.cut).map(k => { const on = pins[k] === 'always'; return <button type="button" class={`tap act ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => flip(k)}><Art n={KINDS[k].art} c={KINDS[k].color} size={46} /><b class="wrap">{SHORT[k] || tileName(k)}</b>{on && <Check on size={24} />}</button>; })}</div>{!some && <p class="credit">Nothing here? That’s fine too. You can add your own things to any list.</p>}</Screen>;
}
const SHORT: Record<string, string> = { contacts: 'Glasses', tablet: 'Tablet', laptop: 'Laptop', book: 'Book', pillow: 'Neck pillow', makeup: 'Makeup', hairdryer: 'Hair dryer', goggles: 'Goggles', nightlight: 'Night light', razor: 'Razor', camera: 'Camera', scarf: 'Scarf', belt: 'Belt', hoodie: 'Hoodie', skirt: 'Skirt', leggings: 'Leggings' };

// ---------- reminder ----------
export function Remind({ t, r }: { t: Trip; r: Route }) {
  const from = r.q.from === 'leave' ? `/trip/${t.id}/leave` : `/trip/${t.id}/when`, label = r.q.from === 'leave' ? 'Before you leave' : 'When';
  return <ReminderScreen t={t} up={from} label={label} />;
}
