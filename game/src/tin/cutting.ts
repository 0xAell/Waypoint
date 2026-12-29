import * as T from 'three';
import { Builder, matte } from '../core/builder';
import { pack } from '../bus/packing';
import { PI, half, beam, type XYZ } from '../inside/art';
import { clamp, smooth, Rng } from '../core/math';
import type { Passage } from '../story/route';
import { leaves, spray, unfurl } from './pelargonium';

const { cos, sin } = Math;
const metal = '#d99c49',
  burnished = '#9d5423',
  cream = '#ffebbe',
  blue = '#166674',
  deep = '#0b3c49';
const zup: XYZ = [half, 0, 0];

function pot() {
  const b = new Builder();
  // A felt mat, a copper cup with three retaining clips and a patterned
  // enamel pot. The diameter stays inside the narrow road dashboard.
  b.cyl(45, 45, 1.9, '#141c22', [0, 0.95, 0], undefined, 40);
  b.lathe(
    [
      [44, 1.9],
      [45.68, 4],
      [45.68, 9],
      [44, 10],
      [42.5, 10],
      [42, 5],
      [0, 5],
    ],
    metal,
    undefined,
    undefined,
    48,
  );
  b.cyl(46.18, 46.18, 2.64, burnished, [0, 5, 0], undefined, 48);
  b.cyl(33, 33, 6.5, '#561e1a', [0, 8, 0], undefined, 48);
  b.lathe(
    [
      [32, 8],
      [33.6, 10],
      [34.2, 14],
      [40, 66],
      [41, 70],
      [41, 79],
      [37.85, 79],
      [37, 70],
      [36, 60],
      [0, 60],
    ],
    blue,
    undefined,
    undefined,
    48,
  );
  b.lathe(
    [
      [33, 9],
      [34.87, 12],
      [35.2, 16],
      [34.31, 18],
    ],
    deep,
    undefined,
    undefined,
    48,
  );
  // Two rhythmically repeated stripes and the gold lip catch the raking light.
  for (const h of [21, 27, 57, 63])
    b.cyl(33.15 + h * 0.113, 32.92 + h * 0.113, 1.92, h === 27 || h === 57 ? cream : metal, [0, h, 0], undefined, 48);
  b.lathe(
    [
      [39.5, 66.4],
      [41.8, 66.4],
      [42.5, 77.3],
      [40.5, 78],
    ],
    deep,
    undefined,
    undefined,
    48,
  );
  b.torus(40, 2.47, metal, [0, 78.3, 0], zup);
  b.lathe(
    [
      [41.5, 68.3],
      [42.69, 68.3],
      [42.81, 70.6],
      [41.5, 70.6],
    ],
    cream,
    undefined,
    undefined,
    48,
  );
  for (let i = 0; i < 3; i++) {
    const a = (i * PI * 2) / 3 + PI;
    beam(b, [43 * sin(a), 8, 43 * cos(a)], [35 * sin(a), 16, 35 * cos(a)], 1.73, metal, 1, 8);
    b.ball(2.25, '#fac465', [36 * sin(a), 16, 36 * cos(a)], 1, 7);
  }
  for (let i = 0; i < 14; i++) {
    const a = (i * PI) / 7;
    const on = (x: number, y: number): XYZ => {
      const r = 32.88 + y * 0.109;
      return [r * sin(a + x), y, r * cos(a + x)];
    };
    const col = i % 2 ? '#f6c971' : cream;
    beam(b, on(-0.148, 42), on(0, 51), 1.14, col);
    beam(b, on(0.148, 42), on(0, 51), 1.14, col);
    beam(b, on(-0.148, 42), on(0, 33), 1.14, col);
    beam(b, on(0.148, 42), on(0, 33), 1.14, col);
    b.add(new T.IcosahedronGeometry(2.66), i % 2 ? '#fb7955' : '#f0bb5b', on(0, 42));
  }
  const rng = new Rng(131418);
  b.cyl(37, 37, 5, '#452921', [0, 68, 0], undefined, 40);
  for (let i = 0; i < 71; i++) {
    const r = Math.sqrt(rng.next()) * 33;
    const a = i * 2.4;
    b.add(
      new T.IcosahedronGeometry(rng.range(1, 4)),
      ['#846042', '#5e3821', '#432923', '#654131'][i % 4],
      [r * sin(a), 70, r * cos(a)],
      undefined,
      [1, 0.594, 1],
    );
  }
  return pack(b.geometry());
}

function make() {
  return { pot: pot(), base: leaves(), sprays: [0, 1, 2].map(spray) };
}
let parts: ReturnType<typeof make> | undefined;

export class Geranium {
  readonly root = new T.Group();
  private canopy = new T.Group();
  private heads: T.Group[] = [];
  private progress = -1;
  private lean = new T.Vector2();
  private speed = new T.Vector2();
  constructor() {
    this.root.name = 'Mr Gale’s geranium';
    this.root.visible = false;
    this.root.scale.setScalar(0.001);
  }
  set(p: Passage) {
    if (!p.cutting) {
      this.root.visible = false;
      this.lean.set(0, 0);
      this.speed.set(0, 0);
      this.progress = -1;
      return;
    }
    if (!this.heads.length) {
      const pieces = (parts ??= make());
      this.root.add(new T.Mesh(pieces.pot, matte), this.canopy);
      this.canopy.position.y = 70;
      this.heads = pieces.sprays.map(unfurl);
      this.canopy.add(unfurl(pieces.base), ...this.heads);
      this.root.traverse((o) => (o.layers.mask = this.root.layers.mask));
    }
    // Even if this is the very last visit of a playthrough, watering a
    // cutting opens the whole cluster. A missed visit never makes it wilt.
    this.root.visible = true;
    this.progress = p.watered ? 3 : Math.min(2, Math.floor(p.served.size / 3));
    this.bloom(1);
  }
  bloom(u: number, already = 0) {
    if (!this.root.visible) return;
    for (const [i, h] of this.heads.entries()) {
      const open = i < already ? 1 : i < this.progress ? smooth(0.17 * i, 0.58 + 0.18 * i, u) : 0;
      const scale = 0.427 + 0.573 * open;
      // Keep the cut end on its branch as the stem lengthens.
      h.scale.setScalar(scale);
      h.position.set([0, -9, 5][i] * (1 - scale), [42, 47, 39][i] * (1 - scale), -2 * (1 - scale));
    }
  }
  // Relative acceleration bends only the stems. The brass foot is
  // screwed into the sill, independent of the axles and driver camera.
  step(dt: number, still: boolean, side: number, power: number) {
    if (!this.root.visible) return;
    const a = clamp(dt, 0, 0.04);
    if (still) {
      this.speed.set(0, 0);
      this.lean.set(0, 0);
    } else {
      this.speed.x += (clamp(power * 0.989, -14, 14) - this.lean.x * 178 - 7.9 * this.speed.x) * a;
      this.speed.y += (clamp(side * 1.513, -25, 25) - this.lean.y * 156 - 7.53 * this.speed.y) * a;
      this.lean.addScaledVector(this.speed, a);
      this.lean.x = clamp(this.lean.x, -0.081, 0.103);
      this.lean.y = clamp(this.lean.y, -0.147, 0.147);
    }
    this.canopy.rotation.set(this.lean.x, 0, this.lean.y);
  }
}
