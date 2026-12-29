import * as T from 'three';
import { Landscape, type Point } from '../core/scenery';
import { Rng, smooth, lerp } from '../core/math';
import { canvasTexture } from '../core/builder';
import { blur, pool, ink } from '../inside/art';
import { drop, surface as level, type Millstream } from './spillway';
import { quayEdge } from './survey';

const { cos, sin, PI, abs } = Math;
const tau = 2 * PI;
const rocks = [
  ['#875046', '#6b4446', '#965349', '#503441', '#c37e52', '#4a3340'],
  ['#4f535c', '#393846', '#536e73', '#416067', '#978573', '#343545'],
  ['#443850', '#342d42', '#57415e', '#323156', '#96586a', '#27283f'],
];
const green = [
  ['#63872f', '#a1ac38', '#458146', '#334c29', '#397349', '#99b348'],
  ['#489b71', '#60974e', '#2e765c', '#244c47', '#19594f', '#6aafb3'],
  ['#335972', '#567585', '#2e5d6e', '#252d44', '#1e4b4e', '#485983'],
];

/** The front of the destination is pinned to the last planks of the pier. */
export function headland(
  p: Landscape,
  rng: Rng,
  zone: number,
  w: number,
  d: number,
  h: number,
) {
  const { b } = p;
  const tint = rocks[zone],
    turf = green[zone],
    n = 88;
  const phase = rng.range(0, tau),
    bay = rng.range(0, tau);
  const lift = w * 0.036;
  const ring: Point[][] = [];
  for (let j = 0; j < n; j++) {
    const a = (tau * j) / n,
      x = sin(a),
      z = cos(a);
    const straight = smooth(0.92, 0.987, z);
    const notch =
      1 + 0.076 * sin(3 * a + phase) + 0.104 * cos(a * 5 + bay) + 0.036 * sin(12 * a) + rng.range(-0.014, 0.014);
    const r = lerp(notch, 9.142 / d / Math.max(0.901, z), straight);
    const u = x * r * w,
      v = Math.min(z * r * d, quayEdge(u));
    const rough = rng.range(0.774, 1.173);
    const mass = rng.range(0.763, 1.072) * (0.88 + 0.14 * cos(3 * a + phase));
    const ledge = rng.range(0.94, 1);
    const sink = 0.238 + (1 - straight) * 0.277 * rough;
    const layer = (k: number, y: number, shift = 0): Point => [u * k + shift, y, v * k];
    const shelf = lerp(rng.range(0.781, 1.023), 1, straight);
    // Continue the bedrock down into the actual water. The two lower
    // shelves stay wide all the way around, including under the viaduct.
    const base = 0.929 + 0.042 * cos(a * 7 + bay) + 0.025 * sin(a * 11 + phase);
    ring.push([
      layer(base, -101),
      layer(0.983 * base, -h * (1.35 + 0.42 * mass)),
      layer(0.917 * base * ledge, -h * (0.571 + 0.252 * mass), w * 0.038),
      layer(0.74 + 0.151 * rough, -h * (0.261 + 0.193 * rough), w * 0.02),
      layer(0.886 + 0.109 * rough, -h * (0.124 + 0.078 * mass)),
      layer(0.941 + 0.044 * mass, -h * (0.088 + 0.018 * mass)),
      layer(0.986, -sink - lift * 0.34),
      layer(1.014, -sink),
      layer(1, -sink * 0.415),
      layer(shelf, -0.017 * (1 - straight)),
      layer(0.781, 0),
    ]);
  }
  const bands = [
    tint,
    tint,
    tint,
    tint,
    tint,
    tint,
    [turf[3], tint[1]],
    turf.slice(0, 3),
    turf.slice(0, 3),
    [turf[0]],
  ];
  for (let j = 0; j < n; j++) {
    const col = ring[j],
      next = ring[(j + 1) % n];
    const radius = col[7];
    const seam = tint[Math.floor(j * 0.513 + phase) % 4];
    for (let k = 0; k < bands.length; k++) {
      const stone = rng.pick(bands[k]);
      const main = k < 3 ? seam : stone;
      const adjacent = k < 5 ? rng.pick(bands[k]) : main;
      const exposure = k < 6 ? (0.471 + k * 0.102) * rng.range(0.85, 1.26) : k > 8 ? 1 : rng.range(0.7, 1.093);
      if (k < 3) b.facet(col[k], next[k], next[k + 1], main, exposure, col[k + 1], 0.814);
      else {
        b.facet(col[k], next[k], next[k + 1], main, exposure);
        b.facet(col[k], next[k + 1], col[k + 1], adjacent, exposure * (k < 6 ? 0.811 : 1));
      }
    }
    b.facet(col[10], next[10], [0, 0, 0], turf[0], 1);
    if (radius[2] > 0 && abs(radius[0]) < 11.47) continue;
    const a = (tau * j) / n;
    if (rng.chance(0.79)) {
      const height = rng.range(0.028, 0.109) * h;
      b.clump(
        [radius[0] * 0.971, -height - rng.range(1, 2.1), radius[2] * 0.967],
        [lift * 1.49, height + lift * 0.991, lift * rng.range(0.76, 1.611)],
        rng.pick(tint),
        [rng.range(-0.23, 0.24), a, rng.range(-0.32, 0.31)],
        0.399,
      );
    }
    // Soft turf lip with exposed strata, ferns, moss and hanging roots.
    const r = rng.range(0.483, 1.506) * lift;
    b.clump([radius[0], radius[1] + 0.121, radius[2]], [r * 1.86, r * 0.594, r], rng.pick(turf), [0, a, 0], 0.496);
    if (rng.chance(0.56)) {
      const loc: Point = [radius[0] * 1.015, radius[1], radius[2] * 1.015];
      const length = rng.int(4, 27);
      for (let q = 0; q < length; q++) {
        const len = rng.range(0.051, 0.124) + 0.007 * q;
        const end: Point = [loc[0] + 0.037 * cos(q * 0.93), loc[1] - len, loc[2] + 0.033 * sin(q)];
        b.rail(loc, end, 0.048, '#493237', 4);
        if (q < length * 0.821) {
          const size = (1 - q / length) * 0.179 + 0.067;
          b.clump(
            [loc[0] + cos(q * PI) * size * 0.638, loc[1], loc[2]],
            [size, size * 0.59, size * 0.947],
            rng.pick(turf),
            [0.07, q, -0.435],
          );
        }
        loc.splice(0, 3, ...end);
      }
    }
    for (let k = 0; k < 6; k++) {
      const s = rng.range(0.18, 0.88),
        t = (1 - s) * 0.941;
      const x = radius[0] * t + next[7][0] * s,
        z = radius[2] * t + next[7][2] * s;
      const d = rng.range(0.143, 0.461);
      tuft(p, rng, x, -0.15, z, d, turf);
    }
  }
}
export function tuft(p: Landscape, rng: Rng, x: number, y: number, z: number, d: number, pal: readonly string[]) {
  const { b } = p;
  for (let j = 0; j < 8; j++) {
    const a = (j * tau) / 8,
      h = d * rng.range(0.59, 1.137),
      r = d * rng.range(0.38, 0.918);
    const c = rng.pick(pal);
    const tip: Point = [x + sin(a) * r, y + h, z + cos(a) * r];
    const f: Point = [x + cos(a) * 0.16 * d, y, z - sin(a) * 0.16 * d];
    const g: Point = [x - cos(a) * 0.16 * d, y, z + sin(a) * 0.16 * d];
    b.facet(g, f, tip, c, 1, undefined, 0.384);
    b.facet(f, g, tip, c, 0.821, undefined, 0.476);
  }
}
const trees = [
  ['#43742e', '#608031', '#a5a32c', '#3b733a', '#a6ba4e', '#567527'],
  ['#286153', '#26746b', '#15534f', '#559754', '#345c4a', '#528863'],
  ['#283850', '#4b3658', '#523556', '#783e60', '#c46468', '#73598a'],
];
export function orchard(
  p: Landscape,
  rng: Rng,
  zone: number,
  x: number,
  z: number,
  h: number,
  fruit = false,
  fine = false,
) {
  const { b } = p,
    bark = zone === 0 ? '#684034' : '#442e38';
  const palette = trees[zone],
    phase = rng.range(0, tau);
  const wind = sin(phase) * 0.087;
  p.place(
    [x, 0, z],
    0,
    () => {
      const elbow: Point = [wind, 0.406, 0.012];
      b.rail([0, -0.071, 0], elbow, 0.104, bark, 7, 0.539);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.26;
        b.rail([sin(a) * 0.13, -0.014, cos(a) * 0.13], [0, 0.149, 0], 0.056, '#4c3033', 4);
      }
      const n = fine ? 12 : 7;
      for (let i = 0; i < n; i++) {
        const a = phase + i * 2.401;
        const edge = i < n - 3;
        const span = edge ? rng.range(0.116, 0.312) : 0.089;
        const c: Point = [wind + sin(a) * span, 0.606 + (0.271 * i) / n, cos(a) * span];
        const saddle: Point = [elbow[0] * 0.96 + sin(a) * span * 0.773, i % 2 ? 0.486 : 0.504, cos(a) * span * 0.66];
        b.rail(elbow, saddle, edge ? 0.049 : 0.063, bark, 5);
        b.rail(saddle, c, 0.033, bark, 4);
        const sz = rng.range(0.816, 1.176);
        b.clump(c, [0.218 * sz, 0.214 * sz, 0.225 * sz], rng.pick(palette), [phase, a, a * 0.67], 0.511, fine);
        if (!fine && edge)
          b.clump([c[0] + sin(a) * 0.159, c[1] + 0.062, c[2] + cos(a) * 0.159],
            [0.118 * sz, 0.136 * sz, 0.148 * sz], palette[(i + zone) % palette.length], [a, phase, 0.12], 0.538);
        if (fine)
          for (let j = 0; j < 8; j++) {
            const u = (tau * j) / 8,
              margin = 0.176 * sz;
            const h = rng.range(0.063, 0.171);
            const pos: Point = [c[0] + sin(u) * margin, c[1] + rng.range(-0.083, 0.124), c[2] + cos(u) * margin];
            b.clump(pos, [h, h * 0.864, h], rng.pick(palette), [a, u, phase], 0.711);
            if (fruit && j % 2 === 0 && edge) {
              const apple: Point = [pos[0] + h * 0.565 * sin(u), pos[1] - h * 0.816, pos[2] + h * 0.545 * cos(u)];
              b.round(
                apple,
                [0.021, 0.022, 0.021],
                rng.pick(['#f87130', '#d92a16', '#f63419', '#e8b443']),
                undefined,
                0.673,
              );
              b.clump(
                [apple[0] + 0.013, apple[1] + 0.018, apple[2]],
                [0.019, 0.005, 0.009],
                '#80a12b',
                [0, -0.232, 0.477],
              );
            }
          }
      }
    },
    h,
  );
  if (fine) pool(p.root, x, z, h * 1.367, h * 0.927, ink, 0.678, 0.022);
}

