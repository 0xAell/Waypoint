import * as T from 'three';
import { flick, indicator } from './stalks';
import { smooth } from '../core/math';
import type { DrivingHand } from './drivingHand';

// In station space. The picking ray, the moving panel and the fingertip
// use the same axes. Forward is -Z. Measurements are in metres.
export const mount = {
  x: -0.369,
  y: 0.977,
  z: -0.895,
  tilt: -0.95,
  width: 0.876,
  length: 0.897,
};
export function pivot(i: number): [number, number, number] {
  return i >= 8
    ? [0.047 * (i - 9.5), -0.144, 0.004]
    : [(i % 2 ? 1 : -1) * 0.048, 0.144 - 0.072 * Math.floor(i / 2), 0.004];
}
export const ignitionHub = { x: 0.318, y: 0.784, z: -0.714, height: 0.019, eye: -0.025, eyeZ: 0.012 };
export const selectorX = (i: number) => 0.428 + (i - 1) * 0.056;
export const selectorY = 0.783,
  keyZ = -0.7255,
  keyStroke = 0.012;
const panelRotation = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), mount.tilt);
const press = new T.Euler(),
  twist = new T.Euler(0, 0, 0, 'ZYX');
const inside = new T.Quaternion(),
  normal = new T.Vector3();
const point = new T.Vector3(),
  hand = new T.Vector3();
// A separate right-hand contact can have a moving face. Its owner
// supplies both the point of contact and the surface normal in desk space.
export interface DeskContact {
  holder: object;
  held(): boolean;
  aim(goal:T.Vector3, normal:T.Vector3, wrist:T.Quaternion, press:number, slide:number):void;
}
type Action = { key: string; side: 1 | -1; index: number; from: number; to: number; previous?: number; contact?: DeskContact };

/** A short piece of motion, never a second source of input. The sim can
 * accept another command, brake or change driver during a reach. Later
 * commands replace a pending one instead of building up a queue of arms. */
