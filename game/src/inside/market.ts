import * as T from 'three';
import { Rng } from '../core/math';
import {
  Paint,
  Paving,
  beam,
  curve,
  gold,
  brass,
  halo,
  ink,
  iron,
  milk,
  PI,
  half,
  star,
  type XYZ,
} from './art';
import { obstacles } from './quays';
import { quayside } from './quaywork';
import { standards } from './insignia';
import { block, shop } from './frontage';
import { grove } from './grove';
import { nearby, repetitions } from './panels';

const roofs = ['#2e3c56', '#286268', '#824148', '#384a68'];

function skyline(scene: T.Scene, rng: Rng) {
  const p = new Paint(),
    { b, l } = p;
  for (let i = 0; i < 118; i++) {
    const x = i < 72 ? (i % 2 ? 1 : -1) * rng.range(20, 35) : rng.range(-43, 43);
    const z = i < 72 ? rng.range(-83, 20) : i < 106 ? rng.range(-92, -69) : rng.range(46, 64);
    const h = rng.range(6, 19),
      w = rng.range(3.6, 7.3),
      color = rng.pick(['#23465c', '#2c445d', '#443857', '#2f565f']);
    b.box(w, h, w, color, [x, h / 2 - 1, z]);
    const peak = rng.range(2, 7);
    b.cone(w * 0.76, peak, rng.pick(roofs), [x, h - 1 + peak * 0.5, z], [0, PI / 4, 0], 4);
    if (i % 3) {
      const chimney = x + (i % 2 ? 0.32 : -0.32) * w;
      b.box(0.541, peak * 0.74, 0.695, color, [chimney, h - 1 + peak * 0.37, z]);
      b.box(0.629, 0.192, 0.828, '#1c3143', [chimney, h - 1 + peak * 0.74, z]);
    }
    // Distant lit panes face inwards. Only their fronts can be seen
    // from the street, so this also avoids bright slivers on the corners.
    const side = i < 72;
    const yaw = side ? -Math.sign(x) * half : z < 0 ? 0 : PI;
    const lit = new Set<number>();
    for (let j = 0; j < 12; j++) {
      const dx = rng.range(-w * 0.37, w * 0.37),
        y = 1 + Math.floor((rng.next() * (h - 2)) / 2) * 2;
      const bay = Math.round(dx / 1.18);
      if (y > h - 1.46 || lit.has(y * 10 + bay)) continue;
      lit.add(y * 10 + bay);
      const col = ['#f9b960', '#fdd896', '#77adbd', '#df9963'][(i + j * 7) % 4];
      const at: XYZ = side
        ? [x - Math.sign(x) * (w * 0.5 + 0.013), y, z + bay * 1.18]
        : [x + bay * 1.18, y, z - Math.sign(z) * (w * 0.5 + 0.013)];
      l.add(new T.PlaneGeometry(0.492, 0.783), col, at, [0, yaw, 0], 1, 0.91);
    }
  }
  scene.add(p.finish());
}

function truss() {
  const p = new Paint(),
    { b, l } = p;
  for (const s of [-1, 1]) {
    const x = s * 13.66;
    b.lathe([[0.412, 0.021], [0.398, 0.192], [0.342, 0.261], [0.338, 0.968], [0.291, 1.097],
      [0.254, 6.958], [0.312, 7.211], [0.458, 7.577], [0.469, 7.961]], iron, [x, 0, 0], undefined, 8);
    for (const [r, y, h] of [[0.401, 0.191, 0.063], [0.367, 0.945, 0.087], [0.314, 1.114, 0.084],
      [0.32, 3.136, 0.041], [0.31, 5.744, 0.103], [0.302, 6.991, 0.107], [0.486, 7.619, 0.177]])
      b.cyl(r, r, h, brass, [x, y, 0], undefined, 7);
    for (const d of [-1, 1]) {
      b.box(0.024, 5.896, 0.036, '#824f39', [x - s * 0.241, 4.052, 0.121 * d]);
      b.box(0.141, 0.146, 0.139, '#bf8446', [x - s * 0.273, 0.552, 0.141 * d], [PI / 4, 0, 0]);
    }
    const sample = (a: number, r: number): XYZ => [s * (13.66 + r) * Math.cos(a), 7.9 + (10.36 + r) * Math.sin(a), 0];
    const points = (r: number) => Array.from({ length: 9 }, (_, i) => sample((i * PI) / 16, r));
    const rib = (r: number, width: number) => new T.TubeGeometry(
      new T.CatmullRomCurve3(points(r).map(v => new T.Vector3(...v))), 20, width, 4, false);
    b.add(rib(0, 0.166), ink);
    b.add(rib(-0.65, 0.111), iron);
    l.add(rib(-0.78, 0.017), gold, undefined, undefined, 1, 2.15);
    for (let k = 0; k < 18; k++) {
      const a = (k * half) / 18;
      const [x0, y0] = sample(a, k % 2 ? 0 : -0.65);
      const [x1, y1] = sample(a + half / 18, k % 2 ? -0.65 : 0);
      b.box(Math.hypot(x1 - x0, y1 - y0), 0.082, 0.067, brass,
        [(x0 + x1) / 2, (y0 + y1) / 2, 0], [0, 0, Math.atan2(y1 - y0, x1 - x0)]);
      if (k % 3 === 2) {
        const [x, y, z] = sample(a, -0.72);
        l.add(new T.IcosahedronGeometry(0.093), milk, [x, y, z], undefined, 1, 4);
      }
    }
  }
  b.box(0.135, 0.659, 0.144, brass, [0, 17.611, 0]);
  b.add(new T.TorusGeometry(0.735, 0.103, 5, 15), brass, [0, 16.6, 0]);
  b.add(new T.TorusGeometry(0.59, 0.051, 4, 15), ink, [0, 16.6, 0]);
  star(l, [0, 16.6, 0], 0.47, gold, 2.5);
  return p.finish();
}

