import * as T from 'three';
import { FleetPanels } from '../world/fleetFinish';
import type { CarState } from './flow';
import { smooth } from '../core/math';

type Vertex = number[];
type Plane = (v: Vertex) => number;
const layout = [
  ['position', 3],
  ['normal', 3],
  ['color', 3],
  ['uv', 2],
] as const;
const aperture: Plane[] = [
  (v) => v[0] - 0.581,
  (v) => v[1] - 0.316,
  (v) => 1.437 - v[1],
  (v) => v[2] - 0.112,
  (v) => 0.912 - v[2],
  (v) => 0.912 - v[2] - 0.34 * (v[1] - 0.945),
];

class Piece {
  private points = new Map<Vertex, number>();
  private index: number[] = [];
  private add(v: Vertex) {
    const found = this.points.get(v);
    if (found !== undefined) return found;
    const index = this.points.size;
    this.points.set(v, index);
    return index;
  }
  polygon(pts: Vertex[]) {
    if (pts.length < 3) return;
    const a = this.add(pts[0]);
    for (let i = 2; i < pts.length; i++) this.index.push(a, this.add(pts[i - 1]), this.add(pts[i]));
  }
  geometry() {
    const g = new T.BufferGeometry();
    let offset = 0;
    for (const [key, width] of layout) {
      const data = new Float32Array(this.points.size * width);
      for (const [v, i] of this.points) for (let k = 0; k < width; k++) data[width * i + k] = v[offset + k];
      g.setAttribute(key, new T.BufferAttribute(data, width));
      offset += width;
    }
    g.setIndex(this.index);
    return g;
  }
}

/** Split the indexed cab stamping once, before batching or separating
 * the transparent glass. Each cut shares an interpolated vertex, so the
 * checker stripe and its normals still line up when the door is shut. */
export function partDoor(g: T.BufferGeometry, trim = false) {
  const frame = new Piece(),
    door = new Piece();
  const index = g.index!.array;
  const points = Array.from({ length: g.attributes.position.count }, (_, i) => {
    const v: Vertex[] = [];
    for (const [key, w] of layout) {
      const q = g.attributes[key];
      v.push(Array.from(q.array.slice(i * w, (i + 1) * w)));
    }
    return v.flat();
  });
  for (let i = 0; i < index.length; i += 3) {
    let face = [points[index[i]], points[index[i + 1]], points[index[i + 2]]];
    if (aperture.some((eq) => face.every((v) => eq(v) < 0))) {
      frame.polygon(face);
      continue;
    }
    for (const eq of aperture) {
      if (!face.length) break;
      const outside: Vertex[] = [],
        inside: Vertex[] = [];
      let a = face[face.length - 1],
        fa = eq(a);
      for (const b of face) {
        const fb = eq(b);
        if (fa * fb < 0) {
          const f = fa / (fa - fb);
          const p = a.map((k, j) => k + f * (b[j] - k));
          inside.push(p);
          outside.push(p);
        }
        if (fb >= 0) inside.push(b);
        if (fb <= 0) outside.push(b);
        a = b;
        fa = fb;
      }
      frame.polygon(outside);
      face = inside;
    }
    door.polygon(face);
  }
  if (trim) addCard(door);
  return { body: frame.geometry(), leaf: door.geometry() };
}

// The lower lining and quarter window move with the skin, leaving
// a clear opening down to the step, even from the rear of the coach.
function addCard(door: Piece) {
  const b = new FleetPanels('indexed');
  const lining = '#252835',
    seal = '#121725',
    fabric = '#3c4457';
  const panel = (x: number, y: number, z: number, w: number, h: number, d: number, paint: string) =>
    b.box(w, h, d, paint, [x, y, z]);
  panel(0.842, 0.642, 0.513, 0.086, 0.616, 0.791, lining);
  panel(0.798, 0.663, 0.512, 0.029, 0.383, 0.745, fabric);
  panel(0.79, 0.631, 0.509, 0.075, 0.068, 0.697, lining);
  panel(0.798, 0.914, 0.515, 0.024, 0.035, 0.756, '#687784');
  panel(0.77, 0.745, 0.298, 0.051, 0.029, 0.165, '#bcc4ca');
  panel(0.783, 0.52, 0.534, 0.052, 0.165, 0.61, seal);
  panel(0.799, 0.381, 0.773, 0.02, 0.063, 0.112, '#f36c3e');
  panel(0.836, 0.665, 0.906, 0.046, 0.526, 0.032, seal);
  panel(0.824, 0.722, 0.923, 0.04, 0.062, 0.011, '#acb2b8');
  b.box(0.021, 0.498, 0.02, seal, [0.777, 1.18, 0.819], [-0.334, 0, 0.255]);
  b.box(0.022, 0.48, 0.034, seal, [0.785, 1.182, 0.143], [0.047, 0, 0.248]);
  b.box(0.045, 0.031, 0.541, lining, [0.71, 1.413, 0.445]);
  const g = b.geometry();
  const list = Array.from({ length: g.attributes.position.count }, (_, i) => {
    const p: Vertex = [];
    for (const [name, w] of layout) for (let j = 0; j < w; j++) p.push(g.attributes[name].array[i * w + j]);
    return p;
  });
  const ids = g.index!.array;
  for (let i = 0; i < ids.length; i += 3) door.polygon([list[ids[i]], list[ids[i + 1]], list[ids[i + 2]]]);
}

export const pivot = new T.Vector3(0.891, 0.641, 0.116);
const hinge = new T.Matrix4(),
  offset = new T.Vector3();
export function openCab(out: T.Matrix4, pose: T.Matrix4, car: CarState) {
  const t = car.trip;
  if (!t || t.phase !== 'rank') return out.copy(pose);
  const phase = t.seconds - t.time + 3.65;
  const angle = 1.192 * smooth(-1.98, -1.01, phase) * smooth(2.39, 1.18, phase);
  if (!angle) return out.copy(pose);
  hinge.makeRotationY(angle);
  offset.copy(pivot).applyMatrix4(hinge);
  hinge.setPosition(offset.subVectors(pivot, offset));
  return out.multiplyMatrices(pose, hinge);
}
