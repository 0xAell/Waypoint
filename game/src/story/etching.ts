// Six inks, applied in the order a printer would use. The rolled edges of
// the plan are pictorial. The town between them is a survey of the actual
// quays, with the steps, district limits and bridges at their walking positions.
import { crossings, waterside, width } from '../inside/quays';
import { chapters, type Spot } from './route';

export const sheet = { width: 420, height: 552 };
const h = 7.045,
  w = 9.42;
export const east = (x: number) => 210 + x * w;
export const south = (z: number) => 34 + (z + 60) * h;
// The seats and the winding arcade are shown in a short break in the scale.
export function plot({ x, z }: Spot) {
  return z > 7.37 ? [210, 509 + Math.min(1, (z - 7.37) / 18) * 21] : [east(x), south(z)];
}
const paper = '#ffebba';
const ink = '#194755';
const blue = '#488988';
const red = '#b35337';
const gold = '#dda24e';

function tile(id: string, x: number, y: number, scale = 1, deg = 0) {
  return `<use href="#etch-${id}" transform="translate(${x} ${y}) rotate(${deg}) scale(${scale})"/>`;
}
function line(d: string, fill = 'none', width = 1.3, colour = ink) {
  return `<path d="${d}" fill="${fill}" stroke="${colour}" stroke-width="${width}"/>`;
}
function circle(x: number, y: number, r: number, fill = paper, colour = ink, width = 1.5) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${colour}" stroke-width="${width}"/>`;
}
function repeat(count: number, draw: (i: number) => string) {
  return Array.from({ length: count }, (_, i) => draw(i)).join('');
}
function layers(...paths: string[]) {
  return paths.join('');
}

const cuts = `<defs>
  <pattern id="etch-wake" width="21" height="12" patternUnits="userSpaceOnUse">
    <path d="M2 2h8m0 6h6m2 0h1" stroke="#ebebbc" stroke-width=".9"/>
  </pattern>
  <pattern id="etch-floor" width="13" height="9" patternUnits="userSpaceOnUse">
    <path d="M0 .3h13M0 5h13M3 .2V5M10 5v4" stroke="#765738" stroke-opacity=".25" stroke-width=".6"/>
  </pattern>
  <pattern id="etch-hills" width="5" height="5" patternUnits="userSpaceOnUse">
    <path d="M-1 1 1-1M-1 6 6-1M4 6 6 4" stroke="${blue}" stroke-opacity=".39" stroke-width=".93"/>
  </pattern>
  <pattern id="etch-rails" width="7" height="7" patternUnits="userSpaceOnUse">
    <path d="M1 0v7M4.5 0v7" stroke="#956435" stroke-width="1"/>
  </pattern>
  <pattern id="etch-grain" width="28" height="31" patternUnits="userSpaceOnUse">
    <path d="M4 4h.4M16 3h1M7 16h.4M14 20h.3M19 13h.6M9 28h1M24 27h.3" stroke="#754d36" stroke-width="1.2" opacity=".2"/>
  </pattern>
  <linearGradient id="etch-water" x1="0" x2="1" y1="0" y2="0">
    <stop stop-color="#388280"/><stop offset=".22" stop-color="#80b4a9"/><stop offset=".74" stop-color="#80b4a9"/><stop offset="1" stop-color="#388280"/>
  </linearGradient>
  <linearGradient id="etch-pier" x1="0" x2="1" y1="0" y2="0">
    <stop stop-color="#d5af70"/><stop offset=".2" stop-color="#f5dda4"/><stop offset=".75" stop-color="#ffecc0"/><stop offset="1" stop-color="#e6c782"/>
  </linearGradient>
  <g id="etch-spruce">
    ${line('M0-27 -6-14h2l-5 9h4l-1 3H7L5-6h4l-6-9h3Z', blue)}
    ${line('M0-22V1M0-7l5-2M0-12l-3-2')}
    ${line('M-1-15l-3 3m3 3-4 4', 'none', 0.9, paper)}
  </g>
  <g id="etch-window">
    ${line('M0 0v-6a3 3 0 0 1 6 0v6z', ink)}
    ${line('M2-5v3', 'none', 1, paper)}
  </g>
  <g id="etch-bird">
    ${line('M-9-2q5-2 9 3 3-7 9-5', 'none', 1.8)}
  </g>
  <g id="etch-lantern">
    ${line('M0 0v4m0 12v6M-4 7l2-3h4l2 3-1 7-3 2-3-2ZM-5 7H5', gold)}
  </g>
  <g id="etch-swell">
    ${line('M-27 0q5 3 9 0 4 3 9 0 4 3 9 0 4 3 9 0 4 3 9 0 4 3 9 0', 'none', 1, ink)}
  </g>
  <g id="etch-house">
    ${line('M0 0v-19h22V0Z', paper)}
    ${line('M0-18h22v3H0zM10 0v-8h4v8z', gold, 0.8)}
    ${line('M2-19v-12h4v7M-3-19l9-11h10l9 11Z', red)}
    ${line('M-3-19h28m-20-3h14M3-3h3m11 0h2', 'none', 0.8)}
    ${repeat(3, (i) => tile('window', 3 + i * 6, -9, 0.65))}
  </g>
  <g id="etch-face">
    ${circle(0, 0, 12, gold)}${circle(0, 0, 9, paper)}
    ${repeat(12, (i) => `<path d="M0 -8v1" stroke="${ink}" transform="rotate(${i * 30})"/>`)}
    ${line('M0-5V0L5 1', 'none', 1.7)}${circle(0, 0, 1.1, red, red)}
  </g>
  <g id="etch-crossing">
    ${line('M-40-10H40V13H-40Z', '#9d6945')}
    ${line('M-39-10H39V10H-39Z', '#efba6b')}
    ${line('M-38-8H38V8H-38Z', 'url(#etch-rails)', 0.8)}
    ${[-34, 34].map((x) => [-10, 10].map((y) => circle(x, y, 2, gold)).join('')).join('')}
  </g>
  <g id="etch-market">
    ${line('M0 1h42M5 0v-35h32V0zm4 0v-18h8V0zm13-7v-12h11V-7Z', paper)}
    ${line('M0-24l6-11h30l6 11Z', paper)}
    ${repeat(7, (i) => line(`M${6 * i}-24v3q3 5 6 0v-3Z`, i % 2 ? paper : red, 1))}
    ${repeat(4, (i) => line(`M${12 * i}-24l${6 - i * 2} -11h4l${-4 + i * 2} 11Z`, red, 0.7))}
    ${line('M20-6h15M6-38h29', 'none', 2)}
  </g>
</defs>`;

