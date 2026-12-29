import { Calibration, devices, readRig, WheelKit } from './rig';
import { button } from './sheet';
import type { Controls } from '../bus/physics';
import './fitting.css';

const directions = [
  [
    'Center the wheel',
    'Press a wheel button once to wake it, then release every button and pedal. Keep the wheel straight.',
  ],
  ['Turn all the way left', 'Hold at the left stop and record it. Leave the pedals at rest.'],
  ['Turn all the way right', 'Hold the opposite stop. Keep your feet off the pedals.'],
  ['Press the accelerator', 'Center the wheel and hold the accelerator all the way down.'],
  ['Press the brake', 'Keep the wheel straight. Release the accelerator, then hold full brake.'],
  ['Check for neutral', 'Release the pedals and center the wheel. Watch the bars as you try each control.'],
  [
    'Wheel connected',
    'Try the wheel and pedals below. Release the accelerator before driving. You can keep using the keyboard or controller.',
  ],
];
const hold = 'When you resume, release the accelerator once before applying power.';
const test = (name: string) => `<div><span>${name}</span><div><i></i></div><output>—</output></div>`;

/** Paused calibration card. The default pad mapper keeps exclusive use
 * of the standard mapping. The rig lasts only for this page session. */
export class Fitting {
  private setup?: Calibration;
  kit?: WheelKit;
  message = '';
  get active() {
    return !!this.kit;
  }
  secure() {
    this.kit?.secure();
  }
  start() {
    this.setup = this.kit ? undefined : new Calibration();
    this.message = '';
  }
  lost() {
    this.kit = undefined;
    this.setup = new Calibration();
    this.message =
      'Wheel or pedals disconnected. The shift is paused. Return to Keys to drive without them, or connect and calibrate again.';
  }
  command(key: string) {
    this.message = '';
    if (key === 'rig-remove') {
      this.kit = undefined;
      this.start();
      this.message = 'Wheel disconnected. Keyboard, gamepad and touch controls still work.';
    } else if (key === 'rig-reset') this.setup = new Calibration();
    else if (this.setup) {
      const setup = this.setup;
      if (key === 'rig-read') setup.record(devices());
      if (key === 'rig-keys') setup.keys();
      this.message = setup.message;
      if (setup.done) {
        this.kit = new WheelKit(setup.done);
        this.setup = undefined;
        return true;
      }
    }
    return false;
  }
  html() {
    const n = this.setup?.step ?? 6;
    const [heading, instruction] = directions[n];
    const keys = n === 3 || n === 4;
    return `<section class="ms-card rig-card">
   <header><span>Driving rig</span><div>${button('controls', 'Keys', 'left')}</div></header>
   <div class="ms-main"><div class="ms-label">Wheel and pedals　 /　${n === 6 ? 'Test' : n + 1 + ' of 6'}</div>
    <h2>${heading}</h2>
    <p>${instruction}</p>
    <div class="rig-test" aria-label="Live wheel readings">${test('Steer') + test('Power') + test('Brake')}</div>
    <p role="status" class="${this.message ? 'rig-error' : 'ms-read'}">${this.message || (n >= 5 ? hold : 'For wheels exposed by the browser as non-standard gamepads. Calibration stays in this tab.')}</p>
    <div class="ms-bottom">
      ${n < 6 ? button('rig-read', n === 5 ? 'Use wheel' : n === 0 ? 'Set center' : 'Record', 'arrow', 'ms-yes') : button('rig-remove', 'Disconnect')}
      ${keys ? button('rig-keys', 'Use W / S') : n > 0 ? button('rig-reset', 'Start over') : ''}
      ${n === 6 ? button('resume', 'Drive', 'arrow', 'ms-yes') : ''}
    </div></div></section>`;
  }
  preview(parent: HTMLElement) {
    const bars = Array.from(parent.querySelectorAll<HTMLElement>('.rig-test>div'));
    const spec = this.setup ? this.setup.rig : this.kit?.rig;
    const frame = () => {
      if (!bars[0]?.isConnected) return;
      const sample = spec ? readRig(spec, devices()) : undefined;
      for (let i = 0; i < 3; i++) {
        const bar = bars[i];
        const read = bar.querySelector('output')!;
        const value = i === 1 ? sample?.power : i === 2 ? sample?.brake : sample?.rim;
        const pct = Math.round(100 * (value ?? 0));
        const valid = value !== undefined && (!i || spec?.power);
        const label = valid ? (i === 0 && pct !== 0 ? (pct > 0 ? 'L ' : 'R ') : '') + Math.abs(pct) + '%' : '—';
        if (label === read.textContent) continue;
        read.textContent = label;
        const el = bar.querySelector('i')!;
        el.style.transform = 'scaleX(' + (!i ? -pct : pct) / 100 + ')';
      }
      if (spec) requestAnimationFrame(frame);
    };
    frame();
  }
  /** Sample one physics tick. Physical brake takes priority over a reverse
   * request. The wheel drives the full rack unless an explicit aid is on. */
  sample(h: Controls, assist: boolean) {
    if (!this.kit) return true;
    const s = this.kit.sample(devices());
    if (!s) {
      this.lost();
      return false;
    }
    if (!h.steer && (!assist || Math.abs(s.rim) > 0.043)) h.wheel = s.rim;
    if (s.brake > 0) {
      h.brake = Math.max(h.brake, s.brake);
      h.reverse = 0;
      h.throttle = 0;
    } else if (!h.brake) h.throttle = Math.max(h.throttle, s.power);
    return true;
  }
}
