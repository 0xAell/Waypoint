import type { Noise } from '../core/audio';
import { prefs } from '../core/preferences';
import { icon } from './glyphs';

/** Describe what just sounded, without giving away the answer to a task.
 * Footfalls and frequent button taps would drown out the important cues. */
const words: Partial<Record<Noise, string>> = {
  track: 'Wheels over a rail joint',
  punchCall: 'Pip clicks the ticket punch twice',
  peep: 'A little chirp',
  doublet: 'Two quick chirps',
  trill: 'A low trill',
  sneeze: 'A tiny sneeze',
  purr: 'A cat purrs',
  whale: 'A low whale call',
  duck: 'A little quack',
  splash: 'Water splashes',
  soup: 'A pot bubbles',
  clock: 'Tick, tock',
  ticket: 'A ticket prints',
  door: 'Doors hiss',
  airbrake: 'Air brakes release',
  crash: 'A heavy crash',
  timberBreak: 'Wood splinters',
  glassBreak: 'Glass breaks',
  horn: 'Bus horn',
  shutter: 'Camera clicks',
  coin: 'Coins clink',
  bad: 'A low buzz',
  fine: 'A low buzz',
  bang: 'A bang',
  steam: 'Steam hisses',
  held: 'A long wooden note',
  wood: 'A short wooden note',
  sniff: 'A little sniff',
  flutter: 'A quick flutter of cloth',
  stamp: 'A stamp strikes',
  gate: 'Wood creaks',
  arch: 'Notes rising',
  wind: 'Wind rushes past',
  china: 'A saucer clinks',
  pour: 'Tea pours into a cup',
  switch: 'A switch clicks',
};
const priority: Noise[] = [
  'horn',
  'crash',
  'glassBreak',
  'timberBreak',
  'bad',
  'fine',
  'purr',
  'punchCall',
  'whale',
  'duck',
  'door',
];
// Each message has one fixed home until it expires. Prefer the lower
// third of the frame, and leave room for speech, hints and the pedals.
const clearOf = [
  '.story:not([hidden]) :is(.rail-invite,.ride-options,.ride-card,.mission,.learn,.story-tools,.subtitle,.speak-box,.near button,.kit,.toastline,.joystick,.leap,.answers,.points button)',
  '.drive.on :is(.tools,.panel-tl,.line,.bark.on,.prompt.on,.mirror,.cue,.speed,.pedals,.tickets,.toast)',
  '.d-btns,.d-greet,.folio,.platform-actions',
].join(',');
export class SoundCaptions {
  private caption = document.createElement('div');
  private timer = 0;
  private last?: Noise;
  private lastAt = 0;
  private frame = 0;
  constructor() {
    const el = this.caption;
    el.className = 'sound-caption';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.setAttribute('aria-atomic', 'true');
    el.innerHTML = icon('sound') + '<span></span>';
    document.body.appendChild(el);
    addEventListener('resize', () => this.clear());
  }
  clear() {
    window.clearTimeout(this.timer);
    window.cancelAnimationFrame(this.frame);
    this.caption.classList.remove('on');
    this.caption.lastElementChild!.textContent = '';
    this.last = undefined;
  }
  emit = (name: Noise) => {
    const word = words[name];
    if (!word || !prefs.access.captions) return;
    const now = performance.now(),
      elapsed = now - this.lastAt,
      important = priority.includes(name);
    if (this.last === name && elapsed < 1040) return;
    if (this.last && elapsed < (important ? 170 : priority.includes(this.last) ? 1180 : 710)) return;
    this.clear();
    this.last = name;
    this.lastAt = now;
    this.caption.lastElementChild!.textContent = word;
    this.frame = requestAnimationFrame(() => {
      this.place();
      this.caption.classList.add('on');
      this.timer = window.setTimeout(() => this.clear(), important ? 1860 : 1490);
    });
  };
  private place() {
    const el = this.caption,
      w = el.offsetWidth,
      h = el.offsetHeight;
    const occupied: DOMRect[] = [];
    for (const item of document.querySelectorAll<HTMLElement>(clearOf)) {
      if (item.hidden || !item.offsetWidth || getComputedStyle(item).visibility === 'hidden') continue;
      occupied.push(item.getBoundingClientRect());
    }
    const x = (innerWidth - w) * 0.5;
    let best = (innerHeight - h) * 0.86,
      cost = Infinity;
    for (const level of [0.86, 0.91, 0.78, 0.7, 0.62, 0.22, 0.15, 0.08, 0.32, 0.45, 0.96]) {
      const y = (innerHeight - h) * level;
      let overlap = 0;
      for (const b of occupied)
        overlap +=
          Math.max(0, Math.min(x + w, b.right + 5) - Math.max(x, b.left - 5)) *
          Math.max(0, Math.min(y + h, b.bottom + 7) - Math.max(y, b.top - 7));
      if (overlap < cost) {
        cost = overlap;
        best = y;
      }
      if (!overlap) break;
    }
    el.style.top = Math.round(best) + 'px';
  }
}
