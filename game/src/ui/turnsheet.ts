/** The city side of the folded timetable. Every stop, roadside check,
 * direction arrow and distance comes from the drivable spline. */
import { Rng } from '../core/math';
import type { Game } from '../game';
import { STOPS, type Route } from '../world/route';
import { stopArt, stopMark } from './woodcuts';

const width = 1080,
  height = 1040,
  left = -570,
  top = -592;
const num = (i: number) => String(i || STOPS.length).padStart(2, '0');
const next = (i: number) => (i + 1) % STOPS.length;
const step = (x: number) => x.toFixed(1);
const pct = (value: number, range: number) => ((value / range) * 100).toFixed(3) + '%';
const dist = (d: number) => (d >= 1000 ? (d / 1000).toFixed(2) + ' km' : Math.round(d) + ' m');
function point(p: { x: number; z: number }) {
  return step(p.x) + ',' + step(p.z);
}
const label = [
  'Wait for the last case to come aboard before you pull away.',
  'Let the back wheels clear the corner. The square has a second sharp turn.',
  'Watch for the drain covers outside the stalls. Gus has a thing for them.',
  'Pull right before the bend. The next stop is at the foot of the bridge.',
  'The bridge climbs quickly. Keep an eye on the downhill speed.',
  'Ease off before the left turn. The lantern is visible across the bay.',
  'The trees are thick here. Look for the little roof of the shelter.',
  'Take the bends gently. The cottage likes to keep up.',
  'A good place to brake early. There’s a long descent to the cemetery.',
  'Roll past the chapel quietly. The night shift is still at work.',
  'Mind the last two junctions. Both can stop you on the way home.',
];
// Registration offsets for the eleven engraved blocks. The numbered
// circles stay on the real route even where we move a building aside.
const marks = [
  [-220, 371, 1.26],
  [-142, 205, 0.95],
  [110, 284, 1.07],
  [286, 279, 1.09],
  [292, 8, 0.95],
  [401, -500, 1.19],
  [134, -514, 1.14],
  [-119, -509, 1.01],
  [-401, -443, 1.27],
  [-323, -227, 1.15],
  [-305, 68, 1.05],
];
const paper = '#ffecc4',
  blue = '#214b52',
  red = '#b0432c';
const grid = `<defs>
 <pattern id="survey-wave" width="62" height="40" patternUnits="userSpaceOnUse">
  <path d="M0 9q7 7 15 0q7 7 15 0m1 20q7 7 15 0q7 7 15 0" stroke="#e2f1da" fill="none" stroke-width="3" opacity=".37"/>
 </pattern>
 <pattern id="survey-town" width="152" height="119" patternUnits="userSpaceOnUse" patternTransform="rotate(-3)">
   <path d="M14 9h64v36H14zM95 9h45v36H95zM14 64h39v44H14zM67 64h73v44H67z" fill="#dba865" stroke="#996045" stroke-width="2.4"/>
   <path d="M31 19h33v17H31zM108 20h19v16h-19zM26 74h14v24H26zM85 73h40v24H85z" fill="#f4d084"/>
 </pattern>
 <g id="survey-pine" stroke-linejoin="round">
   <path d="M0 3v-18" stroke="#5f5c30" stroke-width="5"/>
   <path d="M-12 -5L-6 -15L-10 -15L-4 -24H-8L0 -42L8 -24H4L10 -15H6L12 -5Q1 -1 -12 -5Z" stroke="#1d4c49" stroke-width="1.4" fill="#50826b"/>
   <path d="M-8 -8L-4 -13M-4 -18L-1 -21M-3 -26L0 -33" stroke="#bed695" stroke-width="1.8"/>
 </g>
 <g id="survey-peak">
   <path d="M-45 0L-4 -57L7 -47L43 0" fill="#a6ae77" stroke="#527567" stroke-width="2"/>
   <path d="M-25 -27L-4 -56L7 -46L21 -27L10 -31L3 -27L-3 -39L-13 -31Z" fill="${paper}"/>
   <path d="M1 -20L7 -28M7 -16L13 -24M14 -11L19 -18M-34 -1H34" fill="none" stroke="#527567" stroke-width="2"/>
 </g>
 <g id="survey-check">
   <path d="M0 -14L14 0L0 14L-14 0Z" fill="#f1b44c" stroke="${blue}" stroke-width="3"/>
 </g>
 <g id="survey-traffic">
  <rect x="-9" y="-17" width="18" height="34" rx="5" fill="${blue}" stroke="${paper}" stroke-width="1.5"/>
  <circle r="4" cy="-7" fill="#ff7957"/><circle r="4" cy="6" fill="#88d4ad"/>
 </g>
 <g id="survey-boat" stroke="${blue}" stroke-linejoin="round" stroke-width="2.4">
   <path d="M0 -46V-7H-21L-3 -39V-8M4 -32L17 -10H4Z" fill="${paper}"/>
   <path d="M-30 -6H26L19 1H-23Z" fill="#af5035"/>
   <path d="M-28 5H-5M3 5H14" fill="none"/>
 </g>
</defs>`;

