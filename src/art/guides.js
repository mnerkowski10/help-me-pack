// @ts-nocheck
// Step drawings for the folding guides, 150 x 120, carried over from the agreed design.
import { G, D } from './items.js';
const S = '#0A2E2A';
const C = { yellow:'#FFC42E', yellowDeep:'#D99A00', yellowPale:'#FFF2CC' };
const T1 = '#2E9AA0', T2 = '#1C6F74', T3 = '#7CC7CB', J1 = '#5B86B8', J2 = '#3B6291', J3 = '#9DBBDB';
const arrow = (d, hx, hy, rot) => `<path d="${d}" fill="none" stroke="${S}" stroke-width="3.500" stroke-linecap="round"/><path d="M-7-6L0 0L-7 6" transform="translate(${hx} ${hy}) rotate(${rot})" fill="none" stroke="${S}" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>`;
const dash = d => `<path d="${d}" stroke="${S}" stroke-width="2" stroke-dasharray="4 5" fill="none"/>`;
const tee = {
 1:`<path d="M60 14L47 19 24 42 36 55 50 44V110H100V44L114 55 126 42 103 19 90 14Q75 19 60 14Z" fill="${T1}"/><path d="M60 14Q75 19 90 14L88 18.500Q75 23 62 18.500Z" fill="${T2}"/>` + dash('M62.500 18V110M87.500 18V110'),
 2:`<path d="M60 14L47 19 24 42 36 55 50 44V110H87.500V15Q74 18.500 60 14Z" fill="${T1}"/><path d="M87.500 15L72 19 68 34 75 44V110H87.500Z" fill="${T3}"/><path d="M71 24L87 36 78 52 75 44 68 34Z" fill="${T2}"/>` + arrow('M118 74C112 62 100 62 90 70', 90, 70, 140),
 3:`<path d="M62.500 15.500Q75 19 87.500 15.500V110H62.500Z" fill="${T1}"/><path d="M62.500 15.500L73.500 19V110H62.500ZM87.500 15.500L76.500 19V110H87.500Z" fill="${T3}"/><path d="M63 34L73 24V44L67 52ZM87 34L77 24V44L83 52Z" fill="${T2}"/>` + arrow('M32 74C38 62 50 62 59 70', 59, 70, 40),
 4:`<path d="M62.500 15.500Q75 19 87.500 15.500V66H62.500Z" fill="${T1}"/><path d="M62.500 15.500L73.500 19V66H62.500ZM87.500 15.500L76.500 19V66H87.500Z" fill="${T3}"/><path d="M63 34L73 24V44L67 52ZM87 34L77 24V44L83 52Z" fill="${T2}"/><rect x="62.500" y="92" width="25" height="18" fill="none" stroke="#76838F" stroke-width="2" stroke-dasharray="4 5"/><rect x="50" y="60" width="50" height="32" rx="16" fill="${T2}"/><circle cx="96" cy="76" r="16" fill="${T1}" stroke="${T2}" stroke-width="3"/><path d="M96 76a3.500 3.500 0 0 1 4.500 4a7.500 7.500 0 0 1-12-5a11 11 0 0 1 18-6" fill="none" stroke="${T2}" stroke-width="3" stroke-linecap="round"/>` + arrow('M34 98V56', 34, 56, -90) };
const jean = {
 1:`<path d="M53 14H97L104 110H82L75 48 68 110H46Z" fill="${J1}"/><path d="M53 14H97L98 24H52Z" fill="${J2}"/><path d="M75 24V40" stroke="${J2}" stroke-width="2.500"/>` + dash('M75 8V48'),
 2:`<path d="M52 14H76L79 34Q92 44 80 52L74 110H46Z" fill="${J1}"/><path d="M52 14H76L77.500 24H51.300Z" fill="${J2}"/><path d="M56 32H70V48L63 53 56 48Z" fill="none" stroke="${J2}" stroke-width="2.500"/>` + arrow('M118 40C114 26 100 24 88 30', 88, 30, 155),
 3:`<path d="M52 14H77L74 110H46Z" fill="${J1}"/><path d="M52 14H77L76.700 24H51.300Z" fill="${J2}"/><path d="M76.300 36Q62 43 75.900 52Z" fill="${J3}" stroke="${J2}" stroke-width="2"/>` + arrow('M116 44H86', 86, 44, 180),
 4:`<path d="M58 52H92V110H58Z" fill="${J1}"/><path d="M58 104H92" stroke="${J2}" stroke-width="2.500"/><rect x="50" y="20" width="50" height="38" rx="19" fill="${J2}"/><circle cx="100" cy="39" r="19" fill="${J1}" stroke="${J2}" stroke-width="3"/><path d="M100 39a4 4 0 0 1 5 5a9 9 0 0 1-14-6a13 13 0 0 1 21-7" fill="none" stroke="${J2}" stroke-width="3" stroke-linecap="round"/>` + arrow('M32 30V74', 32, 74, 90) };
