import * as T from 'three';
import type { BusPhysics } from '../bus/physics';
import { clamp, damp, smooth } from '../core/math';
import { distance, type Spot } from '../story/route';
import type { Transit } from '../story/transit';
import type { Interior } from './town';
import { impressions } from './quays';
import { Paint, halo, pool, star, milk, gold, PI } from './art';
import { Valet } from './valet';

// Every suitcase can be reached on foot, no double jump or previous
// optional quest required. The path to the next case is marked in gold.
export const racks: Spot[][] = [
  [
    { x: 7.8, z: 2.64 },
    { x: 6.72, z: -8.96 },
    { x: -8.78, z: -6.52 },
  ],
  [
    { x: -8.6, z: -18.47 },
    { x: 7.4, z: -23.78 },
    { x: -7.39, z: -30.42 },
  ],
  [
    { x: 8.6, z: -39.08 },
    { x: -8.31, z: -44.2 },
    { x: 6.28, z: -50.15 },
  ],
];
const subjects = ['The travelling cheese', 'Three little swimmers', 'A case of thunder'];

function casework() {
  const valet = new Valet();
  const { root, caseBody, feet } = valet;
  const crown = new Paint();
  star(crown.l, [0, 0, 0], 0.217, milk, 3.14);
  crown.l.torus(0.286, 0.026, gold, [0, 0, 0], undefined, 2 * PI, 2.748);
  halo(crown.group, [0, 0, 0], 1.743, gold, 0.63);
  const dot = crown.finish();
  root.add(dot);
  const shade = pool(root, 0, 0, 2.19, 1.35, '#140e15', 0.867, 0.046);
  return { root, caseBody, dot, feet, valet, shade };
}
function tracks() {
  const q = new Paint();
  for (const d of [-1, 1]) {
    q.l.ball(0.075, gold, [d * 0.107, 0, d * 0.125], [1, 0.24, 1.47], 8, 1.89);
    for (let i = -1; i <= 1; i++)
      q.l.ball(0.031, milk, [d * 0.107 + 0.055 * i, 0, d * 0.125 + 0.135], [1, 0.38, 1], 7, 2);
  }
  return q.finish();
}

