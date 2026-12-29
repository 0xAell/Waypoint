import type { Subject } from './film';

// A block from the little counter in the Market. The empty mounts in
// Dave's album and the postage on the back share the same engraved dies.
const chalk = '#ffdfa0',
  gold = '#efac54',
  rust = '#d7663c',
  mist = '#8fc6b8';
const coast = '#0e3340',
  wine = '#492d31';
const p = (d: string, fill = 'none', stroke = 'none', w = 1.4) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" />`;
const o = (x: number, y: number, r: number, fill: string, stroke = 'none', w = 1.5) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const ends = `<g fill="none" stroke="currentColor" stroke-width=".9" opacity=".84">
  <path d="M5 20V5h28m94 0h28v15M5 80v15h28m94 0h28V80"/>
  <path d="M8 12V8h8m128 0h8v4M8 88v4h8m128 0h8v-4"/>
  <path d="M13 15l3 3-3 3-3-3zm134 0 3 3-3 3-3-3zM13 79l3 3-3 3-3-3zm134 0 3 3-3 3-3-3z"/>
</g>`;
const rays = Array.from(
  { length: 48 },
  (_, i) =>
    `<path transform="rotate(${i * 7.5} 80 51)" d="M80 29V${i % 4 ? (i % 2 ? 15 : 13) : 10}" stroke="currentColor" stroke-width="${i % 4 ? 0.6 : 1.6}"/>`,
).join('');
const water = p(
  'M17 73H42M33 78h26m-6 5h-5m25-1h14m-39-2h33m12-1h14m8-4h16m-5-5h19M78 86h20M73 91h6m-16-6h8m38-5h8m-96-2h7',
  'none',
  mist,
);
const boat = `
  ${p('M74 62V21h3v41z', gold, coast)}
  ${p('M76 25h25v-3m-3 3v9', 'none', gold, 2)}
  ${p('M92 34h12l-2 12h-8z', chalk, coast)}
  ${p('M89 34l9-6 9 6zm4 12h10l-5 4z', rust, coast)}
  ${p('M24 50q39 12 112 5l-16 18H52Q33 65 24 50', rust, coast, 2.7)}
  ${p('M24 50q50-12 112 5-58 14-112-5', wine, gold, 2)}
  ${p('M44 50l26-2 3 8-22-1zM83 50l22 2-3 5H85z', gold, coast)}
  ${p('M38 61q31 13 91 1M35 58q30 14 95 1', 'none', chalk, 1.2)}
  ${o(109, 61, 8, wine, coast, 4)} ${o(109, 61, 6.1, coast, chalk, 3.85)}
  ${p('M101 61h4m8 0h4m-8-8v4m0 8v4', 'none', rust, 3)}
  ${water}`;

const parcels = `
  ${p('M16 76h128m-122 4h116', 'none', mist)}
  ${[49, 111].map((x) => o(x, 69, 8, coast, gold, 2.2) + o(x, 69, 4, rust) + o(x, 69, 1.9, coast)).join('')}
  ${p('M32 58h95v7H32zM123 58V21h5v37z', gold, coast, 2)}
  ${p('M35 61h88', 'none', rust, 1.6)}
  ${o(126, 19, 4, chalk, coast)}
  ${p('M117 58H81V46h36z', rust, coast)} ${p('M115 46H86V32h29z', mist, coast)}
  ${p('M82 33l-1-11 33-4 1 11z', gold, coast)}
  ${p('M99 59V47m-7-13v11m8-23 1 8M92 52h-7m15-13h8', 'none', chalk, 2.8)}
  ${p('M36 58h40l-6-20H47z', mist, coast)} ${p('M48 53v6h22v-6M59 53v5', wine, coast, 2)}
  ${p('M34 36l10 11 7-7-13-7', rust, coast)} ${o(34, 32, 5, gold, coast)}
  ${p('M58 42V53m-12-7 8 2-2-5m7 0 9 4', 'none', gold, 2)}
  ${[43, 74].map((x) => o(x, 28, 8, rust, wine, 1.8) + o(x, 28, 4.5, gold, wine, 1.25)).join('')}
  ${o(58, 32, 13, gold, coast, 1.7)}
  ${p('M45 26c3-17 23-17 26 0zm0 0h27l-4 4H48z', rust, coast, 2)}
  ${o(58, 21, 2, chalk)} ${o(58, 37, 6, chalk)} ${o(58, 35, 2.1, wine)} ${o(51, 32, 1.8, wine)} ${o(65, 32, 1.8, wine)}`;

