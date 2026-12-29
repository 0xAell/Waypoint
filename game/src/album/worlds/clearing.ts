import { Euler, Quaternion, Vector3, type Object3D } from 'three';
import { clamp, lerp, smooth } from '../../core/math';
import type { Builder } from '../../core/builder';
import { surface, twig } from './forms';
import { tau, type Pin, type V, type World } from './world';

const hair = 0x33202a,
  eye = 0x19131d,
  shell = 0xffefd3,
  hoof = 0x281f29,
  rust = 0x784025,
  honey = 0xffc180;
type Coat = readonly [top: number, side: number, under: number, ear: number];
const summer: Coat = [0xb25127, 0xdc7938, 0xffdda2, 0xec8f67];
const winter: Coat = [0x653527, 0xb6653a, 0xffddb1, 0xc57457];
const silver: Coat = [0x987f70, 0xe9bc8a, 0xfff2d2, 0xea9887];
const shadow: Coat = [0x402838, 0x995037, 0xf4b577, 0xf78260];
const junior: Coat = [0xb6502c, 0xeb883c, 0xffda99, 0xef865f];
const bone = 0.666;
const shoulder: V = [0, 0.954, 0.39];
const bearing = 1.32;

// A dark forest stag stands alone. Most of the meadows belong to a
// spotted calf and its mother. Their different sight ranges let the
// passenger see the two responses in sequence as the bus passes.
export const stags = [5, 41, 48, 49, 62, 76, 113];
export function browsing(along: number, depth: number, side: number, t: number, young: boolean, reduced: boolean) {
  if (reduced)
    return {
      rise: 1,
      yaw: side * (young ? 0.39 : 0.65),
      pitch: 0.21,
      bank: 0,
      neck: young ? 0.47 : 0.348,
      listen: 0,
    };
  const reach = Math.hypot(along, depth);
  const rise = young ? 1 - smooth(14, 32, reach) : 1 - smooth(20, 42, reach);
  // Wind checks and browsing still happen at a distance. Cap the
  // azimuth relative to the planted shoulders, even when reversing.
  const idle = 0.5 + 0.5 * Math.sin(t * 1.39 + 0.68 * Math.sin(t * 0.791));
  const glance = clamp(Math.atan2(along, Math.max(3, depth)), -1.08, 1.08);
  const target = side * clamp(0.23 + side * glance * 0.851, 0.042, 1.173);
  const yaw = lerp(side * (1.19 + 0.19 * idle), target, rise);
  const pitched = 0.164 + 0.097 * Math.sin(t * 1.73) + (young ? -0.051 : 0);
  const pitch = lerp(0.871 + 0.119 * idle, pitched, rise);
  const neck = lerp(2.492 + 0.086 * idle, 0.371 + 0.057 * Math.cos(t * 1.41) + (young ? 0.08 : 0), rise);
  const bank = (0.062 + 0.05 * Math.cos(t * 0.76)) * Math.sin(t * 1.112) * rise;
  const listen = Math.pow(0.5 + 0.5 * Math.cos(1.762 * t), 20) * Math.sin(t * 8.451);
  return { rise, yaw, neck, pitch, bank, listen };
}

