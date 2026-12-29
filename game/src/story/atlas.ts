import { icon } from '../ui/glyphs';
import { finished } from '../news/editions';
import { rowFinch, rowMoss, rowNine, rowTwelve } from '../inside/layout';
import { halts, nearestHalt, usable } from '../inside/backStep';
import { emblem } from './parcelLine';
import { path, type Walker } from '../inside/quays';
import { address, readerText, stops, stopsText } from '../inside/reader';
import { paperSpot } from '../inside/timetable';
import { cast, nina, chapters, clippings, distance, type Passage, type Spot } from './route';
import { harbour, plot, sheet } from './etching';
import { seal } from './seals';

export const title = (n: number) => chapters[n]?.name ?? 'Alderwick Station';
export const openNote = (p: Passage, i: number) => !!clippings[i] && clippings[i].z >= (p.chapter?.end ?? -60.2);
export const pressAt = (p: Passage) => ({ x: 0.91, z: (p.chapter?.z ?? -55) - 1.07 });

interface Address {
  place: Spot;
  reach: number;
  name: string;
}

// The line on the paper and the walk through town share the same address
// book. In particular, you want to end up beside a press, not in its gears.
export function destination(p: Passage, code: string): Address | undefined {
  const [verb, arg] = code.split(':'),
    i = Number(arg);
  switch (verb) {
    case 'seat':
      return { place: rowTwelve, reach: 0.69, name: 'Row twelve' };
    case 'stand':
      if (usable(p.stage, i)) return { place: halts[i], reach: 0.21, name: 'Trolley · ' + halts[i].short };
      break;
    case 'quay':
      return { place: { x: 0, z: 4.35 }, reach: 0.38, name: 'Clock Market' };
    case 'gazette':
      return { place: rowFinch, reach: 0.43, name: 'Finch & Anchor' };
    case 'hatbox':
      return { place: rowNine, reach: 0.38, name: 'The wedding hat' };
    case 'moss':
      return { place: rowMoss, reach: 0.43, name: 'Half Fare' };
    case 'sheet':
      return { place: paperSpot, reach: 0.43, name: 'Row five' };
    case 'find':
      if (stops[i]) return { place: stops[i], reach: 0.43, name: stopsText[i] };
      break;
    case 'printer':
      return { place: nina, reach: 1.46, name: 'Nina’s print shop' };
    case 'press':
      if (p.ready) return { place: pressAt(p), reach: 1.39, name: 'Ticket press' };
      break;
    case 'go':
      if (cast[i] && Math.floor(i / 3) <= p.stage) return { place: cast[i], reach: 1.39, name: cast[i].name };
      break;
    case 'note':
      if (openNote(p, i) && !p.notes.has(i))
        return { place: clippings[i], reach: 0.63, name: 'Lost ticket ' + (i + 1) };
      break;
  }
}

function pin({ x, z }: Spot, dx = 0, dy = 0) {
  const [u, v] = plot({ x, z });
  return `style="left:${(100 * (u + dx)) / sheet.width}%;top:${(100 * (v + dy)) / sheet.height}%"`;
}
const nib = `<svg class="pip-nib" viewBox="-16 -16 32 32" aria-hidden="true">
  <path d="M0-15 12 11 0 6-12 11Z" stroke-linejoin="round" stroke="#fff2c9" stroke-width="3" fill="#114576"/>
  <path d="M0-8V3L6 6Z" fill="#87d4e2"/></svg>`;
const waybill = `<svg viewBox="0 0 26 21" aria-hidden="true"><g transform="rotate(-19 13 10.5)" fill="#ffce6b" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">
  <path d="M1.5 3H24v5a2.5 2.5 0 0 0 0 5v5H1.5v-5a2.5 2.5 0 0 0 0-5Z"/>
  <path d="M17 3v2m0 1.8v2m0 1.8v2m0 2v2.7M6 8h8M6 12h6"/></g></svg>`;

