import { BufferGeometry, Float32BufferAttribute } from 'three';
import type { Builder } from '../core/builder';
import { lerp, smooth } from '../core/math';
import { curve, type XYZ } from '../inside/art';
import { tailor } from '../inside/tailoring';

export type Hoop = [height: number, width: number, depth: number, offset?: number];
const { sin, cos, PI, sqrt } = Math;
const ink = '#122737',
  peak = '#172535',
  blue = '#214861',
  satin = '#355970',
  brass = '#f3c777',
  ochre = '#a77539',
  silver = '#a3bdc5',
  linen = '#eedfc7';

// Fit each panel to the sculpture underneath, keeping the portrait and
// the coat in their existing draw calls.
function profile(form: Hoop[], y: number) {
  let i = 1;
  while (i + 1 < form.length && y > form[i][0]) i++;
  const a = form[i - 1],
    b = form[i],
    t = (y - a[0]) / (b[0] - a[0]);
  return { x: lerp(a[1], b[1], t), z: lerp(a[2], b[2], t), shift: lerp(a[3] ?? 0, b[3] ?? 0, t) };
}

function panel(
  b: Builder,
  colour: string,
  cols: number,
  rows: number,
  cut: (u: number, v: number) => XYZ,
  reverse = false,
) {
  const coords: number[] = [],
    faces: number[] = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      coords.push(...cut(i / cols, j / rows));
      if (!j || !i) continue;
      const d = j * (cols + 1) + i,
        a = d - cols - 2;
      if (reverse) faces.push(a, a + 1, d, a, d, d - 1);
      else faces.push(a, d - 1, d, a, d, a + 1);
    }
  }
  const patch = new BufferGeometry();
  patch.setAttribute('position', new Float32BufferAttribute(coords, 3));
  patch.setIndex(faces);
  b.add(patch, colour);
}

export function silasHair(b: Builder, skull: Hoop[]) {
  // The nape tapers under the cap. Short curved sideburns sit forward
  // of the earpieces and a few silver comb lines follow the grain.
  const lock = (u: number, v: number, lift = 0): XYZ => {
    const a = lerp(-0.54, PI + 0.54, u),
      turn = Math.min(a, PI - a);
    const edge = lerp(0.041, -0.043, smooth(-0.54, -0.32, turn));
    const aroundEar = lerp(edge, 0.006, smooth(-0.278, 0.014, turn));
    const nape = lerp(aroundEar, -0.079, smooth(0.094, 1.17, turn));
    const y = lerp(nape + 0.002 * sin(a * 15), 0.073, v);
    const angle = a + 0.065 * sin(a * 2 - PI) * sin(v * PI);
    const volume = 0.004 + 0.006 * smooth(-0.05, 0.76, turn) * sin(0.38 + 2.23 * v);
    const ridge = 0.00095 * sin(36 * a + v * 3.73) + 0.00061 * cos(69 * a + v * 5.83);
    const radius = lerp(-0.005, volume + ridge, smooth(0, 0.068, v)) + lift;
    const fit = profile(skull, y);
    return [(fit.x + radius) * cos(angle), y, fit.shift + (fit.z + radius) * sin(angle)];
  };
  panel(b, '#344859', 124, 20, lock);
  for (let i = 0; i < 67; i++) {
    const u = (i + 1 + 0.32 * sin(22 * i)) / 69;
    const length = 0.38 + 0.26 * cos(i * 1.237);
    const path: XYZ[] = [];
    for (let j = 0; j <= 6; j++) {
      const t = j / 6;
      const v = 0.043 + (0.13 + 0.12 * sin(1.67 * i)) + (1 - length) * t;
      path.push(lock(u, Math.min(v, 0.966), 0.00027 - 0.0019 * (2 * t - 1) ** 4));
    }
    curve(b, path, 0.00055, i % 9 === 0 ? silver : i % 3 ? '#172d3d' : '#789499', 10);
  }
}

