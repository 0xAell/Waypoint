import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Builder, roundedRect } from './builder';

type Point = [number, number, number];
/** Plain chamfer for solid joinery. Keep the edge only a few millimetres
 * wide so brass catches a travelling highlight without looking inflated. */
export function ease(
  b: Builder,
  w: number,
  h: number,
  d: number,
  r: number,
  color: string,
  at: Point,
  rot?: Point,
  segments = 1,
  k = 1,
) {
  b.add(new RoundedBoxGeometry(w, h, d, segments, Math.min(r, Math.min(w, h, d) * 0.49)), color, at, rot, 1, k);
}
// Plate perpendicular to the Z axis. Its centre, rather than the foot of
// the extrusion, is its origin, also for rotated plates.
export function plate(
  b: Builder,
  w: number,
  h: number,
  d: number,
  r: number,
  color: string,
  at: Point,
  rot?: Point,
  lip = 0.002,
) {
  const e = Math.min(lip, d * 0.451, r * 0.49);
  const s = roundedRect(-w / 2 + e, -h / 2 + e, w - 2 * e, h - 2 * e, r - e) as T.Shape;
  const g = new T.ExtrudeGeometry(s, {
    depth: d - 2 * e,
    bevelEnabled: e > 0,
    bevelThickness: e,
    bevelSize: e,
    bevelSegments: 1,
    curveSegments: 4,
  });
  g.translate(0, 0, -d / 2 + e);
  b.add(g, color, at, rot);
}
