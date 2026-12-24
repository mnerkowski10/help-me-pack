import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { bagArt, bell as bellArt, icon, item as itemArt, type BagLook, type Drawing } from '../art';
import { back, closeSheet, go } from '../router';
import type { Bag, Item, Person, Trip } from '../model/types';
import { KINDS } from '../model/catalog';
import type { Fit } from '../model/fit';

type Kids = { children?: ComponentChildren };
export const INK = '#0A2E2A', WHITE = '#FFFFFF', DIM = '#BFD8D1', MUTE = '#4B625D', MINT = '#8FE8BD';

export const Svg = ({ d, label, cls }: { d: Drawing; label?: string; cls?: string }) =>
  <svg class={cls} viewBox={d.vb} width={d.w} height={d.h} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'} dangerouslySetInnerHTML={{ __html: d.inner }} />;
export const Icon = ({ n, size = 24, c = INK, w = 2.2, cls }: { n: string; size?: number; c?: string; w?: number; cls?: string }) => <Svg d={icon(n, size, c, w)} cls={cls} />;
export const Art = ({ n, c, size = 40, label }: { n: string; c?: string; size?: number; label?: string }) =>
  n.startsWith('@bag:') ? <Svg d={bagArt({ type: n.slice(5), colors: ['gray'] }, size + 6)} label={label} /> : <Svg d={itemArt(n, c, size)} label={label} />;
export const Bell = ({ on, size = 24, c = INK }: { on: boolean; size?: number; c?: string }) => <Svg d={bellArt(on, size, c)} />;
export const Case = ({ look, h, dark, label }: { look: BagLook; h: number; dark?: boolean; label?: string }) => <Svg d={bagArt(look, h, { dark })} label={label} />;
export const itemPic = (i: Pick<Item, 'kind' | 'custom'>): [string, string | undefined] => i.custom ? ['other', undefined] : [KINDS[i.kind].art, KINDS[i.kind].color];

/** How tall each bag is drawn, so a large suitcase really looks larger than a backpack. */
export const TALL = { backpack: 0.8, carryon: 0.86, medium: 1, large: 1.12 } as const;
export const lookOf = (b: Bag, ps: Person[], f?: Fit): BagLook => ({ type: b.type, colors: b.people.map(id => ps.find(p => p.id === id)?.color || 'gray'), fill: f ? Math.min(1, f.share) : 1, over: f?.state === 'over' });
export const bagName = (b: Bag, ps: Person[]) => { const n = b.people.map(id => ps.find(p => p.id === id)?.name).filter(Boolean) as string[]; return n.length > 2 ? `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}` : n.join(' and '); };

export const Screen = ({ children, foot, tabs, cls = '' }: Kids & { foot?: ComponentChildren; tabs?: ComponentChildren; cls?: string }) =>
  <div class={`screen ${cls}`}><main class="body">{children}</main>{foot && <div class="foot">{foot}</div>}{tabs}</div>;
export const H1 = ({ children, cls = '' }: Kids & { cls?: string }) => <h1 tabIndex={-1} class={cls}>{children}</h1>;
export const H2 = ({ children, cls = '' }: Kids & { cls?: string }) => <h2 class={cls}>{children}</h2>;
export const Lead = ({ children, cls = '' }: Kids & { cls?: string }) => <p class={`lead ${cls}`}>{children}</p>;
export const Card = ({ children, cls = '' }: Kids & { cls?: string }) => <div class={`card ${cls}`}>{children}</div>;

type B = Kids & { onClick?: () => void; to?: string; replace?: boolean; cls?: string; label?: string; disabled?: boolean; pressed?: boolean; current?: boolean; id?: string };
/** Every tappable thing. With `to` it is a real link, so long-press and open in a new tab work. */
export function Tap({ children, onClick, to, replace, cls = '', label, disabled, pressed, current, id }: B) {
  if (to) return <a id={id} class={`tap ${cls}`} href={'#' + to} aria-label={label} aria-current={current ? 'page' : undefined} onClick={e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); onClick?.(); go(to, replace); }}>{children}</a>;
  return <button id={id} type="button" class={`tap ${cls}`} aria-label={label} disabled={disabled} aria-pressed={pressed} onClick={onClick}>{children}</button>;
}
export const Main = (p: B) => <Tap {...p} cls={`main ${p.cls || ''}`}><span>{p.children}</span></Tap>;
export const Plain = (p: B) => <Tap {...p} cls={`plain ${p.cls || ''}`}><span>{p.children}</span></Tap>;
export const BackTo = ({ to, label, right, onLeave }: { to: string; label?: string; right?: ComponentChildren; onLeave?: () => void }) =>
  <div class="top"><button type="button" class="tap back" aria-label={label ? `Back to ${label}` : 'Back'} onClick={() => { onLeave?.(); back(to); }}><Icon n="back" c={WHITE} /></button><span class="crumb">{label}</span>{right}</div>;
export const Steps = ({ to, n }: { to: string; n: number }) =>
  <div class="top"><button type="button" class="tap back" aria-label="Back" onClick={() => back(to)}><Icon n="back" c={WHITE} /></button>
    <div class="steps" role="img" aria-label={`Step ${n} of 4`}>{[1, 2, 3, 4].map(i => <i class={i <= n ? 'on' : ''} />)}</div><span class="gap34" /></div>;

