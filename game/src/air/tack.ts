import * as T from 'three';
import { type Builder, canvasTexture } from '../core/builder';
import { ease, plate } from '../core/joinery';
import { clamp, smooth, lerp } from '../core/math';
import { Paint, half, PI, beam, curve, star, type XYZ, gold, milk, brass, iron } from '../inside/art';
import type { Pattern } from '../inside/soundings';
import { hold, Pip } from '../inside/pip';
import type { Whale } from '../inside/pod';
import type { Flight } from './courier';
import { instruments } from './instruments';
import { finish } from './assembly';

const { sin, cos } = Math;
const leather = '#72342a',
  binding = '#422335',
  oxblood = '#892638',
  cord = '#f7c972',
  copper = '#bb7746',
  cherry = '#e24b31',
  shade = '#321e26',
  felt = '#17444c',
  thread = '#ffda98';
const landing = 1.424,
  perch = 0.211,
  scale = 0.852;
const sides = [-1, 1] as const;

// Convert from the postal harness (-Z forward, across X) to the hull
// stations (+X forward, across Z). Both are measured in the animal's frame.
const on = (h: Pattern, z: number, a: number, space: number): XYZ => {
  const [x, y, w] = h.point(-z, a, 1, space);
  return [w, y, -x];
};
function cut(b: Builder, color: string, across: number, along: number, point: (u: number, v: number) => XYZ) {
  const pos: number[] = [],
    index: number[] = [];
  for (let j = 0; j <= along; j++)
    for (let i = 0; i <= across; i++) {
      const k = pos.length / 3;
      pos.push(...point(i / across, j / along));
      if (i < across && j < along) index.push(k, k + across + 1, k + 1, k + 1, k + across + 1, k + across + 2);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  b.add(g, color);
}

/** Padded blanket with raised welt. The forward strap turns underneath
 * ahead of the flipper. The rear strap ends at the two cargo pockets. */
function pad(b: Builder, h: Pattern) {
  const x0 = -0.517,
    x1 = 0.869;
  const angle = (v: number) => 1.244 - 0.354 * (smooth(0.189, 0, v) + smooth(0.84, 1, v)) + 0.044 * sin(5 * v);
  const stitch = (u: number, v: number, off: number) => on(h, lerp(x0, x1, v), (2 * u - 1) * angle(v), off);
  cut(b, shade, 38, 22, (u, v) => stitch(u, v, 0.021));
  cut(b, oxblood, 38, 22, (u, v) => stitch(u, v, 0.041));
  cut(b, felt, 38, 22, (u, v) => stitch(0.016 + u * 0.968, 0.031 + 0.938 * v, 0.049));
  for (const v of [0, 1]) {
    curve(
      b,
      Array.from({ length: 26 }, (_, i) => stitch(i / 25, v, 0.031)),
      0.023,
      leather,
      26,
    );
    curve(
      b,
      Array.from({ length: 26 }, (_, i) => stitch(i / 25, 0.042 + 0.916 * v, 0.053)),
      0.009,
      cord,
      28,
    );
    curve(
      b,
      Array.from({ length: 16 }, (_, i) => stitch(v, i / 15, 0.039)),
      0.023,
      copper,
      18,
    );
  }
  for (const [z, length] of [
    [-0.282, PI],
    [0.571, 1.25],
  ]) {
    const point = (u: number, v: number, extra: number) => {
      const a = length * (2 * u - 1);
      const clear = smooth(1.1, 2.061, Math.abs(a));
      const apex = z - 0.328 * clear;
      return on(h, apex + 0.138 * (v - 0.5), a, 0.087 + extra - 0.052 * clear);
    };
    cut(b, shade, 72, 2, (u, v) => point(u, v, 0));
    cut(b, leather, 72, 2, (u, v) => point(u, v, 0.005));
    for (const d of [0, 1]) {
      curve(
        b,
        Array.from({ length: 59 }, (_, j) => point(j / 58, d, 0.001)),
        0.011,
        binding,
        66,
      );
      curve(
        b,
        Array.from({ length: 59 }, (_, j) => point(j / 58, 0.137 + 0.726 * d, 0.007)),
        0.0043,
        thread,
        66,
      );
    }
  }
}

function footplate(p: Paint) {
  const y = landing - 0.039;
  // Narrow stirrup posts extend down to the quilt, keeping the top
  // level. The raised stops support the heels of the work boots.
  for (const d of sides) {
    const x = d * 0.193;
    for (const z of [-0.017, 0.356]) {
      beam(p.b, [x, 1.124, z], [x, landing - 0.046, z], 0.056, binding);
      p.b.cyl(0.073, 0.076, 0.081, brass, [x, y - 0.077, z]);
    }
  }
  ease(p.b, 0.586, 0.092, 0.634, 0.042, leather, [0, y - 0.053, perch - 0.043]);
  ease(p.b, 0.565, 0.027, 0.599, 0.013, brass, [0, y - 0.003, perch - 0.043]);
  ease(p.b, 0.523, 0.026, 0.559, 0.012, shade, [0, y + 0.018, perch - 0.043]);
  for (let j = 0; j < 12; j++) {
    const z = perch - 0.284 + j * 0.042;
    ease(p.b, 0.494, 0.012, 0.023, 0.004, '#523230', [0, landing - 0.006, z]);
  }
  for (const d of sides) {
    ease(p.b, 0.182, 0.047, 0.045, 0.019, leather, [d * hold.stance * scale, landing + 0.011, perch + 0.112]);
    const x = d * scale * hold.side,
      y = landing + scale * hold.height,
      z = perch - scale * hold.ahead;
    curve(
      p.b,
      [
        [x, 1.279, z - 0.141],
        [x, y - 0.183, z - 0.141],
        [x, y - 0.092, z - 0.13],
        [x, y, z - 0.072],
        [x, y, z],
      ],
      0.021,
      brass,
      17,
    );
    p.b.cyl(0.046, 0.059, 0.067, copper, [x, 1.384, z - 0.141]);
    beam(p.b, [x, 1.352, z - 0.141], [x, 1.352, z + 0.005], 0.027, brass);
    p.b.cyl(0.024, 0.024, 0.242, copper, [x, y, z], [0, 0, half], 18);
    p.b.cyl(0.032, 0.032, 0.147, leather, [x, y, z], [0, 0, half], 16);
    for (const side of sides) {
      p.b.cyl(0.036, 0.036, 0.011, brass, [x + 0.079 * side, y, z], [0, 0, half], 16);
      p.b.ball(0.033, gold, [x + 0.114 * side, y, z], 1, 11);
    }
  }
}

export const skidHeight = 1.099;
// The rolled cover rides on the opposite side to the freight.
// Enough slack in the inner gusset to clear the travelling shoulder.
function pannier(p: Paint, d: number) {
  const { b, l } = p;
  const X = 0.993 * d,
    Y = 0.662,
    Z = 0.368;
  for (const z of [Z - 0.318, Z + 0.318]) {
    beam(b, [d * 0.527, 0.77, z], [X, 0.625, z], 0.047, binding);
    curve(
      b,
      [
        [d * 0.525, 0.952, z],
        [d * 0.721, 0.864, z],
        [X, 0.915, z],
      ],
      0.031,
      brass,
      9,
    );
  }
  ease(b, 0.438, 0.64, 0.82, 0.087, shade, [X, Y, Z], undefined, 2);
  ease(b, 0.409, 0.603, 0.833, 0.061, '#922c33', [X, Y + 0.02, Z], undefined, 2);
  for (const a of [-0.367, 0.366]) ease(b, 0.46, 0.641, 0.03, 0.014, leather, [X, Y, Z + a]);
  ease(b, 0.45, 0.221, 0.855, 0.079, oxblood, [X, Y + 0.256, Z], undefined, 2);
  ease(b, 0.411, 0.034, 0.832, 0.016, copper, [X + d * 0.031, Y + 0.172, Z]);
  ease(b, 0.056, 0.196, 0.853, 0.025, cherry, [X + d * 0.211, Y + 0.273, Z]);
  // Brass post horn badge on an ivory patch. Weathered rib on each edge.
  for (const z of [Z - 0.28, Z + 0.28]) {
    ease(b, 0.475, 0.701, 0.072, 0.053, leather, [X, Y + 0.029, z]);
    ease(b, 0.051, 0.109, 0.098, 0.021, brass, [X + d * 0.238, Y + 0.073, z]);
    ease(b, 0.035, 0.074, 0.067, 0.016, shade, [X + d * 0.251, Y + 0.071, z]);
    ease(b, 0.023, 0.059, 0.014, 0.006, gold, [X + d * 0.272, Y + 0.096, z]);
    for (const sign of sides) b.box(0.413, 0.011, 0.006, thread, [X, Y + 0.382, z + 0.026 * sign]);
    b.ball(0.019, copper, [X + d * 0.236, Y - 0.179, z], 1, 9);
  }
  plate(b, 0.402, 0.252, 0.043, 0.039, leather, [X + d * 0.24, Y + 0.133, Z], [0, d * half, 0]);
  plate(b, 0.367, 0.218, 0.025, 0.022, milk, [X + d * 0.264, Y + 0.133, Z], [0, d * half, 0]);
  curve(
    b,
    [
      [-0.162, 0.216],
      [0, 0.117],
      [0.162, 0.216],
    ].map(([z, y]) => [X + d * 0.28, Y + y, Z + z]),
    0.01,
    '#963c32',
    10,
  );
  b.cyl(0.04, 0.041, 0.014, oxblood, [X + d * 0.287, Y + 0.127, Z], [0, 0, half], 11);
  // Outrigger light and registration tab
  plate(b, 0.34, 0.437, 0.042, 0.076, leather, [X, Y + 0.012, Z + 0.425]);
  plate(b, 0.313, 0.379, 0.052, 0.063, brass, [X, Y + 0.028, Z + 0.445]);
  plate(b, 0.27, 0.342, 0.046, 0.064, iron, [X, Y + 0.028, Z + 0.464]);
  b.cyl(0.123, 0.113, 0.031, brass, [X, Y + 0.062, Z + 0.491], [half, 0, 0], 20);
  b.cyl(0.108, 0.108, 0.037, shade, [X, Y + 0.062, Z + 0.512], [half, 0, 0], 20);
  l.ball(0.092, '#ffaf51', [X, Y + 0.062, Z + 0.54], [1, 1, 0.622], 16, 1.06);
  star(l, [X, Y + 0.061, Z + 0.603], 0.063, milk, 1.8);
  for (const dy of [-0.031, 0.031]) b.box(0.2, 0.011, 0.015, binding, [X, Y + 0.062 + dy, Z + 0.594]);
  for (const side of sides) b.ball(0.015, gold, [X + side * 0.081, Y - 0.085, Z + 0.498], 1, 8);
  if (d < 0) {
    b.cyl(0.068, 0.068, 0.74, '#bf8a59', [X, Y + 0.448, Z], [half, 0, 0], 16);
    for (const z of [-0.177, 0.177]) b.cyl(0.071, 0.071, 0.053, leather, [X, Y + 0.449, Z + z], [half, 0, 0], 13);
    for (const side of sides)
      b.cyl(0.054, 0.052, 0.042, '#f4d19b', [X, Y + 0.449, Z + side * 0.37], [half, 0, 0], 14);
  } else {
    // Backed brass runners are level with the underside of the two
    // skids, just above the buckles. The freight and wharf use metres.
    for (const side of sides) {
      ease(b, 0.081, 0.054, 0.743, 0.013, brass, [X + side * 0.14, skidHeight - 0.027, Z]);
      for (const z of [-0.355, 0.355])
        ease(b, 0.092, 0.061, 0.033, 0.008, shade, [X + side * 0.14, skidHeight + 0.003, Z + z]);
    }
  }
}

// Flight goggles attach to the head, leaving room for Pip's expression.
// The two gold rims are open in the middle so the blink stays readable.
function goggles() {
  const p = new Paint(), b = p.b;
  curve(b, [[-.032,.089,-.278], [0,.103,-.285], [.032,.089,-.278]], .012, leather, 11);
  for (const d of sides) {
    const eye = (z: number): XYZ => [d*.113, .031, z];
    b.add(new T.TorusGeometry(.099,.014,10,32), shade, eye(-.255));
    b.add(new T.TorusGeometry(.098,.011,8,32), leather, eye(-.267));
    b.add(new T.TorusGeometry(.098,.006,9,32), brass, eye(-.277));
    b.ball(.009, gold, [d*.21,.042,-.279], 1, 9);
    b.ball(.007, thread, [d*.16,.117,-.279], 1, 9);
    ease(b,.045,.049,.024,.009,copper,[d*.225,.031,-.264]);
    // The strap follows the enamel corners and passes above the winding
    // key. Keep its full sweep free when the head banks in a climb.
    const band = (offset: number, c: string, r: number) =>
      curve(b, [
        [d*.23,.031+offset,-.257],
        [d*.292,.034+offset,-.236],
        [d*.332,.042+offset,-.134],
        [d*.338,.055+offset,.022],
        [d*.321,.078+offset,.164],
        [d*.262,.105+offset,.227],
        [d*.161,.119+offset,.266],
        [0,.124+offset,.272],
      ], r,c,28);
    band(0, leather, .021);
    band(-.02, binding, .009);
    band(.02, binding, .008);
    band(.016, copper, .005);
    b.ball(.027, brass, [d*.348,.05,-.07],[.43,1.04,1],11);
  }
  return p.finish();
}

function pennant(p: Paint) {
  const x = -0.936,
    y = 2.271,
    z = 0.613,
    h = 0.467,
    w = 0.822;
  p.b.cyl(0.021, 0.036, 1.532, brass, [x, 1.736, z], undefined, 13);
  p.b.cyl(0.048, 0.053, 0.259, iron, [x, 1.101, z]);
  for (const at of [1.091, 1.215, 2.053, 2.467, 2.509]) p.b.cyl(0.035, 0.039, 0.026, gold, [x, at, z]);
  p.l.ball(0.044, gold, [x, 2.57, z], 1, 12, 1.25);
  const face = (back: boolean) =>
    canvasTexture(384, 224, (g, W, H) => {
      g.fillStyle = '#ba2b2b';
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#f7512d';
      g.fillRect(14, 14, W - 28, H - 28);
      g.strokeStyle = '#ffcd5c';
      g.lineWidth = 7;
      g.strokeRect(11, 11, W - 22, H - 22);
      g.fillStyle = '#fff5db';
      g.font = '800 206px "Barlow Condensed",sans-serif';
      g.textBaseline = 'middle';
      g.textAlign = 'center';
      g.save();
      if (back) g.scale(-1, 1);
      g.fillText('13', W * 0.535 * (back ? -1 : 1), H * 0.501);
      g.restore();
      for (let k = 0; k < 4; k++) {
        g.fillStyle = k % 2 ? '#fffbe4' : '#ffd17c';
        g.fillRect(W - 63, 33 + 46 * k, 23, 22);
      }
      g.globalCompositeOperation = 'destination-out';
      g.beginPath();
      g.moveTo(57, H * 0.5);
      g.lineTo(-1, 32);
      g.lineTo(-1, H - 32);
      g.fill();
    });
  const cloth = new T.PlaneGeometry(w, h, 21, 4);
  const flag = new T.Mesh(
    cloth,
    new T.MeshLambertMaterial({
      map: face(false),
      alphaTest: 0.46,
      side: T.FrontSide,
      emissive: '#541d0d',
      emissiveIntensity: 0.12,
    }),
  );
  flag.position.set(x, y, z);
  const uv = cloth.getAttribute('uv'),
    pos = cloth.getAttribute('position');
  flag.frustumCulled = false;
  const reverse = flag.clone();
  reverse.material = flag.material.clone();
  reverse.material.side = T.BackSide;
  reverse.material.map = face(true);
  p.group.add(flag, reverse);
  return (t: number, flight: Flight, reduced: boolean) => {
    const lift = clamp(flight.speed / 19, 0, 1) * (1 - smooth(0, 1, flight.end));
    for (let i = 0; i < pos.count; i++) {
      const u = 1 - uv.getX(i),
        v = uv.getY(i) - 0.5;
      const wind = reduced ? 0 : 0.052 * sin(t * 9.1 + u * 9.61 + v * 0.88) + 0.026 * cos(13 * t - u * 4.47);
      const wave = (0.028 * sin(7.729 * u) + wind) * u;
      pos.setXYZ(
        i,
        -0.896 * w * u + wave,
        h * v + wave * 0.967 - (1 - lift) * u * u * 0.285 - 0.141 * flight.bank * u,
        0.037 * u + 0.402 * w * u + wave * 1.64,
      );
    }
    pos.needsUpdate = true;
    cloth.computeVertexNormals();
  };
}

export function* saddle(whale: Whale) {
  const frame = new T.Group();
  const pip = new Pip(frame);
  yield;
  const p = new Paint();
  pad(p.b, whale.body.hull);
  footplate(p);
  yield;
  const gauges = instruments(p);
  for (const d of sides) pannier(p, d);
  yield;
  const cloth = pennant(p);
  frame.add(p.finish());
  pip.root.scale.setScalar(scale);
  pip.root.position.set(0, landing, perch);
  pip.head.add(goggles());
  pip.shadow.visible = false;
  pip.ride(0, 0, 0, 0, 0, false);
  return { frame, pip, cloth, gauges };
}

export class Tack {
  readonly frame;
  readonly cradle = new T.Group();
  readonly pip;
  private readonly cloth;
  private readonly gauges;
  constructor(whale: Whale, parts = finish(saddle(whale))) {
    this.frame = parts.frame;
    this.pip = parts.pip;
    this.cloth = parts.cloth;
    this.gauges = parts.gauges;
    whale.body.root.add(this.frame);
    this.frame.rotation.y = -half;
    this.cradle.position.set(0.993, skidHeight, 0.368);
    this.frame.add(this.cradle);
  }
  update(t: number, f: Flight, stop: number, reduced: boolean) {
    this.pip.ride(t, f.boost, f.pitch, f.bank, stop, reduced);
    const parting = 1 - smooth(0, 0.986, f.t);
    this.pip.head.rotation.y += 0.95 * parting;
    this.pip.head.rotation.z += 0.106 * parting;
    this.cloth(t, f, reduced);
    this.gauges(f);
  }
}
