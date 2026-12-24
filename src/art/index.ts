import { D, G } from './items.js';
import { ART } from './extra.js';
import { ICONS } from './icons.js';
import { PLACES } from './places.js';

// Every drawing is a string of SVG shapes. Components wrap it in <Svg>.
export type Drawing = { vb: string; w: number; h: number; inner: string };
type Ink = { c: string; d: string; p: string };

let uid = 0;
const id = (p: string) => p + ++uid;

export const COLORS: Record<string, Ink & { name: string }> = {
  yellow: { name: 'Yellow', c: '#FFC42E', d: '#D99A00', p: '#FFF2CC' },
  blue: { name: 'Blue', c: '#6399F6', d: '#1F56BF', p: '#DFE9FE' },
  coral: { name: 'Coral', c: '#FF7D66', d: '#CC4A33', p: '#FFE4DE' },
  green: { name: 'Green', c: '#35B98A', d: '#1B7356', p: '#D8F1E7' },
  purple: { name: 'Purple', c: '#A98BEB', d: '#6C4CB8', p: '#ECE5FB' },
  aqua: { name: 'Aqua', c: '#4FC6D4', d: '#1D7F8B', p: '#DAF2F5' },
  pink: { name: 'Pink', c: '#F497BD', d: '#BE4F7E', p: '#FCE4EE' },
  white: { name: 'White', c: '#FFFFFF', d: '#0A2E2A', p: '#FFFFFF' },
  gray: { name: 'Gray', c: '#C3D3CE', d: '#7F938D', p: '#E9F1EE' }
};
export const PERSON_COLORS = ['yellow', 'blue', 'coral', 'green', 'purple', 'aqua', 'pink'];