// z, half width, back line and underside of each cross-section.
type Slice = readonly [number, number, number, number];
function hide(b: Builder, ring: readonly Slice[], a: number, range: number, c: number) {
  surface(b, c, 10, ring.length - 1, (u, v) => {
    const [z, w, y, r] = ring[Math.round(v * (ring.length - 1))];
    const angle = a + range * u;
    return [Math.cos(angle) * w, (y + r + (y - r) * Math.sin(angle)) * 0.5, z];
  });
}
function coat(b: Builder, tones: Coat, young: boolean) {
  const [top, side, under] = tones;
  const rib: Slice[] = [
    [-0.694, 0.009, 1.044, 0.998],
    [-0.654, 0.159, 1.122, 0.812],
    [-0.516, 0.224, 1.189, 0.714],
    [-0.34, 0.209, 1.174, 0.729],
    [-0.178, 0.196, 1.158, 0.734],
    [0.061, 0.235, 1.172, 0.631],
    [0.29, 0.231, 1.21, 0.604],
    [0.441, 0.181, 1.161, 0.688],
    [0.532, 0.126, 1.097, 0.857],
    [0.574, 0.003, 1.034, 0.948],
  ];
  hide(b, rib, -0.659, 1.846, side);
  hide(b, rib, 1.187, Math.PI - 2 * 1.187, top);
  hide(b, rib, Math.PI - 1.187, 1.846, side);
  hide(b, rib, Math.PI + 0.659, Math.PI - 2 * 0.659, under);
  b.ball(0.134, under, [0, 0.941, -0.608], [1.025, 1.076, 0.722], 9);
  twig(b, top, [0, 1.102, -0.63], [0, 0.972, -0.766], 0.069, 0.053, 8);
  twig(b, under, [0, 0.983, -0.751], [0, 0.916, -0.712], 0.058, 0.016, 8);
  for (const s of [-1, 1]) {
    if (young)
      for (const [z, h, w] of [
        [-0.55, 1.035, 0.21],
        [-0.405, 0.993, 0.223],
        [-0.427, 1.107, 0.166],
        [-0.3, 1.031, 0.198],
        [-0.218, 0.91, 0.211],
        [-0.16, 1.092, 0.157],
        [-0.05, 0.994, 0.211],
        [0.08, 1.089, 0.167],
        [0.073, 0.884, 0.229],
        [0.19, 1.031, 0.208],
        [0.246, 0.957, 0.225],
        [0.33, 1.06, 0.197],
      ]) {
        b.ball(0.032, shell, [s * w, h, z], [0.851, 1.05, 1.31], 6);
      }
    for (const back of [true, false]) {
      const span = back ? 0.146 : 0.143;
      const x = span * s;
      const stride = s * (back ? 0.125 : -0.07);
      const haunch: V = [x * 0.8, 0.898, back ? -0.462 : 0.321];
      const knee: V = [x, back ? 0.604 : 0.637, (back ? -0.355 : 0.257) + stride * 0.5];
      const joint: V = [x, 0.389, (back ? -0.576 : 0.345) + stride];
      const ankle: V = [x, 0.125, (back ? -0.508 : 0.369) + stride];
      const toe: V = [x, 0.057, ankle[2] + 0.063];
      b.ball(0.132, side, haunch, [0.827, back ? 1.72 : 1.496, 1.224], 8);
      twig(b, side, haunch, knee, back ? 0.157 : 0.134, back ? 0.081 : 0.06, 9);
      b.ball(0.068, side, knee, back ? [1.08, 1.194, 1.19] : [0.887, 0.995, 1.03], 7);
      twig(b, back ? side : top, knee, joint, back ? 0.079 : 0.06, 0.034, 8);
      b.ball(0.042, top, joint, [0.959, 1.069, 1.193], 7);
      twig(b, top, joint, ankle, 0.034, 0.024, 8);
      twig(b, rust, ankle, toe, 0.029, 0.045, 7);
      twig(b, hair, ankle, [x, 0.078, ankle[2] - 0.037], 0.022, 0.004, 6);
      for (const hoofSide of [-1, 1]) {
        const u = x + 0.023 * hoofSide;
        b.ball(0.028, hoof, [u, 0.033, toe[2]], [0.845, 1.21, 2.229], 7);
        twig(b, hoof, [u, 0.078, toe[2] - 0.02], [u, 0.016, toe[2] + 0.018], 0.019, 0.025, 7);
      }
    }
  }
}
function crown(b: Builder, bleach: boolean) {
  for (const side of [-1, 1]) {
    const pt = (x: number, y: number, z: number): V => [side * x, y, z];
    // Follow the brow, bez and trez tines up to the terminal fork.
    const beam: V[] = [
      pt(0.065, 0.085, -0.031),
      pt(0.113, 0.205, -0.102),
      pt(0.192, 0.287, -0.186),
      pt(0.275, 0.394, -0.224),
      pt(0.326, 0.523, -0.152),
      pt(0.332, 0.672, -0.056),
      pt(0.274, 0.809, -0.046),
    ];
    const tips = [
      pt(0.158, 0.351, 0.105),
      pt(0.208, 0.523, -0.035),
      pt(0.274, 0.643, 0.078),
      pt(0.401, 0.753, -0.192),
    ];
    for (let i = 0; i < beam.length - 1; i++) {
      const r = 0.043 - i * 0.0051;
      const c =
        i < 2 ? (bleach ? 0xbfa07e : 0x734325) : i < 4 ? (bleach ? 0xf5dcbb : 0xa16b3a) : bleach ? shell : 0xe3ae63;
      twig(b, c, beam[i], beam[i + 1], r, i === 5 ? 0.001 : r - 0.0037, 8);
      b.ball(r * 1.04, c, beam[i], 1, 7);
      if (i === 0) continue;
      if (i === 5) break;
      const v = beam[i],
        u = tips[i - 1];
      const mid: V = [
        0.57 * v[0] + 0.43 * u[0] + side * 0.008,
        0.49 * v[1] + 0.51 * u[1] - 0.021,
        (v[2] + u[2]) * 0.5,
      ];
      twig(b, c, v, mid, r * 0.772, r * 0.486, 7);
      twig(b, bleach ? shell : honey, mid, u, r * 0.511, 0.001, 7);
    }
  }
}