const clock = `
  ${p('M30 67h100v5H30zM36 40v26m88-26v26M24 54h22m69 0h21', 'none', gold, 2.5)}
  ${p('M23 52l12-18 11 18zm90 0 11-18 12 18z', rust, coast)}
  ${p('M46 76V25h68v51z', wine, coast, 2)}
  ${o(80, 48, 33, coast, gold, 2.5)} ${o(80, 48, 29, chalk, rust, 1.8)}
  ${Array.from({ length: 60 }, (_, i) => `<path transform="rotate(${i * 6} 80 48)" d="M80 ${i % 5 ? 23 : 27}V21" stroke="${wine}" stroke-width="${i % 5 ? 0.65 : 2.48}"/>`).join('')}
  ${p('M87 51L60 40m20 8L66 37', 'none', wine, 3.2)}
  ${o(80, 48, 3.5, wine)}
  ${p('M44 77h72v9H44z', rust, coast)}
  <text x="80" y="84" text-anchor="middle" font-size="7.9" font-family="Georgia,serif" font-weight="bold" letter-spacing="2" fill="${chalk}">ALDERWICK</text>`;
const portrait = `
  ${p('M52 72q28 34 57 0l-6-23H57z', gold, coast)}
  ${p('M57 58q-5 20 37 18l12 16 7-8-7-20z', rust, coast)}
  ${o(80, 47, 26, gold, coast, 2)}
  ${[69, 91].map((x) => o(x, 48, 13, chalk) + o(x, 46, 10.5, coast, wine) + o(x - 3.5, 42, 2.7, '#fffaf2') + o(x + 4, 48, 1.3, chalk)).join('')}
  ${p('M74 53q6-10 12 0l-6 6z', rust, coast)}
  ${p('M56 33l-9-12q24-15 65-6l-7 19z', coast, gold, 2)}
  ${p('M55 32h52q-19 12-52 2z', wine, coast, 1.7)}
  ${p('M60 22l19 3 20-3m-36 4 17 2 16-2', 'none', gold, 1.7)}
  ${o(80, 25, 6.5, rust, gold, 1.7)} ${o(80, 25, 2.25, chalk)}`;
const letter = `
  ${p('M27 44h27m-20 5h23m-32 5h40m50-4h19m-8-4h12', 'none', mist)}
  <g transform="rotate(-9 80 50)">
  ${p('M46 31h68v42H46z', chalk, coast, 2.1)}
  ${p('M46 73l34-28 34 28M46 31l34 26 34-26', gold, wine)}
  ${o(80, 54, 8.5, rust, wine)}<text x="80" y="58" font-size="13" font-family="Georgia,serif" text-anchor="middle" fill="${chalk}">?</text></g>`;
const colours = ['#154858', '#5a2d36', '#15384f', '#105149', '#334954'];

export function engraving(index: Subject, locked = false) {
  const die = locked ? 4 : index;
  return `<svg viewBox="0 0 160 100" aria-hidden="true" class="die-cut" stroke-linejoin="round" stroke-linecap="round">
    <path d="M0 0H160V100H0Z" fill="${colours[die]}"/>
    ${ends}
    <g opacity=".53">${rays}</g>
    ${o(80, 51, 32, coast, gold, 0.81)}
    ${[boat, parcels, clock, portrait, letter][die]}
  </svg>`;
}

export function postage(index: Subject) {
  const routes = ['FERRY', 'PARCEL POST', 'RAIL', 'SPECIAL'];
  return `<div class="sort-stamp">${engraving(index)}<span>${routes[index]} <b>13</b></span></div>
    <svg class="postmark" viewBox="0 0 127 67" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.48">
    <circle cx="34" cy="34" r="30"/><circle cx="34" cy="34" r="27"/>
    <circle cx="34" cy="34" r="18"/>
    <path d="M6 24H62M6 45H62M27 15h14M27 52h14M6 31h6m-6 5h6m43-5h6m-6 5h6"/>
    <g fill="currentColor" stroke="none" font-family="monospace" font-weight="bold" text-anchor="middle">
    <text x="34" y="33" font-size="8.6">WAYPOINT</text><text x="34" y="42" font-size="8.8">00.13</text></g>
    ${[22, 30, 38, 46].map((y) => p('M67 ' + y + 'c16-14 36 14 56 0', 'none', 'currentColor', 2.6)).join('')}
    </svg>`;
}