// ---------- extra item drawings the design did not have ----------
const S = '#0A2E2A';
type P2 = [string, string];
const MORE: Record<string, (c: P2) => string> = {
  coat: ([a, b]) => `<path d="M22 12L10 19 5 47l9 3 4-12v20h28V38l4 12 9-3-5-28-12-7z" fill="${a}"/><path d="M20 13c4-6 20-6 24 0l-3 8H23z" fill="${b}"/><path d="M19 27h26M18 36h28M18 46h28" stroke="${b}" stroke-width="2.5"/><path d="M32 20v38" stroke="${b}" stroke-width="3"/>`,
  dressshirt: () => `<path d="M22 9L12 14 5 46l9 3 5-17v26h26V32l5 17 9-3-7-32-10-5-10 7z" fill="#CFE0F4"/><path d="M22 9l10 9 10-9 4 7-8 8-6-6-6 6-8-8z" fill="#8FB1D6"/><path d="M32 22v36" stroke="#8FB1D6" stroke-width="2.5"/><circle cx="35.5" cy="31" r="1.7" fill="#5B86B8"/><circle cx="35.5" cy="40" r="1.7" fill="#5B86B8"/><circle cx="35.5" cy="49" r="1.7" fill="#5B86B8"/>`,
  dressshoe: ([a, b]) => `<path d="M6 25c5 3 11 2 17-2 5 8 13 12 26 14 7 1 10 4 10 10H6z" fill="${a}"/><path d="M5 45h55v3a3 3 0 0 1-3 3H26v2a2 2 0 0 1-2 2H8a3 3 0 0 1-3-3z" fill="${S}"/><path d="M36 34c-1 5 1 9 4 11" stroke="${b}" stroke-width="2.5" fill="none"/>`,
  warmhat: ([a, b]) => `<circle cx="32" cy="10" r="6" fill="${b}"/><path d="M11 42c0-38 42-38 42 0z" fill="${a}"/><rect x="8" y="38" width="48" height="14" rx="6" fill="${b}"/><path d="M18 40v10M27 40v10M37 40v10M46 40v10" stroke="${a}" stroke-width="2.5"/>`,
  gloves: ([a, b]) => `<path d="M16 28V13a5 5 0 0 1 10 0V8a5 5 0 0 1 10 0v5a5 5 0 0 1 9 2v14l5-5c5-4 10 2 6 7L44 45H18z" fill="${a}"/><rect x="16" y="43" width="30" height="13" rx="4" fill="${b}"/><path d="M26 13v13M36 13v13" stroke="${b}" stroke-width="2.5" stroke-linecap="round"/>`,
  baselayer: ([a, b]) => `<path d="M23 9L13 14 6 46l8 3 5-17v26h26V32l5 17 8-3-7-32-10-5c-2 4-5 6-9 6s-7-2-9-6z" fill="${a}"/><path d="M19 24h26M19 32h26M19 40h26M19 48h26M10 28l9 3M54 28l-9 3" stroke="${b}" stroke-width="2.5"/>`,
  snowpants: ([a, b]) => `<path d="M22 5v14M42 5v14" stroke="${b}" stroke-width="4"/><path d="M18 17h28l6 39a2 2 0 0 1-2 2H37l-5-26-5 26H14a2 2 0 0 1-2-2z" fill="${a}"/><path d="M18 17h28l1 7H17z" fill="${b}"/><path d="M13 48h13M38 48h13" stroke="${b}" stroke-width="3"/>`,
  runshoe: () => (G as any).run(),
  runclothes: ([a, b]) => `<path d="M25 6v7c0 6-4 8-7 9v18h28V22c-3-1-7-3-7-9V6c-2 7-12 7-14 0z" fill="${a}"/><path d="M18 34h28v6H18z" fill="${b}"/><path d="M18 44h28l3 13H35l-3-7-3 7H15z" fill="${S}"/>`,
  diapers: () => `<rect x="9" y="16" width="46" height="40" rx="8" fill="#CFE6F5"/><path d="M9 28h46" stroke="#8FB1D6" stroke-width="2.5"/><path d="M19 35h26c0 6-3 8-7 9-1 4-3 5-6 5s-5-1-6-5c-4-1-7-3-7-9z" fill="#fff" stroke="#8FB1D6" stroke-width="2.5" stroke-linejoin="round"/><path d="M23 16c0-9 18-9 18 0" fill="none" stroke="#8FB1D6" stroke-width="3.5"/>`,
  wipes: () => `<rect x="7" y="24" width="50" height="28" rx="7" fill="#8FE8BD"/><rect x="20" y="19" width="24" height="12" rx="5" fill="#1B7356"/><path d="M26 19c2-10 10-10 12-3-3 1-3 3-3 6z" fill="#fff" stroke="#A9B4C0" stroke-width="2"/>`,
  blanket: ([a, b]) => `<path d="M8 20a7 7 0 0 1 7-7h34a7 7 0 0 1 7 7v24a7 7 0 0 1-7 7H15a7 7 0 0 1-7-7z" fill="${a}"/><path d="M8 24h48M8 34h48" stroke="${b}" stroke-width="3"/><path d="M22 14v36M42 14v36" stroke="${b}" stroke-width="2" stroke-opacity=".6"/>`,
  hairbrush: ([a, b]) => `<g transform="rotate(40 32 32)"><rect x="28" y="30" width="8" height="33" rx="4" fill="${b}"/><rect x="20" y="1" width="24" height="33" rx="11" fill="${a}"/><path d="M27 9v2M32 7v2M37 9v2M27 16v2M32 15v2M37 16v2M27 23v2M32 23v2M37 23v2" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>`,
  book: ([a, b]) => `<path d="M12 10a5 5 0 0 1 5-5h35v44H17a5 5 0 0 0-5 5z" fill="${a}"/><path d="M12 54a5 5 0 0 1 5-5h35v10H17a5 5 0 0 1-5-5z" fill="#fff" stroke="${b}" stroke-width="2.5"/><path d="M22 17h20M22 25h13" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
  headphones: ([a, b]) => `<path d="M11 40V32a21 21 0 0 1 42 0v8" fill="none" stroke="${b}" stroke-width="5"/><rect x="6" y="35" width="14" height="21" rx="6" fill="${a}"/><rect x="44" y="35" width="14" height="21" rx="6" fill="${a}"/>`,
  bottle: ([a, b]) => `<rect x="24" y="4" width="16" height="9" rx="3" fill="${b}"/><path d="M21 21c0-5 4-7 6-8h10c2 1 6 3 6 8v33a6 6 0 0 1-6 6H27a6 6 0 0 1-6-6z" fill="${a}"/><path d="M21 27h22M21 44h22" stroke="${b}" stroke-width="2.5"/>`,
  snacks: () => `<path d="M14 10h36l-3 8 3 38H14l3-38z" fill="#FF9F43"/><path d="M14 10h36l-2 6H16z" fill="#D97A1C"/><circle cx="32" cy="36" r="10" fill="#fff"/><path d="M27 36c2-5 8-5 10 0-2 5-8 5-10 0z" fill="#E8604C"/>`,
  bugspray: () => `<path d="M24 14h12l6-4v7l-6 2v4H24z" fill="${S}"/><rect x="18" y="23" width="24" height="36" rx="7" fill="#5E8C61"/><ellipse cx="30" cy="42" rx="5" ry="7" fill="#fff"/><path d="M22 36l5 4M38 36l-5 4M22 49l5-3M38 49l-5-3M30 35v-3" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M48 8l4-3M49 13h5M48 18l4 3" stroke="#8FA3B8" stroke-width="2.5" stroke-linecap="round"/>`,
  umbrella: ([a, b]) => `<path d="M32 8v44a6 6 0 0 0 11 2" fill="none" stroke="${S}" stroke-width="3.5" stroke-linecap="round"/><path d="M5 34C6 0 58 0 59 34c-5-5-10-5-14 0-4-5-9-5-13 0-4-5-9-5-13 0-4-5-9-5-14 0z" fill="${a}"/><path d="M19 34c1-12 6-20 13-25 7 5 12 13 13 25" fill="none" stroke="${b}" stroke-width="2.5"/>`,
  laptop: () => (G as any).work(),
  other: () => `<path d="M8 22L32 11l24 11v23L32 57 8 45z" fill="#E3C99B"/><path d="M8 22l24 11 24-11M32 33v24" fill="none" stroke="#BD9C62" stroke-width="2.5" stroke-linejoin="round"/><path d="M20 16.500l24 11v8" fill="none" stroke="#A8714A" stroke-width="4"/>`,


  // activities
  snow: () => `<path d="M2 57L24 15l13 23 6-8 19 27z" fill="#8FA3B8"/><path d="M24 15l10 18-6-2-4 5-5-5-5 3z" fill="#fff"/><path d="M43 30l8 11-5-1-3 3-4-4z" fill="#fff"/><path d="M50 6v14M43.900 9.500l12.200 7M56.100 9.500l-12.200 7" stroke="#6399F6" stroke-width="3" stroke-linecap="round"/>`,
  camp: () => `<path d="M32 13L5 55h54z" fill="#E8604C"/><path d="M32 13L21 55h22z" fill="#B53F2E"/><path d="M32 28l-7 27h14z" fill="${S}"/><path d="M29 8l6 9M35 8l-6 9" stroke="#A8714A" stroke-width="3" stroke-linecap="round"/><circle cx="53" cy="13" r="6" fill="#FFC42E"/><path d="M2 56h60" stroke="#5E8C61" stroke-width="4" stroke-linecap="round"/>`,
  event: () => `<path d="M13 8h17l-2 18a6.500 6.500 0 0 1-13 0z" fill="#FFF2CC" stroke="#D99A00" stroke-width="2.5" stroke-linejoin="round"/><path d="M14.500 18h14l-1 8a6 6 0 0 1-12 0z" fill="#FFC42E"/><path d="M21.500 33v18M14 53h15" stroke="#D99A00" stroke-width="3" stroke-linecap="round"/><path d="M36 11l17 3-5 17a6.500 6.500 0 0 1-12.700-2.200z" fill="#FFF2CC" stroke="#D99A00" stroke-width="2.5" stroke-linejoin="round"/><path d="M36 20l14 2.500-2.300 8a6 6 0 0 1-11.500-2z" fill="#FFC42E"/><path d="M40.500 35l-3 18M30.500 54l14 2.500" stroke="#D99A00" stroke-width="3" stroke-linecap="round"/><path d="M33 3v5M27 4l2 4M40 4l-2 4" stroke="#E8604C" stroke-width="2.5" stroke-linecap="round"/>`,
  // weather
  snowing: () => `<path d="M18 40a10.500 10.500 0 0 1 0-21 15 15 0 0 1 29 1 10 10 0 0 1 0 20z" fill="#8FA3B8"/><g stroke="#6399F6" stroke-width="3" stroke-linecap="round"><path d="M18 47v9M14 49.300l8 4.400M22 49.300l-8 4.400"/><path d="M33 47v9M29 49.300l8 4.400M37 49.300l-8 4.400"/><path d="M48 47v9M44 49.300l8 4.400M52 49.300l-8 4.400"/></g>`,
  sleet: () => `<path d="M18 40a10.500 10.500 0 0 1 0-21 15 15 0 0 1 29 1 10 10 0 0 1 0 20z" fill="#8FA3B8"/><path d="M33 46l-3 9" stroke="#3D7BF0" stroke-width="4" stroke-linecap="round"/><g stroke="#6399F6" stroke-width="3" stroke-linecap="round"><path d="M18 47v9M14 49.300l8 4.400M22 49.300l-8 4.400"/><path d="M48 47v9M44 49.300l8 4.400M52 49.300l-8 4.400"/></g>`,
  cloud: () => `<path d="M18 47a12.500 12.500 0 0 1 0-25 17 17 0 0 1 33 2 11.500 11.500 0 0 1-2 23z" fill="#A9B9C8"/>`,
  moon: () => (ART as any).moon, pills: () => (ART as any).pills, teddy: () => (ART as any).teddy
};