function garland(p: Paint, z: number, offset: number) {
  const { b, l } = p;
  // The wire terminates at sockets on the longitudinal roof ribs.
  const x = 13.66 * Math.cos(PI * 0.112), y = 7.9 + 10.36 * Math.sin(PI * 0.112);
  const at = (f: number): XYZ => [(f * 2 - 1) * x, y - (y - 7.604 - offset) * Math.sin(f * PI), z + Math.cos(f * PI) * 2];
  for (const end of [0, 1]) b.box(0.164, 0.152, 0.229, brass, at(end));
  curve(
    b,
    Array.from({ length: 9 }, (_, k) => at(k / 8)),
    0.023,
    ink,
    24,
  );
  for (let i = 0; i < 29; i++) {
    const [x, y, k] = at((i + 0.5) / 29);
    const shade = i % 7 === 2 ? '#82eede' : i % 5 === 3 ? '#ff804d' : gold;
    b.cyl(0.04, 0.064, 0.138, ink, [x, y - 0.055, k], undefined, 6);
    l.add(new T.IcosahedronGeometry(0.104), shade, [x, y - 0.16, k], undefined, [0.81, 1.26, 0.81], 4.8);
    if (i % 4 === 1) {
      b.box(0.021, 0.59, 0.023, ink, [x, y - 0.433, k]);
      b.cyl(0.122, 0.14, 0.086, brass, [x, y - 0.71, k], undefined, 8);
      l.cyl(0.145, 0.145, 0.405, shade, [x, y - 0.953, k], undefined, 8, 2.6);
      b.cyl(0.145, 0.086, 0.105, brass, [x, y - 1.204, k], undefined, 8);
      l.add(new T.OctahedronGeometry(0.105), shade, [x, y - 1.48, k], undefined, [0.76, 1.75, 0.76], 2);
    }
  }
}

