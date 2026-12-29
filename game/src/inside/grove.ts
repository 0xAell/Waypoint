import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { Rng } from '../core/math';
import { Paint, brass, beam, gold, ink, iron, PI, type XYZ } from './art';
import { disc, inset, nearby, Panels, region, type Brush } from './panels';
import { wind } from './counters';

const tau = PI * 2;
const line = (c: Brush, x: number, y: number, u: number, v: number, thickness: number) => {
  c.beginPath();
  c.lineWidth = thickness;
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.stroke();
};

// Paint the two sides of each folded leaflet separately, with a warm
// vein and a lighter tip. Each branch cutout covers less than a metre.
function leaf(c: Brush, x: number, y: number, w: number, h: number, angle: number, col: string) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(0, 1);
    c.bezierCurveTo(s * w * 0.83, -h * 0.187, s * w, -h * 0.68, 0, -h);
    c.closePath();
    c.fillStyle = col;
    c.fill();
    c.fillStyle = s < 0 ? '#ffe29730' : '#07313635';
    c.fill();
    c.strokeStyle = '#ffdd8f44';
    for (let j = 1; j < 4; j++) line(c, 0, -h * j * 0.17, s * w * 0.42, -h * (0.234 + j * 0.166), 0.87);
  }
  c.strokeStyle = '#e7d38896';
  line(c, 0, 1, 0, -h * 0.89, w * 0.07);
  c.restore();
}

function sprig(c: Brush, i: number) {
  const rng = new Rng(374 + i);
  const colors = [
    ['#649265', '#447954', '#286152', '#557d54'],
    ['#35756a', '#376951', '#456954', '#67946c'],
    ['#668f5a', '#87a75e', '#cb9850', '#77944c'],
    ['#236956', '#398567', '#6f9448', '#69915c'],
  ][i % 4];
  if (i === 7) {
    leaf(c, 122, 216, 71, 202, 0, '#dba24d');
    c.strokeStyle = '#af6d33';
    line(c, 122, 216, 136, 249, 6);
    return;
  }
  c.strokeStyle = '#73503a';
  const u = rng.range(110, 146);
  line(c, 126, 251, u, 53, 4);
  for (let j = 0; j < 5; j++) {
    const d = j % 2 ? -1 : 1, y = 201 - 25 * j;
    const x = 126 + (u - 126) * j / 6;
    line(c, x, y + 23, x + d * 46, y, 3);
    const a = (j === 4 ? 0.41 : 1.03) * d;
    const col = rng.pick(colors);
    leaf(c, x + d * 41, y, 29, rng.range(49, 62), a, col);
    leaf(c, x + d * 36, y, 29, 51, a + d * 0.93, rng.pick(colors));
    leaf(c, x + d * 16, y + 12, 27, 62, a - d * 0.66, col);
  }
  leaf(c, u, 94, 32, 83, rng.range(-0.2, 0.3), rng.pick(colors));
  if (i >= 4) {
    for (let j = 0; j < 7; j++) {
      const x = rng.range(47, 191), y = rng.range(48, 177);
      for (let k = 0; k < 5; k++) {
        const a = k * tau / 5;
        disc(c, x + 11 * Math.cos(a), y + 11 * Math.sin(a), 8.5, ['#f3cb72', '#ff8453', '#d85a54'][i - 4]);
      }
      disc(c, x, y, 7, '#ffcc60');
    }
  }
}

