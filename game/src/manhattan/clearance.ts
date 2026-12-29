import * as T from 'three';
import { BUS, type Controls } from '../bus/physics';
import { contact, discContact, type Box } from '../world/colliders';
import { walk } from './crossing';
import type { Duty } from './duty';

const trail = BUS.length / 2 - BUS.rear;
const post = new T.Vector3();

// Constant steer projection of the rear overhang about the rear axle.
// This is a parking aid. The live solver still integrates tyre slip, road
// slope, wheel contact and rotational inertia on each physics tick.
export class Clearance {
  distance = Infinity;
  reversing = false;
  person = false;
  hold = false;
  private armed = false;
  private next = 0;
  constructor(private d: Duty) {}
  curve(m: number, steer: number, x = 0) {
    const k = Math.tan(steer) / (BUS.rear - BUS.front),
      turn = k * m;
    const c = Math.cos(turn),
      s = Math.sin(turn);
    return {
      x: (k ? (c - 1) / k : 0) - s * trail + x * c,
      z: BUS.rear + (k ? s / k : m) + c * trail + x * s,
      yaw: -turn,
    };
  }
  crossers() {
    const d = this.d,
      b = d.bus;
    const pts: { x: number; z: number }[] = [];
    // Sample the same phases as the pedestrian meshes, plus the next
    // half-step into the swept lane for the reaction margin.
    for (const [signal, walkers] of d.walks) {
      if (Math.abs(signal.x - b.x) > 27 || Math.abs(signal.z - b.z) > 27) continue;
      for (const path of walkers)
        for (const dt of [0, 0.39, 0.78]) {
          const p = walk(signal, d.roadTime + dt, path);
          if (p.progress > 0 && p.progress < 1) pts.push(p);
        }
    }
    for (const t of d.coach.people) {
      const actor = t.rider.fig.root;
      if (!actor.visible || actor.parent !== d.district.scene) continue;
      pts.push(actor.position);
    }
    return pts;
  }
  scan() {
    const d = this.d,
      b = d.bus;
    const tail = b.toWorld(0, 0, b.hz);
    const objects: Box[] = [];
    for (const wall of d.district.col.near(tail.x, tail.z, 10)) {
      if (Math.abs(wall.x - tail.x) <= wall.hx + wall.hz + 10 && Math.abs(wall.z - tail.z) <= wall.hx + wall.hz + 10)
        objects.push(wall);
    }
    for (const car of d.fleet.bodies()) {
      if (Math.abs(car.x - tail.x) > 13 || Math.abs(car.z - tail.z) > 13) continue;
      objects.push({ x: car.x, z: car.z, yaw: car.yaw, hx: car.hx ?? 0.91, hz: car.hz ?? 2.27 });
    }
    const crossing = this.crossers();
    this.distance = Infinity;
    this.person = false;
    let carAt = Infinity;
    for (let k = 0; k <= 40; k++) {
      const s = k * 0.2,
        q = this.curve(s, b.steer);
      const point = b.toWorld(q.x, 0, q.z);
      const strip = { x: point.x, z: point.z, hx: b.hx + 0.059, hz: 0.11, yaw: b.yaw + q.yaw };
      if (!Number.isFinite(carAt) && objects.some((o) => contact(strip, o))) carAt = s;
      if (crossing.some((p) => discContact(p.x, p.z, 0.43, strip))) {
        this.distance = s;
        this.person = true;
        break;
      }
    }
    this.distance = Math.min(carAt, this.distance);
  }
  step(dt: number, human: Controls, pedals: Controls) {
    const b = this.d.bus;
    this.next -= dt;
    const reverse = this.d.gear.range === 'R' || b.v < -0.08 || b.backing || (!!human.reverse && b.canBackUp);
    if (!reverse) {
      this.reversing = this.hold = this.armed = this.person = false;
      this.distance = Infinity;
      this.next = 0;
      return;
    }
    this.reversing = true;
    if (this.next <= 0) {
      this.scan();
      this.next = 0.065;
    }
    const v = Math.max(-b.v, 0);
    if (this.person && this.distance < 1.18 + v * 0.45 + (v * v) / 6.8) {
      this.hold = true;
      this.armed = false;
    } else if (this.hold) {
      if (!human.throttle && !human.reverse) this.armed = true;
      else if (this.armed && (this.d.gear.range === 'R' ? human.throttle : human.reverse)) this.hold = false;
    }
    if (this.hold) {
      pedals.throttle = 0;
      pedals.reverse = 0;
      pedals.brake = 1;
      this.d.notice(
        this.person
          ? 'Person behind the bus · brake applied'
          : this.armed
            ? 'Clear · ease back when ready'
            : 'Clear · release the pedal to reset',
        0.33,
      );
    }
  }

  paint(cam: T.PerspectiveCamera, ui: HTMLElement) {
    ui.hidden = !this.reversing;
    if (ui.hidden) return;
    const b = this.d.bus;
    const project = (s: number, edge: number) => {
      const p = this.curve(s, b.steer, edge);
      post.set(p.x, 0, p.z).applyMatrix4(this.d.model.root.matrixWorld).project(cam);
      return `${(168 + 168 * post.x).toFixed(2)},${(50 - 50 * post.y).toFixed(2)}`;
    };
    const paths = ui.querySelectorAll('path');
    let i = 0;
    for (const side of [-1, 1]) {
      let line = '';
      for (let j = 0; j <= 29; j++) {
        line += (j ? 'L' : 'M') + project(1.17 + j * 0.24, side * 1.26);
      }
      paths[i++].setAttribute('d', line);
    }
    for (const s of [1.4, 3, 6]) {
      paths[i++].setAttribute(
        'd',
        `M${project(s, -1.26)}L${project(s, -0.82)}M${project(s, 1.26)}L${project(s, 0.82)}`,
      );
    }
    ui.classList.toggle('caution', this.distance < 3.5 || this.person);
    const label = ui.querySelector('span')!;
    const text = this.person
      ? 'Check rear'
      : Number.isFinite(this.distance)
        ? (this.distance * 3.28084).toFixed(1) + ' ft'
        : this.d.school?.live&&this.d.school.sequence.step===1
          ? 'B · '+this.d.school.mark
          : 'Reverse';
    if (label.textContent !== text) label.textContent = text;
  }
}
