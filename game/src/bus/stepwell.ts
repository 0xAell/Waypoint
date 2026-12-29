import * as T from 'three';
import { lerp, smooth } from '../core/math';
import type { Figure, Footing } from '../passengers/figure';
import type { Route } from '../world/route';
import { footprints } from './footprints';
import { deck } from './saloon';
import { saloonLine } from './runner';

export const lip=1.215, reach=2.51;
const identity = new T.Matrix4();
const here = new T.Vector3();

/** The road, edge of the paving and floor referred to the same frame
 * as the feet. Boarding changes this frame from the world to the body,
 * which can be kneeling, pitched, or a little way out from the kerb. */
export class Landing {
  inside = false;
  route?: Route;
  fallback = 0;
  gx = 0;
  gz = 0;
  private offset = 0;
  nx = 0;
  nz = 0;
  private curb = 1;
  private lastX = Infinity;
  private lastZ = Infinity;

  street(x: number, z: number, paved = this.edge(x, z) >= 0) {
    return this.offset + x * this.gx + z * this.gz + (paved ? .17 : .02);
  }

  edge(x: number, z: number) {
    return x * this.nx + z * this.nz + this.curb;
  }

  deck(x: number, z: number) {
    if (x > .835 && (Math.abs(z + 4.45) < .603 || Math.abs(z) < .7)) return deck + .027;
    if (z > -3.9 && z < 5.078 && Math.abs(x - saloonLine(z)) < .29) return deck + .016;
    return deck;
  }

  sample(at: T.Vector3, cabin?: T.Object3D) {
    if (!cabin && this.route && Math.abs(this.lastX - at.x) + Math.abs(this.lastZ - at.z) < .111) return;
    this.lastX = cabin ? Infinity : at.x;
    this.lastZ = at.z;
    cabin?.updateWorldMatrix(true, false);
    const frame = cabin?.matrixWorld ?? identity;
    const m = frame.elements;
    let dx = 0, dz = 0, height = this.fallback - .17;
    if (this.route) {
      const { x, z } = here.copy(at).applyMatrix4(frame);
      const { s } = this.route.project(x, z, 40);
      const p = this.route.at(s);
      const slope = (this.route.at(s + 1).y - this.route.at(s - 1).y) / 2;
      dx = p.tx * slope;
      dz = p.tz * slope;
      height = p.y - dx * p.x - dz * p.z;
      this.nx = -p.tz * m[0] + p.tx * m[2];
      this.nz = -p.tz * m[8] + p.tx * m[10];
      this.curb = -p.tz * (m[12] - p.x) + p.tx * (m[14] - p.z) - p.hw - p.bay;
    }
    const y = m[5] - dx * m[4] - dz * m[6];
    this.gx = (dx * m[0] + dz * m[2] - m[1]) / y;
    this.gz = (dx * m[8] + dz * m[10] - m[9]) / y;
    this.offset = (height + dx * m[12] + dz * m[14] - m[13]) / y;
  }
}

/** Synchronise a regular walking stride with the edge of the step.
 * The new support foot lands first. The hips rise over that planted boot
 * and the trailing toe clears the nosing on its next swing. */
export class Footsteps implements Footing {
  private surface = new Landing();
  private shadows?: ReturnType<typeof footprints>;
  private slot = -1;
  private cabin?: T.Object3D;
  private entering = false;
  private opening = 0;
  private seated = false;
  private s = 0;
  private c = 1;
  private centre = 1.364;
  private crossing = 0;
  private lead?: number;
  private remaining = 0;
  private paved = true;
  private kerb = 0;
  private target = new T.Vector3();
  span?: number;

  constructor(private actor: Figure) {}

  private attach(parent: T.Object3D) {
    const batch = footprints(parent);
    if (this.shadows !== batch) {
      this.shadows?.release(this.slot);
      this.shadows = batch;
      this.slot = batch.claim();
    }
    this.seated = false;
  }

  outside(scene: T.Object3D, y: number, route?: Route) {
    this.attach(scene);
    this.surface.fallback = y;
    this.surface.inside = false;
    if (route) this.surface.route = route;
    this.cabin = undefined;
    this.span = undefined;
    this.plant();
    this.shade();
  }

  cross(cabin: T.Object3D, opening: number, entering: boolean, y?: number) {
    this.attach(cabin.parent ?? cabin);
    this.cabin = cabin;
    this.surface.inside = true;
    this.entering = entering;
    this.opening = opening;
    this.crossing = 0;
    this.lead = undefined;
    if (y !== undefined) this.surface.fallback = y;
  }

  private get bridge() { return this.cabin?.userData.ramp===1 && Math.abs(this.opening+4.45)<.05; }
  private onBridge(x:number,z:number) {
    if(x<lip)return this.surface.deck(x,z);
    if(x>reach)return this.surface.street(x,z,true);
    return lerp(deck+.027,this.surface.street(reach,z,true),(x-lip)/(reach-lip));
  }