const swatches = Array.from({ length: 8 }, (_, i) => region(256 * (i % 4), i < 4 ? 0 : 256, 256, 256, 1024, 512));
function foliage(scene: T.Scene) {
  const map = canvasTexture(1024, 512, (c) => {
    for (let i = 0; i < 8; i++)
      inset(c, 256 * (i % 4), i < 4 ? 0 : 256, 256, 256, () => sprig(c, i));
  });
  const mat = new T.MeshLambertMaterial({ vertexColors: true, map, side: T.DoubleSide, alphaTest: 0.43 });
  const time = { value: 0 };
  wind(scene, (t, _, reduced) => { time.value = reduced ? 0 : t; });
  mat.onBeforeCompile = (s) => {
    s.uniforms.rustle = time;
    s.vertexShader = 'uniform float rustle;\n' + s.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      float gust = (.023 + .017 * sin(rustle*.39 + modelMatrix[3].z)) * smoothstep(1.6,4.6,position.y);
      transformed.x += gust * sin(rustle * 1.44 + position.z * 1.62 + modelMatrix[3].z);
      transformed.z += gust * .57 * cos(rustle * 1.63 + position.x * 2.);
    `);
  };
  return mat;
}

function spray(plate: Panels, pivot: XYZ, w: number, h: number, a: number, tilt: number, sprig: number, k: number) {
  const [x, y, z] = pivot, co = Math.cos(a), si = Math.sin(a);
  const point = (s: number, f: number): XYZ => [
    x + s * w * co / 2 + Math.sin(tilt) * h * f * si,
    y + Math.cos(tilt) * h * f,
    z - s * w * si / 2 + Math.sin(tilt) * h * f * co,
  ];
  plate.quad(point(-1, 0), point(1, 0), point(1, 1), point(-1, 1), 0xffffff, swatches[sprig], k);
}

function chestnut(i: number, leafMat: T.Material) {
  const rng = new Rng(450 + i * 21), p = new Paint();
  const { b, group } = p;
  const small = new Paint(), branches = new Panels();
  const pot = ['#934932', '#236061', '#53414b'][i];
  // Turned earthenware, with a broad collar and a small heel.
  b.lathe([[0.599, 0], [0.618, 0.098], [0.753, 0.171], [0.841, 0.513], [0.769, 0.569], [0.855, 0.683]],
    pot, undefined, undefined, 12);
  b.cyl(0.861, 0.87, 0.076, brass, [0, 0.664, 0], undefined, 12);
  b.cyl(0.796, 0.801, 0.057, '#382625', [0, 0.693, 0], undefined, 12);
  b.cyl(0.675, 0.656, 0.044, ink, [0, 0.086, 0], undefined, 12);
  for (let k = 0; k < 12; k++) {
    const a = k * tau / 12 + PI / 12;
    const pt = (d: number, y: number): XYZ => [d * Math.sin(a), y, d * Math.cos(a)];
    small.b.box(0.031, 0.325, 0.033, '#bb733d', pt(0.768, 0.35), [0, a, 0]);
    small.b.box(0.106, 0.106, 0.033, brass, pt(0.776, 0.377), [0, a, PI / 4]);
    small.b.add(new T.OctahedronGeometry(0.044), ink, pt(0.802, 0.377));
  }
  for (let j = 0; j < 22; j++) {
    const a = j * tau / 22;
    spray(branches, [Math.sin(a) * 0.604, 0.714, Math.cos(a) * 0.604], rng.range(0.41, 0.617),
      rng.range(0.365, 0.621), a, j % 3 ? rng.range(0.13, 0.467) : 2.32, 4 + (j + i) % 3, 1.31);
  }
  // A dark, pruned crown with clustered leaves facing in several planes.
  const bark = '#624033';
  b.cyl(0.122, 0.221, 1.713, bark, [0, 1.543, 0], [0, 0, 0.094], 7);
  b.cyl(0.078, 0.141, 1.439, bark, [0.069, 2.847, 0.021], [0.062, 0, -0.241], 7);
  const leaf = ['#235846', '#174b44', '#375744', '#3d6448'];
  for (let j = 0; j < 9; j++) {
    const a = j * 2.3999, d = j < 6 ? rng.range(0.67, 0.991) : rng.range(0.19, 0.57);
    const x = d * Math.sin(a), z = d * Math.cos(a);
    const y = (j < 6 ? 3.622 : 4.619) + rng.range(-0.387, 0.366);
    const fork: XYZ = [x * 0.754, y - 0.807, z * 0.596];
    beam(b, [-0.039, 1.508 + j * 0.116, 0], fork, 0.076, bark, 1, 5);
    beam(b, fork, [x, y, z], 0.053, bark, 1, 5);
    b.add(new T.IcosahedronGeometry(0.381), leaf[j % 4], [x, y, z], [j, a, 0], [1, 0.981, 1.134]);
    for (let k = 0; k < 24; k++) {
      const az = k * 2.399 + a;
      const e = Math.acos(1 - 2 * (k + 0.5) / 24);
      const r = 0.361 * Math.sin(e);
      const anchor: XYZ = [x + Math.sin(az) * r, y + Math.cos(e) * 0.39, z + Math.cos(az) * r];
      const tilt = e + rng.range(-0.859, 0.84);
      spray(branches, anchor, rng.range(0.672, 0.891), rng.range(0.536, 0.801), az + 0.29, tilt,
        k === 0 && j % 4 === 1 ? 5 : rng.pick([0, 1, 1, 2, 3]), rng.range(0.873, 1.371));
    }
    for (let k = 0; k < 6; k++) {
      const az = k * tau / 6 + a;
      spray(branches, [x + Math.sin(az) * 0.395, y - 0.312, z + Math.cos(az) * 0.395],
        0.874, 0.761, az, 0.079, (k + j) % 4, 0.974);
    }
    if (j === 2 || j === 5 || j === 4) {
      const h = y - 0.981;
      b.box(0.019, 0.937, 0.018, woodTone, [x, y - 0.49, z]);
      b.cyl(0.088, 0.084, 0.059, brass, [x, h, z], undefined, 6);
      p.l.add(new T.IcosahedronGeometry(0.117), j === 2 ? '#ff9341' : gold, [x, h - 0.121, z], undefined, [1, 1.19, 1], 1.893);
      b.cyl(0.069, 0.034, 0.075, iron, [x, h - 0.278, z], undefined, 6);
    }
  }
  branches.hang(group, leafMat);
  nearby(group, small.finish(), 16);
  return p.finish(true);
}

const woodTone = '#573930';
export function grove(scene: T.Scene, rng: Rng) {
  const leaves = foliage(scene);
  const trees = [0, 1, 2].map((v) => chestnut(v, leaves));
  const fall = new Panels();
  for (let j = 0; j < 46; j++) {
    const x = (j % 2 ? 1 : -1) * (j % 3 ? rng.range(9.73, 12.91) : rng.range(4.1, 6.57));
    const z = rng.range(-57.7, 5.16);
    for (let k = 0; k < 11; k++) {
      const u = x + rng.range(-0.83, 0.87), v = z + rng.range(-1.4, 1.4);
      const a = rng.range(0, tau);
      const d = rng.range(0.053, 0.141), h = rng.range(0.006, 0.015);
      const at = (dx: number, dz: number): XYZ => [u + d * (dx * Math.cos(a) - dz * Math.sin(a)), h, v + d * (dx * Math.sin(a) + dz * Math.cos(a))];
      fall.quad(at(-1, 1), at(1, 1), at(1, -1), at(-1, -1), rng.pick(['#ffcd96', '#eea372', '#defd9e']), swatches[7]);
    }
  }
  fall.hang(scene, leaves);
  return trees;
}
