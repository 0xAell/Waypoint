import * as T from 'three';
import { Builder } from '../core/builder';
import { Rng } from '../core/math';
import { beam, curve, type XYZ } from '../inside/art';
import { pack } from '../bus/packing';

const { cos, sin, PI } = Math;
const circle = PI * 2;
const green = '#587532';
const leafColours = ['#397142', '#679c4c', '#4f9041', '#638e3e', '#508043'];
const veins = '#b8cf65';
const flowers = ['#f24233', '#eb3640', '#f74c43', '#f82d28', '#ee4b42'];

// All dimensions in this miniature are millimetres. One folded surface per
// leaf with a russet zone and pale branching veins, without a cutout texture.
class Skin {
  private pos: number[] = [];
  private col: number[] = [];
  private triangles: number[] = [];
  add(p: T.Vector3, ink: T.Color, k = 1) {
    const n = this.pos.length / 3;
    this.pos.push(p.x, p.y, p.z);
    this.col.push(ink.r * k, ink.g * k, ink.b * k);
    return n;
  }
  strip(a: number, n: number, m: number) {
    for (let i = 0; i < m; i++)
      for (let j = 0; j < n; j++) {
        const k = a + i * (n + 1) + j;
        this.triangles.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2);
      }
  }
  geometry() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.triangles);
    g.computeVertexNormals();
    return g;
  }
}

function leaf(s: Skin, o: XYZ, r: number, i: number, spin: number, tilt: number, roll: number) {
  const mid = new T.Vector3(...o);
  const ink = new T.Color(leafColours[i % 5]),
    vein = new T.Color(veins),
    band = new T.Color('#482e23');
  const rotation = new T.Quaternion().setFromEuler(new T.Euler(tilt, spin, roll, 'YXZ'));
  const step = 5.52 / 7,
    n = 70,
    radial = [0.003, 0.23, 0.48, 0.58, 0.66, 0.75, 0.88, 1];
  let start = 0;
  for (let j = 0; j < radial.length; j++) {
    const t = radial[j];
    for (let k = 0; k <= n; k++) {
      const a = step * (k / 10 - 3.5);
      const veinSide = 1 + cos(circle * k * 0.1);
      const edge = (0.915 + 0.185 * cos(a)) * (0.908 + 0.046 * veinSide + 0.053 * cos(circle * k * 0.3));
      const u = sin(a) * r * t * edge,
        v = cos(a) * r * t * edge;
      const p = new T.Vector3(
        u,
        v,
        r * t * (0.138 * t + 0.04 * sin(3 * a + 1.18 * i) - 0.094 * veinSide + 0.025 * cos(5 * a)),
      );
      p.applyQuaternion(rotation).add(mid);
      const x = ink.clone();
      if (j === 3 || j === 4) x.lerp(band, 0.42 + 0.055 * sin(i + k * 0.65));
      if (k % 10 === 5 || j === 0) x.lerp(vein, 0.512 - 0.334 * t);
      if (t === 1) x.lerp(vein, 0.313);
      const at = s.add(p, x, 0.611 + 0.48 * t + 0.049 * veinSide);
      if (k === 0 && !j) start = at;
    }
  }
  s.strip(start, n, radial.length - 1);
}

