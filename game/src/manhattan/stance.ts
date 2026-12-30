import { CabFit, cabLens, limits, saveView, type Axis } from './seating';
import { button } from './sheet';
import type { CoachFinish } from '../bus/finish';
import './stance.css';

const controls = {
  wheel: ['height', 'depth', 'aim', 'field'],
  left: ['roadOut', 'roadUp'],
  right: ['curbOut', 'curbUp'],
} as const;
const name: Record<Axis, string> = {
  height: 'Height',
  depth: 'Seat travel',
  aim: 'Look angle',
  field: 'Field of view',
  roadOut: 'Outward',
  roadUp: 'Tilt up',
  curbOut: 'Outward',
  curbUp: 'Tilt up',
};
const measure = (k: Axis, v: number) => {
  if (k === 'field') return Math.round(cabLens(innerWidth, innerHeight) + v) + '°';
  return (v > 0 ? '+' : '') + v + (k === 'height' || k === 'depth' ? ' cm' : '°');
};
// Both seat positions leave the side mirror trim untouched. Existing
// saved seats take precedence, including an explicitly saved neutral seat.
const fits = {
  wide: { height: 0, depth: 11, aim: -4, field: 7 },
  road: { height: 0, depth: 0, aim: 0, field: 0 },
};
export class Stance extends CabFit {
  constructor() {
    super(undefined, fits.wide);
  }
  frame(name: keyof typeof fits) {
    this.tab = 'wheel';
    Object.assign(this.data, fits[name]);
  }
  private selected(name: keyof typeof fits) {
    return controls.wheel.every((k) => this.data[k] === fits[name][k]);
  }
  tab: keyof typeof controls = 'wheel';
  private view?: CoachFinish;
  open(finish: CoachFinish) {
    this.start();
    this.tab = 'wheel';
    this.adjust(finish);
  }
  adjust(finish: CoachFinish) {
    this.view = finish;
    const a = this.data;
    finish.wing.trim(a.roadOut, a.roadUp);
    finish.curb.trim(a.curbOut, a.curbUp);
  }
  revert() {
    this.undo();
    if (this.view) this.adjust(this.view);
  }
  save() {
    return saveView(this.data);
  }
  html() {
    const form = controls[this.tab]
      .map((k) => {
        const [min, max] = limits[k],
          v = this.data[k];
        return `<label><span>${name[k]}</span><output>${measure(k, v)}</output><input aria-label="${name[k]}" data-stance="${k}" type="range" step="1" min="${min}" max="${max}" value="${v}"></label>`;
      })
      .join('');
    const text =
      this.tab === 'wheel'
        ? 'Slide forward with a negative travel setting. Keep the stop line in view.'
        : this.tab === 'left'
          ? 'Keep a sliver of coach on the inside edge. Check the passing lane below.'
          : 'Look for the curb behind the exit and the pavement beside the front wheel.';
    return `<section class="driver-fit" aria-label="Set up the cab">
    <header><strong>Seat &amp; mirrors</strong>${button('stance-zero', 'Reset')}</header>
    <div class="driver-tabs">${button('stance-wheel', 'Seat', undefined, '', this.tab === 'wheel') + button('stance-left', 'Left', undefined, '', this.tab === 'left') + button('stance-right', 'Right', undefined, '', this.tab === 'right')}</div>
    ${this.tab === 'wheel' ? `<div class="driver-tabs driver-framing" role="group" aria-label="Driving view">${button('stance-wide', 'Full wheel', undefined, '', this.selected('wide')) + button('stance-road', 'Road ahead', undefined, '', this.selected('road'))}</div>` : ''}
    <div class="driver-sliders">${form}</div>
    <p>${text}</p>
    <footer>${button('stance-back', 'Cancel') + button('stance-apply', 'Apply & drive', 'arrow')}</footer>
    </section>`;
  }
  private shownAngle = NaN;
  // During a rotation the frame can precede the browser's resize event.
  // Read the angle actually used by the camera, even for the first frame.
  syncLens(parent: HTMLElement, angle: number) {
    const degrees = Math.round(angle);
    if (this.shownAngle === degrees) return;
    const field = parent.querySelector<HTMLInputElement>('[data-stance=field]');
    if (!field) return;
    this.shownAngle = degrees;
    const value = degrees + '°';
    field.closest('label')!.querySelector('output')!.value = value;
    field.setAttribute('aria-valuetext', value);
  }
  bind(parent: HTMLElement) {
    this.shownAngle = NaN;
    const area = parent.querySelector<HTMLElement>('.driver-fit')!;
    area.addEventListener('input', (ev) => {
      const target = ev.target as HTMLInputElement;
      const k = target.dataset.stance as Axis;
      if (!Object.hasOwn(limits, k)) return;
      this.edit(k, target.valueAsNumber);
      if (k === 'field') this.shownAngle = NaN;
      for (const fit of ['wide', 'road'] as const)
        area
          .querySelector('[data-city=stance-' + fit + ']')
          ?.setAttribute('aria-pressed', String(this.selected(fit)));
      const value = measure(k, this.data[k]);
      target.closest('label')!.querySelector('output')!.value = value;
      target.setAttribute('aria-valuetext', value);
      if (this.view) this.adjust(this.view);
    });
    area.addEventListener('keydown', (ev) => {
      if (
        ev.target instanceof HTMLInputElement &&
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(ev.code)
      )
        ev.stopPropagation();
    });
  }
}
