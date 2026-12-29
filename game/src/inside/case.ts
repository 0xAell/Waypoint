import * as T from 'three';
import { windingKey, washer, badge, marshal, beacon, lens } from './trinkets';
import { spoon, dance, letter, cap } from './handmade';
import { blotter } from './blotter';
import { nellId, nellWatch, setHands } from './timepiece';
import { Bench } from './goldsmith';
import { clamp, damp, wrapAngle } from '../core/math';

const makers = [windingKey, washer, badge, marshal, beacon, lens, spoon, dance, letter, cap, nellWatch];
const { min, max, PI, hypot } = Math;
export type ObjectStudy = { centre: T.Group; radius: number };
const contents = new Map<number, ObjectStudy>();

/** Share the very same geometry, ink and brass between story and journal.
 * Each piece builds only on its first appearance. Only the outer pivots
 * differ, so a rotation in the journal cannot turn a piece on the hand. */
export function keepsake(i: number) {
  let item = contents.get(i);
  if (item) return item;
  const b = new Bench();
  makers[i](b);
  const casting = b.finish();
  const box = new T.Box3().setFromObject(casting, true);
  const centre = new T.Group();
  casting.position.copy(box.getCenter(new T.Vector3())).negate();
  centre.add(casting);
  centre.updateMatrixWorld(true);
  const v = new T.Vector3();
  let radius = 0;
  centre.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const { position } = o.geometry.attributes;
    for (let i = 0; i < position.count; ++i) {
      v.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld);
      radius = max(radius, v.length());
    }
  });
  item = { centre, radius };
  contents.set(i, item);
  return item;
}

// Initial and reverse study views. The hat and the spoon have their most
// personal marks under the lining and on the back of the bowl.
const stands = [
  [0.107, -0.218, -0.392, 0.064, PI, 0.093],
  [0.217, -0.305, 0, 0.023, PI, 0],
  [0.091, 0.239, 0.068, -0.168, PI, 0.027],
  [0.221, -0.113, -0.137, 0.03, PI, -0.06],
  [0.387, -0.293, -0.155, -0.021, PI, 0],
  [0.204, -0.444, 0.053, -0.235, PI - 0.31, 0],
  [0.166, -0.291, -0.766, -0.112, PI, 0.452],
  [0.068, 0.229, 0.134, 0.032, PI, -0.024],
  [0.13, -0.162, -0.105, -0.189, PI + 0.159, 0.15],
  [0.342, -0.456, -0.055, -1.689, 0.045, -0.015],
  [0.146, -0.211, -0.057, -0.093, PI + 0.131, 0.027],
];

export class Drawer {
  readonly scene = new T.Scene();
  readonly camera = new T.PerspectiveCamera(28, 1, 0.1, 18);
  private pad = blotter(this.scene);
  private readonly tilt = new T.Group();
  private readonly hinge = new T.Group();
  private id = -1;
  private aim = 0;
  private cross = 0;
  private twist = 0;
  private far = false;
  private close = false;
  private enlargement = 1;
  private inHand = false;
  private vx = 0;
  private vy = 0;
  private scale = 0;
  private area?: HTMLElement;
  private w = 0;
  private h = 0;
  get index() {
    return this.id;
  }
  get reverse() {
    return this.far;
  }
  get enlarged() {
    return this.close;
  }