function terrain() {
  const coast =
    'M440 -610L464 -410L449 -337L388 -326L366 -343L313 -330L269 -296L241 -209L265 -160L243 -127L253 -33L242 25L269 77L358 72L423 96L461 78L453 234L457 460H555V-615Z';
  const pine = new Rng(135);
  let forest = '';
  // Etched clumps of trees, not a uniform scatter.
  for (const [cx, cy, count, r] of [
    [-329, -322, 31, 62],
    [-228, -235, 39, 91],
    [-92, -294, 41, 94],
    [97, -274, 49, 100],
    [199, -193, 21, 64],
    [-444, -46, 15, 51],
    [142, 38, 26, 87],
    [-240, 35, 21, 58],
    [-362, -59, 18, 41],
  ]) {
    const p = Array.from({ length: count }, () => {
      const angle = pine.range(0, 6.28),
        d = r * Math.sqrt(pine.next());
      return [Math.round(cx + Math.sin(angle) * d), Math.round(cy + Math.cos(angle) * d), pine.range(0.65, 1.21)];
    });
    for (const [x, y, s] of p.sort((a, b) => a[1] - b[1])) {
      forest += `<use href="#survey-pine" transform="translate(${x} ${y}) scale(${s.toFixed(2)})"/>`;
    }
  }
  return `<path d="M-580 -609H531V481H-580Z" fill="#f7deb0"/>
    <path d="M-586 -601H471L459 -203Q239 -252 201 -83T-100 -24T-588 47Z" fill="#b9c489"/>
    <path d="M-570 -287Q-283 -251 -215 -336T12 -351T448 -439V-630H-610Z" fill="#95ac7c"/>
    <path d="M-564 112L40 87L165 97L214 70L394 120L493 202V459H-572Z" fill="url(#survey-town)" opacity=".45"/>
    <path d="M-488 -590L-411 440M-320 -590L-278 445M-23 -590L-30 455M211 -592L251 441M-580 -505L551 -522M-575 -201L505 -200M-575 97L501 78M-565 322L505 320"
     fill="none" stroke="#6e5d3b" stroke-width="1.5" stroke-dasharray="9 8" opacity=".37"/>
    ${Array.from({ length: 14 }, (_, i) => `<use href="#survey-peak" transform="translate(${-558 + i * 66} ${-494 + pine.int(-30, 15)}) scale(${step(pine.range(1, 1.8))})"/>`).join('')}
    ${forest}
    <path d="${coast}" fill="#72acaa" stroke="#faf0cd" stroke-width="12" stroke-linejoin="round"/>
    <path d="${coast}" fill="url(#survey-wave)" stroke="#327075" stroke-width="3.5"/>
    <path d="M366 62L366 -319M384 62L384 -319" stroke="${blue}" stroke-width="8"/>
    <path d="M347 36L404 36M347 -290L404 -290M347 -270L404 -270M347 16L404 16" stroke="${blue}" stroke-width="5"/>
    <use href="#survey-boat" transform="translate(305 -193) scale(1.13)"/>
    <use href="#survey-boat" transform="translate(437 -104) scale(.71)"/>
    <path d="M265 -119q19 -5 29 8q2 -18 20 -18M295 -82q13 -5 21 3q5 -14 16 -15" stroke="${blue}" fill="none" stroke-width="4"/>
    <path d="M-224 329V481M-245 329V481" stroke="${blue}" stroke-width="6"/>
    <path d="M-235 341V480" stroke="${blue}" stroke-width="31" stroke-dasharray="4 12"/>
    <path d="M-489 -440L-510 -505L-530 -440L-510 -451Z" fill="${paper}" stroke="${blue}" stroke-width="4"/>
    <path d="M-510 -505V-451L-489 -440Z" fill="${blue}"/>
    <text x="-510" y="-516" text-anchor="middle" font-size="30" fill="${blue}">N</text>
    <path d="M15 387H215" stroke="${blue}" stroke-width="5"/>
    <path d="M15 374V397M115 379V397M215 374V397" stroke="${blue}" stroke-width="4"/>
    <text x="239" y="397" fill="${blue}" font-size="29">200 m</text>`;
}
function type() {
  return `<g transform="translate(-60 -64)" fill="${blue}" text-anchor="middle">
   <path d="M-173 -30Q-165 -48 -143 -51L-56 -52Q0 -129 56 -52L143 -51Q165 -48 173 -30V42L144 42L144 56L-144 56L-144 42L-173 42Z"
    fill="${paper}" stroke="${blue}" stroke-width="4"/>
   <path d="M-158 -27H-118M118 -27H158M-155 -20H-122M122 -20H155" stroke="${red}" stroke-width="4"/>
   <text y="-15" font-size="27" letter-spacing="4">WAYPOINT</text>
   <text y="35" font-family="Fraunces,Georgia,serif" font-size="52" font-weight="655">Alderwick</text>
   <circle r="24" cy="-63" fill="${red}" stroke="${paper}" stroke-width="3"/>
   <text y="-54" fill="${paper}" font-size="28">13</text>
  </g>`;
}
function chart(route: Route) {
  const line = route.pts
    .filter((_, i) => i % 3 === 0)
    .map(point)
    .join(' ');
  const traffic = route.signals
    .map((s) => `<use href="#survey-traffic" transform="translate(${point(route.offset(s, 27))}) scale(1.18)"/>`)
    .join('');
  const cams = route.cameras
    .map((s) => `<use href="#survey-check" transform="translate(${point(route.offset(s, -25))}) scale(1.27)"/>`)
    .join('');
  const arrows = route.stops
    .map((before, i) => {
      const after = route.stops[next(i)],
        mid = before + route.wrap(after - before) * 0.5;
      const p = route.at(mid);
      return `<path d="M-9 -9L5 0L-9 9" fill="none" stroke="${paper}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" transform="translate(${point(p)}) rotate(${step((Math.atan2(p.tz, p.tx) * 180) / Math.PI)})"/>`;
    })
    .join('');
  return `${grid}${terrain()}${type()}${marks.map(([x, z, k], i) => `<g transform="translate(${x} ${z}) scale(${k}) translate(-60 -44)">${stopMark(i)}</g>`).join('')}
    <g stroke-linejoin="round" fill="none">
      <polygon points="${line}" stroke="${paper}" stroke-width="34"/>
      <polygon points="${line}" stroke="${blue}" stroke-width="22"/>
      <polygon points="${line}" stroke="#b74d32" stroke-width="15"/>
    </g>
    ${arrows}${cams}${traffic}
    <rect x="${left + 10}" y="${top + 10}" width="${width - 20}" height="${height - 20}" fill="none" stroke="${blue}" stroke-width="4"/>
    <rect x="${left + 17}" y="${top + 17}" width="${width - 34}" height="${height - 34}" fill="none" stroke="${blue}" stroke-width="2"/>`;
}