export function fir(p: Landscape, rng: Rng, zone: number, x: number, z: number, h: number, fine = false) {
  const { b } = p,
    palette = zone === 2 ? ['#20243f', '#233856', '#215261', '#447088'] : trees[1];
  const wind = rng.range(-0.132, 0.122);
  p.place(
    [x, 0, z],
    0,
    () => {
      b.rail([0, -0.069, 0], [wind, 0.868, 0], 0.051, '#563737', 6);
      if (!fine) {
        // Ragged branch tips hang lower than the dark gaps between
        // them. A ten-point rim describes a whole tier of the crown.
        for (let k = 0; k < 4; k++) {
          const base = 0.123 + 0.168 * k, high = base + 0.371;
          const top: Point = [wind * high, high, 0], hub: Point = [wind * base, base, 0];
          const tint = palette[Math.floor((k * palette.length) / 4)];
          const edge = (j: number): Point => {
            const a = j * tau / 10 + k * 1.558 + wind * 13.86;
            const r = (0.269 - k * 0.046) * (j % 2 ? 0.647 : 1) * (1 + 0.182 * sin(3 * a));
            return [hub[0] + r * sin(a), base + (j % 2 ? 0.062 : -0.034), r * cos(a)];
          };
          for (let j = 0; j < 10; j++) {
            const a = edge(j), c = edge(j + 1);
            b.facet(a, c, top, tint, j % 2 ? 1 : 0.827, undefined, 0.483);
            b.facet(c, a, hub, tint, 0.486);
          }
        }
        return;
      }
      const n = 7;
      for (let k = 0; k < n; k++) {
        const f = k / n,
          y = 0.211 + 0.691 * f,
          r = 0.241 * (1 - f * 0.79);
        b.cone(
          [wind * y, y + 0.074, 0],
          r,
          0.32,
          palette[Math.floor((k * palette.length) / n)],
          [0, k * 0.453, -wind],
          0.575,
        );
        for (let j = 0; j < 12; j++) {
          const a = (j * PI) / 6 + k * 0.632,
            d = sin(a) * r,
            e = cos(a) * r;
          const tip: Point = [wind * y + d, y - 0.09, e];
          const branch: Point = [wind * y + d * 0.412, y + 0.031, e * 0.412];
          b.rail([wind * y, y + 0.016, 0], tip, 0.008, '#4e3539', 4);
          b.clump(branch, [r * 0.312, 0.063, 0.624 * r], rng.pick(palette), [0.31, a, -wind], 0.511);
        }
      }
    },
    h,
  );
  if (fine) pool(p.root, x, z, h * 0.864, h * 0.523, ink, 0.641, 0.023);
}