export class ControlReach {
  active?: Action;
  private waiting?: Action;
  private expiry = 0;
  age = 0;
  touch = 0;
  lift = 0;
  spread = 0;
  weight = 0;
  travel = 0;
  goal = new T.Vector3();
  pad = new T.Vector3();
  private face = new T.Vector3();
  private rot = new T.Quaternion();
  private arc = 0;
  private time = 0;
  get side() {
    return this.active?.side ?? 0;
  }
  get busy() {
    return !!this.active;
  }
  turn = 0;
  retarder = 0;
  ignition = false;
  useDesk(key:string, contact:DeskContact) {
    if (this.active?.contact?.holder === contact.holder && this.travel < .5) return;
    this.waiting={key,side:1,index:3,from:0,to:1,contact};
    // The parking brake can still be travelling when the driver opens
    // the doors. Wait for that wrist to settle before lifting the other.
    this.expiry=.96;
  }
  holding(pad:object) {
    return this.active?.contact?.holder===pad || this.waiting?.contact?.holder===pad;
  }
  get doorButton() {
    return this.active?.key==='door-cap' || this.waiting?.key==='door-cap';
  }
  signal(from: number, to: number) {
    this.ask('indicator', indicator, from, to);
  }
  get clasp() {
    return this.turningKey ? 1 - Math.min(1, (1 - this.weight) / 0.055) : -1;
  }
  get turningKey() {
    return this.active?.side === 1 && this.active.index < 0;
  }
  get rotation() {
    const active = this.active;
    if (active?.side === 1 && active.index < 0) {
      const turn = active.from + (active.to - active.from) * this.travel;
      return -0.87 * turn - (active.to ? 0.189 * Math.sin(Math.PI * this.travel) : 0);
    }
    if (this.waiting?.side === 1 && this.waiting.index < 0) return -0.87 * this.waiting.from;
    return this.ignition ? -0.87 : 0;
  }
  ask(key: string, index: number, from: number, to: number, side: -1 | 1 = -1, previous?: number) {
    if (from === to) return;
    const current = this.active;
    if (current?.key === key && current.side === side && current.index === index && this.travel === 0) {
      // Rapid clicks on a dial are one reach to the final setting.
      current.to = to;
      return;
    }
    this.waiting = { key, index, side, from, to, previous };
    this.expiry = 0.62;
  }
  clear() {
    this.active = this.waiting = undefined;
    this.age = this.touch = this.spread = this.weight = this.lift = this.travel = this.arc = 0;
  }
  // Visual control travel only. The actual doors, safety interlock,
  // change of range and telltales respond to the driver immediately.
  moving(index: number) {
    return this.active?.side === -1 && this.active.index === index;
  }
  indication(index: number, value: number) {
    const action = this.active;
    if (action?.side === -1 && index === action.index) {
      return action.from + (action.to - action.from) * this.travel;
    }
    if (this.waiting?.side === -1 && this.waiting.index === index && value === this.waiting.to)
      return this.waiting.from;
    return value;
  }
  depth(index: number, down: boolean) {
    const a = this.active;
    if (a?.side === 1 && a.index >= 0) {
      if (index === a.index) return keyStroke * this.travel;
      if (index === a.previous) return keyStroke * (1 - this.travel);
    }
    if (this.waiting?.side === 1 && this.waiting.index >= 0) {
      if (index === this.waiting.index) return 0;
      if (index === this.waiting.previous) return keyStroke;
    }
    return down ? keyStroke : 0;
  }
  advance(dt: number, occupied: boolean, reduced: boolean) {
    if (reduced || dt > 0.22) {
      this.clear();
      return;
    }
    if (dt <= 0) return;
    if (this.waiting && (this.expiry -= dt) < 0) this.waiting = undefined;
    if (!this.active && this.waiting && !occupied) {
      this.active = this.waiting;
      this.waiting = undefined;
      this.time = this.active.contact ? .402 : this.active.side === -1 && this.active.index < 4 ? 0.393 : 0.328;
      this.age = 0;
    }
    const a = this.active;
    if (!a) return;
    this.age += dt;
    // Uncurl in place first. Cross the rim only after the fingertips
    // are free. Return along the same clear path with the switch set.
    const contact = this.turningKey ? 0.278 : a.contact ? .142 : .124;
    // A second grab during the return stroke must not rewind the arm.
    if(a.contact?.held() && this.age-dt<=this.time+.074)this.age=Math.min(this.age,this.time+.074);
    const t = Math.min(this.age, 2 * this.time + contact - this.age);
    if (t <= 0) {
      const waiting = this.waiting;
      this.clear();
      this.waiting = waiting;
      return;
    }
    this.spread = smooth(0, 0.062, t);
    this.lift = 0.103 * smooth(0.012, 0.098, t);
    this.weight = smooth(0.055, this.time, t);
    this.arc = Math.sin(this.weight * Math.PI);
    this.touch = smooth(this.time - 0.033, this.time, t);
    this.travel = smooth(this.time + 0.008, this.time + contact - 0.012, this.age);
    const i = a.index;
    this.face.set(0, 0, 1);
    if(a.contact) {
      a.contact.aim(this.goal,this.face,this.rot,this.touch,this.travel);
    } else if (a.side === 1) {
      if (i < 0) {
        const { x, y, z } = ignitionHub;
        const roll = this.rotation;
        const cos = Math.cos(roll),
          sin = Math.sin(roll);
        const half = ignitionHub.height * 0.5;
        this.goal.set(x + 0.005 * cos - half * sin, y + 0.005 * sin + half * cos, z + 0.005);
        this.face.set(-sin, cos, 0);
        this.rot.setFromEuler(twist.set(0, -0.28, 0.97 + roll));
      } else {
        this.goal.set(selectorX(i), selectorY, keyZ - this.depth(i, true));
        this.rot.setFromEuler(press.set(0, -0.42, 0.98));
      }
    } else if (i === indicator) {
      const direction = a.to - a.from;
      flick(this.indication(i, a.to), direction, this.goal, this.face);
      this.rot.setFromEuler(press.set(0.03, 0.04, direction > 0 ? -0.16 : -0.7));
    } else {
      const [x, y, z] = pivot(i);
      const value = this.indication(i, a.to);
      const turn = i > 8 ? -1.17 * value : 0;
      const offset = i > 8 ? 0.01095 : 0;
      const rocker = i >= 4 && i < 8;
      const pitch = rocker ? 0.27 - value * 0.54 : 0;
      const land = a.to ? 0.008 : -0.008;
      const rise = rocker ? land * Math.cos(pitch) - 0.012 * Math.sin(pitch) : i >= 8 ? 0.006 : 0;
      const height =
        i < 4
          ? 0.02575
          : rocker
            ? 0.003 + land * Math.sin(pitch) + 0.012 * Math.cos(pitch)
            : i === 8
              ? 0.02865 + 0.015 * value
              : 0.0292;
      this.goal
        .set(
          (x + offset * Math.cos(turn)) * mount.width,
          (y + rise + offset * Math.sin(turn)) * mount.length,
          z + height,
        )
        .applyQuaternion(panelRotation);
      this.face
        .set(0, -Math.sin(pitch) / mount.length, Math.cos(pitch))
        .normalize()
        .applyQuaternion(panelRotation);
      this.goal.x += mount.x;
      this.goal.y += mount.y;
      this.goal.z += mount.z;
      const twist = i > 8 ? -0.28 * value : i < 4 ? -0.25 * Math.sign(a.to - a.from) * (this.travel - 0.5) : 0;
      this.rot.setFromEuler(
        press.set(i >= 6 ? -0.117 : -0.19, i === 8 ? 0.837 : i < 8 && !(i % 2) ? 0.6 : 0.36, -1.22 + twist),
      );
    }
  }
  pose(tip: T.Group, glove: DrivingHand) {
    const a = this.active;
    if (!a || this.weight <= 0) return;
    // Aim with the fitted index pad, not the origin of the palm. Roll
    // the wrist outwards along the clear side of the steering column.
    normal.copy(this.face).applyQuaternion(inside.copy(this.rot).invert());
    glove.fingertip(normal, this.pad, this.turningKey);
    hand.copy(this.pad).applyQuaternion(this.rot);
    point.subVectors(this.goal, hand);
    tip.position.lerp(point, this.weight);
    // The key sits behind the right spoke. The turn lever is deeper
    // still, so bias the arc outwards on the last part of its approach.
    tip.position.x +=
      a.side * (a.index === indicator ? 0.029 + 0.091 * this.weight : a.index < 0 ? 0.043 : 0.016) * this.arc;
    tip.position.y += 0.058 * this.arc * (this.turningKey ? 1 - 1.17 * smooth(0.73, 0.99, this.weight) : 1);
    tip.position.z += 0.058 * this.arc;
    tip.quaternion.slerp(this.rot, this.weight);
  }
}