let printed: string | undefined;
function survey(g: Game, paused: boolean) {
  const r = g.route;
  const road = paused && (!g.freeDrive || !!g.tour);
  const home = r.wrap(r.stops[0] - 2.2);
  const from = paused ? r.wrap(g.s) : home;
  const distance = r.stops.map((s) => {
    const d = r.wrap(s - 2.2 - from);
    return d < 6.3 || d > r.length - 6.3 ? 0 : d;
  });
  const target = road ? g.leg % STOPS.length : distance.indexOf(Math.min(...distance));
  const open = road && g.phase === 'open';
  // A missed bay is a few metres behind the driver, not a loop away.
  if (road) {
    const remaining = g.tour?.remaining ?? r.delta(from, r.stops[target] - 2.2);
    if (open || Math.abs(remaining) < 6.3) distance[target] = 0;
    else if (g.tour || remaining > -40) distance[target] = remaining;
  }
  const here = paused ? (open ? 'Here' : road ? 'Next stop' : distance[target] ? 'Ahead' : 'Here') : 'Start';
  const badge = (n: number) =>
    distance[n] < 0 ? dist(-distance[n]) + ' back' : !distance[n] ? (target === n ? here : '0 m') : dist(distance[n]);
  return { distance, target, here, badge };
}
type Survey = ReturnType<typeof survey>;
function stopDetails(line: Survey, n: number) {
  const { target, badge, here, distance } = line;
  const heading = (target === n && distance[n] ? here + ' · ' : '') + badge(n);
  return `${stopArt(n)}<div><small>Stop ${num(n)} &ensp;/&ensp; ${heading}</small>
    <h3>${STOPS[n].name}</h3><p>${label[n]}</p></div>`;
}