// At a landing Pip may be directly on top of a symbol. Set the nib in
// the nearest clear margin and leave a small brass tack at his real feet.
function here(p: Passage, pos: Walker) {
  const [x, y] = plot(pos);
  const avoid = [...cast, nina, ...chapters, ...clippings.filter((_, i) => !p.notes.has(i)), rowTwelve].map(plot);
  function free(u: number, v: number) {
    return (
      u > 23 &&
      u < sheet.width - 23 &&
      v > 21 &&
      v < sheet.height - 21 &&
      avoid.every(([a, b]) => Math.hypot(u - a, (v - b) * 0.8) > 32)
    );
  }
  let u = x,
    v = y;
  for (let k = 0; k < 36 && !free(u, v); k++) {
    const t = (k * Math.PI) / 6;
    const radius = 39 + Math.floor(k / 12) * 16;
    u = x + Math.cos(t) * radius;
    v = y + Math.sin(t) * radius;
  }
  const tether =
    u === x && v === y
      ? ''
      : `<svg class="tether" viewBox="0 0 420 552" preserveAspectRatio="none" aria-hidden="true">
    <path d="M${u} ${v} L${x} ${y}" stroke="#ffe6aa" stroke-width="4"/>
    <path d="M${u} ${v} L${x} ${y}" stroke="#19384b" stroke-width="1.8"/>
    <circle cx="${x}" cy="${y}" r="3.8" fill="#16436b" stroke="#ffe6aa" stroke-width="1.7"/>
  </svg>`;
  return `${tether}<span class="pin you" ${pin(pos, u - x, v - y)}><i style="transform:rotate(${-pos.angle}rad)">${nib}</i></span>`;
}
function survey(p: Passage, pos: Walker) {
  // An offset for the single ticket nearest to a person lets a thumb reach
  // both of them. Its itinerary still points to the centre of the ticket.
  return `<div class="chart">
    <div class="cartography" role="group" aria-label="Alderwick walking map. Select a pin to walk there.">
      ${harbour(p.last === 'bridge')}
      ${chapters.map((c, i) => `<button class="pin hub ${p.stage === i && p.ready ? 'open' : ''}" data-do="press" aria-label="${i < p.stage ? 'Reached ' : 'Ticket press for '}${c.destination}" ${pin(c)} ${p.stage !== i || !p.ready ? 'disabled' : ''}><i>${i < p.stage ? icon('check') : icon('wheel')}</i></button>`).join('')}
      ${clippings.map((c, i) => (p.notes.has(i) ? '' : `<button data-do="note:${i}" class="pin note-pin" aria-label="Find lost ticket ${i + 1}" ${openNote(p, i) ? '' : 'disabled'} ${pin(c, i ? 0 : -10, i ? 0 : 5)}>${waybill}</button>`)).join('')}
      ${cast.map((n, i) => `<button class="pin person ${p.served.has(i) ? 'done' : ''}" data-do="go:${i}" aria-label="Walk to ${n.name}" ${pin(n)} ${Math.floor(i / 3) > p.stage ? 'disabled' : ''}><i>${i + 1}</i></button>`).join('')}
      <button class="pin person printer-pin ${p.press.printed ? 'done' : ''}" data-do="printer" aria-label="Nina’s print shop" ${pin(nina)}><i>N</i></button>
      <button class="pin row-seat" data-do="seat" aria-label="Walk to row twelve" ${pin(rowTwelve)}><i>${icon('doors')}</i></button>
      ${here(p, pos)}
    </div>
    <div class="keyline">
      <span>${nib} Pip</span><span>${waybill} Lost ticket</span><span>${icon('wheel')} Press</span>
    </div>
  </div>`;
}

function directory(p: Passage, pos: Spot) {
  const stop = nearestHalt(pos, p.stage);
  const group = (zone: number) => {
    const unavailable = zone > p.stage;
    const playing = zone === p.stage;
    const list = cast.slice(zone * 3, zone * 3 + 3);
    const count = list.filter((_, k) => p.served.has(zone * 3 + k)).length;
    let status = '';
    if (unavailable) status = 'After drive ' + zone;
    else if (playing && p.chapter && !p.ready) status = 'Help two · ' + p.done + '/2';
    else if (playing && p.ready) status = 'Drive ready';
    else if (zone !== 3) status = count + '/3 helped';
    return `<section class="roster ${unavailable ? 'later' : playing ? 'this-stop' : ''}">
      <h3>${title(zone)}<small>${status}</small></h3>
      ${playing && p.ready ? `<button class="punch-now" data-do="press">${icon('wheel')}<span>Drive to ${p.chapter!.destination}<small>Walk to the ticket press</small></span>${icon('arrow')}</button>` : ''}
      ${list
        .map((n, k) => {
          const i = zone * 3 + k,
            done = p.served.has(i);
          return `<button class="walkto person-row ${done ? 'done' : ''}" data-do="go:${i}" ${unavailable ? 'disabled' : ''}>
          <i>${i + 1}</i><span>${n.name}<small>${i === 0 && p.scarf === 1 ? 'Return the scarf' : done ? n.job : n.title}</small></span>
          ${done ? icon('check') : icon('right')}
        </button>`;
        })
        .join('')}
    </section>`;
  };
  const errand = (code: string, stamp: string, label: string, hint: string) =>
    `<button class="walkto dispatch" data-do="${code}">${stamp}<span>${label}<small>${hint}</small></span>${icon('right')}</button>`;
  const deck = `<section class="roster crew"><h3>On board</h3>
    ${errand('seat', icon('doors'), 'Row twelve', p.scarf === 0 ? 'Find the green scarf' : p.stage ? 'Replay a drive' : 'Visit Nell')}
    ${p.stage ? errand('stand:' + stop, emblem, 'The back step', 'Ride from ' + halts[stop].name) : ''}
    ${errand('find:' + address(p.reader), icon('book'), 'The Night Reader', readerText[p.reader])}
    ${errand('moss', seal(11), 'Half Fare', p.cutting ? 'Sunday service' : p.halfFare === 4 ? 'A gift for the driver' : p.halfFare ? p.halfFare - 1 + ' of 3 routes' : 'Meet Mrs Moss in row seven')}
    ${errand('hatbox', icon('ticket'), 'The wedding hat', 'Click twice at row nine')}
    ${errand('printer', seal(10), 'Nina’s print shop', p.press.printed ? 'The school run' : p.notes.size === 9 ? 'Make a print' : p.notes.size + ' of 9 tickets')}
    ${errand('gazette', icon('book'), 'Finch &amp; Anchor', p.extra.some((n) => n >= 0) ? finished(p.extra) === 4 ? 'Read the extra' : finished(p.extra) + ' of 4 word ladders' : 'Read the paper in row three')}
    ${errand('sheet', icon('sound'), 'The driver’s timetable', p.calls ? 'Row five · '+p.callCount+'/11 stops' : 'Listen at row five')}
    ${p.served.has(5) ? errand('air', seal(8), 'Marigold’s air mail', p.mail.filter((n) => n >= 0).length + ' of 3 delivered') : ''}
  </section>`;
  const others = [0, 1, 2, 3]
    .filter((z) => z !== p.stage)
    .map(group)
    .join('');
  return `<div class="directory">
    <div class="leaf-head">
      <span>Choose a name or a pin to walk there.</span>
      <div class="outing" hidden></div>
    </div>
    <div class="places" aria-label="Walking destinations">
      ${group(p.stage)}${deck}${others}
    </div>
  </div>`;
}