function row(x: number, y: number, count: number, scale: number) {
  return repeat(count, (i) => tile('house', x + i * 21 * scale, y, scale * (0.92 + Math.cos(i * 1.61) * 0.14)));
}
function grove(x: number, y: number, count: number, scale: number) {
  return repeat(count, (i) =>
    tile('spruce', x + i * 11 * scale, y + Math.sin(i * 3.61) * 3, scale * (0.78 + Math.sin(i * 1.77) * 0.31)),
  );
}

function station() {
  return layers(
    line('M65 68h282L285 42 256 28H152Z', '#b5bb8f', 1, blue),
    grove(103, 52, 12, 0.76),
    grove(248, 53, 9, 0.73),
    line('M135 45h150v21H135Z', paper),
    repeat(4, (i) => tile('window', 143 + 12 * i, 60, 1.25)),
    repeat(4, (i) => tile('window', 232 + 12 * i, 60, 1.25)),
    line('M127 45l15-15h136l15 15Z', red),
    line('M133 43h154m-150-5h145M145 33h130', 'none', 1, '#6f3a30'),
    line('M183 66V36l27-19 27 19v30Z', paper),
    line('M176 37l34-23 34 23-5 3-29-20-29 20Z', ink),
    line('M210 16V6m1 0h14l-3 3 3 3h-14Z', red),
    line('M193 66V45a17 17 0 0 1 34 0v21Z', ink),
    line('M130 66h160m-167 3h174', 'none', 1.8),
    circle(210, 29, 4, gold),
    tile('bird', 89, 37, 0.8),
    tile('bird', 75, 46, 0.53),
  );
}

