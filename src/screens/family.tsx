import { useState } from 'preact/hooks';
import { get, now, set, setPerson, setTrip, replaceAll, parse, wipe, isFull } from '../store';
import { back, closeSheet, go, type Route } from '../router';
import { BackTo, Card, Case, Check, Field, Go, H1, H2, Icon, Lead, Line, Main, NotFound, Plain, Screen, Seg, Sheet, Tabs, Tap, WHITE, DIM } from '../ui/kit';
import { COLORS, PERSON_COLORS } from '../art';
import { BAGS, guessSizes, isKid, sizeLine, sizeLists } from '../model/catalog';
import { ageNow, newId, own } from '../model/trip';
import { syncPeople } from '../model/list';
import type { Cut, Person, Style } from '../model/types';
import { cc, defaultBags } from './helpers';

export function Family() {
  const s = get(), all = s.people.filter(p => !p.gone);
  return <Screen tabs={<Tabs on="Family" />}><H1 cls="first">Family</H1><Lead>{all.length ? 'One color each, on every screen.' : 'Add the people you pack for.'}</Lead>
    <div class="people">{all.map(p => <Tap to={`/family/${p.id}`} cls="person link" label={`${p.name}, ${ageNow(p)}`} ><i class="bg" style={{ background: `var(--${p.color})` }} /><span class="face"><Case look={{ type: p.bag.type, colors: ['white'] }} h={ageNow(p) < 13 ? 52 : 66} /></span><span class="text"><b class="pn">{p.name} <span>{ageNow(p)}</span></b><span class="sz">{sizeLine(p)}</span></span><Icon n="next" size={22} w={2.8} /></Tap>)}</div>
    <Main cls="mt16" to="/family/add">{all.length ? 'Add someone' : 'Add yourself'}</Main>
    <Tap to="/settings" cls="strip mt16"><Icon n="gear" size={22} c={WHITE} /><span>Settings and backup</span><Go c={DIM} /></Tap></Screen>;
}
const CutPick = ({ age, cut, onPick }: { age: number; cut?: Cut; onPick: (c: Cut) => void }) => <Seg label="Clothes come from" opts={isKid(age) ? [['w', 'Girls’'], ['m', 'Boys’']] : [['w', 'Women’s'], ['m', 'Men’s']]} value={cut} onPick={v => onPick(v as Cut)} />;
const okAge = (a: string) => /^\d{1,3}$/.test(a.trim()) && +a <= 110;
export function AddPerson({ r }: { r: Route }) {
  const s = get(), used = s.people.filter(p => !p.gone).map(p => p.color), free = PERSON_COLORS.filter(c => !used.includes(c)), cols = free.length ? free : PERSON_COLORS, first = !s.people.some(p => !p.gone);
  const [name, setName] = useState(''), [age, setAge] = useState(''), [cut, setCut] = useState<Cut>(), [color, setColor] = useState(cols[0]), tid = r.q.trip, up = tid ? `/trip/${tid}/who` : '/family';
  const n = name.trim(), ok = n && okAge(age) && cut, a = okAge(age) ? +age : 30;
  const save = () => {
    if (!ok || !cut) return;
    const id = newId(), kids = s.people.filter(p => !p.gone && ageNow(p) < 13 && !p.shareWith), p: Person = { id, name: n, age: a, ageOn: now(), cut, color, ...guessSizes(a, cut), guessed: true, style: 'normal', bag: { type: 'carryon', liters: BAGS.carryon.liters } };
    if (a < 13 && kids.length) { p.shareWith = kids[0].id; if (kids[0].bag.type === 'carryon') setPerson(kids[0].id, { bag: { type: 'medium', liters: 65 } }); }
    set(x => ({ ...x, people: [...x.people, p] }));
    if (tid) setTrip(tid, (t, st) => {
      const mate = p.shareWith && t.bags.find(b => b.people.includes(p.shareWith!)), bags = mate ? t.bags.map(b => b === mate ? { ...b, ...(b.type === 'carryon' ? { type: 'medium' as const, liters: 65 } : {}), people: [...b.people, id] } : b) : defaultBags(st.people, [...t.people, id], t.bags);
      return syncPeople(st, { ...t, people: [...t.people, id], bags }, cc());
    });
    back(up);
  };
  return <Screen foot={<Main disabled={!ok} onClick={save}>{n && n.length < 16 ? `Add ${n}` : 'Add them'}</Main>}><BackTo to={up} label={tid ? 'Who’s packing' : 'Family'} /><H1>{first ? 'Let’s start with you' : 'Who are you adding?'}</H1><Lead>We guess sizes from the age. You can fix them any time.</Lead>
    <Card cls="mt16 form"><Field label="Name" value={name} max={20} onInput={setName} auto="off" /><div class="two"><Field label="Age" value={age} max={3} onInput={setAge} mode="numeric" /><div class="field"><span>Clothes</span><CutPick age={a} cut={cut} onPick={setCut} /></div></div>{age && !okAge(age) && <p class="err">Use a whole number, like 38. Babies are 0.</p>}</Card>
    <H2>Suitcase color</H2><Colors list={cols} value={color} onPick={setColor} /></Screen>;
}
const Colors = ({ list, value, onPick }: { list: string[]; value: string; onPick: (c: string) => void }) => <div class="grid3" role="radiogroup" aria-label="Suitcase color">{list.map(c => <button type="button" class="tap color" role="radio" aria-checked={c === value} style={{ background: COLORS[c].c }} onClick={() => onPick(c)}><Case look={{ type: 'carryon', colors: ['white'] }} h={62} /><b>{COLORS[c].name}</b>{c === value && <Check on size={24} />}</button>)}</div>;

