import { destination, title } from './atlas';
import { icon } from '../ui/glyphs';
import { picture } from '../ui/riderbook';
import { cast, chapters, distance, type Spot, type Passage } from './route';
import { two, request } from './buttons';
import { address, readerText } from '../inside/reader';
import type { Walker } from '../inside/quays';

// Let the same routes work from the journal, a street label and the
// conductor's card. A little roll-up handle stays above the thumb controls.
function nameplate(eyebrow: string, name: string, folded: boolean) {
  return `<header><button data-do="book" class="district" title="Open the route map">
    <span class="mini">${eyebrow}</span>
    <strong>${name}</strong></button>
    <button class="fold-list" data-do="fold"
      aria-expanded="${!folded}" aria-label="${folded ? 'Show errands' : 'Fold errands'}">
      ${icon('right')}
    </button></header>`;
}

const scarf = `<svg viewBox="0 0 28 28" fill="none" stroke-linejoin="round" aria-hidden="true">
  <path d="M6 7Q13 1 21 6L22 23L17 23L14 12L5 12Z" fill="#33bb8b" stroke="#ffeec4" stroke-width="1.25"/>
  <path d="M5 7Q15 12 22 6L23 11Q15 16 4 12L5 7Z" fill="#80cf9a" stroke="#fff0c7" stroke-width="1.35"/>
  <path d="M16 17L21 16M17 20L22 19M18 23V26M20 23L21 26M22 23L23 25" stroke="#ffe29c" stroke-width="1.8"/>
</svg>`;
const letter = `<svg viewBox="0 0 28 28" fill="none" stroke-linejoin="round" aria-hidden="true">
  <rect x="2" y="5" width="24" height="18" rx="2" fill="#ffe3ab" />
  <path d="M3 6L14 16L25 6M3 22L11 14M25 22L17 14" stroke="#985334" stroke-width="1.6"/>
  <circle cx="14" cy="15" r="3" fill="#bc4227"/>
</svg>`;

function visit(i: number) {
  const n = cast[i];
  return `<button class="visit" data-do="go:${i}" aria-label="Walk to ${n.name}" title="Walk to ${n.name}">
    ${picture(n.id)}<span>${n.name}</span></button>`;
}

export function schedule(p: Passage, parked: boolean, crew: number, folded: boolean) {
  const ducks = crew >= 0;
  const label = ducks ? 'A very small navy' : p.last ? 'After the last stop' : title(p.stage);
  const task = ducks
    ? 'Lead the ducklings to Kappa'
    : p.ready
      ? 'Punch your ticket on the bridge'
      : p.chapter
        ? 'Help two neighbours'
        : p.last
          ? p.all
            ? 'Return to the clock to choose again'
            : 'Finish errands or revisit the clock'
          : 'Meet the old driver under the clock';
  const dots = ducks ? crew + '/3' : p.chapter && !p.ready ? p.done + '/2' : '';
  const wool =
    p.scarf === 0 && p.stage === 0 && !ducks && !p.ready
      ? request('seat', scarf + 'Find the scarf', 'slip wool')
      : p.scarf === 1 && !ducks && !p.ready
        ? request('go:0', scarf + 'Return the scarf', 'slip wool')
        : '';
  const list = cast
    .map((_, i) => i)
    .filter(
      (i) =>
        Math.floor(i / 3) <= p.stage &&
        !p.served.has(i) &&
        (p.stage === 3 || Math.floor(i / 3) === p.stage) &&
        (!wool || !p.scarf || i !== 0),
    );
  if (list.includes(9)) list.unshift(...list.splice(list.indexOf(9), 1));
  const links = list.slice(0, 3).map(visit).join('');
  const errands = ducks
    ? request('gather', (crew === 3 ? 'Lead them to Kappa' : 'Find the next duckling') + ' ' + icon('right'), 'slip')
    : p.ready
      ? request('press', icon('wheel') + p.chapter!.destination, 'slip road')
      : wool + links || request('go:9', 'Visit the station', 'slip');
  const post =
    p.served.has(5) && !ducks && (p.last || p.stage === 1) ? request('air', letter + 'Air mail', 'slip mail') : '';
  const aisle = request(
    'find:' + address(p.reader),
    icon('book') + (p.reader ? readerText[p.reader] : 'The Night Reader'),
    'slip read',
  );
  return `
    <div class="mission">
      ${nameplate((p.last ? 'Epilogue' : 'Stop ' + two(p.stage + 1)) + '   /   ' + (parked ? 'Parked' : 'Alderwick'), label, folded)}
      <div class="ask"><span>${task}</span><b>${dots}</b></div>
      <div class="slips">${errands}${post}</div>
    </div>
    <div class="mission aisle-card" hidden>
      ${nameplate('', 'The Long Aisle', folded)}
      <div class="slips">${wool}${aisle}${request('quay', '<span>Walk on</span>' + icon('right'), 'slip quay')}</div>
    </div>
    <div class="points"></div>
    <div class="near"></div>
    <button class="kit" data-do="tab:1" title="Open the collection">
      <span class="mini">Gifts  ${p.served.size}/10</span>
      ${chapters.map((c, j) => `<span class="medal ${j < p.stage ? 'stamped' : ''}" title="${c.item}">${icon((['clock', 'lamp', 'ticket'] as const)[j])}</span>`).join('')}
      <span class="mini">${icon('ticket')} ${p.notes.size}/9</span>
    </button>`;
}

