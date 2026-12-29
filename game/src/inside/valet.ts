import * as T from 'three';
import { ease, plate } from '../core/joinery';
import { clamp, smooth } from '../core/math';
import { Paint, beam, curve, half, gold, milk, ink, brass, jade, type XYZ } from './art';

// Buckle is an old-fashioned night case. The grips are eyebrows, the
// lock is a nose and even the smile is a piece of rolled saddle leather.
// The cases loose on the quay have a more determined expression.
const hide = '#a53c2b',
  welt = '#652622',
  deep = '#391f22',
  strap = '#763421',
  glint = '#ffe09b',
  edge = '#d57940',
  button = '#191926',
  boot = '#195751';
const sides = [-1, 1];
const across: XYZ = [half, 0, 0];

function valise() {
  const p = new Paint(),
    b = p.b;
  ease(b, 1.19, 0.825, 0.453, 0.082, welt, [0, 0, 0], undefined, 2);
  // Half-round front and back panels with gilt piping, clasp and hinge.
  for (const d of sides) {
    plate(b, 1.174, 0.823, 0.046, 0.09, edge, [0, 0, 0.207 * d]);
    plate(b, 1.159, 0.798, 0.06, 0.086, hide, [0, 0, 0.217 * d]);
    for (const y of [-0.357, 0.357])
      for (let n = -6; n <= 6; n++) b.box(0.029, 0.0054, 0.006, '#ebb778', [0.052 * n, y, 0.2465 * d]);
    if (d < 0) {
      for (const y of [-0.29, -0.18]) b.box(0.42, 0.012, 0.009, welt, [0, y, -0.249]);
      plate(b, 0.26, 0.14, 0.012, 0.025, deep, [0, 0.017, -0.25]);
      plate(b, 0.216, 0.106, 0.016, 0.015, milk, [0, 0.017, -0.254]);
      for (let i = 0; i < 3; i++) b.box(0.157 - 0.026 * i, 0.008, 0.006, ink, [0, 0.04 - 0.027 * i, -0.263]);
    }
  }
  for (const d of sides) {
    const x = 0.425 * d;
    // Belts run all the way under the case. A metal keeper, small tongue,
    // adjustment holes and recessed stitching survive in the extreme close-up.
    ease(b, 0.103, 0.863, 0.538, 0.029, deep, [x, 0, 0]);
    ease(b, 0.087, 0.87, 0.552, 0.026, strap, [x, 0, 0]);
    for (const v of sides) b.box(0.005, 0.751, 0.009, edge, [x + 0.033 * v, 0, 0.275]);
    for (let k = 0; k < 7; k++) b.cyl(0.008, 0.008, 0.007, deep, [x, 0.306 - k * 0.048, 0.277], across, 9);
    plate(b, 0.137, 0.149, 0.023, 0.019, '#a25c2f', [x, -0.121, 0.285]);
    plate(b, 0.134, 0.139, 0.019, 0.016, brass, [x, -0.115, 0.296]);
    b.box(0.104, 0.087, 0.012, deep, [x, -0.117, 0.308]);
    b.box(0.076, 0.105, 0.016, strap, [x, -0.115, 0.311]);
    b.box(0.021, 0.094, 0.013, glint, [x, -0.142, 0.322], [-0.101, 0, 0]);
    b.box(0.119, 0.012, 0.016, glint, [x, -0.062, 0.309]);
    b.box(0.111, 0.037, 0.033, brass, [x, -0.266, 0.279]);
    b.box(0.101, 0.008, 0.006, glint, [x, -0.255, 0.296]);
    for (const e of sides) {
      for (const z of [-0.154, 0.154]) {
        ease(b, 0.103, 0.113, 0.17, 0.034, brass, [0.554 * d, 0.359 * e, z]);
        b.cyl(0.018, 0.016, 0.018, '#874721', [0.538 * d, 0.341 * e, 0.242 * Math.sign(z)], across, 8);
        b.cyl(0.013, 0.015, 0.016, glint, [0.538 * d, 0.341 * e, 0.249 * Math.sign(z)], across, 8);
      }
      b.box(0.015, 0.059, 0.096, deep, [0.59 * d, 0.269 * e, 0]);
      b.box(0.019, 0.027, 0.105, brass, [0.592 * d, 0.269 * e, 0]);
    }
    // Soft grip. The lower ends float on brass swings.
    ease(b, 0.125, 0.038, 0.119, 0.011, brass, [0.191 * d, 0.423, 0]);
    b.torus(0.043, 0.011, glint, [0.191 * d, 0.464, 0], [0, 0.4 * d, 0]);
  }
  curve(
    b,
    [
      [-0.193, 0.488, 0],
      [-0.167, 0.564, 0],
      [-0.085, 0.588, 0],
      [0.083, 0.589, 0],
      [0.174, 0.564, 0],
      [0.19, 0.488, 0],
    ],
    0.032,
    welt,
    18,
  );
  curve(
    b,
    [
      [-0.168, 0.564, 0.016],
      [-0.075, 0.591, 0.025],
      [0.089, 0.591, 0.025],
      [0.169, 0.565, 0.016],
    ],
    0.005,
    edge,
  );
  ease(b, 0.294, 0.076, 0.082, 0.027, strap, [0, 0.584, 0]);
  b.box(0.235, 0.006, 0.007, edge, [0, 0.596, 0.041]);
  // Porter's badge on the lid. Tiny punched winglets and a real keyhole.
  for (const d of sides) {
    for (let i = 0; i < 3; i++)
      b.box(0.072 - 0.013 * i, 0.012, 0.013, gold, [d * (0.065 - 0.005 * i), 0.32 - 0.024 * i, 0.25]);
    b.ball(0.035, edge, [0.28 * d, -0.092, 0.251], [1.63, 0.63, 0.19], 8);
    for (let i = 0; i < 2; i++) b.ball(0.006, milk, [d * (0.268 + i * 0.026), -0.092, 0.258], [1, 1, 0.45], 7);
  }
  b.cyl(0.039, 0.04, 0.018, glint, [0, 0.299, 0.26], across, 13);
  b.cyl(0.026, 0.025, 0.022, jade, [0, 0.299, 0.264], across, 13);
  plate(b, 0.137, 0.097, 0.043, 0.038, welt, [0, -0.057, 0.269]);
  plate(b, 0.123, 0.087, 0.044, 0.035, brass, [0, -0.049, 0.28]);
  b.cyl(0.018, 0.019, 0.013, deep, [0, -0.036, 0.302], across, 9);
  b.box(0.017, 0.031, 0.014, deep, [0, -0.058, 0.303]);
  curve(
    b,
    [
      [-0.138, -0.175, 0.255],
      [-0.096, -0.201, 0.254],
      [0, -0.214, 0.254],
      [0.1, -0.199, 0.254],
      [0.136, -0.17, 0.254],
    ],
    0.017,
    deep,
  );
  curve(
    b,
    [
      [-0.115, -0.216, 0.255],
      [0, -0.239, 0.255],
      [0.107, -0.215, 0.255],
    ],
    0.006,
    edge,
    9,
  );
  // Brass collar pins for the two tag cords.
  for (const d of sides) b.cyl(0.017, 0.02, 0.015, brass, [0.14 * d, -0.171, 0.266], across, 11);
  const body = p.finish(true);
  body.name = 'Buckle · night case';
  return body;
}