// Use time since leaving the lip as the V coordinate of each streak.
// Equal intervals cover a longer run as the water accelerates downhill.
function fall(material: T.MeshBasicMaterial, spray: T.PointsMaterial) {
  const across = 16, length = 31;
  const g = new T.PlaneGeometry(1, 1, across, length + 1);
  const water = new T.Mesh(g, material);
  water.name = 'Millrace';
  const positions = g.getAttribute('position'), uv = g.getAttribute('uv');
  const paint = new T.Float32BufferAttribute(new Float32Array(positions.count * 4), 4);
  g.setAttribute('color', paint);
  const drops = new T.BufferGeometry();
  const mist = new T.Points(drops, spray);
  mist.name = 'Splash';
  const centres = new T.Float32BufferAttribute(new Float32Array(43 * 3), 3).setUsage(T.DynamicDrawUsage);
  drops.setAttribute('position', centres);
  drops.boundingSphere = new T.Sphere(new T.Vector3(), 3.368);
  let width = 0;
  function advance(t: number) {
    for (let i = 0; i < centres.count; i++) {
      const period = 0.592 + 0.281 * sin(2.127 * i);
      const u = (t / period + i * 0.618) % 1;
      const heading = i * 3.169 + cos(i * 12.143) + 0.254 * t;
      const h = drop * period * period * u * (1 - u);
      const radius = width * (0.327 + 0.659 * u) * (0.853 + 0.227 * sin(i * 1.67));
      centres.setXYZ(i, radius * sin(heading), h, radius * cos(heading) + 0.451 * u);
    }
    centres.needsUpdate = true;
  }
  let current: Millstream | undefined;
  return {
    water, mist, advance,
    fit(stream: Millstream) {
      if (current === stream) return;
      current = stream;
      const { duration, speed, scale } = stream;
      width = duration > 2 ? 2.463 : 1.763;
      mist.position.set(0, level - drop * duration ** 2 / scale, duration * speed / scale);
      mist.scale.setScalar(1 / scale);
      for (let i = 0; i < positions.count; i++) {
        const u = i % (across + 1) / across;
        const v = Math.floor(i / (across + 1)) / length;
        const t = v * duration;
        const facet = sin(27 * u) * 0.282 + cos(51 * u) * 0.137;
        const span = 1.751 - 0.754 * smooth(0, 0.972, t) + v * (facet * 0.307 + 0.137);
        const z = speed * t / scale + 0.148 * sin((u - 0.5) * 22.112) * v;
        positions.setXYZ(i, (u - 0.5) * span, level - drop * t * t / scale, z);
        const fade = smooth(0, 0.098, u) * smooth(1, 0.901, u) * (1 - 0.13 * v);
        const sheen = 0.819 + 0.48 * facet;
        paint.setXYZW(i, 0.89 * sheen, 0.96 * sheen, 1.02 * sheen, fade);
        uv.setXY(i, u, 1 - 1.744 * t * (1 + 0.068 * cos(44.71 * u)));
      }
      positions.needsUpdate = paint.needsUpdate = uv.needsUpdate = true;
      g.computeBoundingSphere();
      advance(0);
    },
  };
}