export function goal(pass: Passage, key: string) {
  const term = destination(pass, key)?.name;
  if (term) return term;
  if (key.startsWith('postboat:')) return 'Mail boat';
  if (key === 'plant') return 'Mr Gale’s geranium';
  if (key === 'visor') return 'Nell’s visor';
  if (key === 'muster') return 'Waiting for the fleet';
  if (key === 'hand-in' || key === 'meet-cards' || key === 'pose-again') return 'Nina’s print shop';
  if (key.startsWith('compose:')) return 'Photo spot';
  if (key.startsWith('chick:')) return ['Port', 'Starboard', 'Bite'][Number(key.slice(6))] || 'Duckling';
  return 'Walking';
}

/** Measure along the route. Straight-line distance can increase when
 * going around a railing or crossing the water on a bridge. */
function remaining(from: Walker) {
  let n = 0,
    previous: Spot = from;
  for (const q of from.route) {
    n += distance(previous, q);
    previous = q;
  }
  return n;
}

export class Steps {
  private start = 0;
  private metres = -1;
  private percent = -1;
  private fill?: HTMLElement;
  private readout?: HTMLElement;
  reset(p: Walker) {
    this.start = remaining(p);
    this.metres = this.percent = -1;
    this.fill = this.readout = undefined;
  }
  button(p: Passage, key: string) {
    return `<button type="button" class="walking" data-do="cancel" aria-label="Cancel walk">
      <span class="name-flag">${goal(p, key)}</span><span class="to-go"></span>
      <span class="stop-walk">Cancel ${icon('exit')}</span>
      <span class="walk-track"><i></i></span></button>`;
  }
  render(host: Element, p: Walker) {
    if (!this.fill?.isConnected) {
      this.fill = host.querySelector('.walk-track i') ?? undefined;
      this.readout = host.querySelector('.to-go') ?? undefined;
      this.metres = this.percent = -1;
    }
    const left = remaining(p);
    const now = Math.ceil(left);
    if (this.readout && this.metres !== now) {
      this.readout.textContent = now > 0 ? now + ' m' : '';
      this.metres = now;
    }
    const fraction = Math.round(100 * (1 - Math.min(1, left / Math.max(0.01, this.start))));
    if (this.fill && this.percent !== fraction) {
      this.fill.style.transform = `scaleX(${fraction / 100})`;
      this.percent = fraction;
    }
  }
}

/** Stage labels in a single layout read, then update only changed flags.
 * Protect the two cards, dialogue, and joystick from the passing labels. */
interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}
interface Candidate {
  slot: number;
  priority: number;
  x: number;
  y: number;
}
const blocked = (a: Box, b: Box, pad = 5) =>
  a.right > b.left - pad && a.left < b.right + pad && a.bottom > b.top - pad && a.top < b.bottom + pad;
const protect =
  '.mission:not([hidden]), .story-tools, .learn:not([hidden]), .kit:not([hidden]), .joystick, .leap, .near, .subtitle:not([hidden]), .toastline:not([hidden])';
export function hangLabels(story: HTMLElement, tags: HTMLCollectionOf<HTMLButtonElement>, candidates: Candidate[]) {
  const wanted = new Map<number, string>();
  if (candidates.length) {
    const occupied: Box[] = [];
    for (const el of story.querySelectorAll<HTMLElement>(protect)) {
      const box = el.getBoundingClientRect();
      if (box.height > 0 && box.width > 0) occupied.push(box);
    }
    const edge = 10;
    for (const { slot, x, y } of candidates.sort((a, b) => a.priority - b.priority)) {
      const b = tags[slot];
      if (!b) continue;
      const width = b.offsetWidth,
        height = b.offsetHeight;
      const left = Math.round(x - width / 2);
      const top = Math.round(y - height);
      const box = { left, top, right: left + width, bottom: top + height + 4 };
      if (
        left < edge ||
        box.right > innerWidth - edge ||
        top < edge ||
        box.bottom > innerHeight - edge ||
        occupied.some((r) => blocked(box, r))
      )
        continue;
      occupied.push(box);
      wanted.set(slot, `translate(${left}px,${top}px)`);
    }
  }
  for (let i = 0; i < tags.length; i++) {
    const flag = tags[i],
      pos = wanted.get(i);
    const show = !!pos;
    if (flag.classList.contains('pinned') !== show) flag.classList.toggle('pinned', show);
    if (show && flag.dataset.positionAt !== pos) {
      flag.style.transform = pos;
      flag.dataset.positionAt = pos;
    }
  }
}