function foundry() {
  return layers(
    line('M5 143l31-26 16 7 33-24 4 73H5Z', '#cad2a9', 1, blue),
    line('M5 143l31-26 16 7 33-24 4 73H5Z', 'url(#etch-hills)', 0.75, blue),
    line('M29 106Q21 101 27 95Q18 95 15 89C0 61 39 64 51 57Q53 71 29 76C9 79 46 90 29 106', paper, 1.3, blue),
    line('M34 67q-34 11-8 21M60 112q-1-8-7-8-18-3-10-15m7 9q-5-4 0-8', 'none', 1.3, blue),
    line('M21 164l5-61h7l3 61Zm31 0 4-56h7l4 56Z', red),
    line('M25 111h9m-10 7h10m21-2h9m-9 8h9', 'none', 3.4, paper),
    line('M23 103h13m17 5h13', 'none', 2.5),
    line('M15 168v-29l19-11v11l20-11v11l20-11v40Z', gold),
    line('M14 139l21-12v11l20-11v11l20-11', 'none', 2),
    repeat(5, (i) => tile('window', 21 + i * 10.6, 152, 1.05)),
    line('M12 169h71m-67 4h60M21 159h19v8H21zm25 9v-9h20v9Z', red),
    grove(16, 184, 5, 0.78),
    grove(52, 192, 4, 0.84),
  );
}
function theatre() {
  return layers(
    grove(345, 139, 7, 0.95),
    line('M333 166h78v-24h-78Z', paper),
    line('M331 141l4-10h72l5 10Z', red),
    line('M352 136v-10a20 20 0 1 1 39 0v10Z', blue),
    line('M371 107v-14m-13 36q13-46 26 0M351 122h40'),
    circle(371, 99, 2, gold),
    line('M346 142l25-16 25 16v3h-50z', gold),
    line('M351 142l20-12 20 12Z', paper, 0.8),
    repeat(5, (i) => line(`M${350 + i * 9} 145h5v21h-5z`, paper, 1.25)),
    line('M333 167h78m-73 3h67m-55 3h43', 'none', 1.8),
    tile('bird', 397, 78, 0.7),
    tile('bird', 390, 88, 0.5),
    tile('window', 338, 157, 0.94),
    tile('window', 399, 157, 0.94),
    circle(371, 138, 2, red),
    line('M332 184q38 22 80-2', 'none', 1.3),
    repeat(5, (i) => tile('lantern', 346 + i * 13, 190 + 3.5 * Math.sin(i * 0.78) - i * 0.6, 0.73)),
  );
}

function light() {
  return layers(
    line('M6 223l46 33-46-15ZM43 256l44-34v17Z', '#f5d280', 0.8, '#c4873a'),
    line('M4 318q26-19 41-9t32 1l21 2v31H4Z', '#98bab2', 1, blue),
    line('M12 308l20-10 21-1 22 12H12Z', '#86a694'),
    line('M31 300l6-39h12l7 39Z', paper),
    line('M36 271h14l1 6H35ZM33 286h20l1 6H32Z', red, 1),
    line('M32 263v-3h22v3zm4-3v-10h14v10Zm-3-10 10-7 10 7Z', gold),
    line('M43 244v-5m-3 13v8m6-8v8m-5 39v-4q3-5 6 0v4'),
    tile('house', 54, 304, 0.62),
    tile('bird', 15, 277, 0.73),
    tile('bird', 68, 269, 0.57),
    tile('swell', 37, 318, 0.89),
    tile('swell', 51, 325, 0.9),
    tile('swell', 29, 331, 0.67),
  );
}
function leviathan() {
  return `<g transform="translate(366 289) rotate(-17)">
    ${line('M-26 8C-46-9-28-29-9-28 6-29 8-18 14-8 22 5 34 7 41-4 37-9 34-16 39-21 42-17 44-16 46-12 52-18 57-16 61-15 59-10 54-6 47-6 42 17 3 22-12 14Z', blue, 1.8)}
    ${line('M-32-2Q-21 6-6-1Q10 11 31 9C12 23-28 17-32-2Z', paper)}
    ${line('M-27 4q22 10 38 8m-31-9q10 5 19 5m-12-6 4 2', 'none', 0.9, ink)}
    ${line('M-5-3Q4 0 12 17Q-1 15-7 5', blue, 1.8)}
    ${circle(-15, -7, 2.3, ink)}${circle(-14.4, -7.3, 0.7, paper, paper, 0.6)}
    ${line('M-10-28Q-10-44 0-42M-10-28Q-20-43-26-37m10 7-8-2m21-1 7-4', 'none', 1.8, blue)}
    ${line('M-24-21q8-5 13-4m4 2 4 1', 'none', 1.3, paper)}
    ${circle(3, -43, 1.5, blue, blue, 0.6)}${circle(-28, -35, 1, blue, blue, 0.6)}
  </g>
  ${tile('swell', 367, 320, 1.21)}${tile('swell', 382, 328, 0.79)}${tile('swell', 359, 336, 0.67)}`;
}
function market() {
  return layers(
    row(10, 454, 4, 0.84),
    line('M23 458h34v-64H23Z', gold),
    line('M26 455v-48h28v48ZM23 417h34v5H23zM21 392h38v6H21Z', paper),
    line('M20 392l14-18 6-15 6 15 14 18Z', red),
    line('M40 359v-10m0 1h12l-5 3 5 3H40Z', red),
    line('M33 389l7-22 7 22M24 420h32'),
    tile('face', 40, 405, 0.97),
    tile('window', 30, 439, 1.15),
    tile('window', 43, 439, 1.15),
    line('M18 457h44M12 460h55', 'none', 1.8),
    tile('market', 42, 469, 0.98),
    tile('market', 6, 477, 0.91),
    grove(349, 412, 6, 1),
    row(345, 437, 3, 0.91),
    tile('market', 332, 461, 0.89),
    tile('market', 365, 465, 1.07),
    line('M337 366q24 29 76 0', 'none', 1),
    repeat(7, (i) => line(`M${341 + i * 10} ${371 + 10 * Math.sin(i * 0.47)}l4 10 3-10z`, i % 2 ? blue : red, 1)),
    tile('bird', 389, 492, 0.87),
    tile('bird', 370, 500, 0.59),
  );
}

