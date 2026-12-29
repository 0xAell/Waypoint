import * as T from 'three';
import { lerp, smooth } from '../core/math';
import { Beat, Local, upperArm, forearm, thigh, shin, sole, solve } from '../world/footfall';
import { outfit } from '../world/nightShift';
import { dress } from '../world/nightDress';
import { PavementShade } from '../world/pavementShade';
import { Sculpt } from '../passengers/sculpt';
import { threads, tones } from './townCar';
import { elevation } from './line';
import type { Hire } from './taxiStand';

function traveler(slot: number) {
  const root = new T.Group();
  const hat = (['curl', 'bun', 'beret', 'peak', 'curl', 'knit', 'curl', 'bun'] as const)[slot];
  const look = outfit(hat, threads[(slot * 7 + 5) % 8], '#be935c', slot, 0.933, 0.995, {
    skin: tones[(slot * 5 + 2) % 8],
    glasses: slot === 4 || slot === 1,
  });
  const person = new Local('talk', Beat.strip(4.1), look, slot + 0.4, 1.286);
  const cast = new Sculpt();
  dress(cast, person, 1);
  root.add(person.root);
  const skin = cast.bind(root, { radius: 2.18 });
  root.name = 'Passenger · taxi stand ' + slot;
  return { root, skin, person };
}
const hit = new T.Vector3();
const goal = new T.Vector3();
type Actor = ReturnType<typeof traveler>;

/** The same trip that changes the meter owns the person on the walk.
 * Work in vehicle space even when the actor steps up onto Fifth. A pickup
 * and a drop share the seat and the footwell, traversed in reverse order. */
export class SideFare {
  private previous?: Hire;
  private actors = new Map<number, Actor>();
  private shade = new PavementShade(2);
  visible?: Actor;
  constructor(private group: T.Group) {
    group.add(this.shade.mesh);
  }
  reset() {
    this.begin();
    this.previous = undefined;
  }
  begin() {
    if (this.visible) this.visible.root.visible = false;
    this.visible = undefined;
  }
  pose(trip: Hire, time: number, r2: number) {
    const t = trip.seconds - trip.time + 3.65;
    const mount = trip.drop ? -t : t;
    if (mount > 0.313 || r2 > 54 * 54) return false;
    this.previous = trip;
    const index = (trip.car.badge ?? 0) % 8;
    if (!this.actors.has(index)) {
      const a = traveler(index);
      this.group.add(a.root);
      this.actors.set(index, a);
    }
    const actor = (this.visible = this.actors.get(index)!);
    actor.root.visible = true;
    const { person: p, skin } = actor;
    const stop = trip.stop,
      dir = stop.dir,
      scale = p.look.scale;
    // A wave, a pace to the rear door, then a turn before sitting.
    const approach = smooth(-2.38, -1.22, mount);
    const step = smooth(-1.33, -0.66, mount);
    const seat = smooth(-0.88, 0.22, mount);
    const bend = smooth(-1.25, -0.42, mount);
    const lean = bend * smooth(0.34, -0.24, mount);
    const signal = trip.drop ? 0 : smooth(0.13, 1.07, trip.elapsed) * smooth(3.55, 10, trip.distance);
    const angle = dir > 0 ? Math.PI : 0;
    const enter = -1.27 + 0.04 * index;
    const face = smooth(-1.08, -1.98, mount);
    const yaw = lerp(lerp(enter, 0, smooth(-0.88, 0.19, mount)), trip.drop ? -0.635 : 1.312, face);
    const x =
      2.13 -
      0.24 * approach -
      0.61 * step -
      0.836 * seat -
      0.31 * smooth(-2.87, -2.1, mount) * smooth(-1.41, -2.01, mount);
    const z = 1.15 - 0.12 * approach - 0.26 * step - 0.096 * seat;
    const wx = stop.x + dir * (2.08 - x),
      wz = stop.z - dir * z;
    const height = elevation(wz) + 0.17;
    const moving = approach + step + seat;
    p.pose(time, false, false, undefined, moving * 0.48 - p.seed);
    p.place.x = wx;
    p.place.y = height;
    p.place.z = wz;
    p.place.yaw = angle + yaw;
    p.root.position.set(wx, height, wz);
    p.root.rotation.y = angle + yaw;
    skin.boundingSphere!.center.set(wx, height + 0.84, wz);
    const body = p.body;
    body.position.y = lerp(body.position.y, 0.511, bend) + 0.078 * seat;
    body.rotation.x -= 0.85 * lean + 0.161 * seat;
    body.rotation.y += 0.284 * (1 - step) * (1 - face);
    p.head.rotation.y += 0.61 * (1 - step) * (1 - face) + 0.19 * lean + 0.31 * face * signal;
    p.head.rotation.x += 0.187 * lean;
    for (const leg of p.legs) {
      const side = leg.side;
      const plant = smooth(-1.86, -1.05, mount);
      const legIn = smooth(-0.87 + side * 0.172, 0.085 + side * 0.172, mount);
      leg.thigh.position.set(side * 0.103, 0, 0).add(body.position);
      const z = -0.106 * side;
      leg.boot.position.lerp(goal.set(side * 0.119, sole + 0.094 * Math.sin(Math.PI * plant), z), plant);
      leg.boot.position.lerp(goal.set(side * 0.111, 0.293 + 0.091 * Math.sin(Math.PI * legIn), -0.435), legIn);
      leg.boot.rotation.x *= 1 - plant;
      leg.boot.rotation.y *= 1 - plant;
      solve(leg.thigh, leg.shin, leg.boot.position, thigh, shin, side * 0.118, 0, -1);
    }
    for (const arm of p.arms) {
      const { side, upper, lower, hand } = arm;
      upper.position
        .set(side * p.shoulder, 0.459, 0.003)
        .applyQuaternion(body.quaternion)
        .add(body.position);
      if (side > 0) {
        hand.position.lerp(goal.set(0.423, 1.79, 0.063), signal);
        hand.rotation.x += signal * 2.8;
      }
      const reach = smooth(-2.87, -1.91, mount) * smooth(-0.53, -1.36, mount);
      if (side > 0 && reach > 0) {
        const pull = smooth(-1.98, -1.01, mount);
        const theta = 1.192 * pull;
        hit.set(0.93 + 0.62 * Math.sin(theta) - x, 0.871 - 0.13, 0.116 + 0.62 * Math.cos(theta) - z);
        hit.applyAxisAngle(THREE_Y, -yaw).multiplyScalar(1 / scale);
        hit.sub(upper.position).clampLength(0, 0.62).add(upper.position);
        hand.position.lerp(hit, reach);
      }
      hand.position.lerp(goal.set(side * 0.186, 0.691, -0.286), bend);
      solve(upper, lower, hand.position, upperArm, forearm, side * 0.35, -1, 0.089);
    }
    p.root.updateMatrixWorld(true);
    if (step < 0.64 && r2 < 1200) this.shade.ground(p, r2);
    return true;
  }
  finish(eye?: { x: number; z: number }, time = 0) {
    // Don't disappear with the taxi on a drop. Wait at the walk until
    // the player leaves the block, or a new fare claims this stand.
    if (eye && !this.visible && this.previous?.drop && this.previous.taken) {
      const q = this.previous;
      const d2 = (q.stop.x - eye.x) ** 2 + (q.stop.z - eye.z) ** 2;
      if (d2 > 54 * 54) this.previous = undefined;
      else if (q.car.trip !== q) this.pose(q, time, d2);
    }
    this.shade.finish();
  }
}
const THREE_Y = new T.Vector3(0, 1, 0);
