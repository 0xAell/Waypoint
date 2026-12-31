import * as T from 'three';
import { smooth, clamp } from '../core/math';
import { bindings } from '../core/bindings';
import { RunBox } from './run-box';
import { SwitchRack } from './panel';
import { lamps, wipers, ventilation } from './operation';
import type { BusModel } from '../bus/model';
import type { Duty } from './duty';
import { board } from '../bus/stock';
import { selectorX, selectorY, keyZ } from '../bus/controlReach';
import { WheelDrill } from './wheelDrill';
import { helm } from '../bus/stalks';
import './console.css';

// 0 is the road, 2 is the wheel at rest. The other two are side panels.
type Side = -1 | 0 | 1 | 2;
const duties = ['starter', 'selectR', 'selectN', 'selectD', 'timetable'];
const locations = [
  [0.318, 0.784, -0.701],
  [selectorX(0), selectorY, keyZ],
  [selectorX(1), selectorY, keyZ],
  [selectorX(2), selectorY, keyZ],
  [board.x, 0.871, board.z],
] as const;
const shiftLabel = (op: Duty['operation'], key: string) => {
  switch (key) {
    case 'assist':
      return 'Steering assistance';
    case 'course':
      return 'Pedal assistance';
    case 'starter':
      return 'Ignition · 3';
    case 'selectR':
      return 'Reverse · 4';
    case 'selectN':
      return 'Neutral · 5';
    case 'selectD':
      return 'Drive · 6';
    case 'timetable':
      return 'Running sheet';
    case 'packet':
      return 'Read paper · J';
    case 'knee':
      return op.down ? 'Raise · 7' : 'Kneel · 7';
    case 'ramp':
      return op.extended ? 'Stow plate · 8' : 'Extend plate · 8';
    case 'beam':
      return 'Headlights · ' + lamps[op.beam];
    case 'wiper':
      return 'Wipers · ' + wipers[op.wiper];
    case 'vent':
      return 'Air · ' + ventilation[op.mode];
    case 'retard':
      return 'Retarder · 9';
    case 'hazards':
      return 'Hazards · ' + (op.hazards ? 'on' : 'off');
    case 'lights':
      return 'Saloon lights · L';
    case 'panelPark':
      return 'Parking brake · T';
    case 'doors':
      return 'Both doors · ' + bindings.name('E');
    case 'frontDoor':
      return 'Front door · ' + bindings.name('Semicolon');
    case 'rearDoor':
      return 'Rear door · ' + bindings.name('Quote');
  }
  return '';
};

export const inspectors = `<div class="ms-lean">
 <i class="ln-marker" hidden></i>
 <div class="ln-title ms-dark"><span></span><strong></strong></div>
 <div class="ln-keys">
 <button data-city="switches">Switches</button>
 <button data-city="column">Wheel</button>
 <button data-city="forward">Road</button>
 <button data-city="selector">Ignition</button>
 </div></div>`;

/** The driver can lean to either side at a stand. The distant controls are
 * inspected first. Picking only occurs after the leaning motion has ended.
 * Changes take exactly the same path through Operation as the keyboard. */