function compass() {
  return `<g transform="translate(369 44)">
    ${circle(0, 0, 19, 'none', ink, 0.8)}${circle(0, 0, 16, 'none', ink, 0.8)}
    ${repeat(4, (i) => `<g transform="rotate(${45 + 90 * i})">${line('M-3-2 0-19 3-2Z', blue, 0.8)}</g>`)}
    ${repeat(4, (i) => `<g transform="rotate(${90 * i})">${line('M-4-3 0-24 4-3Z', paper, 0.86)}${line('M-4-3 0-24V0Z', i ? ink : red, 0.7)}</g>`)}
    ${circle(0, 0, 3, gold)}
    <text x="0" y="-26" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="800" font-size="11" fill="${ink}">N</text>
    </g>`;
}

function pavement() {
  const edge = east(-width),
    face = east(-waterside),
    span = 2 * w * waterside;
  const far = south(-54.1),
    close = south(-2);
  const blocks = [south(-60.2), ...chapters.map((c) => south(c.end)).reverse(), south(7.37)];
  return `<path d="M${edge} ${blocks[0]}h${width * 2 * w}V${blocks[4]}H${edge}Z" fill="#ead098"/>
    ${['#eddcb6', '#ecbe92', '#efd29c', '#eddca6'].map((fill, i) => `<rect x="${edge}" y="${blocks[i]}" width="${width * 2 * w}" height="${blocks[i + 1] - blocks[i]}" fill="${fill}"/>`).join('')}
    <rect x="${edge}" y="${blocks[0]}" width="${width * 2 * w}" height="${blocks[4] - blocks[0]}" fill="url(#etch-floor)" opacity=".64"/>
    ${[-1, 1]
      .map(
        (s) => `<g transform="translate(210 0) scale(${s} 1)">
      <path d="M30 70h82v438H30V70Z" fill="url(#etch-pier)" opacity=".48"/>
      <path d="M120 38v467H7m109-5V67M36 86v348" fill="none" stroke="#744832" stroke-width="1.4"/>
      <path d="M124 46v458M108 93v381M43 89v352" stroke="#916039" stroke-width="1.2" stroke-dasharray="2 4"/>
      ${[1.7, -10, -18, -27.4, -39, -48, -55.764].map((z) => `<g transform="translate(115 ${south(z)})">${circle(0, 0, 5, blue, ink, 0.92)}${circle(-1, -1, 2.2, paper, blue, 0.7)}</g>`).join('')}
    </g>`,
      )
      .join('')}
    <rect x="${face}" y="${far}" width="${span}" height="${close - far}" rx="3" fill="url(#etch-water)" stroke="${ink}" stroke-width="2.13"/>
    <rect x="${face}" y="${far}" width="${span}" height="${close - far}" fill="url(#etch-wake)" stroke="#ffdc8a" opacity=".82"/>
    ${[-1, 1].map((s) => [5, -6, -14.9, -25, -35, -46, -54.5].map((z) => circle(east(s * 3.7), south(z), 3.4, gold, ink, 0.94)).join('')).join('')}
    ${blocks
      .slice(1, -1)
      .map((y) => `<path d="M86 ${y}h94m60 0h94" stroke="#926237" stroke-dasharray="2 3" stroke-width="1.2"/>`)
      .join('')}
    ${station()}`;
}

