import * as T from 'three';
import type { Builder } from '../core/builder';
import { curve, type XYZ, Paint } from './art';
import { felt } from './tailoring';

const points: XYZ[] = [
  [-0.103, 0.497, 0.251],
  [-0.172, 0.556, 0.211],
  [-0.222, 0.608, 0.147],
  [-0.23, 0.644, 0.029],
  [-0.21, 0.628, -0.129],
  [-0.145, 0.565, -0.259],
  [-0.085, 0.528, -0.292],
  [0.017, 0.451, -0.296],
  [0.106, 0.382, -0.255],
  [0.193, 0.335, -0.198],
  [0.264, 0.321, -0.116],
  [0.289, 0.326, 0.008],
  [0.257, 0.358, 0.121],
  [0.202, 0.413, 0.184],
];
const anchors = [points[0], points[points.length - 1]].map((p) => new T.Vector3(...p));

/** Saddle leather follows the shoulder over the lapel and turns up
 * behind the hip. The gilt buckle is set into the long diagonal. */
export function sling(b: Builder) {
  const spine = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  const n = 64,
    edges: XYZ[][] = [[], []],
    ridges: XYZ[][] = [[], []];
  const facets: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= n; i++) {
    const p = spine.getPoint(i / n),
      tangent = spine.getTangent(i / n);
    const outward = new T.Vector3(p.x, 0.58 * (p.y - 0.425), 1.15 * p.z).normalize();
    const across = new T.Vector3().crossVectors(outward, tangent).normalize();
    for (const [j, sign] of [-1, 1].entries()) {
      const edge = p.clone().addScaledVector(across, sign * 0.028);
      const seam = p
        .clone()
        .addScaledVector(across, sign * 0.021)
        .addScaledVector(outward, 0.0027);
      facets.push(...edge.toArray());
      edges[j].push(edge.toArray());
      ridges[j].push(seam.toArray());
    }
    const k = i * 2;
    if (i < n) indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(facets, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  b.add(g, '#873929');
  for (let i = 0; i < 2; i++) {
    curve(b, edges[i], 0.0048, '#401c25', n);
    curve(b, ridges[i], 0.0019, '#dc9459', n);
  }
  for (const pin of anchors) b.ball(0.019, '#c4813d', pin.toArray(), 1, 10);
}

const up = new T.Vector3(0, 1, 0);

function link() {
  const p = new Paint();
  p.b.cyl(0.015, 0.016, 0.1, '#5f2921', [0, 0.05, 0], undefined, 9);
  for (const h of [0.012, 0.086]) p.b.cyl(0.018, 0.018, 0.013, '#ebac4e', [0, h, 0], undefined, 11);
  return felt(p);
}
let pattern: T.Group | undefined;

/** A pair of flexible cleats. Keep both swivel ends at the actual
 * rivet positions when a landing kicks the satchel outward. */
export class Cleats {
  readonly ends = [(pattern ??= link()).clone(), pattern.clone()];
  private axis = new T.Vector3();
  fasten(bag: T.Group) {
    for (let i = 0; i < 2; i++) {
      const strap = this.ends[i],
        start = anchors[i];
      const delta = this.axis
        .set(i ? 0.138 : -0.138, -0.006, -0.001)
        .applyQuaternion(bag.quaternion)
        .add(bag.position)
        .sub(start);
      strap.position.copy(start);
      strap.scale.y = delta.length() / 0.1;
      if (strap.scale.y > 0.0001) strap.quaternion.setFromUnitVectors(up, delta.normalize());
    }
  }
}