export function millrace() {
  const rng = new Rng(51776);
  const map = canvasTexture(256, 512, (g, w, h) => {
    g.fillStyle = '#74bdc9';
    g.fillRect(0, 0, w, h);
    for (let k = 0; k < 1100; k++) {
      const width = rng.range(1, 16),
        height = rng.range(24, 196);
      const x = rng.range(-width, w),
        y = rng.range(0, h);
      g.fillStyle = rng.pick(['#a3d9db63', '#cce7ee55', '#f3ffff57', '#2581af72']);
      for (const v of [y, y - h]) {
        g.beginPath();
        g.ellipse(x, v, width * 0.5, height * 0.5, 0, 0, tau);
        g.fill();
      }
    }
  });
  map.wrapT = T.RepeatWrapping;
  const surface = new T.MeshBasicMaterial({
    map,
    side: T.DoubleSide,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
  });
  surface.forceSinglePass = true;
  const spray = new T.PointsMaterial({
    size: 1.378, map: blur(), color: '#dbf8fa', transparent: true, depthWrite: false, opacity: 0.861,
  });
  const falls = new Map<T.Group, ReturnType<typeof fall>>();
  return {
    fit(root: T.Group, stream: Millstream) {
      falls.get(root)!.fit(stream);
    },
    add(p: Landscape, x: number, y: number, z: number, a: number) {
      const { b } = p;
      const stream = fall(surface, spray);
      const centre = new T.Group();
      centre.position.set(x, y, z);
      centre.rotation.y = a;
      centre.add(stream.water, stream.mist);
      p.root.add(centre);
      falls.set(p.root, stream);
      p.place([x, y, z], a, () => {
        // The sluice runs from the wheel to an overhanging lip beyond the rock.
        b.block([0, -0.541, -3.435], [2.301, 0.276, 6.847], '#453745');
        b.block([0, -0.344, -3.424], [1.948, 0.126, 6.991], '#7cc7dd');
        for (const side of [-1, 1]) {
          b.block([side * 1.051, -0.195, -3.444], [0.316, 0.661, 7.011], '#954a3b');
          b.block([side * 1.042, 0.168, -3.443], [0.389, 0.141, 7.003], '#b97b52');
          b.rail([side * 0.989, -0.623, -0.041], [side * 0.961, -3.256, -6.213], 0.237, '#513243', 5);
          for (let q = 0; q < 4; q++)
            b.block([side * 1.21, -0.121, -0.329 - q * 1.968], [0.108, 0.721, 0.159], '#613331');
        }
        for (let k = 0; k < 20; k++)
          b.clump(
            [rng.range(-0.876, 0.876), -0.284, rng.range(-6.742, -0.311)],
            [0.052, 0.03, rng.range(0.18, 0.53)],
            '#c0d5cc',
            [0.02, 0.043, 0.043],
          );
        for (let k = 0; k < 9; k++)
          b.clump(
            [0.719 * cos(49 * k), -0.272 + rng.range(-0.083, 0.061), rng.range(-0.29, 0.446)],
            [0.27, 0.11, 0.253],
            '#cdf5ff',
            [0.082, 3.144 * k, 0],
          );
      });
    },
    advance(t: number) {
      map.offset.y = (t * 1.744) % 1;
      for (const [root, stream] of falls) if (root.visible) stream.advance(t);
    },
  };
}