const ITEMS: Record<string, (c: P2) => string> = { ...(G as any), ...MORE };
export const hasArt = (name: string) => name in ITEMS;
export function itemInner(name: string, color?: string): string {
  const draw = ITEMS[name] || ITEMS.other;
  return draw(((D as any)[color || 'white'] || (D as any).white) as P2);
}
export const item = (name: string, color: string | undefined, size = 40): Drawing => ({ vb: '0 0 64 64', w: size, h: size, inner: itemInner(name, color) });
export const icon = (name: string, size = 24, color = S, sw = 2.2): Drawing => ({
  vb: '0 0 24 24', w: size, h: size,
  inner: `<g fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${(ICONS as any)[name]}</g>`
});
export const bell = (on: boolean, size = 24, c = S): Drawing => ({
  vb: '0 0 24 24', w: size, h: size,
  inner: `<g fill="${on ? c : 'none'}" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6.500 16.500V11a5.500 5.500 0 0 1 11 0v5.500l1.500 2H5z"/><path d="M12 5.500V3.500M10 21.300h4"/></g>`
});

// ---------- bags ----------
type CaseOpts = { fill?: number; dark?: boolean };
function caseInner(p: Ink, fill: number, metal: string, wheel: string) {
  const k = id('c'), H = 104, y = 38 + H * (1 - fill);
  return `<defs><clipPath id="${k}"><rect x="14" y="38" width="92" height="104" rx="17"/></clipPath></defs>`
    + `<path d="M42 40V12a6 6 0 0 1 6-6h24a6 6 0 0 1 6 6v28" fill="none" stroke="${metal}" stroke-width="6"/>`
    + `<rect x="24" y="138" width="16" height="14" rx="6" fill="${wheel}"/><rect x="80" y="138" width="16" height="14" rx="6" fill="${wheel}"/>`
    + `<g clip-path="url(#${k})"><rect x="14" y="38" width="92" height="104" fill="${p.p}"/><rect x="14" y="${y}" width="92" height="${H * fill + 1}" fill="${p.c}"/>`
    + `<path d="M37 38v104M60 38v104M83 38v104" stroke="${p.d}" stroke-opacity="${fill > 0.02 ? 0.45 : 0.3}" stroke-width="4"/></g>`
    + `<rect x="14" y="38" width="92" height="104" rx="17" fill="none" stroke="${p.d}" stroke-width="4"/><rect x="46" y="33" width="28" height="10" rx="5" fill="${wheel}"/>`;
}
function backpackInner(p: Ink, fill: number, metal: string) {
  const k = id('b'), y = 22 + 128 * (1 - fill);
  const shape = 'M22 58a36 36 0 0 1 76 0v78a14 14 0 0 1-14 14H36a14 14 0 0 1-14-14z';
  return `<defs><clipPath id="${k}"><path d="${shape}"/></clipPath></defs><path d="M44 22a16 16 0 0 1 32 0" fill="none" stroke="${metal}" stroke-width="6"/>`
    + `<g clip-path="url(#${k})"><path d="${shape}" fill="${p.p}"/><rect x="20" y="${y}" width="80" height="${130 * fill + 2}" fill="${p.c}"/></g><path d="${shape}" fill="none" stroke="${p.d}" stroke-width="4"/>`
    + `<rect x="34" y="92" width="52" height="42" rx="10" fill="${p.p}" stroke="${p.d}" stroke-width="4"/><path d="M34 106h52" stroke="${p.d}" stroke-width="4"/><path d="M42 62h36" stroke="${p.d}" stroke-width="4" stroke-linecap="round"/>`;
}
function overInner(p: Ink, metal: string, wheel: string) {
  const g = G as any, d = D as any;
  return `<path d="M42 60V12a6 6 0 0 1 6-6h24a6 6 0 0 1 6 6v48" fill="none" stroke="${metal}" stroke-width="6"/><g transform="translate(66 14) rotate(14) scale(.72)">${g.sweater(d.grey)}</g><g transform="translate(6 24) rotate(-16) scale(.74)">${g.boot(d.brown)}</g>`
    + `<rect x="24" y="138" width="16" height="14" rx="6" fill="${wheel}"/><rect x="80" y="138" width="16" height="14" rx="6" fill="${wheel}"/><path d="M12 62C24 47 96 47 108 62c9 22 9 52 0 74-10 9-86 9-96 0-9-22-9-52 0-74z" fill="${p.c}" stroke="${p.d}" stroke-width="4"/>`
    + `<path d="M10 74c32-9 68-9 100 0" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="6 4"/><path d="M36 82v50M60 80v54M84 82v50" stroke="${p.d}" stroke-opacity=".45" stroke-width="4"/>`;
}
export type BagLook = { type: string; colors: string[]; fill?: number; over?: boolean };
/** A closed bag. Several people in one bag get one vertical stripe each. */
export function bagArt(look: BagLook, h: number, o: CaseOpts = {}): Drawing {
  const metal = o.dark ? '#A9C6BE' : '#8592A1', wheel = o.dark ? '#A9C6BE' : S;
  const fill = Math.max(0, Math.min(1, look.fill ?? 1));
  const one = (color: string) => {
    const p = COLORS[color] || COLORS.gray;
    const m = color === 'white' ? S : metal, w = color === 'white' ? S : wheel;
    if (look.over && look.type !== 'backpack') return overInner(p, m, w);
    return look.type === 'backpack' ? backpackInner(p, fill, m) : caseInner(p, fill, m, w);
  };
  let inner: string;
  if (look.colors.length <= 1) inner = one(look.colors[0] || 'gray');
  else {
    const L = 14, W = 92 / look.colors.length;
    inner = look.colors.map((c, i) => {
      const k = id('m'), x = i === 0 ? 0 : L + W * i, r = i === look.colors.length - 1 ? 120 : L + W * (i + 1);
      return `<defs><clipPath id="${k}"><path d="M${x} 0H${r}V160H${x}z"/></clipPath></defs><g clip-path="url(#${k})">${one(c)}</g>`;
    }).join('');
  }
  return { vb: '0 0 120 160', w: Math.round(h * 0.75), h, inner };
}

