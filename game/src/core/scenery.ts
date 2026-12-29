import * as T from 'three';
import { matte, glow } from './builder';

export type Point = [number, number, number];
type Colour = T.ColorRepresentation;
const { max, round, min } = Math;
const unit: Point = [1, 1, 1];
const zero: Point = [0, 0, 0];
const up = new T.Vector3(0, 1, 0);
const box = new T.BoxGeometry();
const gem = new T.IcosahedronGeometry(1, 0);
const leaves = new T.IcosahedronGeometry(1, 1);
const oval = new T.SphereGeometry(1, 8, 6);
const wedge = new T.ConeGeometry(1, 1, 7);
const poles = new Map<number, T.CylinderGeometry>();
function pillar(n: number) {
  let template = poles.get(n);
  if (!template) {
    template = new T.CylinderGeometry(1, 1, 1, n);
    poles.set(n, template);
  }
  return template;
}

/** Indexed static geometry for small repeated details. Copy from a shared
 * primitive directly into the output buffers. No temporary mesh objects
 * per leaf, shingle or window. Never quantise the position. */
export class Scenery {
  private n = 0;
  private f = 0;
  private positions = new Float32Array(4096 * 3);
  private normals = new Int8Array(4096 * 3);
  private tints = new Uint16Array(4096 * 3);
  private indices = new Uint32Array(4096 * 3);
  private readonly quat = new T.Quaternion();
  private readonly angles = new T.Euler();
  private readonly transform = new T.Matrix4();
  private readonly coords = new T.Matrix4();
  private readonly world = new T.Matrix4();
  private readonly norm = new T.Matrix3();
  private readonly pos = new T.Vector3();
  private readonly normal = new T.Vector3();
  private readonly scale = new T.Vector3();
  private readonly tint = new T.Color();
  private c = 1;
  private readonly colours = new Map<Colour, T.Color>();
  // Normalise HDR colour into the same buffer, then restore the energy
  // with the shared unlit material on the finished batch.
  constructor(private readonly unlit = false) {
    this.c = unlit ? 4 : 1;
  }
  get size() {
    return this.n;
  }
  private ensure(v: number, f: number) {
    if ((this.n + v) * 3 > this.positions.length) {
      const cap = max(this.positions.length * 2, (this.n + v) * 3);
      const p = new Float32Array(cap),
        n = new Int8Array(cap),
        t = new Uint16Array(cap);
      p.set(this.positions);
      n.set(this.normals);
      t.set(this.tints);
      this.positions = p;
      this.normals = n;
      this.tints = t;
    }
    if (this.f + f > this.indices.length) {
      const ix = new Uint32Array(max(this.indices.length * 2, this.f + f));
      ix.set(this.indices);
      this.indices = ix;
    }
  }
  private colour(c: Colour, k: number) {
    if (typeof c === 'object') this.tint.copy(c);
    else {
      let col = this.colours.get(c);
      if (!col) {
        col = new T.Color(c);
        this.colours.set(c, col);
      }
      this.tint.copy(col);
    }
    this.tint.multiplyScalar((k * 65535) / this.c);
  }
  private emit(v: T.Vector3, n: T.Vector3, b: number) {
    const j = this.n++ * 3,
      p = this.positions,
      q = this.normals,
      c = this.tints;
    p[j] = v.x;
    p[j + 1] = v.y;
    p[j + 2] = v.z;
    q[j] = round(n.x * 127);
    q[j + 1] = round(n.y * 127);
    q[j + 2] = round(n.z * 127);
    c[j] = min(65535, round(this.tint.r * b));
    c[j + 1] = min(65535, round(this.tint.g * b));
    c[j + 2] = min(65535, round(this.tint.b * b));
  }
  private compose(at: Point, rot: Point | T.Quaternion, s: Point) {
    this.transform.compose(
      this.pos.set(...at),
      Array.isArray(rot) ? this.quat.setFromEuler(this.angles.set(...rot)) : rot,
      this.scale.set(...s),
    );
    return this.transform;
  }
  place(at: Point, angle: number | Point, draw: () => void, k = 1) {
    const saved = this.coords.clone();
    this.coords.multiply(this.compose(at, typeof angle === 'number' ? [0, angle, 0] : angle, [k, k, k]));
    draw();
    this.coords.copy(saved);
  }
  // At base=1 the tint is uniform. Lower values add contact shade
  // where each small form meets the one supporting it.
  add(
    g: T.BufferGeometry,
    c: Colour,
    at: Point,
    rot: Point | T.Quaternion = zero,
    s: Point = unit,
    light = 1,
    base = 1,
  ) {
    const { position: p, normal: q } = g.attributes,
      ix = g.index;
    const count = ix ? ix.count : p.count,
      origin = this.n;
    this.ensure(p.count, count);
    const matrix = this.world.multiplyMatrices(this.coords, this.compose(at, rot, s));
    this.norm.getNormalMatrix(matrix);
    this.colour(c, light);
    for (let i = 0; i < p.count; i++) {
      this.pos.fromBufferAttribute(p, i).applyMatrix4(matrix);
      this.normal.fromBufferAttribute(q, i).applyNormalMatrix(this.norm);
      this.emit(this.pos, this.normal, base === 1 ? 1 : base + (1 - base) * max(0, min(1, 0.5 + p.getY(i))));
    }
    for (let i = 0; i < count; i++) this.indices[this.f++] = origin + (ix ? ix.getX(i) : i);
  }
  block(at: Point, sz: Point, c: Colour, rot: Point = zero, shade = 1, light = 1) {
    this.add(box, c, at, rot, sz, light, shade);
  }
  round(at: Point, r: Point, c: Colour, rot: Point = zero, shade = 0.78, light = 1) {
    this.add(oval, c, at, rot, r, light, shade);
  }
  clump(at: Point, r: Point, c: Colour, rot: Point = zero, shade = 0.64, fine = false) {
    this.add(fine ? leaves : gem, c, at, rot, r, 1, shade);
  }
  cone(at: Point, r: number, h: number, c: Colour, rot: Point = zero, shade = 0.786) {
    this.add(wedge, c, at, rot, [r, h, r], 1, shade);
  }
  column(at: Point, r: number, h: number, c: Colour, rot: Point = zero, n = 8, light = 1) {
    this.add(pillar(n), c, at, rot, [r, h, r], light);
  }
  rail(a: Point, b: Point, size: number, c: Colour, round = 0, shade = 1) {
    const x = b[0] - a[0],
      y = b[1] - a[1],
      z = b[2] - a[2],
      h = Math.hypot(x, y, z);
    if (h < 1e-6) return;
    this.quat.setFromUnitVectors(up, this.normal.set(x / h, y / h, z / h));
    const w = round ? size * 0.5 : size;
    this.add(
      round ? pillar(round) : box,
      c,
      [a[0] + x / 2, a[1] + y / 2, a[2] + z / 2],
      this.quat,
      [w, h, w],
      1,
      shade,
    );
  }
  facet(a: Point, b: Point, c: Point, tint: Colour, light = 1, d?: Point, shade = 1) {
    this.ensure(4, 6);
    this.colour(tint, light);
    const ab = this.normal.set(...b).sub(this.pos.set(...a));
    const ac = this.scale.set(...c).sub(this.pos);
    ab.cross(ac).normalize().transformDirection(this.coords);
    const i = this.n;
    this.emit(this.pos.applyMatrix4(this.coords), ab, shade);
    this.emit(this.pos.set(...b).applyMatrix4(this.coords), ab, shade);
    this.emit(this.pos.set(...c).applyMatrix4(this.coords), ab, 1);
    this.indices[this.f++] = i;
    this.indices[this.f++] = i + 1;
    this.indices[this.f++] = i + 2;
    if (!d) return;
    this.emit(this.pos.set(...d).applyMatrix4(this.coords), ab, 1);
    this.indices[this.f++] = i;
    this.indices[this.f++] = i + 2;
    this.indices[this.f++] = i + 3;
  }
  finish(target: T.Object3D, m?: T.Material) {
    if (!this.n) return;
    const g = new T.BufferGeometry(),
      len = this.n * 3;
    g.setAttribute('position', new T.BufferAttribute(this.positions.slice(0, len), 3));
    if (!this.unlit) g.setAttribute('normal', new T.BufferAttribute(this.normals.slice(0, len), 3, true));
    g.setAttribute('color', new T.BufferAttribute(this.tints.slice(0, len), 3, true));
    g.setIndex(
      new T.BufferAttribute(
        this.n < 65536 ? new Uint16Array(this.indices.subarray(0, this.f)) : this.indices.slice(0, this.f),
        1,
      ),
    );
    g.computeBoundingSphere();
    const mesh = new T.Mesh(g, m ?? (this.unlit ? lit : matte));
    target.add(mesh);
    this.n = this.f = 0;
    return mesh;
  }
}
const lit = glow.clone();
lit.color.setRGB(4, 4, 4);

export class Landscape {
  readonly root = new T.Group();
  readonly b = new Scenery();
  readonly l = new Scenery(true);
  place(at: Point, a: number | Point, draw: () => void, scale = 1) {
    this.b.place(at, a, () => this.l.place(at, a, draw, scale), scale);
  }
  finish() {
    this.b.finish(this.root);
    this.l.finish(this.root);
    return this.root;
  }
}