export function serviceCap(b: Builder) {
  // The piping follows the rake of the hat, all the way round. Place its
  // three bands outside the wool and give the peak a rolled leather edge.
  tailor(
    b,
    [
      [0.037, 0.081, 0.094, 0, -0.016],
      [0.043, 0.101, 0.115, 0, -0.016],
      [0.048, 0.109, 0.124, 0, -0.016],
      [0.057, 0.11, 0.125, 0, -0.016],
      [0.088, 0.111, 0.126, 0, -0.016],
      [0.095, 0.113, 0.127, 0, -0.016],
      [0.102, 0.119, 0.133, -0.001, -0.016],
      [0.127, 0.123, 0.136, -0.004, -0.014],
      [0.144, 0.123, 0.136, -0.006, -0.013],
      [0.153, 0.12, 0.134, -0.007, -0.011],
      [0.16, 0.105, 0.119, -0.007, -0.01],
      [0.166, 0.071, 0.079, -0.008, -0.006],
      [0.167, 0.002, 0.002, -0.008],
    ],
    blue,
    undefined,
    undefined,
    52,
  );
  tailor(
    b,
    [
      [0.046, 0.109, 0.124, 0, -0.016],
      [0.052, 0.111, 0.126, 0, -0.016],
      [0.092, 0.1114, 0.1264, 0, -0.016],
      [0.097, 0.114, 0.129, 0, -0.016],
    ],
    peak,
    undefined,
    undefined,
    52,
  );
  for (const [y, x, z, offset, lean] of [
    [0.0695, 0.1135, 0.1285, 0, -0.016],
    [0.095, 0.115, 0.13, 0, -0.016],
    [0.144, 0.124, 0.137, -0.006, -0.013],
  ]) {
    tailor(
      b,
      [
        [y - 0.0026, x - 0.001, z - 0.001, offset, lean],
        [y - 0.0019, x, z, offset, lean],
        [y + 0.0019, x, z, offset, lean],
        [y + 0.0026, x - 0.001, z - 0.001, offset, lean],
      ],
      brass,
      undefined,
      undefined,
      52,
    );
  }
  const visor = (u: number, v: number, off: number): XYZ => {
    const a = lerp(-1.27, 1.27, u);
    const d = Math.max(0, cos((a * PI) / 2.54));
    return [
      sin(a) * (0.107 + 0.012 * v),
      0.049 + 0.016 * cos(a) - 0.019 * v * d + 0.007 * d + off,
      -cos(a) * (0.112 + 0.012 * v) - 0.064 * v * d,
    ];
  };
  panel(b, peak, 37, 6, (u, v) => visor(u, v, 0.002), true);
  panel(b, ink, 37, 6, (u, v) => visor(u, v, -0.002));
  panel(b, satin, 37, 2, (u, v) => visor(u, 1, 0.004 * v - 0.002));
  curve(
    b,
    Array.from({ length: 33 }, (_, i) => visor(i / 32, 0.96, 0.0021)),
    0.00094,
    '#8d724c',
    40,
  );
  // The same 'W' enamel token stamped on the record player.
  const center: XYZ = [0, 0.132, -0.143];
  b.ball(0.0237, ochre, center, [1, 1, 0.22], 26);
  b.ball(0.022, brass, [0, 0.132, -0.145], [1, 1, 0.21], 26);
  b.ball(0.0198, ink, [0, 0.132, -0.146], [1, 1, 0.21], 26);
  for (const d of [-1, 1]) {
    curve(
      b,
      [
        [0, 0.135, -0.1508],
        [d * 0.006, 0.125, -0.1505],
        [d * 0.012, 0.14, -0.1494],
      ],
      0.00165,
      brass,
      7,
    );
    b.ball(0.00193, brass, [d * 0.012, 0.14, -0.1494]);
    const button: XYZ = [d * 0.105, 0.072, -0.047];
    b.ball(0.0072, ochre, button);
    b.ball(0.0059, brass, [d * 0.109, 0.072, -0.048]);
    curve(
      b,
      [button, [d * 0.076, 0.073, -0.103], [d * 0.035, 0.073, -0.126], [0, 0.072, -0.132]],
      0.00246,
      brass,
      16,
    );
  }
  b.ball(0.00264, brass, [0, 0.141, -0.1506], [0.83, 1.18, 0.64]);
}