// ---------- the open suitcase ----------
export type Piece = { k: 'roll' | 'fold' | 'pouch' | 'sock' | 'shoe'; c: string; ghost?: boolean };
type Placed = Piece & { x: number; y: number; w: number; h: number };
export function pieceArt(p: Placed): string {
  const { k, x, y, w, h, c, ghost } = p, [a, b] = ((D as any)[c] || (D as any).white) as P2, r = Math.min(w, h) / 2;
  if (ghost) return `<g opacity=".36">${pieceArt({ ...p, ghost: false })}</g>`; // still to pack: faint, but in its place
  if (k === 'roll') {
    const rr = Math.min(r, 13);
    if (h > w) return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rr}" fill="${a}"/><path d="M${x + w * 0.7} ${y + rr}V${y + h - rr}" stroke="${b}" stroke-width="2.5" stroke-linecap="round"/><ellipse cx="${x + w / 2}" cy="${y + h - 8}" rx="${Math.max(3, w / 2 - 3)}" ry="5.5" fill="${b}"/>` + (w > 18 ? `<path d="M${x + w / 2 - 5} ${y + h - 8}a5 2.5 0 0 1 10 0a3 1.5 0 0 1-6 0" fill="none" stroke="${a}" stroke-width="1.8"/>` : '');
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rr}" fill="${a}"/><path d="M${x + rr} ${y + h * 0.3}H${x + w - rr}" stroke="${b}" stroke-width="2.5" stroke-linecap="round"/><ellipse cx="${x + w - 8}" cy="${y + h / 2}" rx="5.5" ry="${h / 2 - 3}" fill="${b}"/>`;
  }
  if (k === 'fold') return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${a}"/><path d="M${x + w * 0.3} ${y}c2 ${h * 0.16} ${w * 0.38} ${h * 0.16} ${w * 0.4} 0z" fill="${b}"/><path d="M${x + 6} ${y + h * 0.62}H${x + w - 6}M${x + 6} ${y + h * 0.8}H${x + w - 6}" stroke="${b}" stroke-width="2" stroke-opacity=".7"/>`;
  if (k === 'pouch') return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="${a}"/><path d="M${x + 7} ${y + 11}H${x + w - 7}" stroke="${b}" stroke-width="3" stroke-linecap="round"/><rect x="${x + w - 15}" y="${y + 9}" width="5" height="11" rx="2" fill="${b}"/>`;
  if (k === 'sock') return `<circle cx="${x + w / 2}" cy="${y + h / 2}" r="${w / 2}" fill="${a}"/><path d="M${x + w * 0.25} ${y + h * 0.4}c${w * 0.2}-${h * 0.2} ${w * 0.4} 0 ${w * 0.5} ${h * 0.1}" stroke="${b}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
  const one = (X: number) => `<path d="M${X} ${y + w * 0.24}c0-${w * 0.32} ${w * 0.44}-${w * 0.32} ${w * 0.44} 0c0 ${h * 0.2}-${w * 0.05} ${h * 0.25}-${w * 0.05} ${h * 0.42}V${y + h - w * 0.17}c0 ${w * 0.22}-${w * 0.34} ${w * 0.22}-${w * 0.34} 0V${y + h * 0.55}c0-${h * 0.15}-${w * 0.05}-${h * 0.2}-${w * 0.05}-${h * 0.36}z" fill="${a}" stroke="${b}" stroke-width="2.5"/><path d="M${X + w * 0.1} ${y + h * 0.34}h${w * 0.24}M${X + w * 0.1} ${y + h * 0.44}h${w * 0.24}M${X + w * 0.1} ${y + h * 0.54}h${w * 0.24}" stroke="${b}" stroke-width="2.5" stroke-linecap="round"/>`;
  return one(x) + one(x + w * 0.54);
}

