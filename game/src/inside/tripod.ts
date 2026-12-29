import * as T from 'three';
import { clamp, wrapAngle } from '../core/math';
import type { Interior } from './town';
import type { Sight } from './finder';
import { dry } from './quays';
import { distance, type Spot } from '../story/route';
import { type Subject, self } from '../story/film';

const { PI, abs, atan, tan, cos, sin, hypot, min, max, atan2 } = Math;
const deg = PI / 180;
const gate = 1.6;
const span = Math.tan(34 * deg);
export type Mark = Spot & { side?: number };

/** Choose a real place on the part of the quay that has opened. Neither
 * a postcard nor its route can take Pip through a locked district. */
export function tripodMark(w: Interior, job: Subject): Mark {
  const p = w.driver;
  if (job === 0) return { x: 1.703, z: -1.29 };
  if (job === 2) return { x: -0.411, z: w.pass.stage === 1 ? -30.82 : -41.11 };
  if (job === self) return { x: 5.978, z: -5.408 };
  // A parcel service runs beside each arcade. Ask the nearer one to
  // pause at a spot we can both get to without interrupting a handover.
  let best: Mark = { x: 6, z: -12, side: 1 },
    cost = Infinity;
  for (const { service } of w.street.trolleys) {
    for (let z = 0; z >= max(-53, p.boundary + 2.5); z -= 0.5) {
      const x = 6.5 * service.side;
      if (!dry(x, z, p.stage, 0.424, p.bridge, false)) continue;
      if (!dry(x + service.side * 1.5, z, p.stage, 0.559, p.bridge, false)) continue;
      if (service.side > 0 && z >= -9.6 && z <= -3.439) continue;
      const walk = distance(p, { x, z }) / 3.79 + Number(p.x * x < 0) * 1.02;
      const drive = abs(z - 1.11 - service.z - service.speed * 0.6) / 2.412 + service.dwell;
      const k = max(walk, drive) + 0.17 * (walk + drive);
      if (k < cost) {
        cost = k;
        best = { x, z, side: service.side };
      }
    }
  }
  return best;
}

export function requestStop(w: Interior, mark?: Mark) {
  for (const { service } of w.street.trolleys)
    service.portraitStop = mark?.side === service.side ? mark.z - 1.11 : undefined;
}

export function aperture(w = innerWidth, h = innerHeight) {
  const tall = h >= w * 1.052 || (w < 494 && h > 430);
  const tiny = !tall && h < 490;
  const edge = tall ? 12 : tiny ? 70 : w < 820 ? 73 : 114;
  const top = tall ? min(184, max(127, h * 0.196)) : tiny ? 41 : h < 615 ? 56 : 68;
  const width = max(90, Math.floor(min(w - edge * 2, (h - top * 2) * gate) / 8) * 8);
  const height = width / gate;
  return {
    x: w * 0.5,
    y: h * 0.5,
    width,
    height,
    left: (w - width) * 0.5,
    right: (w + width) * 0.5,
    top: (h - height) * 0.5,
    bottom: (h + height) * 0.5,
    tall,
    tiny,
  };
}

interface Sitter {
  id: Subject;
  centre: T.Vector3;
  // Half-width, height and length of the physical subject, in metres.
  extent: T.Vector3;
  // In front of the reference point. A shot may reach the surface of
  // the vehicle or courier before reaching the centre of its armature.
  cushion: number;
  thing: T.Object3D;
  sample?: T.Quaternion;
}

export type Assessment = {
  id: Subject;
  left: number;
  right: number;
  top: number;
  bottom: number;
  depth: number;
  merit: number;
  reason: '' | 'behind' | 'edge' | 'far' | 'crop' | 'blocked';
};

const vector = () => new T.Vector3();
const local = vector(),
  point = vector(),
  offset = vector(),
  up = vector(),
  across = vector(),
  sight = vector();
const next = new T.Raycaster();
const points = [-1, 1];
const small = 1e-6;

function eyes(w: Interior) {
  const out: Sitter[] = [];
  for (const { boat } of w.terminus.boats) {
    out.push({
      id: 0,
      centre: vector(),
      extent: new T.Vector3(0.53, 0.731, 1.171),
      cushion: 1.32,
      thing: boat,
      sample: boat.quaternion,
    });
  }
  for (const { root } of w.street.trolleys)
    out.push({ id: 1, centre: vector(), extent: new T.Vector3(0.519, 0.814, 1.105), cushion: 1.12, thing: root });
  out.push({
    id: 2,
    centre: new T.Vector3(0, 11.796, -62.519),
    extent: new T.Vector3(3.149, 3.149, 0.107),
    cushion: 0.69,
    thing: w.terminus.tower.hand,
  });
  out.push({ id: 3, centre: vector(), extent: new T.Vector3(0.369, 0.476, 0.299), cushion: 0.62, thing: w.pip.root });
  return out;
}