const ghost = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#76838F" stroke-width="2" stroke-dasharray="4 5"/>`;
const up = arrow('M26 98V56', 26, 56, -90);
const inL = arrow('M20 74C26 62 36 61 45 68', 45, 68, 40), inR = arrow('M130 74C124 62 114 61 105 68', 105, 68, 140);
const spiral = (x, y, a, b) => `<circle cx="${x}" cy="${y}" r="16" fill="${a}" stroke="${b}" stroke-width="3"/><path d="M${x} ${y}a3.500 3.500 0 0 1 4.500 4a7.500 7.500 0 0 1-12-5a11 11 0 0 1 18-6" fill="none" stroke="${b}" stroke-width="3" stroke-linecap="round"/>`;
// sweater
const P1 = '#F2A0A8', P2 = '#CC6F7A', P3 = '#F9CDD2';
const swBody = b => `<path d="M61 13L50 18V${b}H100V18L89 13Q75 18 61 13Z" fill="${P1}"/><path d="M61 13Q75 18 89 13L87 18Q75 23 63 18Z" fill="${P2}"/>`;
const swArms = `<path d="M50 19V39L93 62 98 51Z" fill="${P3}" stroke="${P2}" stroke-width="2" stroke-linejoin="round"/><path d="M87 58.800L93 62 98 51 92 47Z" fill="${P2}"/><path d="M100 19V39L57 62 52 51Z" fill="${P3}" stroke="${P2}" stroke-width="2" stroke-linejoin="round"/><path d="M63 58.800L57 62 52 51 58 47Z" fill="${P2}"/>`;
const sweater = {
 1:`<path d="M61 13L50 18 28 84 40 89 50 56V108H100V56L110 89 122 84 100 18 89 13Q75 18 61 13Z" fill="${P1}"/><path d="M61 13Q75 18 89 13L87 18Q75 23 63 18Z" fill="${P2}"/><path d="M50 100H100V108H50ZM30.300 77L42.500 81 40 89 28 84ZM119.700 77L107.500 81 110 89 122 84Z" fill="${P2}"/>`,
 2:swBody(108) + `<path d="M50 100H100V108H50Z" fill="${P2}"/>` + swArms + inL + inR,
 3:ghost(50, 66, 50, 42) + `<rect x="46" y="14" width="58" height="52" rx="10" fill="${P2}"/><rect x="46" y="14" width="58" height="42" rx="9" fill="${P1}"/><path d="M50 19H100V26H50Z" fill="${P2}"/><path d="M58 36H92M58 45H92" stroke="${P2}" stroke-width="2.500" stroke-dasharray="5 4"/>` + up,
 4:swBody(70) + swArms + ghost(50, 96, 50, 13) + `<rect x="40" y="64" width="64" height="32" rx="16" fill="${P2}"/>` + spiral(98, 80, P1, P2) + up };
// dress shirt, seen from the back
const B1 = '#C6DAF1', B2 = '#7FA3CC', B3 = '#E6EFFA';
const collar = `<rect x="61" y="8" width="28" height="9" rx="4" fill="${B2}"/>`;
const shirt = {
 1:`<path d="M62 14L50 19 27 84 39 89 50 56V108H100V56L111 89 123 84 100 19 88 14Z" fill="${B1}" stroke="${B2}" stroke-width="2" stroke-linejoin="round"/><path d="M50 31H100M75 31V108" stroke="${B2}" stroke-width="2"/><path d="M29.500 77L41.700 81 39 89 27 84ZM120.500 77L108.300 81 111 89 123 84Z" fill="${B2}"/>` + collar,
 2:`<path d="M62 14L50 19V108H100V19L88 14Z" fill="${B1}" stroke="${B2}" stroke-width="2" stroke-linejoin="round"/><path d="M75 46V108" stroke="${B2}" stroke-width="2"/><path d="M50 22H98V36H50Z" fill="${B3}" stroke="${B2}" stroke-width="2" stroke-linejoin="round"/><path d="M90 22H98V36H90Z" fill="${B2}"/><path d="M100 32H52V46H100Z" fill="${B3}" stroke="${B2}" stroke-width="2" stroke-linejoin="round"/><path d="M60 32H52V46H60Z" fill="${B2}"/>` + collar + arrow('M20 50C26 38 36 37 45 42', 45, 42, 40) + arrow('M130 50C124 38 114 37 105 42', 105, 42, 140),
 3:`<path d="M62 14L56 19V108H94V19L88 14Z" fill="${B1}" stroke="${B2}" stroke-width="2" stroke-linejoin="round"/><path d="M56 19L62 15 74.500 108H56ZM94 19L88 15 75.500 108H94Z" fill="${B3}" stroke="${B2}" stroke-width="2" stroke-linejoin="round"/>` + collar + inL + inR,
 4:ghost(56, 62, 38, 46) + `<rect x="54" y="16" width="42" height="48" rx="5" fill="${B2}"/><rect x="54" y="16" width="42" height="42" rx="5" fill="${B1}" stroke="${B2}" stroke-width="2"/><path d="M75 17V57" stroke="${B2}" stroke-width="2"/>` + collar + up };