export class Luggage {
  private bag = casework();
  private marks: T.Group[] = [];
  private trip?: Transit;
  private group = new T.Group();
  private t = 0;
  private turn = 0;
  private pitch = 0;
  private leap = 0;
  private start = new T.Vector3();
  private pos = { x: 0, z: 0 };
  private stepTime = 0;
  private steerTime = 0;
  private footprintTime = 0;
  private path: Spot[] = [];
  count = 0;
  chasing = false;
  get stage() {
    return this.trip!.stage;
  }
  get title() {
    return subjects[this.stage];
  }
  get target() {
    return racks[this.stage][this.count];
  }
  get caught() {
    return this.count === 3;
  }
  get moving() {
    return this.leap > 0;
  }
  get point() {
    return this.pos;
  }
  constructor(scene: T.Scene) {
    this.group.add(this.bag.root);
    scene.add(this.group);
    const print = tracks();
    for (let i = 0; i < 11; i++) {
      const m = print.clone();
      this.group.add(m);
      this.marks.push(m);
    }
    this.group.visible = false;
  }
  enter(trip: Transit) {
    if (trip !== this.trip) {
      this.count = 0;
      this.t = 0;
      this.turn = 0;
      this.pitch = 0;
    }
    this.trip = trip;
    this.group.visible = true;
    this.leap = 0;
    this.chasing = false;
    this.footprintTime = this.stepTime = this.steerTime = 0;
    this.path = [];
    this.bag.root.visible = !this.caught;
    this.bag.valet.choose(trip.stage);
    this.marks.forEach((m) => (m.visible = false));
  }
  exit() {
    this.chasing = false;
    this.group.visible = false;
  }
  chase(w: Interior) {
    if (this.caught || this.moving) return;
    this.chasing = true;
    this.steerTime = 0;
    w.driver.go(this.target, 0.38);
  }
  cancel(w: Interior) {
    this.chasing = false;
    w.driver.route = [];
  }
  /** The bus's real body acceleration drives the bag's pendulum response.
   * Anchor each route outside the canal and the passenger colliders. */
  step(w: Interior, bus: BusPhysics, dt: number, reduced: boolean) {
    const { root, caseBody, dot, feet, shade } = this.bag;
    const t = (this.t += dt);
    this.turn = damp(this.turn, clamp(bus.gLat, -0.52, 0.52), 6.45, dt);
    this.pitch = damp(this.pitch, clamp(bus.gLong, -0.47, 0.47), 6.1, dt);
    const glide = reduced ? 0.4 : 1;
    if (this.leap > 0) {
      this.leap = Math.max(0, this.leap - dt);
      const k = 1 - this.leap / 0.71;
      root.position.lerpVectors(this.start, w.pip.root.position, k);
      root.position.y += 0.393 * k + Math.sin(PI * k) * 1.675 * glide;
      root.rotation.y += dt * glide * 6.6;
      root.scale.setScalar(1 - smooth(0.11, 1, k));
      dot.visible = shade.visible = false;
      if (!this.leap) {
        root.visible = !this.caught;
        this.footprintTime = 0;
      }
      return false;
    }
    if (this.caught) return false;
    const a = t * 1.49 + this.count * 1.598;
    const p = this.pos;
    p.x = this.target.x + glide * (0.741 * Math.sin(a) - this.turn * 0.71);
    p.z = this.target.z + glide * (0.654 * Math.cos(a) - this.pitch * 0.764);
    const d = distance(w.driver, p);
    const stride = t * 10.86;
    root.visible = dot.visible = shade.visible = true;
    root.position.set(p.x, 0, p.z);
    root.scale.setScalar(1);
    root.rotation.y = Math.atan2(w.driver.x - p.x, w.driver.z - p.z) + 0.226 * glide * Math.sin(a);
    caseBody.position.y = 0.792 + Math.abs(Math.sin(stride)) * 0.109;
    caseBody.rotation.set(
      0.087 * glide * Math.sin(t * 5.6) - this.pitch * 0.66,
      0,
      0.111 * glide * Math.cos(stride) + this.turn * 0.88,
    );
    dot.position.y = 2.292 + 0.141 * Math.sin(t * 3.4);
    dot.rotation.y = Math.sin(t) * 0.493;
    feet.forEach((m, i) => {
      const step = stride + PI * i;
      const swing = Math.max(0, Math.sin(step));
      m.position.y = 0.175 * swing;
      m.position.z = -0.158 * Math.cos(step);
      m.rotation.x = -0.27 * swing;
    });
    this.bag.valet.pose();
    this.bag.valet.expression(t, 1, Math.sin(a), 0, true);
    if ((this.stepTime -= dt) <= 0 && d < 4.7) {
      this.stepTime = 0.324;
      w.fx?.('step', 1.46 + 0.102 * Math.sin(stride));
    }
    // A tap establishes a pursuit. Let movement keys or a jump take over
    // immediately. Re-evaluate the short last stretch if the bag dodges.
    if (this.chasing && !w.driver.route.length && (this.steerTime -= dt) <= 0 && !w.driver.y) {
      this.steerTime = 0.23;
      w.driver.go(this.target, 0.22);
    }
    if ((this.footprintTime -= dt) <= 0) {
      this.footprintTime = 0.17;
      this.path = w.driver.route.length && this.chasing ? [...w.driver.route] : w.driver.trailTo(this.target);
    }
    const count = impressions(w.driver, this.path, this.marks.length, (i, x, z, yaw, weight) => {
      const m = this.marks[i];
      m.visible = weight > 0.027;
      m.position.set(x, 0.049, z);
      m.rotation.y = yaw;
      m.scale.setScalar(0.884 * weight);
    });
    for (let i = count; i < this.marks.length; i++) this.marks[i].visible = false;
    if (d > 1.56 || w.driver.y > 1.73) return false;
    this.start.copy(root.position);
    this.leap = 0.71;
    this.count++;
    this.cancel(w);
    this.marks.forEach((m) => (m.visible = false));
    w.sparkle(p, 0.99);
    return true;
  }
}