function visible(w: Interior, s: Sitter) {
  const start = w.camera.position;
  const path = offset.subVectors(s.centre, start);
  const reach = path.length() - s.cushion;
  if (reach <= 0.067) return true;
  next.set(start, path.normalize());
  next.near = 0.056;
  next.far = reach;
  const hits: T.Intersection[] = [];
  // Only on the shutter press. A 2D projection of a boat on the other
  // side of a wall must never earn a stamp. Ignore the light cones.
  w.scene.traverseVisible((o) => {
    if (hits.length || !(o instanceof T.Mesh) || !o.layers.test(w.camera.layers)) return;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!mat?.visible || !mat.depthWrite || mat.transparent || mat.wireframe) return;
    let parent: T.Object3D | null = o;
    while (parent) {
      if (parent === s.thing) return;
      parent = parent.parent;
    }
    o.raycast(next, hits);
  });
  return hits.length === 0;
}

function extents(s: Sitter, origin: T.Vector3, yaw: number, tilt: number) {
  const dx = sin(yaw),
    dz = cos(yaw),
    dy = sin(tilt),
    level = cos(tilt);
  sight.set(-dx * level, dy, -dz * level);
  across.set(dz, 0, -dx);
  up.crossVectors(across, sight);
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity,
    behind = false;
  for (const a of points)
    for (const b of points)
      for (const c of points) {
        point.set(a * s.extent.x, b * s.extent.y, c * s.extent.z);
        if (s.sample) point.applyQuaternion(s.sample);
        point.add(s.centre).sub(origin);
        const d = point.dot(sight);
        if (d <= 0.019) {
          behind = true;
          continue;
        }
        const x = point.dot(across) / d,
          y = (-point.dot(up) * gate) / d;
        left = min(left, x);
        right = max(right, x);
        top = min(top, y);
        bottom = max(bottom, y);
      }
  return { left, right, top, bottom, behind, depth: offset.subVectors(s.centre, origin).dot(sight) };
}

function inspect(s: Sitter, origin: T.Vector3, yaw: number, tilt: number, zoom: number): Assessment {
  const bounds = extents(s, origin, yaw, tilt);
  const k = (0.5 * zoom) / span;
  const left = 0.5 + bounds.left * k,
    right = 0.5 + bounds.right * k,
    top = 0.5 + bounds.top * k,
    bottom = 0.5 + bounds.bottom * k;
  const margin = min(left, top, 1 - right, 1 - bottom);
  const fill = max(right - left, bottom - top);
  const ratio = s.id === self ? 0.56 : s.id === 2 ? 0.362 : 0.31;
  const reason =
    bounds.behind || bounds.depth < 0.202
      ? 'behind'
      : fill > 1.05
        ? 'crop'
        : margin < -0.014
          ? 'edge'
          : fill < ratio
            ? 'far'
            : '';
  const merit = reason ? -2 + min(margin, 0.15) - abs(0.685 - fill) : 2 + margin * 0.52 - abs(0.724 - fill);
  return { id: s.id, left, top, right, bottom, depth: bounds.depth, merit, reason };
}

/** A physical viewpoint. For an assisted shot keep panning with the
 * object while allowing the player to recompose, zoom and time it. */