// The intaglio plate is static. Keep a single copy between journal visits.
let printed = '';
function plate() {
  return `${cuts}
  <rect width="420" height="552" fill="#ecd69e"/>
  <rect x="4" y="4" width="412" height="544" fill="${paper}" />
  <path d="M4 65Q17 35 41 51T116 19H310Q360 97 416 86V369Q383 335 331 378H87Q39 346 4 367Z" fill="#c8c89e"/>
  <path d="M4 64Q63 44 90 84T179 53H327L416 98V348L322 317V97H93V354L4 337Z" fill="url(#etch-hills)"/>
  <path d="M8 202Q41 218 115 198V357Q65 333 4 352V198Z M317 237Q377 206 415 222V344L340 350Z" fill="${paper}"/>
  ${foundry()}${theatre()}${light()}${leviathan()}${market()}${compass()}
  ${grove(43, 58, 4, 0.78)}${grove(76, 219, 3, 1)}
  ${grove(317, 346, 4, 1.08)}${grove(27, 516, 8, 1.16)}
  ${pavement()}
  <rect width="420" height="552" fill="url(#etch-grain)"/>
  ${line('M197 501v31h26v-31', gold, 1)}
  ${line('M205 504v26m10-26v26', 'none', 1.5)}
  ${line('M196 511l23-4m-23 8 23-4', 'none', 2.25, paper)}
  <g fill="${ink}" font-family="Fraunces, Georgia, serif" font-weight="640">
    <text x="17" y="28" font-size="15" letter-spacing="1">Alderwick</text>
    <text x="19" y="538" font-size="12" letter-spacing="1.4">WEST QUAY</text>
    <text x="402" y="538" font-size="12" text-anchor="end" letter-spacing="1.4">EAST QUAY</text>
  </g>
  <path d="M4 4h412v544H4Z M8 8h404v536H8Z" fill="none" stroke="${ink}" stroke-width="1.15" opacity=".73" />
  ${[
    [8, 8],
    [412, 8],
    [8, 544],
    [412, 544],
  ]
    .map(([x, y]) => circle(x, y, 3.3, gold, ink, 1.13))
    .join('')}`;
}
export function harbour(joined: boolean) {
  if (!printed) printed = plate();
  return `<svg class="harbour" viewBox="0 0 420 552" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round">
  ${printed}
  ${joined ? line('M200 74h20v368h-20Z', '#efba6b', 2) + line('M202 74h16v368h-16Z', 'url(#etch-floor)', 1) : ''}
  ${crossings.map((z) => tile('crossing', 210, south(z))).join('')}
  <path class="chalk-border"/><path class="chalk-line"/>
  </svg>`;
}

// The fare office used the engraver's original plates again at the
// three ticket punches. Their little cuts match the map on the next leaf.
export const stampBlock = () => `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${cuts}</svg>`;
let dies: string[] | undefined;
export function districtCut(index: number) {
  dies ??= [
    `<g transform="translate(36 -251) scale(.737)">${market()}</g>`,
    `<g transform="translate(21 -229) scale(1.02)">${light()}</g>`,
    `<g transform="translate(29 -47) scale(.775)">${foundry()}</g>`,
  ];
  return `<svg viewBox="0 0 130 96" class="block-print" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round">
    ${circle(64, 43, 34, '#f4d286', '#d39252', 0.8)}
    ${line('M12 79h106M24 82h82M55 87h18', 'none', 1.42)}
    ${tile('bird', 19, 34, 0.99)}${tile('bird', 29, 26, 0.51)}${tile('bird', 109, 42, 0.76)}
    ${grove(22, 80, 4, 0.79)}${grove(85, 79, 3, 0.936)}
    ${dies[index]}
  </svg>`;
}