type Box = { x: number; y: number; w: number; h: number };
const TALL_: Record<Piece['k'], number> = { roll: 66, fold: 70, pouch: 40, sock: 26, shoe: 62 }, MOST: Record<Piece["k"], number> = { roll: 4, fold: 2, pouch: 3, sock: 6, shoe: 3 }, WIDE: Record<Piece['k'], number> = { roll: 34, fold: 84, pouch: 60, sock: 26, shoe: 52 };
/** Packs pieces into rows from the top down, with shoes last so they sit by the wheels. Everything shrinks together when it's a lot. */
export function layoutSide(pieces: Piece[], b: Box): Placed[] {
  const gap = 4, wide = b.w / 147, rows: Piece[][] = [];
  for (const k of ['fold', 'roll', 'pouch', 'sock', 'shoe'] as const) {
    const list = pieces.filter(p => p.k === k), most = Math.max(1, Math.round(MOST[k] * wide)), n = Math.ceil(list.length / most), per = Math.ceil(list.length / Math.max(1, n));
    for (let i = 0; i < n; i++) rows.push(list.slice(i * per, (i + 1) * per));
  }
  const need = rows.reduce((s, r) => s + TALL_[r[0].k], 0), room = b.h - gap * Math.max(0, rows.length - 1), z = Math.min(1.25, room / Math.max(1, need)), out: Placed[] = [];
  const total = need * z + gap * Math.max(0, rows.length - 1);
  let y = b.y;
  rows.forEach((r, i) => {
    const k = r[0].k, h = TALL_[k] * z;
    if (i === rows.length - 1 && k === 'shoe') y = b.y + b.h - h; // by the wheels, whatever else is in there
    const w = Math.min(WIDE[k] * Math.max(0.6, k === 'shoe' ? z * 0.95 : 1.25), (b.w - gap * (r.length - 1)) / r.length), used = w * r.length + gap * (r.length - 1);
    let x = b.x + (k === 'roll' || k === 'fold' ? 0 : (b.w - used) / 2);
    for (const p of r) { const d = k === 'sock' ? Math.min(w, h) : w; out.push({ ...p, x: x + (w - d) / 2, y: y + (h - (k === 'sock' ? d : h)) / 2, w: d, h: k === 'sock' ? d : h }); x += w + gap; }
    y += h + gap;
  });
  void total;
  return out;
}
/** Which side of the suitcase each piece goes on: shoes, socks and rolls by the wheels, flat things and pouches across. Rolls spill over when one side fills up. */
export function splitSides(pieces: Piece[]): [Piece[], Piece[]] {
  const size: Record<Piece['k'], number> = { roll: 1.3, fold: 2.4, pouch: 1.2, sock: 0.6, shoe: 4 }, sum = (l: Piece[]) => l.reduce((s, p) => s + size[p.k], 0);
  const one = pieces.filter(p => p.k === 'shoe' || p.k === 'sock'), two = pieces.filter(p => p.k === 'fold' || p.k === 'pouch');
  for (const p of pieces.filter(p => p.k === 'roll')) (sum(one) <= sum(two) + 1 ? one : two).push(p);
  return [one, two];
}
export type CaseShape = 'half' | 'top' | 'backpack';
export type CaseOpts2 = { shape?: CaseShape; over?: Piece; dark?: boolean; marks?: boolean };
/** The open bag as you'd see it on the bed. A suitcase that opens in half shows both sides, hinge in the middle, wheels at the bottom. */
export function openCase(color: string, pieces: Piece[], o: CaseOpts2 = {}): Drawing {
  const p = COLORS[color] || COLORS.gray, metal = o.dark ? '#A9C6BE' : S, wheel = o.dark ? '#A9C6BE' : S, shape = o.shape || 'half', extra = o.over ? 14 : 0;
  const strap = (x: number, y: number, w: number) => `<path d="M${x} ${y}h${w}" stroke="${p.d}" stroke-opacity=".5" stroke-width="5"/>`;
  const over = (x: number, y: number) => o.over ? `<g transform="translate(${x} ${y}) rotate(12)">${pieceArt({ ...o.over, ghost: false, x: 0, y: 0, w: o.over.k === 'shoe' ? 60 : 58, h: 92 } as Placed)}</g>` : '';
  if (shape === 'backpack') {
    const H = 268, box = { x: 97, y: 74, w: 148, h: 160 };
    return { vb: `0 0 342 ${H}`, w: 342, h: H, inner: `<path d="M146 34a25 25 0 0 1 50 0" fill="none" stroke="${metal}" stroke-width="8"/><path d="M80 100a91 78 0 0 1 182 0v130a28 28 0 0 1-28 28H108a28 28 0 0 1-28-28z" fill="${p.c}" stroke="${p.d}" stroke-width="4"/><path d="M90 104a81 68 0 0 1 162 0v122a21 21 0 0 1-21 21H111a21 21 0 0 1-21-21z" fill="${p.p}" stroke="${p.d}" stroke-width="2"/>` + layoutSide(pieces, box).map(pieceArt).join('') + over(214, 150) };
  }
  if (shape === 'top') {
    const H = 292 + extra, body = { x: 95, y: 78, w: 152, h: 184 };
    return { vb: `0 0 342 ${H}`, w: 342, h: H, inner: `<rect x="86" y="3" width="170" height="60" rx="18" fill="${p.c}" stroke="${p.d}" stroke-width="4"/><rect x="97" y="13" width="148" height="40" rx="10" fill="${p.p}" stroke="${p.d}" stroke-width="2"/><path d="M105 33h132" stroke="${p.d}" stroke-width="3" stroke-dasharray="6 5"/><rect x="106" y="274" width="26" height="14" rx="6" fill="${wheel}"/><rect x="210" y="274" width="26" height="14" rx="6" fill="${wheel}"/><rect x="80" y="62" width="182" height="216" rx="24" fill="${p.c}" stroke="${p.d}" stroke-width="4"/><rect x="88" y="70" width="166" height="200" rx="16" fill="${p.p}" stroke="${p.d}" stroke-width="2"/>` + layoutSide(pieces, body).map(pieceArt).join('') + over(222, 176) };
  }
  const H = 268, [one, two] = splitSides(pieces);
  const half = (x: number, list: Piece[], handle: boolean) => (handle ? `<path d="M${x + 58} 22V9a6 6 0 0 1 6-6h40a6 6 0 0 1 6 6v13" fill="none" stroke="${metal}" stroke-width="6"/>` : '')
    + `<rect x="${x + 22}" y="248" width="24" height="14" rx="6" fill="${wheel}"/><rect x="${x + 122}" y="248" width="24" height="14" rx="6" fill="${wheel}"/><rect x="${x + 2}" y="18" width="164" height="234" rx="24" fill="${p.c}" stroke="${p.d}" stroke-width="4"/><rect x="${x + 10}" y="26" width="148" height="218" rx="16" fill="${p.p}" stroke="${p.d}" stroke-width="2"/>`
    + strap(x + 11, 92, 146) + layoutSide(list, { x: x + 16, y: 32, w: 136, h: 206 }).map(pieceArt).join('');
  const dot = (n: number, x: number, y: number) => `<circle cx="${x}" cy="${y}" r="13" fill="${S}"/><path d="${{ 1: 'M-3-4L1-7V7', 2: 'M-4-4C-3-9 5-8 4-3C3 0-3 3-4 7H5', 3: 'M-4-6C0-9 5-6 3-2C2 0 0 0-1 0C2 0 5 1 4 5C2 9-4 8-5 5', 4: 'M3 7V-7L-5 3H6', 5: 'M4-7H-3L-4 0C0-3 5 0 4 4C3 8-3 8-5 5' }[n]}" transform="translate(${x} ${y}) scale(.85)" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`;
  const L = o.marks ? [...layoutSide(one, { x: 16, y: 32, w: 136, h: 206 }), ...layoutSide(two, { x: 190, y: 32, w: 136, h: 206 })] : [], first = (k: Piece['k']) => { const q = L.find(z => z.k === k); return q ? [q.x + q.w / 2, q.y + q.h / 2] as const : undefined; };
  const marks = o.marks ? (['shoe', 'sock', 'roll', 'fold', 'pouch'] as const).map((k, i) => { const c = first(k); return c ? dot(i + 1, c[0], c[1]) : ''; }).join('') : '';
  return { vb: `0 0 342 ${H + extra}`, w: 342, h: H + extra, inner: half(0, one, true) + half(174, two, false) + `<path d="M171 60v24M171 186v24" stroke="${metal}" stroke-width="7" stroke-linecap="round"/>` + marks + over(276, 172) };
}
export const rollIcon = (color: string, size = 54): Drawing => ({ vb: '0 0 64 64', w: size, h: size, inner: pieceArt({ k: 'roll', x: 6, y: 18, w: 52, h: 28, c: color }) });
export const foldIcon = (color: string, size = 54): Drawing => ({ vb: '0 0 64 64', w: size, h: size, inner: pieceArt({ k: 'fold', x: 9, y: 8, w: 46, h: 48, c: color }) });