function face(b: Builder, l: Builder, t: Coat, stag: boolean, young: boolean) {
  const [top, side, under] = t;
  const skull: Slice[] = [
    [-0.137, 0.006, 0.023, -0.048],
    [-0.106, 0.081, 0.097, -0.095],
    [-0.03, 0.117, 0.131, -0.112],
    [0.065, 0.111, 0.124, -0.12],
    [0.142, 0.087, 0.073, -0.116],
    [0.223, 0.069, 0.021, -0.108],
    [0.298, 0.063, 0.004, -0.093],
    [0.337, 0.043, -0.017, -0.083],
  ];
  hide(b, skull, -0.681, 1.43, side);
  hide(b, skull, 0.749, Math.PI - 2 * 0.749, top);
  hide(b, skull, Math.PI - 0.749, 1.43, side);
  hide(b, skull, Math.PI + 0.681, Math.PI - 2 * 0.681, under);
  for (const s of [-1, 1]) {
    b.ball(0.039, under, [s * 0.097, 0.018, 0.099], [0.337, 1.22, 1.687], 9);
    b.ball(0.027, hair, [s * 0.101, 0.037, 0.105], [0.89, 1.18, 1.514], 9);
    b.ball(0.026, eye, [s * 0.107, 0.034, 0.116], [0.78, 1, 1.108], 10);
    l.ball(0.0074, shell, [s * 0.124, 0.044, 0.129], [1, 0.85, 0.85], 7, 1.481);
    twig(b, hair, [s * 0.109, 0.043, 0.099], [s * 0.134, 0.061, 0.071], 0.008, 0.002, 5);
    twig(b, under, [s * 0.102, 0.073, 0.082], [s * 0.076, 0.061, 0.154], 0.011, 0.007, 7);
    b.ball(0.014, eye, [s * 0.038, -0.033, 0.341], [1.21, 0.638, 0.95], 7);
  }
  b.ball(0.065, under, [0, -0.061, 0.286], [1.029, 0.777, 1.034], 10);
  b.ball(0.06, hoof, [0, -0.031, 0.323], [1.09, 0.603, 0.625], 9);
  b.ball(0.036, hair, [0, -0.082, 0.312], [1.63, 0.161, 0.65], 7);
  if (stag) crown(b, t === silver);
  if (young) {
    b.ball(0.022, under, [0, 0.118, 0.061], [1.14, 0.735, 1.116], 6);
    b.ball(0.022, under, [0, 0.094, 0.113], [0.79, 0.584, 1.131], 6);
  }
}
function ear(b: Builder, t: Coat, s: number) {
  const [, side, under, inside] = t;
  // Broad leaf-shaped outer shell, cupped rose interior inset just
  // beneath a narrow pale rim. One surface for the back and one in front.
  const pinna = (fur: number, scale: number, depth: number, length: number, offset: number) => {
    surface(b, fur, 10, 11, (u, v) => {
      const f = offset + v * length,
        a = tau * u;
      const wave = Math.sin(Math.PI * v);
      const width = scale * (0.009 * (1 - v) + 0.069 * wave ** 0.79);
      const h = width * Math.cos(a);
      const z = -0.058 * f + width * 0.54 * Math.sin(a) + depth * wave;
      return [s * 0.208 * f + 0.756 * h, 0.236 * f - 0.659 * s * h, z];
    });
  };
  pinna(side, 1, 0, 0.998, 0);
  pinna(under, 0.875, 0.008, 0.902, 0.068);
  pinna(inside, 0.69, 0.018, 0.823, 0.098);
  twig(b, under, [s * 0.038, 0.024, 0.013], [s * 0.107, 0.134, 0.028], 0.019, 0.001, 7);
}

