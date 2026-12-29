import type { Sight } from '../inside/finder';
import { icon } from '../ui/glyphs';
import { whaleNames, type Album } from './album';
import { two } from './buttons';

const stamps = ['#446795', '#923f64', '#22775f'];
export function sketch(i: number) {
  const c = stamps[i];
  return `<svg class="specimen" viewBox="0 0 124 64" fill="none" aria-hidden="true">
  <g fill="${c}">
   <path d="M7 9Q17 10 25 23 33 17 45 19 43 25 30 30 28 40 18 44 14 33 22 28 9 25 7 9"/>
   <path d="M22 24Q39 41 66 22 95 3 114 29C128 48 100 59 76 51Q46 42 37 38L22 31Z"/>
   <path d="M56 28q11-12 20-6l-3 5z"/>
  </g>
  <path fill="#fff0c7" d="M43 38Q70 33 93 42Q108 44 115 36 111 57 79 50Z"/>
  <path d="M73 40Q84 48 107 46M88 43Q102 45 113 41" stroke="#b7825a" stroke-width="1.36"/>
  <path fill="${c}" d="M74 34Q55 46 51 41 50 53 67 50 81 47 82 38"/>
  <path d="M74 34Q65 42 53 42M59 51Q69 57 80 44" stroke="#fff4d8" stroke-width="2"/>
  <circle cx="98" cy="31" r="4.8" fill="#132537" stroke="#fff2bc" stroke-width="1.7"/>
  <circle cx="97" cy="30" r="1.7" fill="#fff"/>
  <g fill="#fbce71"><circle cx="67" cy="30" r="1.64"/><circle cx="75" cy="25" r="1.58"/><circle cx="81" cy="30" r="1.28"/></g>
  ${i === 2 ? '<path d="M29 32 25 44" stroke="#872430" stroke-width="2"/><path d="m17 41 18 6-4 10-18-6z" fill="#ba4a2d"/><path d="m22 45-3 8" stroke="#fff2bc" stroke-width="2"/>' : i === 0 ? '<path d="M84 16Q77 5 67 6M85 14Q87 4 93 3" stroke="#3b7390" stroke-width="3" stroke-linecap="round"/>' : ''}
 </svg>`;
}

export function cameraBody(title: string, muted: boolean) {
  return `<section class="sky-camera" aria-label="Dave’s field camera">
 <header>
    <button class="round puzzle-mute" data-do="mute" aria-label="Toggle sound">${icon(muted ? 'quiet' : 'sound')}</button>
    <div class="sky-brand">
     <small>Dave’s field camera</small>
     <h2>${title}</h2>
     <p class="lens-tip" role="status"></p><p class="sky-help">Tap a whale to photograph it or pick a name to follow.</p>
    </div>
    <button class="round quit" aria-label="Back to town">${icon('exit')}</button>
 </header>
 <div class="lens-plate">
    <div class="range-box" aria-hidden="true">
      <div class="range-ink"></div><i></i><i></i>
      <div class="range-name"></div>
    </div>
 </div>
 <footer>
    <div class="watch-roll" aria-label="Follow a whale">
     ${whaleNames
       .map(
         (name, i) => `<button data-whale="${i}" aria-label="Follow ${name}">
      <span class="watch-photo">${sketch(i)}<img alt="" hidden><em>${icon('check')}</em></span>
      <span class="watch-name"><small>${i + 1}</small>${name}</span>
     </button>`,
       )
       .join('')}
    </div>
    <div class="lens-reel">
      <div class="lens-counter" role="status"></div>
    </div>
    <div class="shutter-buttons">
     <button class="reset" aria-label="Start the three pictures again" title="Start the three pictures again">${icon('restart')}</button>
     <button class="tip" aria-label="Follow the next whale"><span>Find next</span></button>
     <button class="shutter"><span class="shutter-release">${icon('camera')}</span><span class="shutter-label">Shoot</span></button>
    </div>
 </footer>
 </section>`;
}