export function Profile({ pid, r }: { pid: string; r: Route }) {
  const s = get(), p = s.people.find(x => x.id === pid && !x.gone), b = `/family/${pid}`, sh = r.q.s;
  if (!p) return <NotFound />;
  const age = ageNow(p), L = sizeLists(age, p.cut), size = (k: 'top' | 'bottom' | 'shoe', v: string) => { setPerson(pid, { [k]: v, guessed: false }); closeSheet(); };
  const Row = ({ l, v, k }: { l: string; v: string; k: string }) => <Tap to={`${b}?s=${k}`} cls="line prof" label={`${l}: ${v}. Change`}><span class="text"><b class="reg">{l}</b></span><b>{v}</b><Go size={18} /></Tap>;
  const Pick = ({ t, k, list }: { t: string; k: 'top' | 'bottom' | 'shoe'; list: string[] }) => <Sheet title={t}><div class="sizegrid" role="radiogroup" aria-label={t}>{list.map(x => <button type="button" class={`tap ${p[k] === x ? 'on' : ''}`} role="radio" aria-checked={p[k] === x} onClick={() => size(k, x)}><span>{x}</span></button>)}</div></Sheet>;
  const drop = () => { set(x => ({ ...x, people: x.people.map(q => q.id === pid ? { ...q, gone: true } : q.shareWith === pid ? { ...q, shareWith: undefined } : q), trips: x.trips.map(t => t.status !== 'done' && t.people.includes(pid) && t.people.length > 1 ? syncPeople(x, { ...t, people: t.people.filter(q => q !== pid), bags: t.bags.map(z => ({ ...z, people: z.people.filter(q => q !== pid) })).filter(z => z.people.length) }, cc()) : t) })); go('/family', true); };
  const only = s.trips.some(t => t.status !== 'done' && t.people.length === 1 && t.people[0] === pid);
  return <><Screen><BackTo to="/family" label="Family" /><div class="prohead"><Case look={{ type: p.bag.type, colors: [p.color] }} h={84} dark /><div><H1>{p.name}</H1><p class="lead">Usually packs {p.style === 'normal' ? 'a normal amount' : p.style}</p></div></div>
    <H2>Sizes</H2><Lead cls="sm mb8">{p.guessed ? 'Guessed from the age. Fix any that are off.' : 'They tell us how much room your clothes take.'}</Lead><Card><Row l="Tops" v={p.top} k="top" /><Row l="Bottoms" v={p.bottom} k="bottom" /><Row l="Shoes" v={p.shoe} k="shoe" /></Card>
    <H2>About {p.name}</H2><Card><Row l="Name" v={p.name} k="about" /><Row l="Age" v={String(age)} k="about" /><Row l="Clothes" v={isKid(age) ? (p.cut === 'w' ? 'Girls’' : 'Boys’') : p.cut === 'w' ? 'Women’s' : 'Men’s'} k="about" /><Row l="Suitcase color" v={COLORS[p.color].name} k="color" /></Card>
    <H2>Packing</H2><Card><div class="line prof"><span class="text"><b class="reg">Usual bag</b></span><b>{p.shareWith ? `Shares with ${s.people.find(x => x.id === p.shareWith)?.name || 'someone'}` : `${BAGS[p.bag.type].name}, ${p.bag.liters} L`}</b></div><div class="line col"><span class="text"><b class="reg">Style</b></span><Seg label="Packing style" opts={[['light', 'Light'], ['normal', 'Normal'], ['heavy', 'Heavy']]} value={p.style} onPick={v => setPerson(pid, { style: v as Style })} /></div></Card>
    <Plain onClick={() => go(`${b}?s=remove`)}>Remove {p.name}</Plain></Screen>
    {sh === 'top' && <Pick t="Size in tops" k="top" list={L.top} />}{sh === 'bottom' && <Pick t={isKid(age) || p.cut === 'w' ? 'Size in bottoms' : 'Waist in inches'} k="bottom" list={L.bottom} />}{sh === 'shoe' && <Pick t="U.S. shoe size" k="shoe" list={L.shoe} />}
    {sh === 'color' && <Sheet title="Suitcase color"><Colors list={PERSON_COLORS} value={p.color} onPick={c => { setPerson(pid, { color: c }); closeSheet(); }} /></Sheet>}{sh === 'about' && <About p={p} />}
    {sh === 'remove' && <Sheet title={`Remove ${p.name}?`}>{only ? <><p class="sheetp">{p.name} is the only one on a trip you’re planning. Delete that trip or add someone to it first.</p><Main onClick={closeSheet}>OK</Main></> : <><p class="sheetp">They leave the trips you’re planning, and their lists go too. Past trips stay.</p><Main cls="danger" onClick={drop}>Remove {p.name}</Main><Plain cls="ink" onClick={closeSheet}>Keep {p.name}</Plain></>}</Sheet>}</>;
}
function About({ p }: { p: Person }) {
  const [name, setName] = useState(p.name), [age, setAge] = useState(String(ageNow(p))), [cut, setCut] = useState<Cut>(p.cut), ok = name.trim() && okAge(age);
  const save = () => { const a = +age, L = sizeLists(a, cut), g = guessSizes(a, cut), keep = L.top.includes(p.top) && L.bottom.includes(p.bottom) && L.shoe.includes(p.shoe) && !(p.guessed && a !== p.age); setPerson(p.id, { name: name.trim(), age: a, ageOn: a === ageNow(p) ? p.ageOn : now(), ...(a === ageNow(p) ? { age: p.age } : {}), cut, ...(keep ? {} : { ...g, guessed: true }) }); closeSheet(); };
  return <Sheet title={`About ${p.name}`}><Field label="Name" value={name} max={20} onInput={setName} /><div class="two mt12"><Field label="Age" value={age} max={3} mode="numeric" onInput={setAge} /><div class="field"><span>Clothes</span><CutPick age={okAge(age) ? +age : 30} cut={cut} onPick={setCut} /></div></div><Main cls="mt16" disabled={!ok} onClick={save}>Save</Main></Sheet>;
}