  constructor() {
    this.scene.background = new T.Color('#123c49');
    this.scene.add(new T.HemisphereLight(0xffebcf, 0xe5ada3, 1.03));
    const lamp = (x: number, y: number, z: number, c: number, s: number) => {
      const key = new T.DirectionalLight(c, s);
      key.position.set(x, y, z);
      this.scene.add(key);
    };
    lamp(-3.2, 4.3, 4.5, 0xffe2bc, 1.073);
    lamp(2.1, 0.913, 1.581, 0xc8f6ff, 0.837);
    lamp(1.13, 1.88, -2.8, 0x91fdff, 2.859);
    this.camera.position.z = 5;
    this.scene.add(this.tilt);
    this.tilt.add(this.hinge);
  }
  private hands?: ReturnType<typeof setHands>;
  private elapsed=0;
  show(index: number, elapsed=0) {
    const piece = keepsake(index);
    this.hinge.clear();
    this.hinge.add(piece.centre.clone());
    this.hands=index===nellId?setHands(this.hinge):undefined;
    this.elapsed=elapsed;
    this.hands?.(elapsed);
    this.hinge.scale.setScalar(0.932 / piece.radius);
    this.id = index;
    this.close = false;
    this.inHand = false;
    this.w = this.h = 0;
    this.enlargement = 1;
    this.setAngle(false, true);
  }
  setAngle(far: boolean, snap = false) {
    this.far = far;
    const n = far ? 3 : 0,
      p = stands[this.id];
    this.vx = this.vy = 0;
    this.aim = p[n];
    this.cross = p[n + 1];
    this.twist = p[n + 2];
    if (snap) {
      this.tilt.rotation.x = this.aim;
      this.hinge.rotation.set(0, this.cross, this.twist, 'YXZ');
    }
  }
  zoom() {
    this.close = !this.close;
  }
  turn(x: number, y: number) {
    this.aim = clamp(this.aim + y, -1.691, 1.687);
    this.cross = wrapAngle(this.cross + x);
  }
  bind(area: HTMLElement, reduced: boolean, flip: () => void) {
    this.area = area;
    this.w = this.h = 0;
    let id = -1,
      u = 0,
      v = 0,
      t = 0,
      travel = 0;
    area.onpointerdown = (e) => {
      if (id >= 0 || e.button !== 0) return;
      id = e.pointerId;
      area.setPointerCapture(id);
      this.inHand = true;
      const r = area.getBoundingClientRect();
      this.scale = 5.65 / max(122, min(r.width, r.height));
      u = e.clientX;
      v = e.clientY;
      t = e.timeStamp;
      travel = 0;
      this.vx = this.vy = 0;
      e.preventDefault();
    };
    area.onpointermove = (e) => {
      if (id !== e.pointerId) return;
      const dt = clamp((e.timeStamp - t) * 0.001, 0.008, 0.093);
      const x = e.clientX - u,
        y = e.clientY - v;
      travel += hypot(x, y);
      const a = x * this.scale,
        b = y * this.scale;
      this.turn(a, b);
      this.vx = clamp(a / dt, -4.37, 4.37);
      this.vy = clamp(b / dt, -2.27, 2.27);
      u = e.clientX;
      v = e.clientY;
      t = e.timeStamp;
    };
    area.onpointerup =
      area.onpointercancel =
      area.onlostpointercapture =
        (e) => {
          if (id !== e.pointerId) return;
          this.inHand = false;
          if (reduced || e.type !== 'pointerup' || e.timeStamp - t > 78) this.vx = this.vy = 0;
          if (e.type === 'pointerup' && travel < 6) flip();
          id = -1;
        };
  }

  step(dt: number, reduced: boolean) {
    if(this.hands && !reduced) this.hands(this.elapsed+=dt);
    const rate = reduced ? 2000 : this.inHand ? 49 : 13.07;
    if (!this.inHand) {
      this.turn(dt * this.vx, dt * this.vy);
      this.vx = damp(this.vx, 0, 7.991, dt);
      this.vy = damp(this.vy, 0, 8.027, dt);
    }
    this.tilt.rotation.x = damp(this.tilt.rotation.x, this.aim, rate, dt);
    const h = this.hinge.rotation;
    h.y = wrapAngle(h.y + damp(0, wrapAngle(this.cross - h.y), rate * 0.72, dt));
    h.z = damp(h.z, this.twist, rate, dt);
    this.enlargement = damp(this.enlargement, this.close ? 1.419 : 1, rate, dt);
  }
  frame(w: number, h: number) {
    const c = this.camera;
    if (w !== this.w || h !== this.h) {
      this.w = w;
      this.h = h;
      const r = this.area?.getBoundingClientRect();
      const cx = r ? r.left + r.width * 0.5 : w * 0.5,
        cy = r ? r.top + r.height * 0.5 : h * 0.5;
      const width = r ? min(r.width, r.height) : min(w, h);
      c.setViewOffset(w, h, w / 2 - cx, h / 2 - cy, w, h);
      c.fov = (2 * Math.atan((2.317 * h) / (width * 2 * c.position.z)) * 180) / PI;
      c.updateProjectionMatrix();
    }
    this.pad.scale.setScalar(1 / this.enlargement);
    c.zoom = this.enlargement;
    c.updateProjectionMatrix();
  }
}