// ---------- places ----------
const GENERIC: Record<string, string> = {
  coast: (PLACES as any).Faro,
  city: `<rect width="342" height="150" fill="#CDE7F6"/><circle cx="286" cy="34" r="16" fill="#FFD75E"/><rect x="18" y="62" width="40" height="88" fill="#9FB8CE"/><rect x="62" y="38" width="36" height="112" fill="#5B7894"/><path d="M80 38V18" stroke="#5B7894" stroke-width="4"/><rect x="104" y="72" width="46" height="78" fill="#F2A98F"/><rect x="154" y="26" width="38" height="124" fill="#36507A"/><rect x="198" y="56" width="44" height="94" fill="#FBE3B0"/><rect x="246" y="80" width="38" height="70" fill="#9FB8CE"/><rect x="288" y="66" width="40" height="84" fill="#5B7894"/><path d="M27 74h8M41 74h8M27 90h8M41 90h8M27 106h8M41 106h8M71 52h7M84 52h7M71 68h7M84 68h7M71 84h7M84 84h7M71 100h7M84 100h7M114 84h9M131 84h9M114 100h9M131 100h9M163 40h7M177 40h7M163 56h7M177 56h7M163 72h7M177 72h7M163 88h7M177 88h7M163 104h7M177 104h7M208 70h9M224 70h9M208 86h9M224 86h9M208 102h9M224 102h9M254 94h8M268 94h8M254 110h8M268 110h8M297 80h8M312 80h8M297 96h8M312 96h8" stroke="#fff" stroke-opacity=".75" stroke-width="7"/><rect y="124" width="342" height="26" fill="#8693A1"/><path d="M10 137h30M60 137h30M110 137h30M160 137h30M210 137h30M260 137h30M310 137h30" stroke="#fff" stroke-width="3"/>`,
  mountains: `<rect width="342" height="150" fill="#CFE6F5"/><circle cx="60" cy="36" r="17" fill="#FFD75E"/><path d="M20 130L120 30l64 72 34-38 104 70v16H20z" fill="#7C8FA3"/><path d="M120 30l30 34-12-4-10 12-12-12-16 10z" fill="#fff"/><path d="M218 64l26 18-12-1-8 7-14-12z" fill="#fff"/><path d="M0 110c60-22 120-18 180-4s110 8 162-8v52H0z" fill="#5E8C61"/><path d="M0 128c80-14 160 2 342-10v32H0z" fill="#7FA66B"/><path d="M52 124l12-36 12 36zM76 128l10-30 10 30zM262 122l13-40 13 40zM288 126l10-30 10 30z" fill="#2F6446"/>`,
  snow: `<rect width="342" height="150" fill="#DCE9F2"/><path d="M0 128L92 34l54 60 46-56 150 96v16H0z" fill="#8FA3B8"/><path d="M92 34l30 34-14-4-12 12-14-10-14 6zM192 38l40 26-14 0-10 10-16-10-14 8z" fill="#fff"/><path d="M0 116c70-24 130-16 190-4s110 4 152-8v46H0z" fill="#fff"/><path d="M52 126l13-42 13 42zM270 122l14-44 14 44z" fill="#3E7A56"/><path d="M58 106l7-22 7 22-7-4zM276 102l8-24 8 24-8-5z" fill="#fff"/><g stroke="#fff" stroke-width="2.5" stroke-linecap="round"><path d="M30 26v10M25 31h10M160 16v10M155 21h10M300 26v10M295 31h10M246 14v8M242 18h8"/></g>`,
  town: `<rect width="342" height="150" fill="#D4EBF7"/><circle cx="288" cy="34" r="16" fill="#FFD75E"/><path d="M0 100c70-34 130-30 200-12s110 6 142-8v70H0z" fill="#9CC088"/><path d="M0 124c100-20 210-8 342-14v40H0z" fill="#7FA66B"/><rect x="78" y="72" width="52" height="48" fill="#FBE3B0"/><path d="M72 74l32-26 32 26z" fill="#D2664A"/><rect x="97" y="94" width="14" height="26" fill="#A8714A"/><rect x="146" y="82" width="46" height="38" fill="#F4B8A8"/><path d="M140 84l29-22 29 22z" fill="#5B7894"/><rect x="162" y="98" width="13" height="13" fill="#fff"/><rect x="208" y="58" width="22" height="62" fill="#E9EEF3"/><path d="M204 60l15-30 15 30z" fill="#D2664A"/><circle cx="219" cy="72" r="5" fill="#36507A"/><path d="M36 122l14-42 14 42zM250 120l13-38 13 38z" fill="#3E7A56"/>`
};
/** The same city in winter: pale sky, snow on the roofs and the street. */
GENERIC.winter = GENERIC.city.replace('#CDE7F6', '#DCE6EE').replace(/<circle cx="286"[^>]*>/, '').replace(/<rect y="124"[\s\S]*$/, '') + [[18, 62, 40], [62, 38, 36], [104, 72, 46], [154, 26, 38], [198, 56, 44], [246, 80, 38], [288, 66, 40]].map(([x, y, w]) => `<path d="M${x - 2} ${y + 6}v-5a5 5 0 0 1 5-5h${w - 6}a5 5 0 0 1 5 5v5q-${w / 4} 6-${w / 2} 0t-${w / 2 + 2} 0z" fill="#fff"/>`).join('') + `<path d="M0 124c60-8 110-2 171 0s110 4 171-4v30H0z" fill="#fff"/><path d="M0 140c80-8 200 4 342-6v16H0z" fill="#DCE6EE"/><g stroke="#fff" stroke-width="2.5" stroke-linecap="round"><path d="M34 26v10M29 31h10M134 20v10M129 25h10M222 22v10M217 27h10M310 26v10M305 31h10M268 50v8M264 54h8"/></g>`;
const NAMED: Record<string, string> = { lisbon: 'Lisbon', porto: 'Porto' };
export type SceneKind = 'winter' | 'coast' | 'city' | 'mountains' | 'snow' | 'town';
export function sceneFor(placeName: string, countryCode: string | undefined, kind: SceneKind): string {
  const named = countryCode === 'PT' ? NAMED[placeName.toLowerCase()] : undefined;
  return named ? (PLACES as any)[named] : GENERIC[kind];
}
/** Round place picture for the route line. */
export function sticker(inner: string, kind: SceneKind, size = 56): Drawing {
  const k = id('st'), r = 44, s = (r * 2) / 150, dx = kind === 'coast' ? -40 : kind === 'city' || kind === 'winter' ? -4 : 0;
  return { vb: '-52 -52 104 104', w: size, h: size, inner: `<circle r="${r + 6}" fill="#FFFFFF"/><clipPath id="${k}"><circle r="${r}"/></clipPath><g clip-path="url(#${k})"><g transform="translate(${-171 * s + dx} ${-r}) scale(${s})">${inner}</g></g>` };
}
Object.assign(ITEMS, {
  idcard: () => `<rect x="5" y="14" width="54" height="37" rx="6" fill="#CFE6F5" stroke="#5B86B8" stroke-width="2.5"/><circle cx="20" cy="28" r="6" fill="#5B86B8"/><path d="M10 43c0-11 20-11 20 0z" fill="#5B86B8"/><path d="M37 25h15M37 33h15M37 41h9" stroke="#5B86B8" stroke-width="3" stroke-linecap="round"/>`,
  flashlight: () => `<g transform="rotate(-35 32 32)"><rect x="4" y="26" width="32" height="12" rx="3" fill="${S}"/><path d="M36 25l9-6v26l-9-6z" fill="#7C8996"/><path d="M48 21l12-7v36l-12-7z" fill="#FFD75E"/><rect x="14" y="22" width="8" height="5" rx="2" fill="#E8604C"/></g>`,
  sleepingbag: ([a, b]: P2) => `<rect x="4" y="18" width="50" height="30" rx="15" fill="${a}"/><circle cx="45" cy="33" r="15" fill="${b}"/><path d="M45 33a3 3 0 0 1 4 4a7 7 0 0 1-11-5a10 10 0 0 1 16-5" fill="none" stroke="${a}" stroke-width="3" stroke-linecap="round"/><path d="M15 18v30M26 18v30" stroke="${b}" stroke-width="4"/>`
});
Object.assign(ITEMS, { shopbag: () => `<path d="M22 24v-6a10 10 0 0 1 20 0v6" fill="none" stroke="#B53F2E" stroke-width="4"/><path d="M12 21h40l4 37H8z" fill="#E8604C"/><path d="M22 28v2a10 10 0 0 0 20 0v-2" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>` });
Object.assign(ICONS, {
  car: '<path d="M4 16v-3.500l2-6A2 2 0 0 1 8 5h8a2 2 0 0 1 2 1.500l2 6V16z"/><path d="M4 12h16M5.500 16v2.500M18.500 16v2.500M7.500 14h.01M16.500 14h.01"/>',
  train: '<rect x="6" y="3.500" width="12" height="13.500" rx="3"/><path d="M6 11h12M9.500 14h.01M14.500 14h.01M8.500 17L6 20.500M15.500 17l2.500 3.500"/>',
  trash: '<path d="M5 7h14M9.500 7V4.500h5V7M7 7l.8 12.500h8.400L17 7"/>', dots: '<path d="M5.500 12h.01M12 12h.01M18.500 12h.01"/>', gear: '<path d="M4 8h9M18.500 8H20M4 16h1.500M11 16h9"/><circle cx="15.800" cy="8" r="2.700"/><circle cx="8.200" cy="16" r="2.700"/>', open: '<path d="M12 15V4M7.500 8.500L12 4l4.500 4.500M5 19.500h14"/>', save: '<path d="M12 4v11M7.500 10.500L12 15l4.500-4.500M5 19.500h14"/>', wear: '<path d="M8.500 4L3 7l2 5 2.500-1V20h9v-9l2.500 1 2-5-5.500-3c-1 2.500-6 2.500-7 0z"/>'
});