function animal(w: World, sites: Pin[], coatColour: Coat, stag: boolean, young: boolean) {
  const size = young ? 0.557 : stag ? 1.048 : 1;
  const left = sites.map((p) =>
    (w.place.number + Math.abs(Math.round(p.matrix.elements[14] * 2.871))) % 2 === 0 ? -1 : 1,
  );
  const body = sites.map(
    (p, i) =>
      w.offset(
        [p],
        left[i] * (young ? -0.805 : -0.163),
        0,
        young ? 0.383 : stag ? -0.152 : -0.339,
        size * (0.955 + 0.048 * Math.cos(0.741 * p.matrix.elements[14])),
        left[i] * bearing,
      )[0],
  );
  const pins = w.offset(body, shoulder[0], shoulder[1], shoulder[2]);
  const [top, side, under] = coatColour;
  w.piece(young ? 'Dappled calf' : 'Pair of hooves', body, (b) => coat(b, coatColour, young));
  const time = pins.map(
    (p) => Math.sin(p.matrix.elements[14] * 0.21) * 4 + Math.cos(p.matrix.elements[12] * 0.61) + (young ? 2.1 : 0),
  );
  const earQ = new Quaternion();
  const neckQ = new Quaternion();
  const aimQ = new Quaternion();
  const angle = new Euler(0, 0, 0, 'YXZ');
  const tip = new Vector3();
  const temp = new Vector3();
  const attitude = (o: Object3D, i: number, head: boolean, earSide = 0) => {
    const e = sites[i].matrix.elements;
    const { x, z } = w.site.focus;
    const dx = x - e[12],
      dz = z - e[14];
    const { yaw, pitch, bank, neck, listen, rise } = browsing(
      dx * e[0] + dz * e[2],
      dx * e[8] + dz * e[10],
      left[i],
      w.t + time[i],
      young,
      w.reduced,
    );
    const turn = yaw - bearing * left[i];
    neckQ.setFromEuler(angle.set(neck, turn, 0));
    if (!head) {
      o.quaternion.copy(neckQ);
      return;
    }
    tip.set(0, bone, 0).applyQuaternion(neckQ);
    aimQ.setFromEuler(angle.set(pitch, turn, bank));
    const h = young ? 1.24 : 1;
    o.scale.setScalar(h);
    if (earSide) {
      temp
        .set(earSide * 0.075, 0.064, -0.044)
        .multiplyScalar(h)
        .applyQuaternion(aimQ);
      tip.add(temp);
      earQ.setFromEuler(
        angle.set(
          -0.21 * (1 - rise),
          earSide * (0.132 * listen + 0.172 * (1 - rise)),
          earSide * (0.116 * rise + 0.265 * listen),
        ),
      );
      aimQ.multiply(earQ);
    }
    o.position.copy(tip);
    o.quaternion.copy(aimQ);
  };
  // The last socket of the neck is always the first point of the head.
  // A separate quaternion for each ear keeps the roots inside the skull.
  w.piece(
    'Rising neck',
    pins,
    (b) => {
      // A soft broken bib lies directly on the rounded neck.
      // Its cream patch flares under the jaw and narrows at the chest.
      const profile = (v: number) => {
        const r = 0.078 + 0.121 * (1 - v) ** 2 + 0.009 * Math.sin(2.4 * Math.PI * v);
        return { r, z: -0.022 * Math.sin(Math.PI * v) };
      };
      surface(b, side, 16, 14, (u, v) => {
        const { r, z } = profile(v);
        return [r * Math.sin(tau * u), bone * v, z + r * 1.15 * Math.cos(tau * u)];
      });
      surface(b, under, 7, 12, (u, v) => {
        const p = 0.042 + 0.912 * v,
          { r, z } = profile(p);
        const a = (u - 0.5) * (0.086 + Math.pow(v, 0.74) * 0.963 + 0.198 * Math.sin(Math.PI * 3 * v) ** 2);
        return [(r + 0.006) * Math.sin(a), bone * p, z + (r + 0.007) * 1.15 * Math.cos(a)];
      });
      b.ball(0.18, side, [0, 0.008, 0], [1, 1.14, 1.14], 10);
      b.ball(0.088, side, [0, bone - 0.022, 0], 1, 10);
      twig(b, top, [0, 0.034, -0.173], [0, bone, -0.081], 0.041, 0.013, 8);
      if (stag)
        for (const s of [-1, 1])
          for (let j = 0; j < 5; j++) {
            const h = 0.115 + 0.059 * j;
            twig(
              b,
              rust,
              [0.091 * s, h, 0.066],
              [s * (0.069 + 0.012 * j), h - 0.183 + 0.018 * j, 0.194],
              0.057,
              0.003,
              6,
            );
          }
    },
    { motion: (_, o, _f, i) => attitude(o, i, false) },
  );
  w.piece('Deer at the verge', pins, (b, l) => face(b, l, coatColour, stag, young), {
    motion: (_, o, _f, i) => attitude(o, i, true),
  });
  for (const s of [-1, 1])
    w.piece('Listening ears', pins, (b) => ear(b, coatColour, s), {
      motion: (_, o, _f, i) => attitude(o, i, true, s),
    });
}

