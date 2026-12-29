import { TyreMeter } from './tyreMeter';
import { stations, yardFault, repairNote, reading, readCheck } from './yardCard';
import type { Duty } from './duty';
import type { Sound } from '../core/audio';
import type { Flashers } from './flashers';
import { button } from './sheet';
import { bindings } from '../core/bindings';

const seconds = 2.26;

/** Diagnostic walkaround. The only way to sign this card is to get a
 * good physical reading on every item, including a fresh test after work.
 * A skip puts all equipment back as found and awards no inspection. */
export class Yard {
  readonly full = true;
  index = 0;
  elapsed = -1;
  gauge = reading();
  note?: ReturnType<typeof readCheck>;
  private readonly fault;
  private repaired = false;
  private workshop = 0;
  private queries = 0;
  private advice = '';
  private charge = 0;
  private x = 0;
  private z = 0;
  private lit = false;
  private readonly panel = document.createElement('section');
  private meter;
  private display?: HTMLElement | null;
  private last = '';
  private readonly pressure;
  get station() {
    return stations[this.index];
  }
  get pose() {
    return this.station.pose;
  }
  get lens() {
    switch (this.station.id) {
      case 'centre':
      case 'entry':
        return 94;
      case 'tyre':
        return 51;
      case 'park':
        return 58;
      case 'tanks':
        return 46;
      default:
        return 62;
    }
  }
  get cockpit() {
    return this.station.id === 'tanks' || this.station.id === 'park';
  }
  private get failed() {
    return !this.repaired && this.fault === this.station.id;
  }
  constructor(
    private d: Duty,
    private host: HTMLElement,
    private sound: Sound,
    private lamps: Flashers,
  ) {
    this.meter = new TyreMeter(d.model);
    this.fault = yardFault(d.seed);
    this.pressure = 107 + (d.seed % 9);
    d.gear.range = 'N';
    d.setBrake = true;
    d.operation.wiper = 0;
    this.panel.className = 'ms-check ms-yard';
    this.panel.setAttribute('aria-label', 'Full pre-trip inspection');
    this.host.classList.add('on-stand');
    this.host.append(this.panel);
    this.render();
  }
  private render() {
    const s = this.station;
    const workshop = this.workshop > 0,
      active = this.elapsed >= 0 && !this.note;
    const main = this.note
      ? this.index === stations.length - 1
        ? 'Sign on'
        : 'Accept'
      : workshop
        ? 'In the shop'
        : active
          ? 'Testing…'
          : s.go;
    const top = workshop ? 'Road crew' : this.note ? (this.note.ok ? 'Reading' : 'Check limits') : 'Yard check';
    const report = this.advice || this.note?.line || s.look;
    const counter = workshop
      ? 'Repair'
      : active
        ? (
            {
              front: 'Flashes',
              tail: 'Flashes',
              tyre: 'Gauge',
              centre: 'Rear door',
              entry: 'Front door',
              blades: 'Right blade',
              tanks: 'Primary',
              park: 'Engine',
            } as const
          )[s.id]
        : this.note
          ? 'Report · ' + bindings.name('F')
          : this.repaired && this.fault === s.id
            ? 'Retest'
            : 'Station';
    const stamp = this.index + 1 + ' / ' + stations.length;
    const key = [s.id, report, main, top, counter].join('/');
    if (key === this.last) return;
    this.last = key;
    const had = this.panel.contains(document.activeElement);
    this.panel.innerHTML = `<div class="ms-serial"><small>${top} · ${this.d.line.code} &nbsp; ${stamp}</small>${button('curtail', 'Skip')}</div>
      <strong>${s.title}</strong>
      <p aria-live="polite">${report}</p>
      <div class="ms-testing">
       ${button('exercise', main, undefined, 'ms-exercise')}
       ${this.note ? button('remind', counter, undefined, 'ms-query' + (this.note.ok ? '' : ' ms-fix')) : `<span>${counter}<b>${workshop ? 'Hold' : this.gauge.psi ? this.gauge.psi + ' psi' : this.d.setBrake ? 'Parked' : 'Active'}</b></span>`}
      </div>`;
    const go = this.panel.querySelector<HTMLButtonElement>('.ms-exercise')!;
    this.display = this.panel.querySelector<HTMLElement>('.ms-testing span b');
    if (active) this.instrument();
    go.disabled = active || workshop;
    if (had && !go.disabled) go.focus({ preventScroll: true });
  }
  private instrument() {
    const value = this.display;
    if (!value) return;
    const id = this.station.id,
      g = this.gauge,
      w = this.d.model.stepwells,
      gear = this.d.gear;
    let text: string;
    switch (id) {
      case 'front':
      case 'tail':
        text = String(g.blink);
        break;
      case 'tyre':
        text = g.psi + ' psi';
        break;
      case 'entry':
      case 'centre':
        text = Math.round((id === 'entry' ? w.front : w.rear) * 100) + '%';
        break;
      case 'blades':
        text = Math.round((g.rest * 180) / Math.PI) + '°';
        break;
      case 'tanks':
        text = gear.psi.toFixed(1) + ' psi';
        break;
      case 'park':
        text = Math.round(gear.rpm) + ' rpm';
        break;
    }
    if (value.textContent !== text) value.textContent = text;
  }
  private clear() {
    const d = this.d;
    this.lamps.openCircuit = 0;
    this.lamps.update(0, false);
    d.testBrake = false;
    d.turn = d.testPull = 0;
    d.gear.range = 'N';
    d.model.inspectTyre();
    d.model.doorTarget = 0;
    this.meter.head.visible = false;
    d.model.windshield.inspect(0, false);
    this.lit = false;
  }
  private begin() {
    const d = this.d,
      id = this.station.id;
    this.advice = '';
    this.elapsed = 0;
    this.gauge = reading();
    this.charge = d.gear.psi;
    this.x = d.bus.x;
    this.z = d.bus.z;
    if (id === 'front' || id === 'tail') {
      const side = id === 'front' ? -1 : 1;
      this.lamps.openCircuit = this.failed ? side : 0;
      d.signal(side);
    } else if (id === 'centre' || id === 'entry') {
      const drain = d.model.stepwells.set(id === 'centre' ? 'rear' : 'front', this.failed ? 0.42 : 1);
      d.gear.door(drain);
      this.sound.play('door');
    } else if (id === 'blades') {
      this.sound.play('relay');
    } else if (id === 'tanks') {
      d.testBrake = true;
      this.sound.play('airbrake');
    } else if (id === 'park') {
      d.gear.range = 'D';
      d.testPull = 0.31;
      this.sound.play('relay');
    } else this.sound.play('click');
    this.render();
  }
  press() {
    if (this.workshop) return false;
    if (!this.note) {
      if (this.elapsed < 0) this.begin();
      return false;
    }
    if (!this.note.ok) {
      this.advice = this.note.line + ' · Report the fault';
      this.sound.play('click');
      this.render();
      return false;
    }
    this.clear();
    this.sound.play('ticket');
    if (this.index === stations.length - 1) {
      this.d.yard = { fault: this.fault, queries: this.queries, seconds: Math.round(this.d.inspection) };
      return true;
    }
    this.index++;
    this.note = undefined;
    this.advice = '';
    this.elapsed = -1;
    this.gauge = reading();
    if (this.station.id === 'tyre' && this.failed) this.d.model.inspectTyre(69);
    this.render();
    return false;
  }
  report() {
    if (!this.note) return;
    this.queries = Math.min(10000, this.queries + 1);
    this.sound.play('relay');
    if (this.note.ok) {
      this.advice = this.note.line + ' · Within limits';
    } else {
      this.advice = repairNote(this.fault) + '. Retest before signing.';
      this.workshop = 1.87;
      this.elapsed = -1;
      this.note = undefined;
    }
    this.render();
  }
  step(dt: number, lit: number) {
    const d = this.d,
      g = this.gauge,
      w = d.model.stepwells,
      id = this.station.id;
    if (this.workshop) {
      this.workshop = Math.max(0, this.workshop - dt);
      if (!this.workshop) {
        this.repaired = true;
        this.clear();
        this.advice = 'Repair logged · Test the same part again.';
        if (id === 'tanks') d.gear.psi = Math.max(d.gear.psi, 116);
        this.sound.play('relay');
        this.gauge = reading();
        this.render();
      }
      return;
    }
    if (this.elapsed < 0 || this.note) return;
    this.elapsed += dt;
    const t = this.elapsed;
    g.held &&= d.bus.locked && d.setBrake && Math.hypot(d.bus.x - this.x, d.bus.z - this.z) < 0.01;
    switch (id) {
      case 'front':
      case 'tail':
        if (!this.lit && lit === (id === 'front' ? -1 : 1)) g.blink++;
        this.lit = lit !== 0;
        break;
      case 'tyre':
        g.psi = this.meter.read(t, this.failed ? 69 : this.pressure);
        break;
      case 'entry':
      case 'centre':
        g.front = Math.max(g.front, w.front);
        g.rear = Math.max(g.rear, w.rear);
        if (t >= 1.21 && w.target) {
          d.gear.door(w.set('both', 0));
          this.sound.play('door', false);
        }
        g.sealed = w.sealed;
        break;
      case 'blades':
        g.rest = d.model.windshield.inspect(t, this.failed);
        g.sweep = Math.max(g.sweep, g.rest);
        break;
      case 'tanks':
        if (this.failed && t < 1.73) d.gear.psi -= dt * 4.35;
        if (t > 1.39) d.testBrake = false;
        g.drop = this.charge - d.gear.psi;
        break;
      case 'park':
        g.rpm = Math.max(g.rpm, d.gear.rpm);
        if (t > 1.42) {
          d.testPull = 0;
          d.gear.range = 'N';
        }
        break;
    }
    if (Math.floor(t * 12) !== Math.floor((t - dt) * 12)) this.instrument();
    if (t >= seconds) {
      this.note = readCheck(id, g);
      d.turn = 0;
      this.sound.play('click');
      this.render();
    }
  }
  dispose() {
    this.clear();
    const d = this.d;
    d.operation.wiper = 1;
    this.meter.dispose();
    if (d.yard) {
      d.operation.detailed = d.operation.panel = d.operation.checked = true;
      d.gear.range = 'N';
      d.setBrake = true;
    } else {
      d.gear.range = 'auto';
      d.setBrake = false;
    }
    this.panel.remove();
    this.host.classList.remove('on-stand');
  }
}