  plant() {
    if (this.seated) return;
    const fig = this.actor;
    const p = fig.root.position;
    if (this.cabin && (p.x < .335 || Math.abs(p.z - this.opening) > .657)) {
      fig.footing = undefined;
      p.y = deck;
      return;
    }
    const f = this.surface;
    f.sample(p, this.cabin);
    if (this.cabin && !this.crossing) {
      this.kerb = f.nx > .28 ? 1.64 - f.edge(1.64, this.opening) / f.nx : 0;
      this.paved = this.kerb <= 1.798;
    }
    // The outer foot stays at the back edge of the gap between kerb and
    // sill. Dropping the hips to road level here would make riders duck
    // below the footpath before climbing onto the coach.
    const street = f.street(p.x, p.z, false) + .15 * (
      this.cabin && this.paved ? 1 : smooth(-.026, .249, f.edge(p.x, p.z)));
    p.y = this.bridge ? this.onBridge(p.x,p.z) : this.cabin ? lerp(deck, street, smooth(this.centre - .424, this.centre + .018, p.x)) : street;
    this.s = Math.sin(fig.root.rotation.y);
    this.c = Math.cos(fig.root.rotation.y);
    fig.footing = this;
  }

  phase(current: number, stride: number) {
    if (!this.cabin || this.bridge) return current;
    if (!this.crossing) {
      // Choose the last safe plant on the pavement. If the driver has
      // stopped too far from the kerb, take a step down onto the road.
      const k = this.actor.scale, kerb = this.kerb;
      const inside = Math.min(1.146, 1.38 - .5 * stride);
      const outside = this.paved
        ? Math.max(inside + stride, kerb + (this.entering ? .023 : -.061))
        : Math.min(inside + stride, kerb - k * (this.entering ? .16 : .264));
      this.crossing = outside - inside;
      this.centre = (outside + inside) * .5;
    }
    const distance = (this.actor.root.position.x - this.centre) * (this.entering ? -1 : 1);
    const weight = smooth(-.75, -.475, distance) * smooth(.66, .25, distance);
    this.span = lerp(stride, this.crossing, weight);
    if (distance > .35 || distance < -.75) return current;
    const target = distance / (2 * this.crossing);
    // Either foot can lead. Blend the remaining fraction into the
    // approach once in distance, independent of the number of ticks.
    if (this.lead === undefined) {
      this.lead = .5 * Math.round(2 * (current - target));
      this.remaining = current - target - this.lead;
    }
    return (target + this.lead + this.remaining * smooth(-.39, -.752, distance) + 1) % 1;
  }

  /** Lift the front hem or the tip of a stick just before the edge
   * reaches it. Return the difference in the figure's own coordinates. */
  rise(lateral: number, forward: number, margin = 0) {
    const p = this.actor.root.position, k = this.actor.scale, f = this.surface;
    const x = p.x + k * (lateral * this.c + forward * this.s);
    const z = p.z + k * (forward * this.c - lateral * this.s);
    const pavement = this.cabin && this.paved ? 1 : smooth(-.105, .009, f.edge(x, z));
    const ground = f.street(x, z, false) + .15 * pavement;
    const base = this.bridge ? this.onBridge(x,z) : this.cabin ? lerp(ground, f.deck(x, z), smooth(1.419, 1.242, x - margin)) : ground;
    return (base - p.y) / k;
  }

  ankle(lateral: number, forward: number, lift: number, progress: number) {
    const p = this.actor.root.position, k = this.actor.scale;
    const x = p.x + k * (lateral * this.c + forward * this.s);
    const z = p.z + k * (forward * this.c - lateral * this.s);
    const f = this.surface;
    // Use the full support ellipse of the sole. A toe or a heel can
    // already be over the lip while the ankle is still on the low side.
    const midX = x - .054 * k * this.s, midZ = z - .054 * k * this.c;
    const span = k * Math.hypot(.085 * this.c, .143 * this.s);
    if(this.bridge)return this.target.set(0,(this.onBridge(midX-.44*span,midZ)-p.y)/k,0);
    const nx = f.nx * this.c - f.nz * this.s, nz = f.nx * this.s + f.nz * this.c;
    const farthest = f.edge(midX, midZ) + k * Math.hypot(.084 * nx, .145 * nz);
    // A foot grazing the top edge needs enough purchase for its heel.
    const onKerb = farthest > -.008;
    const swing = smooth(.012, .059, lift);
    const grip = onKerb ? Math.max(0, .065 - farthest) : Math.min(0, -.042 - farthest);
    const adjust = this.cabin && this.paved ? 0 : (1 - swing) * grip;
    const height = this.cabin && this.paved ? 1 :
      lerp(Number(onKerb), smooth(-.184, -.045, farthest), swing);
    const path = f.street(x, z, false) + .15 * height;
    const floor = deck + .027 * smooth(.827, .891, midX + span);
    let heel = path;
    if (this.cabin) {
      // Raise the leading knee early and let the trailing heel roll off
      // the kerb after the transfer. Reverse that arc on the way down.
      const onStep = smooth(1.362, 1.209, midX - span);
      const distance = p.x - this.centre;
      if (progress && Math.abs(distance) < .91 * this.crossing) {
        const u = this.entering ? progress : 1 - progress;
        const arc = distance > 0 ? smooth(.141, .684, u) : smooth(0, this.paved ? .341 : .286, u);
        const toe = this.centre + this.crossing * .5 - (this.entering ? .204 : .093) * k;
        const clearance = smooth(Math.max(1.374, toe), 1.24, midX - span);
        heel = Math.max(lerp(path, floor, arc), lerp(path, floor - k * lift, clearance));
      } else heel = lerp(path, floor, onStep);
    }
    return this.target.set(adjust * nx / k, (heel - p.y) / k, adjust * nz / k);
  }

  shade() {
    if (this.seated) return;
    this.shadows?.update(this.slot, this.actor, this.surface);
    this.seated = this.actor.sit > .999 && this.actor.sitTarget === 1;
  }

  dispose() {
    this.actor.footing = undefined;
    this.shadows?.release(this.slot);
    this.slot = -1;
  }
}
