import * as T from 'three';
import { Builder, glow, matte } from '../core/builder';
import { half, curve, type XYZ } from '../inside/art';
import { smooth } from '../core/math';
import { pack } from '../bus/packing';

// The long spout of Nell's tea urn. The joint is at its lip, so only
// the stream has to move when the brass neck tips up into the frame.
function spout() {
  const b = new Builder();
  const ink = '#2c2021',
    brass = '#e8a947',
    brown = '#8e401c',
    amber = '#ffcf71';
  const up: XYZ = [0, 0, -half - 0.365];
  curve(
    b,
    [
      [4, 2, 0],
      [23, 9, 2],
      [45, 16, 11],
      [64, 20, 21],
      [93, 25, 33],
      [140, 39, 48],
      [245, 61, 65],
    ],
    7.81,
    brown,
    23,
  );
  const tube = new T.CatmullRomCurve3(
    [
      [2, 1.1, 0],
      [22, 9, 2],
      [45, 16, 11],
      [64, 20, 21],
      [96, 25, 34],
      [144, 39, 48],
      [245, 61, 65],
    ].map((v) => new T.Vector3(...v)),
  );
  b.add(new T.TubeGeometry(tube, 23, 7.92, 16), brass);
  b.cyl(8.5, 10.8, 16, brass, [9, 4, 0], up, 20);
  b.cyl(11.3, 11.3, 2.85, brown, [1, 0, 0], up, 20);
  b.cyl(11.1, 9.82, 2.4, amber, [-0.32, -0.51, 0], up, 20);
  b.cyl(8.1, 7.92, 1.8, ink, [-1, -0.88, 0], up, 20);
  const barrel = new T.Quaternion().setFromUnitVectors(
    new T.Vector3(0, 1, 0),
    new T.Vector3(0.911, 0.249, 0.304).normalize(),
  );
  const r = new T.Euler().setFromQuaternion(barrel);
  const lay: XYZ = [r.x, r.y, r.z];
  for (const [t, radius, k] of [
    [0.24, 9, 3],
    [0.267, 9, 3],
    [0.36, 13.6, 23],
    [0.43, 16, 6],
    [0.55, 12, 45],
    [0.64, 19, 6],
  ]) {
    const at = tube.getPoint(t);
    b.cyl(
      radius,
      radius * 0.998,
      k,
      radius === 12 ? '#3b6574' : radius === 13.6 ? brown : amber,
      at.toArray(),
      lay,
      20,
    );
  }
  // The rest of the vessel stays beyond the edge of the frame.
  b.cyl(12, 12, 134, brass, [195, 51, 56], lay, 20);
  const lip = b.mesh(matte, false);
  pack(lip.geometry);
  return lip;
}

const head = 157,
  soil = 71.2,
  start = 0.914,
  end = 2.422,
  flight = Math.sqrt((head - soil) / 4905);
export const firstDrop = start + flight;
export const lastDrop = end + flight;
const x = 28,
  z = 30;
export const pourEnd = 4.651;

export class NightTea {
  readonly root = new T.Group();
  private pipe = spout();
  private water = new T.Group();
  private drops: T.Mesh[] = [];
  private stream: T.Mesh;
  constructor() {
    this.root.visible = false;
    this.root.name = 'A little water for Mr Gale’s plant';
    const b = new Builder();
    b.cyl(1.797, 1.054, 1, '#8ad5ed', [0, -0.5, 0], undefined, 9);
    b.cyl(0.43, 0.31, 1, '#fff6d4', [0.51, -0.5, 1.095], undefined, 6, 1.2);
    this.stream = b.mesh(glow, false);
    this.water.add(this.stream);
    const bead = new Builder();
    bead.ball(1.14, '#c4f4fa', undefined, [1, 1.63, 1], 6);
    const drop = bead.mesh(glow, false);
    for (let i = 0; i < 12; i++) {
      const d = drop.clone();
      this.drops.push(d);
      this.water.add(d);
    }
    this.root.add(this.water, this.pipe);
  }
  pose(t: number) {
    this.root.visible = t >= 0 && t < 3.42;
    if (!this.root.visible) return;
    const a = smooth(0.056, 0.886, t) * (1 - smooth(2.562, 3.423, t));
    const tilt = smooth(0.46, 1.12, t) * (1 - smooth(2.328, 3.139, t));
    this.pipe.rotation.z = -0.433 + 0.795 * tilt;
    this.pipe.position.set(x + 111 * (1 - a), head + 156 * (1 - a), z + 79 * (1 - a));
    this.water.visible = t >= start && t < lastDrop + 0.21;
    if (!this.water.visible) return;
    const dist = (u: number) => Math.min(head - soil, 4905 * Math.max(0, u) ** 2);
    const u = dist(t - start),
      v = dist(t - end);
    const thickness = 0.36 + 0.721 * smooth(start, 1.25, t) * (1 - smooth(2.2, end, t));
    this.stream.visible = u - v > 0.031;
    this.stream.position.set(x - 1.08, head - v, z);
    this.stream.scale.set(thickness, u - v, thickness);
    this.stream.rotation.z = -0.055;
    for (const [i, d] of this.drops.entries()) {
      const at = t - firstDrop;
      const tau = 0.207;
      const drip = (at + tau - (i * tau) / 12) % tau;
      const k = drip / 0.133;
      d.visible = at >= 0 && k < 1 && t - drip <= lastDrop;
      if (d.visible) {
        const pace = 89 + 45 * (i % 3),
          a = i * 2.39992;
        d.position.set(
          x - 6 + Math.cos(a) * pace * drip,
          soil + drip * (653 - 4905 * drip),
          z + Math.sin(a) * pace * drip,
        );
        d.rotation.z = 0.24 * Math.sin(a);
        d.scale.setScalar(0.76 - 0.25 * k);
      }
    }
  }
}