// dress, seen from the back
const R1 = '#E8604C', R2 = '#B53F2E', R3 = '#F6AFA3', T = '#EEF3F7', TL = '#A9B8C6';
const straps = `<path d="M65 10V26M85 10V26" stroke="${R2}" stroke-width="4"/>`;
const dressShape = `<path d="M59 24Q75 30 91 24L89 52 112 109H38L61 52Z" fill="${R1}"/><path d="M61 48H89L89.200 55H60.800Z" fill="${R2}"/>`;
const dress = {
 1:straps + dressShape,
 2:straps + dressShape + `<path d="M56 32H94V104L88 101 81 105 74 101 67 105 61 101 56 104Z" fill="${T}" stroke="${TL}" stroke-width="2" stroke-linejoin="round"/><path d="M64 44L72 52M80 66L88 74M64 82L71 89" stroke="${TL}" stroke-width="2" stroke-linecap="round"/>` + arrow('M124 28C122 40 112 46 101 48', 101, 48, 170),
 3:`<path d="M61 55L38 109H61M89 55L112 109H89" fill="none" stroke="#76838F" stroke-width="2" stroke-dasharray="4 5"/>` + straps + `<path d="M59 24Q75 30 91 24L89 52V109H61V52Z" fill="${R1}"/><path d="M64 34H86V109H64Z" fill="${T}" stroke="${TL}" stroke-width="2"/><path d="M61 52L75 109H61ZM89 52L75 109H89Z" fill="${R3}" stroke="${R2}" stroke-width="2" stroke-linejoin="round"/>` + arrow('M22 84C28 73 38 73 50 80', 50, 80, 35) + arrow('M128 84C122 73 112 73 100 80', 100, 80, 145),
 4:ghost(61, 66, 28, 43) + straps + `<rect x="57" y="22" width="36" height="46" rx="5" fill="${R2}"/><rect x="57" y="22" width="36" height="40" rx="5" fill="${R1}"/><path d="M62 29H88" stroke="${R3}" stroke-width="2.500" stroke-linecap="round"/>` + up };
// socks
const S1 = '#A9B4C0', S2 = '#6F7E8E', S3 = '#D5DCE3';
const bundle = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><rect x="0" y="0" width="58" height="44" rx="20" fill="${S1}"/><path d="M0 20A20 20 0 0 1 20 0H36V44H20A20 20 0 0 1 0 24Z" fill="${S3}" stroke="${S2}" stroke-width="2.500"/><path d="M25 1V43M31 1V43" stroke="${S2}" stroke-width="2.500"/><path d="M46 22a2.500 2.500 0 0 1 3 3a5.500 5.500 0 0 1-9-3.500a8 8 0 0 1 13-4.500" fill="none" stroke="${S2}" stroke-width="2.500" stroke-linecap="round"/></g>`;
const socks = {
 1:`<path d="M60 10H84V60H60Z" fill="${S2}"/><path d="M60 16H84M60 22H84" stroke="#fff" stroke-width="2.500"/><path d="M56 42H88V76L108 90C118 98 110 114 97 111L66 100A14 14 0 0 1 56 87Z" fill="${S1}"/><path d="M56 42H88V52H56Z" fill="${S3}"/>` + arrow('M112 16V44', 112, 44, 90),
 2:ghost(60, 98, 28, 12) + `<path d="M60 12H88V72H60Z" fill="${S1}"/><path d="M60 12H88V24H60Z" fill="${S3}"/><rect x="48" y="66" width="46" height="32" rx="16" fill="${S2}"/>` + spiral(90, 82, S1, S2) + up,
 3:bundle(42, 44, 1.2) + arrow('M108 36C98 18 74 16 62 32', 62, 32, 125),
 4:bundle(40, 40, .62) + `<g transform="translate(30 26) scale(1.500)">${G.sneaker(D.navy)}</g>` + arrow('M58 8V30', 58, 30, 90) };
export const STEPS = { tee, jeans: jean, sweater, shirt, dress, socks };