// ---------- settings and backup ----------
export async function saveCopy(): Promise<'saved' | 'no'> {
  const text = JSON.stringify(get()), name = `help-me-pack-${now()}.json`, file = new File([text], name, { type: 'application/json' });
  try { if (/iPhone|iPad|Android/.test(navigator.userAgent) && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: 'Help Me Pack backup' }); set(s => ({ ...s, savedCopyAt: Date.now() })); return 'saved'; } } catch (e) { if ((e as Error).name === 'AbortError') return 'no'; }
  const url = URL.createObjectURL(file), a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
  set(s => ({ ...s, savedCopyAt: Date.now() })); return 'saved';
}
export const Restore = ({ cls, onDone, children }: { cls: string; onDone: (ok: boolean) => void; children: string }) => <label class={`tap ${cls}`}><input class="hidden" type="file" accept="application/json,.json" onChange={async e => { const el = e.target as HTMLInputElement, f = el.files?.[0]; el.value = ''; if (!f || f.size > 5e6) return onDone(false); const s = parse(await f.text()); if (s) replaceAll(s); onDone(!!s); }} />{cls.includes('filerow') && <span class="pic"><Icon n="open" size={26} /></span>}{cls.includes('filerow') ? <span class="text"><b>{children}</b></span> : <span>{children}</span>}</label>;
export function Settings({ r }: { r: Route }) {
  const s = get(), [msg, setMsg] = useState('');
  return <><Screen><BackTo to="/family" label="Family" /><H1>Settings</H1>
    <Card cls="mt16"><div class="line col"><span class="text"><b>Temperatures</b></span><Seg label="Temperatures" opts={[['F', 'Fahrenheit'], ['C', 'Celsius']]} value={s.units} onPick={v => set(x => ({ ...x, units: v as 'F' | 'C' }))} /></div></Card>
    <H2>Your data</H2><Lead cls="sm mb8">Everything stays on this device. Nobody else can see it, and nothing brings it back if the phone is lost. A backup file does.</Lead>
    <Card><Line pic={<Icon n="save" size={26} />} title="Save a backup" sub={s.savedCopyAt ? `Last saved ${new Date(s.savedCopyAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}` : 'Never saved yet'} onClick={async () => { if (await saveCopy() === 'saved') setMsg('Backup saved.'); }} end={<Go />} /><Restore cls="line filerow" onDone={ok => setMsg(ok ? 'Your backup is back.' : 'That file isn’t a Help Me Pack backup.')}>Open a backup</Restore><Line pic={<Icon n="trash" size={26} />} title="Delete everything" sub="People, trips and lists" to="/settings?s=wipe" end={<Go />} /></Card>
    {msg && <p class="good" aria-live="polite">{msg}</p>}{isFull() && <div class="note warn mt12"><p>This browser won’t let us save. Your changes go away when you close it. Try leaving private browsing.</p></div>}
    <H2>Put it on your home screen</H2><Install />
    <H2>Where things come from</H2><div class="panel"><p class="tip">Weather by <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo.com</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. We average it by date. Places by <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a>.</p><p class="tip mt12">The places you search for, and your dates there, go to Open-Meteo to get the weather. Names, ages and lists never leave your phone unless you share them.</p></div></Screen>
    {r.q.s === 'wipe' && <Sheet title="Delete everything?"><p class="sheetp">All people, trips and lists on this device go. You can’t undo this.</p><Main cls="danger" onClick={() => { wipe(); go('/', true); }}>Delete everything</Main><Plain cls="ink" onClick={closeSheet}>Keep it</Plain></Sheet>}</>;
}
export const standalone = () => matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone === true;
export function Install() {
  const ua = navigator.userAgent, ios = /iPhone|iPad/.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1, prompt = (window as any).__install;
  if (standalone()) return <Lead cls="sm">It’s already there.</Lead>;
  return <div class="panel"><p class="tip">{ios ? 'Do this before you plan a trip. In Safari, tap Share, then Add to Home Screen. Safari can clear a website’s data after a week without a visit, and the home screen app keeps its own.' : 'It opens like any other app and works without internet.'}</p>{!ios && (prompt ? <button type="button" class="tap act2 wide mt12" onClick={() => prompt.prompt()}><span>Add it now</span></button> : <p class="tip mt12">In your browser’s menu, choose Install or Add to Home screen.</p>)}{ios && get().people.length > 0 && <p class="tip mt12">Already planned something here? Save a backup first, then open it in the home screen app.</p>}</div>;
}