function heath(w: World, sites: Pin[], frost: boolean) {
  const n = w.place.number;
  const byWater = w.setting.ground[0] === 'reed';
  const fall = w.setting.air === 'leaves';
  const green = frost
    ? [0x50675d, 0x82988a, 0xabc4b8]
    : fall
      ? [0x75442c, 0xb65c2b, 0xffad4f]
      : [0x26422e, 0x50733e, 0x9fb54f];
  const grain = (j: number) => 0.5 + 0.5 * Math.sin(67.3363 + j * 61.911 + n * 2.797);
  w.piece(
    'Edge of the clearing',
    sites,
    (b, l) => {
      b.ball(1, green[0], [0, 0.006, -0.105], [1.58, 0.016, 0.976], 16);
      // Thin blades at the pavement edge hide the planted feet.
      for (let j = 0; j < 105; j++) {
        const a = (j * tau) / 105,
          x = Math.sin(a) * 1.434,
          z = Math.cos(a) * 0.842 - 0.059;
        const h = 0.047 + 0.117 * grain(j + 0.38);
        for (const s of [-1, 1]) {
          const g = grain(j + 0.48 * s);
          const start: V = [x, 0.004, z];
          const mid: V = [x + 0.035 * s, h * 0.72, z + 0.028 * g];
          twig(b, green[j % 3], start, mid, 0.018, 0.012, 3);
          twig(b, green[j % 3], mid, [x + s * 0.084, h * (0.8 + 0.37 * g), z + 0.088 * g], 0.012, 0.001, 3);
        }
      }
      for (const [x, z, r] of [
        [-0.97, -0.51, 0.49],
        [1.13, -0.62, 0.47],
        [-1.091, 0.276, 0.43],
        [0.75, 0.27, 0.454],
        [0.102, -0.286, 0.65],
      ]) {
        b.ball(r, green[0], [x, 0.023, z], [1, 0.063, 0.831], 9);
      }
      for (const s of [-1, 1])
        for (let j = 0; j < 5; j++) {
          const seed = s * (j + 72.169);
          const radius = 0.091 + grain(seed) * 0.095;
          const x = s * (1.256 + 0.161 * grain(seed + 4)),
            z = -0.822 + 0.277 * j;
          b.ball(radius, frost ? 0xb1c1c3 : 0x635349, [x, 0.014, z], [1, 0.71, 0.913], 6);
        }
      for (let j = 0; j < 58; j++) {
        const x = (j % 2 ? -1 : 1) * (0.082 + 1.34 * grain(j + 0.82));
        const z = j % 3 ? -0.79 + 0.201 * grain(j + 0.51) : -0.72 + 1.398 * grain(j + 0.66);
        const h = (0.154 + 0.317 * grain(j)) * (byWater ? 1.429 : 1) * (z > 0.11 ? 0.539 : 1);
        const r = 0.138 + 0.039 * grain(j - 0.13);
        const c = green[(j % 4) % 3];
        for (const side of [-1, 1]) {
          const direction = side * grain(j - 0.66);
          const tip: V = [x + direction * r, h * (side < 0 ? 0.821 : 1), z + 0.122 * direction];
          twig(b, c, [x, 0.012, z], tip, 0.033, 0.002, 4);
          if (side === 1 && j % 4 === 1) {
            twig(b, green[2], tip, [tip[0] + 0.046, tip[1] + 0.143, tip[2]], 0.018, 0.009, 5);
            for (let f = 0; f < 4; f++) {
              const a = tau * f * 0.25 + j;
              l.ball(
                0.025,
                j % 8 === 1 ? w.accent : 0xffcc74,
                [tip[0] + Math.cos(a) * 0.028 + 0.046, tip[1] + 0.143, tip[2] + Math.sin(a) * 0.028],
                [1.275, 0.613, 1.03],
                6,
                1.196,
              );
            }
          }
        }
      }
    },
    { cast: false },
  );
  // Reflected warmth from the flowers. The light stays local to a few
  // metres of the planting, with no new dynamic lights or render pass.
  w.glow(
    w.offset(sites, 0.876, 0.301, 0.723),
    frost ? 0xc6dcff : 0xffc071,
    3.218,
    (q) => 0.126 + 0.48 * q.site.light.dark,
  );
}
export function clearing(w: World, sites: Pin[]) {
  const n = w.place.number;
  const stag = stags.includes(n);
  const pale = [9, 14, 38, 49, 65, 113].includes(n);
  const dusk = [48, 71, 76, 116].includes(n);
  const skin = pale ? silver : dusk ? shadow : stag ? winter : summer;
  heath(w, sites, pale);
  animal(w, sites, skin, stag, false);
  if (!stag) {
    const family = sites.filter((p) => Math.abs(Math.round(p.matrix.elements[14] * 0.72) + n) % 4 !== 0);
    if (family.length) animal(w, family, junior, false, true);
  }
}