function lamp() {
  const p = new Paint(), { b, l } = p;
  const patina = '#295451', worn = '#a17042';
  const close = new Paint();
  b.lathe([[0.314, 0.018], [0.314, 0.097], [0.264, 0.127], [0.201, 0.348],
    [0.179, 0.421], [0.177, 0.686], [0.109, 0.831], [0.072, 2.532]], iron, undefined, undefined, 8);
  b.lathe([[0.082, 2.304], [0.149, 2.36], [0.149, 2.432], [0.113, 2.49], [0.252, 2.624],
    [0.269, 2.704]], patina, undefined, undefined, 8);
  b.lathe([[0.404, 3.246], [0.329, 3.34], [0.211, 3.385], [0.084, 3.542],
    [0.052, 3.579], [0.001, 3.691]], patina, undefined, undefined, 8);
  for (const [r, y, h] of [[0.294, 0.097, 0.041], [0.201, 0.43, 0.046], [0.209, 0.682, 0.036],
    [0.132, 0.824, 0.069], [0.136, 2.321, 0.049], [0.272, 2.671, 0.064], [0.378, 3.249, 0.054], [0.098, 3.552, 0.051]])
    b.cyl(r, r + 0.01, h, worn, [0, y, 0], undefined, 8);
  l.cyl(0.304, 0.208, 0.545, '#ffcb72', [0, 2.959, 0], undefined, 8, 2.169);
  l.cyl(0.204, 0.161, 0.071, '#fca33a', [0, 2.639, 0], undefined, 8, 1.42);
  b.add(new T.OctahedronGeometry(0.086), brass, [0, 3.679, 0], undefined, [0.82, 1.713, 0.82]);
  for (let i = 0; i < 8; i++) {
    const a = PI * i / 4;
    const at = (r: number, y: number): XYZ => [Math.sin(a) * r, y, Math.cos(a) * r];
    close.b.box(0.025, 0.304, 0.034, brass, at(0.179, 0.553), [0, a, 0]);
    close.b.cyl(0.034, 0.039, 0.034, brass, at(0.24, 0.123), undefined, 6);
    if (i % 2) continue;
    beam(b, at(0.223, 2.694), at(0.322, 3.241), 0.023, ink, 1, 5);
    close.b.box(0.026, 1.34, 0.019, patina, at(0.103, 1.516), [0, a, 0]);
    curve(close.b, [at(0.064, 2.038), at(0.167, 2.231), at(0.199, 2.429), at(0.129, 2.524)], 0.017, worn, 6);
    close.b.box(0.081, 0.079, 0.024, worn, at(0.289, 3.097), [0, a, PI / 4]);
    close.b.add(new T.OctahedronGeometry(0.036), gold, at(0.358, 3.243));
  }
  nearby(p.group, close.finish(), 12.8);
  const fixture = new T.Group(), lod = new T.LOD(), far = new Paint();
  // At the far end of a quay only the turned silhouette and the warm
  // lamp remain legible. Share the halo so its brightness never jumps.
  far.b.lathe([[0.311, 0.018], [0.183, 0.322], [0.171, 0.642], [0.109, 0.826],
    [0.079, 2.396], [0.254, 2.687]], iron, undefined, undefined, 7);
  far.b.lathe([[0.401, 3.236], [0.22, 3.38], [0.04, 3.661]], patina, undefined, undefined, 7);
  far.b.cyl(0.264, 0.239, 0.063, worn, [0, 2.669, 0], undefined, 7);
  far.l.cyl(0.286, 0.196, 0.549, '#ffcb72', [0, 2.961, 0], undefined, 8, 2.026);
  lod.addLevel(p.finish(true), 0);
  lod.addLevel(far.finish(), 29.86, 0.086);
  fixture.add(lod);
  halo(fixture, [0, 2.964, 0], 3.87, '#ff9d3a', 0.338);
  return fixture;
}

export function* market(scene: T.Scene) {
  const rng = new Rng(713);
  new Paving().lay(scene);
  yield 'quayside stone';
  skyline(scene, rng);
  const p = new Paint(), b = p.b;
  const arches = Array.from({ length: 7 }, (_, k) => 6.5 - k * 12);
  repetitions(scene, truss(), arches, 4, 'Ironwork');
  for (const run of [[1, 2], [3, 4, 5]]) {
    const wire = new Paint();
    for (const k of run) garland(wire, arches[k] + 2.5, (k % 3) * 0.8);
    const row = wire.finish();
    row.name = 'Festoon';
    scene.add(row);
  }
  yield 'roof';
  for (const s of [-1, 1]) {
    for (let i = 0; i < 11; i += 4) {
      const shops = Array.from({ length: Math.min(4, 11 - i) }, (_, k) => shop(scene, i + k + (s === 1 ? 0 : 11)));
      scene.add(block(shops));
      yield 'shop fronts';
    }
    for (let k = 1; k <= 4; k++) {
      const a = PI * 0.112 * k;
      const x = s * 13.66 * Math.cos(a),
        y = 7.9 + 10.36 * Math.sin(a);
      b.box(0.081, 0.09, 72, iron, [x, y, -28]);
    }
  }
  standards(scene, p);
  yield 'lights';
  quayside(scene);
  yield 'quay';
  b.box(0.27, 0.19, 72, ink, [0, 18.26, -28]);
  const light = lamp(),
    trees = grove(scene, rng);
  const furniture: T.Group[] = [];
  let count = 0;
  for (const o of obstacles) {
    const m = (o.r < 1 ? light : trees[count++ % trees.length]).clone();
    m.position.set(o.x, 0, o.z);
    m.rotation.y = rng.range(0.05, 3);
    scene.add(m);
    furniture.push(m);
  }
  scene.add(p.finish());
  return furniture;
}
