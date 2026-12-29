import * as T from 'three';
import type { Builder } from '../core/builder';
import { PI, type XYZ, type Paint } from './art';

// A pattern laid out from the hem up. Z is the fore/aft offset of each hoop.
// A smoothly varying normal at the closing seam keeps the pile continuous.
type Ring = [y: number, side: number, front: number, z?: number, lean?: number];
export function tailor(b: Builder, rings: Ring[], color: string, at: XYZ = [0, 0, 0], tilt?: XYZ, n = 28) {
  const positions: number[] = [],
    index: number[] = [];
  for (let j = 0; j < rings.length; j++) {
    const [h, rx, rz, z = 0, lean = 0] = rings[j];
    for (let i = 0; i < n; i++) {
      const a = (i * PI * 2) / n;
      positions.push(rx * Math.sin(a), h + lean * Math.cos(a), z + rz * Math.cos(a));
      if (j + 1 < rings.length) {
        const v = j * n + i,
          u = j * n + ((i + 1) % n);
        index.push(v, u, u + n, v, u + n, v + n);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  b.add(g, color, at, tilt);
}

// Small colour variation across the fibres, plus a soft warm occlusion
// colour along turned-under edges. Baked once. Zero new uniforms/draws.
export function felt(p: Paint) {
  const g = p.finish(true);
  const geo = (g.children[0] as T.Mesh).geometry;
  const { position, normal, color } = geo.attributes;
  for (let k = 0; k < position.count; k++) {
    const x = position.getX(k),
      y = position.getY(k),
      z = position.getZ(k);
    const ripple = Math.sin(x * 67 + z * 29) * Math.sin(y * 71 + z * 41);
    const wash = Math.sin(x * 22 + y * 19 - z * 23);
    const base = 1 + ripple * 0.047 + wash * 0.051;
    const n = Math.max(0, -normal.getY(k));
    color.setXYZ(
      k,
      color.getX(k) * base * (1 - 0.158 * n),
      color.getY(k) * base * (1 - 0.218 * n),
      color.getZ(k) * base * (1 - 0.175 * n),
    );
  }
  return g;
}