const find = <E extends HTMLElement = HTMLElement>(root: HTMLElement, s: string) => root.querySelector<E>(s)!;
export class Rangefinder {
  private reticle: HTMLElement;
  private label: HTMLElement;
  private plates: HTMLElement[];
  private button: HTMLElement;
  private head: HTMLElement;
  private foot: HTMLElement;
  private header = 0;
  private footer = 0;
  private lx = 0;
  private ly = 0;
  private w = 0;
  private h = 0;
  private above = false;
  distance = 0;
  private status: HTMLElement;
  private tip: HTMLElement;
  private last = -2;
  private total = -1;
  private lag = 0;
  private films: string[] = [];
  private previousState = '';
  constructor(
    private node: HTMLElement,
    private album: Album,
    follow: (i: number) => void,
  ) {
    this.reticle = find(node, '.range-box');
    this.label = find(node, '.range-name');
    this.plates = Array.from(node.querySelectorAll<HTMLElement>('[data-whale]'));
    this.plates.forEach((slot, i) => (slot.onclick = () => follow(i)));
    this.head = find(node, 'header');
    this.foot = find(node, 'footer');
    this.button = find(node, '.shutter-label');
    this.status = find(node, '.lens-counter');
    this.tip = find(node, '.lens-tip');
  }
  reset() {
    this.total = this.last = -2;
    this.films.length = 0;
    this.previousState = '';
    this.tip.textContent = '';
    this.plates.forEach((plate, i) => {
      plate.classList.remove('printed');
      plate.setAttribute('aria-label', 'Follow ' + whaleNames[i]);
      const image = find<HTMLImageElement>(plate, 'img');
      image.hidden = true;
      image.removeAttribute('src');
    });
  }
  // Exposure finishes after the game's final render pass. These are
  // the same negatives that will go into the journal at the handover.
  develop() {
    for (let i = 0; i < 3; i++) {
      const next = this.album.contact(i);
      if (!next || next === this.films[i]) continue;
      const slot = this.plates[i];
      const image = find<HTMLImageElement>(slot, 'img');
      this.films[i] = next;
      image.src = next;
      image.hidden = false;
      slot.classList.add('printed');
      slot.setAttribute('aria-label', 'Retake ' + whaleNames[i]);
    }
  }
  notice(text: string) {
    this.tip.textContent = text;
    this.lag = 1.83;
  }
  update(dt: number) {
    if (this.lag > 0 && (this.lag -= dt) <= 0) this.tip.textContent = '';
  }
  frame(
    index: number,
    exposures: number[],
    lock: number,
    shots: Sight[],
    manual: Pick<Sight, 'width' | 'height' | 'x' | 'y'>,
  ) {
    const total = exposures.length;
    const p = shots[index] ?? manual;
    this.distance = shots[index]?.depth ?? 0;
    const fresh = innerWidth !== this.w || innerHeight !== this.h;
    const retake = index >= 0 && exposures.includes(index);
    const mode = index < 0 ? 'free' : retake ? (lock === index ? 'again' : 'kept') : 'found';
    if (fresh || this.last !== index || this.total !== total || this.previousState !== mode) {
      this.previousState = mode;
      this.total = total;
      this.last = index;
      this.plates.forEach((el, i) => el.setAttribute('aria-pressed', String(index === i)));
      this.reticle.dataset.focus = mode;
      this.label.textContent =
        index < 0 ? '' : whaleNames[index] + (mode === 'kept' ? '  ✓' : mode === 'again' ? '  ·  Retake' : '');
      this.status.textContent = two(total) + ' / 03';
      this.button.textContent = mode === 'again' ? 'Retake' : 'Shoot';
      this.node.classList.toggle('aimed', mode === 'again' || mode === 'found');
      if (fresh) {
        this.w = innerWidth;
        this.h = innerHeight;
        this.header = this.head.getBoundingClientRect().bottom + 4;
        this.footer = this.foot.getBoundingClientRect().top - 6;
      }
      this.lx = this.label.offsetWidth / 2 + 6;
      this.ly = this.label.offsetHeight + 13;
    }
    const { width, height, x, y } = p;
    this.reticle.style.width = width + 'px';
    this.reticle.style.height = height + 'px';
    this.reticle.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
    if (index < 0) return;
    // A name tag should never sit across the face of a different
    // whale. Keep its side until blocked to avoid a bouncing label.
    const clearance = 0.108 * this.ly;
    const free = (up: boolean) => {
      const anchor = y + (height * 0.5 + clearance) * (up ? -1 : 1);
      const top = up ? anchor - this.ly : anchor,
        bottom = up ? anchor : anchor + this.ly;
      if (top < this.header || bottom > this.footer || x < this.lx || x + this.lx > innerWidth) return false;
      return !shots.some(
        (s, i) =>
          i !== index &&
          s.visible &&
          s.bottom + 3 > top &&
          s.top - 3 < bottom &&
          s.right > x - this.lx &&
          s.left < x + this.lx,
      );
    };
    if (!free(this.above)) {
      if (!free(!this.above)) {
        this.label.style.visibility = 'hidden';
        return;
      }
      this.above = !this.above;
      this.label.classList.toggle('up', this.above);
    }
    this.label.style.visibility = 'visible';
  }
}