function optic(side: number) {
  const p = new Paint(),
    { b, l } = p;
  b.ball(0.121, deep, [0, 0, 0], [0.95, 1.09, 0.21], 13);
  b.ball(0.114, glint, [0, 0, 0.006], [0.917, 1.065, 0.23], 16);
  b.ball(0.097, button, [0, 0, 0.013], [1, 1.15, 0.387], 18);
  b.ball(0.081, '#1b2430', [0, -0.007, 0.019], [1.01, 1.12, 0.44], 16);
  b.ball(0.072, '#0c1420', [0.003, -0.008, 0.026], [1, 1.1, 0.464], 14);
  curve(
    b,
    [
      [-0.059, -0.066, 0.041],
      [-0.021, -0.088, 0.039],
      [0.02, -0.087, 0.038],
      [0.048, -0.076, 0.039],
    ],
    0.0054,
    '#9c6139',
    9,
    1.2,
  );
  l.ball(0.026, '#fff8db', [-0.032, 0.041, 0.053], [0.88, 1, 0.34], 11, 1.55);
  l.ball(0.009, milk, [0.022, 0.021, 0.06], 1, 8, 1.09);
  const eye = p.finish();
  eye.position.set(0.184 * side, 0.036, 0.254);
  const q = new Paint();
  curve(
    q.b,
    [
      [-0.099, 0.007, 0.001],
      [-0.06, 0.029, 0.014],
      [0.035, 0.032, 0.015],
      [0.104, 0.004, 0.001],
    ],
    0.019,
    deep,
    11,
  );
  curve(
    q.b,
    [
      [-0.089, 0.023, 0.01],
      [-0.056, 0.049, 0.014],
      [0.034, 0.052, 0.013],
      [0.09, 0.028, 0.009],
    ],
    0.005,
    edge,
    9,
  );
  const brow = q.finish();
  brow.position.set(0.19 * side, 0.19, 0.263);
  brow.rotation.y = -side * 0.035;
  return { eye, brow };
}