/** Double-breasted pilot coat, hand-cut lapels and a short watch chain. */
export function sundayBest(b: Builder) {
  const form: Hoop[] = [
    [0.091, 0.163, 0.082],
    [0.139, 0.21, 0.143],
    [0.31, 0.188, 0.145, -0.012],
    [0.383, 0.182, 0.139, -0.011],
    [0.48, 0.193, 0.146, -0.012],
    [0.556, 0.214, 0.158, -0.021],
    [0.616, 0.233, 0.154, -0.019],
    [0.66, 0.225, 0.147, -0.016],
    [0.683, 0.189, 0.13, -0.013],
    [0.714, 0.109, 0.086, -0.011],
    [0.727, 0.075, 0.074, -0.008],
    [0.731, 0.006, 0.008],
  ];
  tailor(b, form, ink, undefined, undefined, 52);
  const cut = (x: number, y: number, extra: number): XYZ => {
    const cloth = profile(form, y);
    const depth = cloth.z * sqrt(Math.max(0, 1 - (x / cloth.x) ** 2));
    return [x, y, cloth.shift - depth - extra];
  };
  tailor(
    b,
    [
      [0.691, 0.085, 0.084, -0.012],
      [0.712, 0.092, 0.082, -0.012],
      [0.726, 0.088, 0.079, -0.012],
      [0.742, 0.081, 0.077, -0.012],
      [0.744, 0.072, 0.073, -0.012],
    ],
    linen,
    undefined,
    undefined,
    36,
  );
  const opening = (v: number) => 0.001 + 0.072 * v;
  const lift = (u: number) => 4 * u * (1 - u);
  panel(b, linen, 22, 24, (u, v) =>
    cut((2 * u - 1) * (opening(v) + 0.007), lerp(0.499, 0.714, v), 0.003 + 0.005 * lift(u)),
  );
  // A satin tie folded round its knot. The spring clip sits directly on
  // the cloth and catches the same warm reflection as the cap braid.
  const tie = (u: number, v: number, extra = 0) =>
    cut((2 * u - 1) * lerp(0.021, 0.012, v), lerp(0.505, 0.673, v), 0.008 + 0.005 * lift(u) + extra);
  panel(b, '#612e36', 10, 22, tie);
  for (let i = 0; i < 4; i++) {
    panel(b, i === 2 ? '#cd9750' : '#92554e', 8, 1, (u, v) =>
      tie(u, 0.21 + 0.167 * i + 0.068 * u + v * 0.017, 0.00087),
    );
  }
  b.ball(0.014, brass, tie(0.5, 0.59, 0.0008), [1.28, 0.17, 0.19]);
  b.ball(0.0046, blue, tie(0.5, 0.59, 0.0034), [0.75, 0.75, 0.32]);
  panel(b, '#733840', 10, 10, (u, v) =>
    cut((2 * u - 1) * lerp(0.012, 0.022, v), 0.668 + 0.027 * v, 0.013 + 0.003 * lift(u) + 0.003 * lift(v)),
  );
  const seam: XYZ[] = [];
  for (let i = 0; i <= 24; i++) {
    const h = lerp(0.18, 0.701, i / 24),
      shape = profile(form, h);
    seam.push([0, h, shape.shift + shape.z]);
  }
  curve(b, seam, 0.0017, blue, 26);
  for (const d of [-1, 1]) {
    const lapel = (u: number, v: number): XYZ => {
      const x = opening(v) + u * (0.03 + 0.053 * v - 0.05 * smooth(0.76, 0.83, v) - 0.03 * smooth(0.92, 1, v));
      return cut(d * x, lerp(0.499, 0.713, v) - u * 0.026 * lift(v), 0.0084 + lift(u) * 0.008);
    };
    panel(b, blue, 14, 40, lapel, d < 0);
    for (const u of [0.06, 0.96]) {
      const path = Array.from({ length: 33 }, (_, i) => lapel(u, i / 32));
      curve(b, path, 0.00144, u < 0.5 ? satin : '#283f57', 34);
    }
    panel(
      b,
      linen,
      12,
      13,
      (u, v) =>
        cut(
          d * lerp(0.044, lerp(0.019, 0.074, u), v),
          lerp(0.627, lerp(0.696, 0.716, u), v),
          0.015 + lift(u) * 0.003,
        ),
      d < 0,
    );
    // One shoulder yoke, pressed welt and two rows of domed buttons.
    const yoke: XYZ[] = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16,
        h = 0.641 + 0.019 * t;
      const shape = profile(form, h);
      yoke.push([d * shape.x * sin(t * 0.92), h, shape.shift + shape.z * cos(t * 0.92)]);
    }
    curve(b, yoke, 0.00256, blue, 18);
    panel(
      b,
      blue,
      14,
      3,
      (u, v) => cut(d * (0.092 + 0.067 * u), 0.415 + 0.016 * v + 0.003 * u, 0.004 + 0.003 * lift(v)),
      d < 0,
    );
    for (let i = 0; i < 4; i++) {
      const x = d * (0.048 - 0.003 * i),
        y = 0.491 - i * 0.064;
      b.ball(0.0113, ochre, cut(x, y, 0.001), [1, 1, 0.58], 12);
      b.ball(0.009, brass, cut(x, y, 0.004), [1, 1, 0.54], 12);
      b.ball(0.0053, '#9c703a', cut(x, y, 0.0085), [1, 1, 0.24], 10);
    }
  }
  const chain = Array.from({ length: 19 }, (_, i) => {
    const u = i / 18;
    return cut(0.045 + 0.082 * u, lerp(0.426, 0.428, u) - 0.034 * lift(u), 0.008 + 0.012 * lift(u));
  });
  curve(b, chain, 0.0019, ochre, 28);
  for (const link of chain) b.ball(0.00216, brass, link, [1.26, 1, 0.92], 7);
  // Brass name bar with stripes of enamel and a patrol rosette.
  const badge = (u: number, v: number, x: number, y: number, z: number) =>
    cut(0.143 + (u - 0.5) * x, 0.574 + (v - 0.5) * y, z);
  panel(b, brass, 10, 3, (u, v) => badge(u, v, 0.063, 0.021, 0.004));
  panel(b, ink, 10, 3, (u, v) => badge(u, v, 0.055, 0.015, 0.005));
  for (const h of [0.33, 0.66]) panel(b, brass, 10, 1, (u, v) => badge(u, h + 0.069 * v, 0.033, 0.015, 0.00572));
  b.ball(0.0093, brass, cut(0.146, 0.613, 0.004), [1, 1, 0.43], 16);
  b.ball(0.0061, '#902e24', cut(0.146, 0.613, 0.0076), [1, 1, 0.42], 13);
}
