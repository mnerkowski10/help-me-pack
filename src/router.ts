import { useEffect, useState } from 'preact/hooks';

// Addresses live after the #, so the app works from any folder and the phone's own Back button works everywhere.
export type Route = { path: string; parts: string[]; q: Record<string, string> };
export function parseHash(h: string): Route {
  const raw = h.replace(/^#/, '') || '/', i = raw.indexOf('?'), path = i < 0 ? raw : raw.slice(0, i);
  const q = Object.fromEntries(new URLSearchParams(i < 0 ? '' : raw.slice(i + 1)));
  return { path, parts: path.split('/').filter(Boolean).map(p => { try { return decodeURIComponent(p); } catch { return p; } }), q };
}
type Mark = { n: number };
let n = (history.state as Mark | null)?.n ?? 0;
const trail: Record<number, string> = JSON.parse(sessionStorage.getItem('trail') || '{}');
const spots: Record<string, number> = {};
const keep = () => { try { sessionStorage.setItem('trail', JSON.stringify(trail)); } catch { /* private mode */ } };
const here = () => location.hash.replace(/^#/, '') || '/';
history.replaceState({ n }, ''); trail[n] = here(); keep();
const subs = new Set<(back: boolean) => void>();
let restore: number | null = null;

export function go(path: string, replace = false) {
  if (here() === path) return;
  spots[n] = window.scrollY;
  if (!replace) { n++; Object.keys(trail).forEach(k => { if (+k > n) delete trail[+k]; }); }
  trail[n] = path; keep(); restore = null;
  history[replace ? 'replaceState' : 'pushState']({ n }, '', '#' + path);
  subs.forEach(f => f(false));
}
const base = (p: string) => p.split('?')[0];
/** Goes to the parent page. Walks back through history when the parent is right behind us, so Back never loops. */
export function back(parent: string) {
  for (let k = n - 1; k >= 0 && trail[k] !== undefined; k--) if (base(trail[k]) === base(parent)) { history.go(k - n); return; }
  go(parent, true);
}
export const closeSheet = () => { if (trail[n - 1] !== undefined && base(trail[n - 1]) === base(here())) history.back(); else go(base(here()), true); };
window.addEventListener('popstate', e => {
  spots[n] = window.scrollY;
  const m = e.state as Mark | null;
  if (m) n = m.n; else { n++; history.replaceState({ n }, ''); }
  trail[n] = here(); keep(); restore = spots[n] ?? 0;
  subs.forEach(f => f(true));
});
export function useRoute(): Route {
  const [r, setR] = useState(() => parseHash(location.hash));
  useEffect(() => { const f = () => setR(parseHash(location.hash)); subs.add(f); return () => { subs.delete(f); }; }, []);
  useEffect(() => { window.scrollTo(0, restore ?? (r.q.s ? window.scrollY : 0)); restore = null; }, [r.path]);
  return r;
}