function busPin(g: Game, target: number) {
  const road = g.route;
  const x = Math.max(left + 36, Math.min(left + width - 36, g.bus.x));
  const z = Math.max(top + 36, Math.min(top + height - 36, g.bus.z));
  const p = road.at(road.stops[target]);
  const a = road.stops.reduce(
    (near, s) => (Math.abs(road.delta(g.s, s)) < Math.abs(road.delta(g.s, near)) ? s : near),
    road.stops[target],
  );
  const closest = road.at(a);
  const marker = Math.hypot(x - closest.x, z - closest.z) < 83;
  const side = marker ? Math.min(1.56, Math.max(-1.56, Math.atan2(-closest.tz, closest.tx))) : 0;
  const mx = marker ? Math.round(closest.x + Math.sin(side) * 91) : x;
  const mz = marker ? Math.round(closest.z - Math.cos(side) * 91) : z;
  const anchor = `M${step(x)} ${step(z)}L${step(mx)} ${step(mz)}`;
  const d = road.wrap(road.stops[target] - 2.2 - g.s);
  let stretch = '';
  if ((!g.freeDrive || g.tour) && g.phase !== 'open' && d <= road.length * 0.55 && d > 6.3) {
    const n = Math.ceil(d / 4);
    const trip = Array.from({ length: n }, (_, k) => point(road.at(g.s + k * 4)));
    stretch = `<polyline points="${trip.join(' ')} ${point(p)}" fill="none" stroke="#ffca50" stroke-width="11" stroke-linejoin="round"/>`;
  }
  return `${stretch}
     ${marker ? `<path d="${anchor}" stroke="${paper}" stroke-width="12"/><path d="${anchor}" stroke="${blue}" stroke-width="6"/>` : ''}
     <g transform="translate(${step(mx)} ${step(mz)}) rotate(${step((-g.bus.yaw * 180) / Math.PI)})">
      <circle r="34" fill="#193953" stroke="${paper}" stroke-width="5"/>
      <path d="M0-26L20 21L0 12L-20 21Z" fill="#ffc049" stroke-linejoin="round"/>
     </g>`;
}

export function map(g: Game, paused: boolean) {
  const page = survey(g, paused);
  const { target, badge, here } = page;
  const stops = STOPS.map(({ name }, i) => {
    const p = g.route.at(g.route.stops[i]);
    return `<button type="button" class="survey-dot" data-station="${i}"
      style="left:${pct(p.x - left, width)};top:${pct(p.z - top, height)}"
      aria-label="Stop ${num(i)}, ${name}" aria-pressed="${target === i}"><b>${num(i)}</b></button>`;
  }).join('');
  const list = Array.from({ length: STOPS.length }, (_, k) => {
    const i = paused ? (target + k) % STOPS.length : (k + 1) % STOPS.length;
    return `<li><button type="button" data-station="${i}" aria-pressed="${target === i}"
      ${target === i ? 'aria-current="location"' : ''}><b>${num(i)}</b><span>${STOPS[i].name}</span><em>${target === i ? here : badge(i)}</em></button></li>`;
  }).join('');
  return `<section class="route-page" aria-label="Central Station loop">
    <div class="city-leaf">
      <div class="survey-paper">
        <svg class="route-map" viewBox="${left} ${top} ${width} ${height}" xmlns="http://www.w3.org/2000/svg" aria-label="Waypoint route and stop numbers" role="img">
          ${(printed ??= chart(g.route))}${paused ? busPin(g, target) : ''}
        </svg>
        ${stops}
      </div>
      <div class="survey-key">
        <span><i class="key-junction"></i>Traffic light</span><span><i class="key-box"></i>50 km/h camera</span>
        ${paused ? '<span><i class="key-bus"></i>You</span>' : ''}
      </div>
    </div>
    <div class="route-stub" aria-live="polite" aria-atomic="true">${stopDetails(page, target)}</div>
    <div class="city-directory">
      <div class="route-title"><b>11 stops · ${(g.route.length / 1000).toFixed(2)} km</b>
      <small>From ${paused ? 'the bus' : 'Central'}</small></div>
      <ol class="station-list">${list}</ol>
    </div>
  </section>`;
}
export function wireMap(root: HTMLElement, g: Game, paused: boolean) {
  const panel = root.querySelector<HTMLElement>('.route-stub')!;
  const page = survey(g, paused);
  const pins = root.querySelectorAll<HTMLButtonElement>('[data-station]');
  function select(i: number) {
    if (!STOPS[i]) return;
    for (const b of pins) b.setAttribute('aria-pressed', String(i === Number(b.dataset.station)));
    panel.innerHTML = stopDetails(page, i);
  }
  let last = page.target;
  for (const button of pins) {
    const i = Number(button.dataset.station);
    button.onfocus = () => {
      if (i !== last) {
        select(i);
        last = i;
      }
    };
    button.onclick = () => {
      if (i !== last) {
        select(i);
        last = i;
      }
      const r = panel.getBoundingClientRect(),
        view = root.getBoundingClientRect();
      if (r.bottom > view.bottom + 1 || r.top < view.top - 1) panel.scrollIntoView({ block: 'nearest' });
    };
  }
}