function oxford(x: number) {
  // Hinge at the sole. The upper gaiter is fitted to both pivots at runtime.
  const p = new Paint(),
    b = p.b;
  b.ball(0.161, ink, [0, 0.062, 0.069], [1, 0.37, 1.55], 14);
  b.ball(0.158, brass, [0, 0.08, 0.069], [1, 0.306, 1.54], 14);
  b.ball(0.157, boot, [0, 0.12, 0.067], [0.98, 0.64, 1.547], 16);
  b.ball(0.119, boot, [0, 0.169, -0.026], [1, 0.73, 1.174], 13);
  b.ball(0.126, '#257167', [0, 0.123, 0.179], [1, 0.62, 1.01], 12);
  ease(b, 0.118, 0.029, 0.063, 0.008, gold, [0, 0.195, 0.112], [0.243, 0, 0]);
  b.box(0.072, 0.012, 0.039, ink, [0, 0.208, 0.119], [0.243, 0, 0]);
  const m = p.finish(true);
  m.position.x = x;
  return m;
}

function decoration() {
  const specs = new Paint();
  for (const d of sides) {
    specs.b.torus(0.151, 0.027, deep, [d * 0.185, 0.039, 0.309]);
    specs.b.torus(0.153, 0.019, '#46adab', [d * 0.185, 0.039, 0.34]);
    specs.b.torus(0.133, 0.006, glint, [d * 0.185, 0.039, 0.344]);
    beam(specs.b, [d * 0.337, 0.039, 0.318], [d * 0.598, 0.067, 0.179], 0.032, deep);
    beam(specs.b, [d * 0.601, 0.067, 0.188], [d * 0.607, 0.108, -0.231], 0.033, jade);
    specs.b.box(0.097, 0.043, 0.018, brass, [d * 0.395, 0.04, 0.296], [0, 0.49 * d, 0]);
  }
  curve(
    specs.b,
    [
      [-0.056, 0.062, 0.324],
      [0, 0.093, 0.326],
      [0.055, 0.062, 0.324],
    ],
    0.016,
    brass,
    9,
  );
  const dairy = new Paint(),
    b = dairy.b;
  // A wedge of the travelling cheese, rind still on.
  const wedge = new T.Shape();
  wedge.moveTo(-0.245, -0.188);
  wedge.lineTo(0.222, -0.191);
  wedge.lineTo(0.21, 0.112);
  wedge.quadraticCurveTo(-0.09, 0.104, -0.245, -0.188);
  const r = wedge.clone();
  b.extrude(wedge, 0.171, '#f8b232', [0, 0.635, 0], [-half, 0, 0], 0.018, 5);
  b.extrude(r, 0.012, '#d67423', [0, 0.8, 0], [-half, 0, 0], 0.009, 5);
  for (const [x, y, size] of [
    [-0.138, 0.69, 0.026],
    [-0.048, 0.763, 0.02],
    [0.013, 0.681, 0.036],
    [0.144, 0.749, 0.044],
  ]) {
    b.cyl(size, size, 0.017, '#b36b20', [x, y, 0.209], across, 11);
    b.cyl(size * 0.78, size * 0.77, 0.011, '#ca7621', [x, y, 0.215], across, 11);
  }
  for (const x of [0.043, 0.152]) b.cyl(0.039, 0.04, 0.03, '#f8bd45', [x, 0.813, 0.024], undefined, 10);
  const storm = new Paint();
  for (let i = 0; i < 4; i++) {
    const x = -0.34 + i * 0.21;
    storm.b.ball(
      0.165,
      ['#637791', '#96a8c0', '#acbdd3', '#7a90ae'][i],
      [x, 0.765 + 0.102 * Math.sin(i), 0],
      [1.19, 0.96, 0.832],
      12,
    );
  }
  for (const d of sides) {
    const x = d * 0.287;
    storm.b.ball(0.089, '#596487', [x, 0.717, 0.016], [1, 0.796, 0.85], 9);
    const zig: XYZ[] = [
      [x, 0.729, 0.134],
      [x - 0.073 * d, 0.62, 0.145],
      [x + 0.029 * d, 0.562, 0.13],
      [x - 0.064 * d, 0.466, 0.115],
    ];
    for (let i = 1; i < zig.length; i++) beam(storm.l, zig[i - 1], zig[i], 0.018, gold, 1.46);
  }
  return [dairy, specs, storm].map((q) => q.finish());
}