export class Console {
  readonly rack: SwitchRack;
  readonly box: RunBox;
  side: Side = 0;
  hover = '';
  private frame;
  private marker;
  private control = false;
  private drill = new WheelDrill();
  private ray = new T.Ray();
  private inverse = new T.Matrix4();
  private bar;
  private upper;
  private lower;
  private status;
  private travel = 0;
  private angle = 0;
  private aim = new T.Vector3();
  private eye = new T.Vector3();
  private focus = new T.Vector3();
  private gaze = new T.Vector3();
  private cab: T.Object3D;
  private point3 = new T.Vector3();
  constructor(
    bus: BusModel,
    private cam: T.PerspectiveCamera,
    road: HTMLElement,
  ) {
    this.cab = bus.station;
    this.rack = new SwitchRack(this.cab, bus.contactShade);
    this.box = new RunBox(this.cab);
    this.frame = road;
    this.bar = road.querySelector<HTMLElement>('.ms-lean')!;
    this.marker = this.bar.querySelector<HTMLElement>('.ln-marker')!;
    this.upper = this.bar.querySelector('span')!;
    this.lower = this.bar.querySelector('strong')!;
    this.status = Array.from(this.bar.querySelectorAll('button'));
  }
  get busy() {
    return this.side !== 0;
  }
  startShift(duty: Duty) {
    this.drill = new WheelDrill();
    this.rack.follow(duty, true);
  }
  get wheelView() {
    return this.side === 2;
  }
  get onRim() {
    return this.wheelView && this.angle === 0 && this.travel === 1;
  }
  turn(i: Side, instant = false) {
    this.pointAt('');
    this.side = i;
    if (instant) {
      this.angle = i === 2 ? 0 : i;
      this.travel = i ? 1 : 0;
    }
    this.frame.classList.toggle('leaning', !!i);
    this.bar.classList.toggle('engraved',this.rack.through && (i===-1 || i===1));
    this.frame.classList.toggle('looking-wheel', this.wheelView);
    // Announce a change of task without reading every degree of steering.
    if (this.wheelView) this.lower.setAttribute('aria-live', 'polite');
    else this.lower.removeAttribute('aria-live');
    this.upper.parentElement!.removeAttribute('data-step');
    const press = ['switches', 'forward', 'selector', 'column'][i + 1];
    for (const key of this.status) key.setAttribute('aria-pressed', String(key.dataset.city === press));
  }
  pointAt(key: string) {
    this.hover = key;
    this.control = false;
    this.marker.hidden = true;
  }
  select(key: string, d: Duty) {
    if (key === 'forward' || key === 'switches' || key === 'selector') return key;
    if (this.wheelView) return key === 'use' && this.onRim ? 'horn' : undefined;
    if (this.side !== this.angle || this.travel < 1) return;
    const keys =
      this.side === -1
        ? this.rack.keys.filter((q) => !q.manual || d.operation.detailed).map((q) => q.key)
        : d.operation.detailed
          ? [...duties]
          : ['timetable'];
    const at = keys.indexOf(this.hover === 'packet' ? 'timetable' : this.hover);
    if (key === 'use' && at !== -1 && this.control)
      return keys[at] === 'timetable' && d.notes.pending ? 'packet' : keys[at];
    const dir = key === 'left' || key === 'up' ? -1 : 1;
    const step = (key === 'up' || key === 'down') && this.side === -1 ? 2 : 1;
    const next = at === -1 ? 0 : (at + dir * step + keys.length) % keys.length;
    this.control = true;
    this.hover = keys[next] === 'timetable' && d.notes.pending ? 'packet' : keys[next];
  }
  locate() {
    if (!this.control || !this.hover || !this.side || this.travel !== 1 || this.angle !== this.side) return;
    const pos = this.point(this.hover === 'packet' ? 'timetable' : this.hover).project(this.cam);
    this.marker.hidden = false;
    this.marker.style.left = ((pos.x + 1) * 50).toFixed(2) + 'vw';
    this.marker.style.top = ((1 - pos.y) * 50).toFixed(2) + 'vh';
  }
  openAt(x: number, y: number) {
    return this.travel ? '' : this.region(x,y);
  }
  private region(x: number, y: number) {
    const { origin, direction } = this.ray;
    origin.setFromMatrixPosition(this.cam.matrixWorld);
    direction.set(x, y, 0.5).unproject(this.cam).sub(origin).normalize();
    this.ray.applyMatrix4(this.inverse.copy(this.rack.group.matrixWorld).invert());
    if (direction.z < -0.001) {
      this.ray.at((0.017 - origin.z) / direction.z, this.point3);
      if (origin.z > 0.017 && Math.abs(this.point3.x) < 0.111 && Math.abs(this.point3.y) < 0.196) return 'switches';
    }
    this.ray
      .applyMatrix4(this.rack.group.matrixWorld)
      .applyMatrix4(this.inverse.copy(this.cab.matrixWorld).invert());
    if (direction.z < -0.001 && origin.z > -0.718) {
      this.ray.at((-0.718 - origin.z) / direction.z, this.point3);
      if (Math.abs(this.point3.x - 0.399) < 0.12 && Math.abs(this.point3.y - 0.774) < 0.056) return 'selector';
    }
    if (direction.y < -0.001 && origin.y > 0.87) {
      this.ray.at((0.87 - origin.y) / direction.y, this.point3);
      if (Math.abs(this.point3.x - board.x) < board.w * 0.53 && Math.abs(this.point3.z - board.z) < board.d * 0.58)
        return 'selector';
    }
    return '';
  }
  step(d: Duty, dt: number, reduced: boolean, gas: number, leave: boolean) {
    this.rack.update(d, dt, reduced);
    this.box.step(d, dt);
    if (this.busy && (leave || Math.abs(d.bus.v) > 0.14 || gas > 0.015)) this.turn(0, leave);
    // Ease into the detailed view without letting the camera drift after a
    // driver takes power. A shoulder-to-shoulder pass takes about 0.38 s.
    const move = Math.min(1, dt * (this.busy ? 5.3 : 7.4));
    const aim = this.wheelView ? 0 : this.side;
    const target = this.busy ? 1 : 0;
    if (reduced) {
      this.angle = aim;
      this.travel = target;
    } else {
      this.travel += clamp(target - this.travel, -move, move);
      if (this.side) this.angle += clamp(aim - this.angle, -move, move);
      if (!this.travel) this.angle = 0;
    }
    if (this.wheelView) {
      this.drill.show(d, this.upper.parentElement!, this.upper, this.lower);
      return;
    }
    if (this.busy) {
      const { operation: op } = d;
      const helper =
        this.side === 1
          ? op.detailed
            ? 'Ignition & transmission'
            : 'Run card · automatic gears'
          : 'Driver controls';
      const current = (this.control ? 'A · ' : '') + shiftLabel(op, this.hover);
      const read = op.waiting
        ? op.hint?.join(' · ')
        : op.detailed && !op.ready && op.hint
          ? op.hint.join(' · ')
          : null;
      const text =
        d.flashTime > 0
          ? d.flash
          : read ||
            'Park ' +
              (d.setBrake ? 'set' : 'off') +
              '   ·   ' +
              op.display +
              '   ·   ' +
              Math.round(d.gear.available) +
              ' psi';
      if ((current || helper) !== this.upper.textContent) this.upper.textContent = current || helper;
      if (text !== this.lower.textContent) this.lower.textContent = text;
    }
  }
  pose(target: T.Vector3) {
    if (!this.travel) return;
    const cam = this.cam,
      away = smooth(0, 1, this.travel),
      right = smooth(-1, 1, this.angle);
    this.eye.set(-0.362, 1.399, -0.54).lerp(this.gaze.set(0.438, 1.161, -0.464), right);
    this.aim.set(-0.369, 0.977, -0.895).lerp(this.gaze.set(0.424, 0.824, -0.825), right);
    // Come back over the driver's lap when crossing between panels. This
    // clears the top of the steering column, even at the fastest transition.
    const central = 1 - smooth(0, 1, Math.abs(this.angle));
    this.eye.lerp(this.gaze.set(0, 1.331, -0.027), central);
    this.aim.lerp(this.gaze.set(0, helm.height + 0.013, helm.z), central);
    this.gaze.copy(target).sub(cam.position).normalize();
    this.focus.subVectors(this.aim, this.eye).normalize().transformDirection(this.cab.matrixWorld);
    this.gaze.lerp(this.focus, away).normalize();
    cam.position.lerp(this.eye.applyMatrix4(this.cab.matrixWorld), away);
    target.copy(cam.position).addScaledVector(this.gaze, 10);
    const panel = 48 - 0.2 * right + Math.max(0, 0.83 - cam.aspect) * 54;
    // Keep the wrists, watch and fingertips in frame on narrow screens.
    const rim = (2 * Math.atan(Math.max(0.474, 0.495 / cam.aspect)) * 180) / Math.PI;
    cam.fov += (panel + (rim - panel) * central - cam.fov) * away;
  }
  point(name: string) {
    const i = duties.indexOf(name);
    if (i >= 0) return this.point3.fromArray(locations[i]).applyMatrix4(this.cab.matrixWorld);
    const k = this.rack.keys.findIndex((c) => c.key === name);
    return this.rack.point(k);
  }
  hit(d: Duty, x: number, y: number, width: number, height: number) {
    if (!this.side || this.side !== this.angle || this.travel < 1) return '';
    let winner = '',
      gap = Infinity;
    const pick = (key: string, radius: number) => {
      const pixel = this.point(key).project(this.cam);
      if (pixel.z < 0 || pixel.z > 1) return;
      const dx = (pixel.x - x) * width * 0.5,
        dy = (pixel.y - y) * height * 0.5;
      const dist = dx * dx + dy * dy;
      if (dist >= gap || dist > radius * radius) return;
      gap = dist;
      winner = key;
    };
    if (this.side === -1) {
      const tolerance = clamp(0.058 * height, 23, 125);
      for (const item of this.rack.keys) {
        if (item.manual && !d.operation.detailed) continue;
        pick(item.key, tolerance);
      }
    } else {
      if (d.operation.detailed) for (let i = 0; i < 4; i++) pick(duties[i], clamp(0.061 * height, 20, 182));
      pick('timetable', height * 0.129);
      if (winner === 'timetable' && d.notes.pending) winner = 'packet';
    }
    // A tap on the windscreen or side window lifts our gaze. Leave the
    // gaps between the keys inert so a near miss won't shut the panel.
    if (!winner && this.rack.through && !this.region(x, y)) return 'forward';
    return winner;
  }
}