export class Tripod {
  private sitters: Sitter[];
  private track?: Sitter;
  private horizontal = 0;
  private vertical = 0;
  private pan = 0;
  private lift = 0;
  private scale = 1;
  private measured = 1;
  private target?: Sitter;
  private focus = 5.3;
  private boom = 2.074;
  private bearing = 0;
  private headroom = 0.22;
  private aimed = false;
  frame = aperture();
  choice?: Assessment;
  height = 1.64;
  pose = 0;
  selfie = false;
  zoom = 1;
  freeze = false;
  fired = false;
  stock = 0;
  ev = 0;
  constructor(
    private w: Interior,
    readonly job?: Subject,
    readonly side?: number,
  ) {
    this.sitters = eyes(w);
    this.reset();
  }
  private measure() {
    for (const s of this.sitters) {
      if (s.id === 2) continue;
      s.centre.copy(s.thing.position);
      if (s.id === 0) s.centre.add(local.set(0, 0.649, 0).applyQuaternion(s.thing.quaternion));
      else s.centre.y += s.id === self ? 0.976 : 0.796;
    }
  }
  reset() {
    const w = this.w,
      p = w.driver;
    this.measure();
    this.pose = 0;
    this.pan = this.lift = 0;
    this.height = p.z > 7.3 ? 1.49 : this.job === 0 ? 1.46 : this.job === 1 ? 1.14 : 1.682;
    this.scale = 1;
    this.bearing = this.job === self ? 0.074 : wrapAngle(w.yaw + 0.021);
    this.headroom = this.job === self ? 0.051 : 0.173;
    if (this.job === 2) this.lift = -0.012;
    this.horizontal = w.yaw;
    this.vertical = -w.pitch * 0.467;
    this.aimed = false;
    this.selfie = this.job === self;
    this.track = this.sitters
      .filter((s) => s.id === this.job && (s.id !== 1 || !this.side || s.thing.position.x * this.side > 0))
      .sort((a, b) => distance(a.centre, p) - distance(b.centre, p))[0];
  }
  toggleSelf() {
    this.selfie = !this.selfie;
    this.pose = 0;
    this.scale = 1;
    this.pan = this.lift = 0;
    this.aimed = false;
  }
  move(dx: number, dy: number) {
    if (this.selfie) {
      this.bearing = wrapAngle(this.bearing - dx);
      this.headroom = clamp(this.headroom + dy, -0.247, 0.819);
    } else {
      this.pan = wrapAngle(this.pan + dx);
      this.lift = clamp(this.lift + dy, -1.415, 1.415);
    }
  }
  swivel(x: number, y: number) {
    const { width } = this.frame;
    const factor = (2 * span) / (width * this.zoom);
    this.move(factor * x, factor * y);
  }
  magnify(k: number) {
    this.scale = clamp(k * this.scale, 0.642 / this.measured, 8 / this.measured);
  }
  get distance() {
    return this.focus;
  }
  get crop(): Sight {
    return { ...this.frame, depth: this.focus, visible: true };
  }
  private selfieShot(cam: T.Vector3, aim: T.Vector3, reduced: boolean) {
    const p = this.w.driver;
    const q = this.headroom,
      yaw = this.bearing;
    const reach = this.boom;
    const dx = sin(yaw),
      dz = cos(yaw);
    let room = reach;
    // A tripod cannot pass out through a side panel, into the clock,
    // down a row of seats or behind the buildings at the edge of the quay.
    const boundary = (a: number, b: number) => {
      if (b > small) room = min(room, max(0.733, a / b));
    };
    boundary(13.412 - abs(p.x), Math.sign(p.x) * dx);
    boundary(p.z + 61.28, -dz);
    boundary(7.481 - p.z, dz);
    if (p.z > 7.147) {
      if (abs(dx) > 0.019) room = min(room, max(0.693, 0.573 / abs(dx)));
      room = min(room, 1.45);
    }
    cam.set(p.x + dx * room, p.y + 0.958 + tan(q) * room, p.z + dz * room);
    cam.y = clamp(cam.y, 0.482, p.z < 7.48 ? 5.726 : 2.181);
    aim.set(p.x, p.y + 0.956, p.z);
    this.horizontal = yaw;
    this.vertical = atan2(aim.y - cam.y, room);
    this.w.pip.sitForCamera(
      wrapAngle(yaw + PI),
      -this.vertical,
      this.pose,
      this.w.elapsed,
      reduced ? 0 : 0.02,
      reduced,
    );
  }
  frameView(cam: T.Vector3, aim: T.Vector3, reduced: boolean) {
    const w = this.w,
      p = w.driver;
    this.frame = aperture();
    this.measure();
    const subject = this.selfie ? this.sitters.at(-1) : this.track?.id === self ? undefined : this.track;
    if (this.selfie) this.selfieShot(cam, aim, reduced);
    else {
      cam.set(p.x, p.y + this.height, p.z);
      cam.y = clamp(cam.y, 0.576, p.z > 7.37 ? 2.115 : 7.537);
      if (subject) {
        const mid = subject.centre;
        const run = offset.subVectors(mid, cam);
        this.horizontal = atan2(-run.x, -run.z);
        this.vertical = atan2(run.y, hypot(run.x, run.z));
      }
      const a = this.horizontal + this.pan,
        b = clamp(this.vertical + this.lift, -1.47, 1.47);
      aim.set(cam.x - sin(a) * cos(b), cam.y + sin(b), cam.z - cos(a) * cos(b));
    }
    let base = 1;
    if (subject) {
      const box = extents(subject, cam, this.horizontal, this.vertical);
      const half = max(-box.left, box.right, -box.top, box.bottom);
      if (!box.behind)
        base = clamp(
          ((this.selfie ? 0.723 : subject.id === 0 ? 0.857 : subject.id === 2 ? 0.618 : 0.826) * span) /
            max(0.001, half),
          0.706,
          7.6,
        );
    }
    this.measured = base;
    this.zoom = clamp(this.scale * base, 0.642, 8);
    this.aimed = true;
    const y = clamp(this.vertical + this.lift, -1.47, 1.47);
    let top: Assessment | undefined, main: Sitter | undefined;
    for (const s of this.sitters) {
      if ((s.id === self) !== this.selfie || (subject && s !== subject)) continue;
      const sample = inspect(s, cam, this.horizontal + this.pan, y, this.zoom);
      if (!top || sample.merit > top.merit) {
        main = s;
        top = sample;
      }
    }
    this.target = main;
    this.choice = top;
    this.focus = top && !top.reason ? max(0.196, top.depth - (this.selfie ? 0.279 : 0)) : p.z > 7.37 ? 2.877 : 6.33;
    return (2 * atan((span * innerHeight) / (this.frame.width * this.zoom))) / deg;
  }
  check(): Subject | undefined {
    const clue = this.choice;
    if (!this.aimed || clue?.reason || !this.target) return;
    if (!visible(this.w, this.target)) {
      if (clue) clue.reason = 'blocked';
      return;
    }
    return this.target.id;
  }
}