Object.assign(ITEMS, {
  hoodie: ([a, b]: P2) => `<path d="M22 13L12 18 4 48l10 3 5-15v22h26V36l5 15 10-3-8-30-10-5z" fill="${a}"/><path d="M19 15c0-15 26-15 26 0l-6 8H25z" fill="${b}"/><path d="M25 15c1-8 13-8 14 0l-4 5h-6z" fill="${S}" fill-opacity=".35"/><path d="M29 23v8M35 23v8" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M24 42h16l3 10H21z" fill="${b}"/>`,
  leggings: ([a, b]: P2) => `<path d="M20 7h24l2 49a2 2 0 0 1-2 2h-6l-6-34-6 34h-6a2 2 0 0 1-2-2z" fill="${a}"/><path d="M20 7h24l.4 7H19.600z" fill="${b}"/>`,
  skirt: ([a, b]: P2) => `<path d="M21 14h22l12 38c-14 6-32 6-46 0z" fill="${a}"/><path d="M21 14h22l2 7H19z" fill="${b}"/><path d="M27 24l-5 29M37 24l5 29" stroke="${b}" stroke-width="2.5"/>`,
  scarf: ([a, b]: P2) => `<path d="M14 14c10 8 26 8 36 0l4 9c-13 11-31 11-44 0z" fill="${a}"/><path d="M34 26l12-3 4 32H37z" fill="${b}"/><path d="M39 55v5M43 55v5M47 55v5" stroke="${b}" stroke-width="2.5"/><path d="M36 34h12M37 41h12" stroke="${a}" stroke-width="3"/>`,
  belt: ([a, b]: P2) => `<circle cx="32" cy="34" r="22" fill="none" stroke="${a}" stroke-width="9"/><circle cx="32" cy="34" r="12" fill="none" stroke="${b}" stroke-width="5"/><rect x="22" y="4" width="20" height="16" rx="4" fill="#FFD978" stroke="#BD9C62" stroke-width="3"/>`,
  glasses: () => `<path d="M4 26h5M55 26h5M28 27c2-3 6-3 8 0" fill="none" stroke="${S}" stroke-width="4" stroke-linecap="round"/><circle cx="19" cy="30" r="10" fill="#CFE6F5" stroke="${S}" stroke-width="4"/><circle cx="45" cy="30" r="10" fill="#CFE6F5" stroke="${S}" stroke-width="4"/><path d="M14 30l5-5M40 30l5-5" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
  makeup: ([a, b]: P2) => `<rect x="6" y="28" width="34" height="28" rx="8" fill="${a}"/><path d="M6 37h34" stroke="${b}" stroke-width="3"/><path d="M46 30h12v26H46z" fill="${S}"/><path d="M48 30V17l8-6v19z" fill="#E8604C"/><rect x="45" y="28" width="14" height="6" rx="2" fill="#FFD978"/>`,
  razor: ([a, b]: P2) => `<g transform="rotate(35 32 32)"><rect x="28" y="20" width="8" height="42" rx="4" fill="${a}"/><rect x="16" y="6" width="32" height="13" rx="4" fill="${b}"/><path d="M20 11h24M20 15h24" stroke="#fff" stroke-width="2"/></g>`,
  hairdryer: ([a, b]: P2) => `<path d="M10 12h32a12 12 0 0 1 0 24H10z" fill="${a}"/><path d="M4 9h8v30H4z" fill="${b}"/><circle cx="41" cy="24" r="6" fill="${b}"/><path d="M28 36h13l-3 20a4 4 0 0 1-4 3h-2a4 4 0 0 1-4-4z" fill="${b}"/>`,
  tablet: () => `<rect x="11" y="5" width="42" height="54" rx="6" fill="${S}"/><rect x="16" y="11" width="32" height="39" rx="2" fill="#CFE6F5"/><path d="M21 19h22M21 26h22M21 33h14" stroke="#5B86B8" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="54.5" r="2" fill="#fff"/>`,
  camera: ([a, b]: P2) => `<path d="M22 13h20l4 8H18z" fill="${b}"/><rect x="5" y="19" width="54" height="36" rx="7" fill="${a}"/><circle cx="32" cy="37" r="13" fill="#CFE6F5" stroke="${b}" stroke-width="4"/><circle cx="32" cy="37" r="6" fill="#5B86B8"/><circle cx="51" cy="27" r="3" fill="#FFD75E"/>`,
  pillow: ([a, b]: P2) => `<path d="M10 52C-6 22 14 6 32 6s38 16 22 46c-3 6-14 6-15-1-1-8 3-9 3-17 0-14-20-14-20 0 0 8 4 9 3 17-1 7-12 7-15 1z" fill="${a}"/><path d="M14 46C6 26 18 13 32 13" fill="none" stroke="${b}" stroke-width="3" stroke-linecap="round"/>`,
  nightlight: () => `<path d="M40 6a22 22 0 1 0 15 32A18 18 0 0 1 40 6z" fill="#FFD75E"/><rect x="22" y="50" width="20" height="9" rx="3" fill="#A9B4C0"/><circle cx="50" cy="12" r="2.500" fill="#FFD75E"/>`
});