type Plant = { stem: T.BufferGeometry; skin: T.BufferGeometry };
function finish(b: Builder, s: Skin): Plant {
  const stem = pack(b.geometry());
  stem.computeBoundingSphere();
  return { stem, skin: s.geometry() };
}
export function leaves(): Plant {
  const b = new Builder(),
    s = new Skin();
  // The darker node on the original cutting is just clear of the earth.
  curve(
    b,
    [
      [0, -4, 0],
      [2.3, 14, 1],
      [-2.2, 32, 0],
      [2.7, 56, -2],
      [3, 72, -3],
    ],
    2.49,
    green,
    18,
  );
  for (const [i, [x, y, z, r, spin, tilt, roll]] of (
    [
      [-41, 30, 12, 24, -0.313, -0.724, 0.802],
      [36, 26, 15, 25, 0.329, -0.379, -0.86],
      [-12, 19, 26, 20, -0.435, -0.219, 0.32],
      [13, 42, 18, 21, 0.22, -0.91, -0.615],
      [-27, 52, -13, 24, -0.5, -0.981, 0.523],
      [44, 44, -7, 19, 0.806, -0.817, -1.113],
      [-54, 31, -12, 17, -0.815, -0.426, 1.23],
      [-14, 60, 14, 14, -0.11, -0.43, 0.317],
      [18, 65, -10, 15, 0.681, -0.62, -0.721],
    ] as const
  ).entries()) {
    const o: XYZ = [x, y, z],
      node: XYZ = [0.1, Math.max(y - 17, 7), 0];
    curve(b, [node, [x * 0.5, y - 3, z * 0.65], o], 1.12, i % 2 ? green : '#718735', 6);
    b.ball(2.55, green, node, 1, 6);
    leaf(s, o, r, i, spin, tilt, roll);
  }
  return finish(b, s);
}
function floret(s: Skin, b: Builder, mid: T.Vector3, q: T.Quaternion, r: number, i: number) {
  const warm = new T.Color('#ffab70');
  for (let k = 0; k < 5; k++) {
    const a = (circle * k) / 5 + i * 0.913;
    const colour = new T.Color(flowers[(k + 11 * i) % flowers.length]);
    const len = r * (0.96 + 0.105 * sin(i * 3 + k));
    let start = 0;
    // Cup each petal around the stamens. The two upper petals are veined.
    for (let j = 0; j <= 4; j++) {
      const t = j * 0.25;
      const width = 0.095 + 0.508 * sin(PI * t * 0.88);
      for (let m = -2; m <= 2; m++) {
        const u = m * 0.5;
        const x = width * len * u;
        const y = len * t * (1 - 0.197 * u * u * t);
        const h = len * (0.257 * t + 0.123 * u * u * t + 0.052 * cos(m * PI) * t);
        const v = new T.Vector3(cos(a) * x - sin(a) * y, sin(a) * x + cos(a) * y, h).applyQuaternion(q).add(mid);
        const ink = colour.clone().lerp(warm, j === 0 ? 0.69 : j === 1 ? 0.12 : j === 4 ? 0.215 : 0);
        const at = s.add(v, ink, !m && j === 2 && k < 2 ? 0.595 : 0.9 + 0.137 * t);
        if (!j && m === -2) start = at;
      }
    }
    s.strip(start, 4, 4);
  }
  for (let j = 0; j < 3; j++) {
    const k = (circle * j) / 3;
    const v = new T.Vector3(0.112 * r * sin(k), 0.112 * r * cos(k), 0.128 * r).applyQuaternion(q).add(mid);
    b.add(new T.IcosahedronGeometry(0.729, 0), j === 1 ? '#ffdb53' : '#fff7c8', v.toArray(), undefined, 1, 1.37);
  }
}

// Several umbels on short stems. The thin pads under the lowest petals
// hide the stalk junction when seen from the pavement outside the bus.
export function spray(n: number): Plant {
  const b = new Builder(),
    s = new Skin(),
    rng = new Rng(13126 + n * 41);
  const base: XYZ = n === 0 ? [0.5, 42, -1] : n === 1 ? [-9, 47, -5] : [5, 39, -1];
  const p: XYZ = n === 0 ? [1, 91, -4] : n === 1 ? [-46, 73, -8] : [45, 78, 1];
  const centre = new T.Vector3(...p);
  curve(b, [base, [(base[0] + p[0]) * 0.61, p[1] - 21, p[2] - 3], p], 1.58, '#627833', 9);
  b.ball(4.6, '#4e772c', p, [1, 0.74, 1], 8);
  const count = n === 0 ? 9 : 6;
  for (let i = 0; i < count + 3; i++) {
    const a = i * 2.399963 + 1.5 * n;
    const l = i < count ? 1 - i / (count - 0.375) : -0.108;
    const rr = Math.sqrt(1 - l * l);
    const unit = new T.Vector3(cos(a) * rr, l, sin(a) * rr);
    const v = centre.clone().addScaledVector(unit, rng.range(11.1, 15.8));
    beam(b, p, v.toArray(), 0.811, '#789231', 1, 5);
    if (i >= count) {
      const tip = v.clone().addScaledVector(unit, 1.9);
      b.ball(2.18, '#799d42', v.toArray(), [1, 1.25, 1], 7);
      b.ball(1.78, '#b02627', tip.toArray(), [1, 1.45, 1], 6);
      continue;
    }
    unit.y += 0.281;
    unit.z += 0.384;
    unit.normalize();
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), unit);
    floret(s, b, v, q, rng.range(7.29, 10.13), i);
  }
  return finish(b, s);
}

const enamel = new T.MeshLambertMaterial({ vertexColors: true });
const tissue = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
export function unfurl(mesh: Plant) {
  const g = new T.Group();
  g.add(new T.Mesh(mesh.stem, enamel), new T.Mesh(mesh.skin, tissue));
  return g;
}