export function atlas(p: Passage, pos: Walker) {
  return `<div class="atlas">${survey(p, pos)}${directory(p, pos)}</div>`;
}

// The next useful address is pencilled in when the book opens. Keyboard
// focus and the pointer can try a different one before setting off.
function suggested(p: Passage) {
  if (p.scarf === 1) return 'go:0';
  if (p.ready) return 'press';
  if (p.stage === 3 && !p.served.has(9)) return 'go:9';
  for (let k = 0; k < cast.length; k++) {
    const i = (k + p.stage * 3) % cast.length;
    if (Math.floor(i / 3) <= p.stage && !p.served.has(i)) return 'go:' + i;
  }
  const lost = clippings.findIndex((_, i) => !p.notes.has(i) && openNote(p, i));
  if (lost >= 0) return 'note:' + lost;
  if (!p.scarf) return 'seat';
  if (p.reader < 4) return 'find:' + address(p.reader);
  if (!p.cutting) return 'moss';
  if (finished(p.extra) < 4) return 'gazette';
  return 'go:9';
}
export function bindPlan(page: HTMLElement, p: Passage, from: Walker) {
  const panel = page.querySelector<HTMLElement>('.atlas')!;
  const lines = panel.querySelectorAll<SVGPathElement>('.chalk-line, .chalk-border');
  const label = panel.querySelector<HTMLElement>('.outing')!;
  const origins = [...panel.querySelectorAll<HTMLButtonElement>('[data-do]:not(:disabled)')];
  const initial = suggested(p);
  const route = new Map<string, { d: string; metres: number }>();
  function preview(code: string, highlight: boolean) {
    const dest = destination(p, code);
    if (!dest) return;
    let itinerary = route.get(code);
    if (!itinerary) {
      const a = from.y > 0 ? from.safe : from;
      const chain = [a, ...path(a, dest.place, p.stage, dest.reach, from.bridge)];
      const d =
        'M' +
        [...chain, dest.place]
          .map((v) =>
            plot(v)
              .map((x) => x.toFixed(2))
              .join(' '),
          )
          .join('L');
      const metres = Math.round(chain.reduce((n, v, i) => (i ? n + distance(v, chain[i - 1]) : n), 0));
      itinerary = { d, metres };
      route.set(code, itinerary);
    }
    for (const el of lines) el.setAttribute('d', itinerary.d);
    for (const button of origins) {
      const key = button.dataset.do;
      const deck = button.classList.contains('row-seat') && dest.place.z > 7.37;
      button.classList.toggle('pointed', deck || key === code);
    }
    label.hidden = !highlight;
    label.textContent = dest.name + '  ·  ' + (itinerary.metres > 1 ? itinerary.metres + ' m on foot' : 'Just here');
  }
  function reset() {
    const focused = origins.find((b) => b === document.activeElement);
    preview(focused?.dataset.do ?? initial, !!focused);
  }
  for (const button of origins) {
    const code = button.dataset.do!;
    if (!destination(p, code)) continue;
    const show = () => preview(code, true);
    button.addEventListener('pointerenter', show);
    button.addEventListener('focus', show);
    button.addEventListener('pointerleave', reset);
    button.addEventListener('blur', reset);
  }
  reset();
}
