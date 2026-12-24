import { useState } from 'preact/hooks';
import { get, now, set } from '../store';
import { go, type Route } from '../router';
import { Art, BackTo, Card, Case, Check, Field, H1, H2, Icon, Lead, Line, Main, NotFound, Screen, Seg, TALL, Tap, Toggle } from '../ui/kit';
import { decode, encode, makeCopy, toItems, toStops, type Copy } from '../model/share';
import { ageNow, newId, own, people, tripName } from '../model/trip';
import { BAGS, GROUPS, KINDS, groupArt, groupLabel, guessSizes, isKid, itemName } from '../model/catalog';
import { bagFit, down, learnedFor } from '../model/fit';
import { fingerprint } from '../model/list';
import { addDays, short } from '../model/dates';
import { PERSON_COLORS } from '../art';
import type { BagType, Cut, Group, Person, Trip } from '../model/types';
import { appLink } from './remind';

export function Share({ t, r }: { t: Trip; r: Route }) {
  const ps = people(get(), t), [pid, setPid] = useState(r.q.p || ps[0]?.id), [o, setO] = useState({ medicine: false, sizes: false, dates: false }), [msg, setMsg] = useState(''), p = ps.find(x => x.id === pid);
  if (!p) return <NotFound />;
  const copy = makeCopy(t, p, o, ageNow(p)), url = appLink('/copy/' + encode(copy));
  const send = async () => {
    const text = `${own(p.name)} packing list for ${tripName(t)}`;
    try { if (navigator.share) { await navigator.share({ title: 'Help Me Pack', text, url }); setMsg('Sent.'); return; } } catch (e) { if ((e as Error).name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url); setMsg('Link copied. Paste it in a message.'); } catch { window.prompt('Copy this link', url); }
  };
  const Hide = ({ k, l, sub }: { k: 'medicine' | 'sizes' | 'dates'; l: string; sub?: string }) => <Line title={l} sub={sub} end={<Toggle on={o[k]} label={`Include ${l.toLowerCase()}`} onClick={() => { setO({ ...o, [k]: !o[k] }); setMsg(''); }} />} />;
  return <Screen foot={<><Main onClick={send}>{'share' in navigator ? 'Send a copy' : 'Copy the link'}</Main></>}><BackTo to={`/trip/${t.id}/lists`} label="Lists" /><H1>Share a list</H1><Lead>They get their own copy to change. Yours stays as it is.</Lead>
    <div class={`who n${Math.min(4, ps.length)}`} role="radiogroup" aria-label="Whose list">{ps.map(x => <button type="button" class={`tap ${x.id === pid ? 'on' : ''}`} role="radio" aria-checked={x.id === pid} onClick={() => { setPid(x.id); setMsg(''); }}><Case look={{ type: 'carryon', colors: [x.color] }} h={54} dark={x.id !== pid} /><span>{x.name}</span>{x.id === pid && <Check on size={22} />}</button>)}</div>
    <H2>Left out unless you add it</H2><Card><Hide k="medicine" l="Medicine" /><Hide k="sizes" l="Age and sizes" sub="Helps if it’s for the same person" /><Hide k="dates" l="Travel dates" sub="They show when you’re away" /></Card>
    {msg && <p class="good" aria-live="polite"><Icon n="check" size={18} c="#8FE8BD" w={3} />{msg}</p>}
    <p class="credit">The link holds {own(p.name)} name, the {copy.stops!.length > 1 ? 'places' : 'place'} and {copy.items.length} things. Anyone who has it can open it, and a sent copy can’t be taken back.</p></Screen>;
}
const group = (i: Copy['items'][number]): Group => i.group || (i.day ? 'Day bag' : KINDS[i.kind].group);
export function GetCopy({ data }: { data: string }) {
  const c = decode(data), [open, setOpen] = useState('');
  if (!c) return <Screen foot={<Main to="/">Go to the start</Main>}><div class="top" /><H1>This link is broken</H1><Lead>Part of it is missing. Ask for it again, and open the whole link.</Lead></Screen>;
  const gs = GROUPS.filter(g => c.items.some(i => group(i) === g));
  return <Screen foot={<Main to={`/copy/${data}/fit`}>Make it mine</Main>}><div class="shared">Shared list</div><H1>{c.from} sent you a list</H1><Lead>{c.items.length} things for {c.days} day{c.days === 1 ? '' : 's'}{c.place ? ` in ${c.place}` : ''}{c.start ? `, from ${short(c.start)}` : ''}.</Lead>
    <Card cls="mt16">{gs.map(g => { const it = c.items.filter(i => group(i) === g), on = open === g; return <section><button type="button" class="tap line" aria-expanded={on} onClick={() => setOpen(on ? '' : g)}><span class="pic"><Art n={groupArt(g, it.map(i => i.kind))[0]} c={groupArt(g, it.map(i => i.kind))[1]} size={36} /></span><span class="text"><b>{groupLabel(g, it.map(i => i.kind))}</b></span><span class="num">{it.length}</span><Icon n={on ? 'up' : 'down'} size={20} /></button>{on && <ul class="plainlist">{it.map(i => <li>{itemName(i.kind in KINDS ? i.kind : 'tee', i.qty, i.name)}</li>)}</ul>}</section>; })}</Card></Screen>;
}
export function GetFit({ data }: { data: string }) {
  const c = decode(data), s = get(), ps = s.people.filter(p => !p.gone);
  const [who, setWho] = useState(ps[0]?.id || 'new'), [name, setName] = useState(''), [age, setAge] = useState(c?.person ? String(c.person.age) : ''), [cut, setCut] = useState<Cut | undefined>(c?.person?.cut), [days, setDays] = useState(c?.days || 5), [start, setStart] = useState(c?.start && c.start >= now() ? c.start : addDays(now(), 7)), [bag, setBag] = useState<BagType>(ps[0]?.bag.type || 'carryon');
  if (!c) return <NotFound />;
  const isNew = who === 'new', okAge = /^\d{1,3}$/.test(age) && +age <= 110, used = ps.map(p => p.color), color = PERSON_COLORS.find(x => !used.includes(x)) || 'purple';
  const fresh = (id: string): Person => ({ id, name: name.trim() || 'New', age: okAge ? +age : 30, ageOn: now(), cut: cut || 'w', color, ...(c.person && c.person.top && +age === c.person.age ? { top: c.person.top, bottom: c.person.bottom, shoe: c.person.shoe } : guessSizes(okAge ? +age : 30, cut || 'w')), guessed: true, style: 'normal', bag: { type: bag, liters: BAGS[bag].liters } });
  const p = isNew ? fresh('preview') : ps.find(x => x.id === who)!, items = toItems(c, p.id, days), b = { id: 'b', type: bag, liters: BAGS[bag].liters, people: [p.id] }, f = bagFit({ bags: [b], items }, b, [p], learnedFor(s, [p.id])), ok = !isNew || (name.trim() && okAge && cut);
  const save = () => {
    const pid = isNew ? newId() : who, me = isNew ? fresh(pid) : p, id = newId(), bid = newId();
    const t: Trip = { id, status: 'active', copied: true, people: [pid], bags: [{ ...b, id: bid, people: [pid] }], start, end: addDays(start, days - 1), leaveTime: '09:00', backTime: '17:00', mode: 'plane', overnight: false, stops: [], styles: {}, laundry: false, shopping: 0, reminder: 'none', items: toItems(c, pid, days), fixes: [], reviewed: [], made: Date.now() };
    t.stops = toStops(c, t);
    set(x => { const y = { ...x, people: isNew ? [...x.people, me] : x.people }; return { ...y, trips: [...y.trips, { ...t, listed: fingerprint(y, t) }] }; });
    go(`/trip/${id}/lists`, true);
  };
  const Step = ({ v, put, min, max, l }: { v: number; put: (n: number) => void; min: number; max: number; l: string }) => <span class="mini2"><button type="button" class="tap round light" aria-label={`Fewer ${l}`} disabled={v <= min} onClick={() => put(v - 1)}><Icon n="minus" size={20} w={2.8} /></button><b>{v}</b><button type="button" class="tap round light" aria-label={`More ${l}`} disabled={v >= max} onClick={() => put(v + 1)}><Icon n="plus" size={20} w={2.8} /></button></span>;
  return <Screen foot={<Main disabled={!ok} onClick={save}>Save my list</Main>}><BackTo to={`/copy/${data}`} label={own(c.from) + ' list'} /><H1>Fit it to your trip</H1>
    <H2>Who’s it for?</H2><div class="btns">{ps.map(x => <Tap cls={`pill ${who === x.id ? 'on' : ''}`} pressed={who === x.id} onClick={() => { setWho(x.id); setBag(x.bag.type); }}><span>{x.name}</span></Tap>)}{ps.length > 0 && <Tap cls={`pill ${isNew ? 'on' : ''}`} pressed={isNew} onClick={() => setWho('new')}><span>Someone new</span></Tap>}</div>
    {isNew && <Card cls="mt12 form"><Field label="Name" value={name} max={20} onInput={setName} /><div class="two"><Field label="Age" value={age} max={3} mode="numeric" onInput={setAge} /><div class="field"><span>Clothes</span><Seg label="Clothes come from" opts={okAge && isKid(+age) ? [['w', 'Girls’'], ['m', 'Boys’']] : [['w', 'Women’s'], ['m', 'Men’s']]} value={cut} onPick={v => setCut(v as Cut)} /></div></div></Card>}
    <H2>Your trip</H2><Card><Line title="Leaving" end={<input class="time" type="date" aria-label="Day you leave" value={start} min={now()} onChange={e => { const v = (e.target as HTMLInputElement).value; if (/^\d{4}-\d\d-\d\d$/.test(v)) setStart(v); }} />} /><Line title="Days" end={<Step v={days} put={setDays} min={1} max={60} l="days" />} />
      <div class="line col"><span class="text"><b>Bag</b></span><Seg label="Bag" opts={(['backpack', 'carryon', 'medium', 'large'] as BagType[]).map(k => [k, BAGS[k].name])} value={bag} onPick={v => setBag(v as BagType)} /></div></Card>
    <div class="banner mt16"><span class="pic"><Case look={{ type: bag, colors: [p.color], fill: Math.min(1, f.share), over: f.state === 'over' }} h={Math.round(84 * TALL[bag])} dark /></span><div class="text"><h2>{items.length} things</h2><span class={f.state === 'over' || f.state === 'risky' ? 'warn' : ''}>{f.state === 'over' ? 'They won’t fit this bag' : f.state === 'risky' ? 'They may not fit this bag' : f.state === 'snug' ? 'Snug, but it should close' : `They fit, with ${down(f.room)} L to spare`}</span></div></div></Screen>;
}