export const Check = ({ on, size = 28 }: { on: boolean; size?: number }) => <span class={`dot ${on ? 'on' : ''}`} style={{ width: size + 'px', height: size + 'px' }}>{on && <Icon n="check" size={size - 10} c={WHITE} w={3} />}</span>;
export const CheckBtn = ({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) =>
  <button type="button" class="tap checkbtn" role="checkbox" aria-checked={on} aria-label={label} onClick={onClick}><Check on={on} /></button>;
export const Toggle = ({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) =>
  <button type="button" class="tap toggle" role="switch" aria-checked={on} aria-label={label} onClick={onClick}><span class={on ? 'on' : ''}><i /></span></button>;
export const Round = ({ n, label, onClick, disabled, big, light }: { n: string; label: string; onClick: () => void; disabled?: boolean; big?: boolean; light?: boolean }) =>
  <button type="button" class={`tap round ${big ? 'big' : ''} ${light ? 'light' : ''}`} aria-label={label} disabled={disabled} onClick={onClick}><Icon n={n} size={big ? 24 : 20} c={light ? INK : WHITE} w={2.8} /></button>;
export const Go = ({ c = MUTE, size = 20 }: { c?: string; size?: number }) => <Icon n="next" size={size} c={c} />;
export function Bar({ f, value }: { f?: Fit; value?: number }) {
  if (f && f.state === 'over' && f.share > 1) { const a = Math.round(100 / f.share); return <div class="bar over"><i style={{ width: a + '%' }} /><b /></div>; }
  const v = value ?? (f ? f.share : 0);
  return <div class={`bar ${f ? f.state === 'over' ? 'risky' : f.state : ''}`}><i style={{ width: Math.max(v > 0 ? 4 : 0, Math.min(100, Math.round(v * 100))) + '%' }} /></div>;
}
/** One line in a white card: picture, two lines of text, something at the end. */
export const Line = ({ pic, title, sub, end, to, onClick, label }: { pic?: ComponentChildren; title: ComponentChildren; sub?: ComponentChildren; end?: ComponentChildren; to?: string; onClick?: () => void; label?: string }) => {
  const inner = <>{pic && <span class="pic">{pic}</span>}<span class="text"><b>{title}</b>{sub && <small>{sub}</small>}</span>{end}</>;
  return to || onClick ? <Tap to={to} onClick={onClick} cls="line" label={label}>{inner}</Tap> : <div class="line">{inner}</div>;
};
const TABS: [string, string, string][] = [['trips', 'Trips', '/trips'], ['usual', 'Usuals', '/usuals'], ['guides', 'Folding', '/folding'], ['family', 'Family', '/family']];
export const Tabs = ({ on }: { on: string }) => <nav class="tabs" aria-label="Main">{TABS.map(([i, l, h]) =>
  <Tap to={h} replace cls={on === l ? 'on' : ''} current={on === l}><Icon n={i} size={25} c={on === l ? MINT : DIM} w={on === l ? 2.6 : 2} /><span>{l}</span></Tap>)}</nav>;

/** A panel that slides up. It has its own address, so the phone's Back button closes it. */
export function Sheet({ title, children }: Kids & { title: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const was = document.activeElement as HTMLElement | null, el = box.current!;
    el.focus(); document.body.classList.add('locked');
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); closeSheet(); }
      if (e.key !== 'Tab') return;
      const f = [...el.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],input')];
      if (!f.length) return;
      if (e.shiftKey && (document.activeElement === f[0] || document.activeElement === el)) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    };
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); document.body.classList.remove('locked'); was?.focus?.(); };
  }, []);
  return <div class="veil" onClick={e => { if (e.target === e.currentTarget) closeSheet(); }}>
    <div class="sheet" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={box}><div class="sheethead"><h2>{title}</h2><button type="button" class="tap x" aria-label="Close" onClick={closeSheet}><Icon n="close" /></button></div>{children}</div></div>;
}
export function Field({ label, value, onInput, max = 40, width, hint, auto, mode }: { label: string; value: string; onInput: (v: string) => void; max?: number; width?: string; hint?: string; auto?: string; mode?: 'decimal' | 'numeric' | 'text' }) {
  return <label class="field" style={width ? { width } : undefined}><span>{label}</span><input type="text" value={value} maxLength={max} inputMode={mode} autoComplete={auto || 'off'} onInput={e => onInput((e.target as HTMLInputElement).value)} />{hint && <small>{hint}</small>}</label>;
}
export const Seg = ({ opts, value, onPick, label }: { opts: [string, string][]; value?: string; onPick: (v: string) => void; label: string }) =>
  <div class="seg" role="radiogroup" aria-label={label}>{opts.map(([v, l]) => <button type="button" class={`tap ${v === value ? 'on' : ''}`} role="radio" aria-checked={v === value} onClick={() => onPick(v)}><span>{l}</span></button>)}</div>;
export const Empty = ({ children, title, page }: Kids & { title: string; page?: boolean }) => <div class="empty"><Case look={{ type: 'carryon', colors: ['yellow'], fill: 0 }} h={120} dark />{page ? <h1 tabIndex={-1} class="s28">{title}</h1> : <h2>{title}</h2>}<p>{children}</p></div>;
export const NotFound = () => <Screen foot={<Main to="/trips" replace>See my trips</Main>}><div class="top" /><Empty page title="This page is gone">The trip or person it belonged to isn’t here any more.</Empty></Screen>;
export type TP = { t: Trip };