function gaiter() {
  const p = new Paint(),
    b = p.b;
  b.cyl(0.073, 0.091, 1.06, deep, [0, 0.517, 0], undefined, 9);
  for (let i = 0; i < 4; i++) {
    b.cyl(0.09, 0.093, 0.096, i === 1 ? brass : strap, [0, 0.119 + i * 0.226, 0], undefined, 10);
  }
  return p.finish();
}
function tongue() {
  const p = new Paint(),
    b = p.b;
  b.box(0.137, 0.199, 0.012, milk, [0, -0.095, 0]);
  for (const x of sides) b.box(0.007, 0.187, 0.006, hide, [x * 0.055, -0.095, 0.005]);
  b.box(0.08, 0.019, 0.006, hide, [0, -0.021, 0.005]);
  for (let i = 0; i < 3; i++) b.box(0.079 - 0.012 * i, 0.009, 0.006, deep, [0, -0.061 - i * 0.021, 0.005]);
  for (let i = 0; i < 8; i++) b.box(0.006, 0.023, 0.006, deep, [i * 0.01 - 0.035, -0.157, 0.005]);
  const m = p.finish();
  m.position.set(0, -0.201, 0.269);
  return m;
}
function parts() {
  return {
    face: valise(),
    shoes: sides.map((s) => oxford(s * 0.344)),
    eyes: sides.map(optic),
    hats: decoration(),
    leg: gaiter(),
    tongue: tongue(),
  };
}
let kit: ReturnType<typeof parts> | undefined;
const up = new T.Vector3(0, 1, 0);
const start = new T.Vector3(),
  end = new T.Vector3();

/** One set of meshes shared by the case in the carriage and the one on the run. */
export class Valet {
  private source = (kit ??= parts());
  readonly root = new T.Group();
  readonly caseBody = this.source.face.clone();
  readonly feet = this.source.shoes.map((f) => f.clone());
  readonly hats = this.source.hats.map((h) => h.clone());
  private legs = sides.map(() => this.source.leg.clone());
  private eyes = this.source.eyes.map(({ eye, brow }) => ({ eye: eye.clone(), brow: brow.clone() }));
  private slip = this.source.tongue.clone();
  constructor() {
    this.root.add(this.caseBody, ...this.feet, ...this.legs);
    this.caseBody.add(...this.hats, this.slip);
    for (const { eye, brow } of this.eyes) this.caseBody.add(eye, brow);
    this.choose(-1);
    this.caseBody.position.y = 0.785;
    this.pose();
    this.expression(0);
  }
  choose(hat: number) {
    this.hats.forEach((m, i) => (m.visible = i === hat));
  }
  /** Clip the stance at the inside of the shoes. Extend each telescoping
   * spring from the lace to a pin recessed into the lower leather strap. */
  pose(open = 1) {
    const c = this.caseBody,
      rot = c.quaternion;
    const lift = smooth(0.08, 0.53, open);
    for (let i = 0; i < 2; i++) {
      const f = this.feet[i];
      f.visible = lift > 0.005;
      f.scale.setScalar(lift);
      if (!f.visible) continue;
      end.set(f.position.x, -0.407, 0).applyQuaternion(rot);
      c.position.y = Math.max(c.position.y, f.position.y + 0.231 * lift - end.y);
    }
    for (let i = 0; i < 2; i++) {
      const f = this.feet[i],
        leg = this.legs[i];
      leg.visible = f.visible;
      if (!f.visible) continue;
      start
        .set(0, 0.181 * lift, -0.027 * lift)
        .applyQuaternion(f.quaternion)
        .add(f.position);
      end.set(f.position.x, -0.345, 0).applyQuaternion(rot).add(c.position).sub(start);
      leg.position.copy(start);
      leg.scale.set(lift, end.length(), lift);
      leg.quaternion.setFromUnitVectors(up, end.normalize());
    }
  }
  expression(t: number, awake = 1, look = 0, happy = 0, chase = false) {
    const flutter = (t + 0.7 + 0.16 * Math.sin(t * 1.014)) % 3.62;
    const blink = smooth(0, 0.091, Math.abs(flutter - 0.14));
    const grin = clamp(happy * 1.58, 0, 1);
    for (let i = 0; i < 2; i++) {
      const { eye, brow } = this.eyes[i],
        d = sides[i];
      eye.scale.y = 0.072 + 0.928 * blink * awake * (1 - 0.265 * grin);
      eye.position.set(d * 0.184 + look * 0.017, 0.017 + awake * 0.023 + grin * 0.015, 0.254);
      brow.rotation.z = d * ((chase ? 0.28 : -0.105) + grin * 0.259) + look * 0.174;
      brow.position.y = 0.056 + awake * (0.126 + Math.max(0, d * look) * 0.039) + 0.035 * grin;
    }
    this.slip.visible = grin > 0.05;
    this.slip.scale.y = 0.077 + 0.962 * grin;
    this.slip.rotation.set(-0.741 - 0.243 * Math.sin(t * 26), 0.014, 0.113 * Math.sin(t * 14.35));
    this.hats.forEach((m, i) => {
      if (!m.visible) return;
      const wave = i === 1 ? 0 : 1;
      m.position.y = happy * wave * 0.163;
      m.rotation.z = wave * 0.071 * happy * Math.sin(t * 14);
    });
  }
}
