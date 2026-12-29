import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { ease, plate } from '../core/joinery';
import { smooth } from '../core/math';
import { Paint, PI, half, beam, curve, pool, brass, gold, milk, ink, jade, halo, iron } from '../inside/art';
import { steam } from './exhaust';

const cherry = '#a2242a',
  bark = '#6f3b29',
  dark = '#44292a';
const { sin, cos } = Math;
const sides = [-1, 1];

function skids(p: Paint) {
  const { b } = p;
  for (const x of [-0.177, 0.177]) {
    ease(b, 0.067, 0.046, 0.812, 0.013, iron, [x, 0.023, 0]);
    for (const z of [-0.368, 0.368]) b.cyl(0.016, 0.016, 0.015, brass, [x, 0.022, z], [half, 0, 0], 9);
  }
  ease(b, 0.525, 0.068, 0.827, 0.028, dark, [0, 0.075, 0]);
  for (let i = 0; i < 5; i++)
    ease(b, 0.507, 0.023, 0.157, 0.006, i % 2 ? '#9b5839' : '#ad6642', [0, 0.112, (i - 2) * 0.161]);
  for (const d of sides) {
    ease(b, 0.487, 0.119, 0.032, 0.015, bark, [0, 0.129, 0.401 * d]);
    ease(b, 0.027, 0.083, 0.834, 0.01, bark, [d * 0.25, 0.12, 0]);
    for (const z of [-0.351, 0.351]) {
      ease(b, 0.043, 0.106, 0.07, 0.009, brass, [d * 0.246, 0.105, z]);
      b.cyl(0.013, 0.013, 0.009, gold, [d * 0.269, 0.111, z], [0, 0, half], 10);
    }
    // Brass hoops fold toward the middle and meet clear of the load.
    curve(
      b,
      [
        [0, 0.134, d * 0.391],
        [0, 0.557, d * 0.391],
        [0, 0.725, d * 0.364],
        [0, 0.829, d * 0.268],
        [0, 0.879, d * 0.011],
      ],
      0.015,
      brass,
      18,
    );
    b.cyl(0.038, 0.038, 0.067, gold, [0, 0.309, d * 0.39]);
    b.cyl(0.022, 0.022, 0.058, bark, [0, 0.32, d * 0.39]);
  }
  b.cyl(0.056, 0.046, 0.043, iron, [0, 0.881, 0]);
  b.cyl(0.066, 0.069, 0.012, gold, [0, 0.899, 0]);
  b.cyl(0.027, 0.036, 0.064, iron, [0, 0.929, 0]);
  b.cyl(0.069, 0.068, 0.036, brass, [0, 0.963, 0], undefined, 16);
}
export const coupling = 0.981;

function dedication() {
  // Written directly on the envelope. A single dark fountain-pen
  // stroke with a little dry flourish beneath the final letter.
  const map = canvasTexture(360, 136, (g) => {
    g.strokeStyle = '#472a2b';
    g.lineWidth = 8;
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(14, 94);
    g.bezierCurveTo(27, 109, 39, 66, 56, 18);
    g.bezierCurveTo(61, 9, 60, 96, 80, 99);
    g.bezierCurveTo(87, 42, 105, 6, 124, 14);
    g.stroke();
    g.beginPath();
    g.moveTo(106, 84);
    g.lineTo(137, 49);
    g.bezierCurveTo(112, 127, 152, 93, 173, 55);
    g.lineTo(159, 95);
    g.bezierCurveTo(195, 28, 221, 37, 211, 63);
    g.bezierCurveTo(194, 113, 227, 92, 246, 65);
    g.bezierCurveTo(267, 30, 296, 43, 277, 67);
    g.bezierCurveTo(244, 117, 225, 90, 246, 65);
    g.moveTo(291, 46);
    g.bezierCurveTo(253, 115, 305, 97, 339, 63);
    g.stroke();
    g.lineWidth = 12;
    g.beginPath();
    g.moveTo(144, 26);
    g.lineTo(146, 21);
    g.stroke();
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(79, 122);
    g.quadraticCurveTo(172, 107, 277, 116);
    g.stroke();
  });
  const mark = new T.Mesh(
    new T.PlaneGeometry(0.215, 0.081),
    new T.MeshBasicMaterial({ map, alphaTest: 0.35 }),
  );
  mark.position.set(0, 0.131, 0.028);
  return mark;
}

// A large cream envelope, secured upright between the two pads. A
// clock hand is pressed into Tock's familiar red sealing wax.
function letter(p: Paint) {
  const { b } = p;
  for (const d of sides) {
    ease(b, 0.123, 0.167, 0.647, 0.044, '#174b52', [d * 0.123, 0.202, 0]);
    for (const z of [-0.241, 0.241]) {
      ease(b, 0.132, 0.188, 0.046, 0.016, bark, [d * 0.128, 0.207, z]);
      ease(b, 0.031, 0.058, 0.052, 0.008, brass, [d * 0.186, 0.203, z]);
    }
  }
  const a = new Paint();
  for (let j = 0; j < 3; j++)
    plate(a.b, 0.632 - 0.006 * j, 0.414, 0.017, 0.018, ['#e5a954', '#fff9cc', '#f9d795'][j], [
      0,
      0.011 * j,
      -0.026 + 0.017 * j,
    ]);
  const e = a.b;
  for (const d of sides) {
    beam(e, [0.301 * d, -0.185, 0.018], [0.077 * d, -0.008, 0.019], 0.004, '#ac6739');
    for (let j = 0; j < 9; j++)
      e.box(0.016, 0.043, 0.003, j % 2 ? jade : cherry, [d * 0.296, (j - 4) * 0.0415, 0.018], [0, 0, d * 0.27]);
  }
  const fold = new T.Shape();
  fold.moveTo(-0.296, 0.22);
  fold.lineTo(0.296, 0.22);
  fold.lineTo(0.023, -0.044);
  fold.quadraticCurveTo(0, -0.059, -0.023, -0.044);
  fold.closePath();
  e.extrude(fold, 0.006, '#fff0ae', [0, 0, 0.019], undefined, 0.002);
  e.cyl(0.064, 0.066, 0.014, '#932421', [0, -0.021, 0.03], [half, 0, 0], 13);
  e.torus(0.047, 0.006, '#d9412e', [0, -0.021, 0.041]);
  for (let k = 0; k < 2; k++)
    beam(e, [0, -0.021, 0.044], [k ? 0.026 : -0.017, k ? -0.009 : 0.008, 0.045], 0.004, '#f87e42');
  e.ball(0.008, brass, [0, -0.021, 0.047], 1, 9);
  const note = a.finish();
  note.add(dedication());
  note.rotation.set(0, -half, 0.097, 'YXZ');
  note.position.set(0.001, 0.431, 0);
  p.group.add(note);
}

// The first sweep of the optic lights the sail of Pearl's little
// boat at the same instant even on a reduced-motion crossing.
export function lighthouseAngle(arrival: number, reduced: boolean) {
  return (arrival - 5.126) * 2.627 * (reduced ? 0.36 : 1) - 1.169;
}

function lamp(p: Paint) {
  const { b } = p;
  b.cyl(0.209, 0.207, 0.063, iron, [0, 0.154, 0], undefined, 20);
  b.cyl(0.188, 0.215, 0.029, brass, [0, 0.197, 0], undefined, 20);
  b.cyl(0.152, 0.181, 0.058, jade, [0, 0.233, 0], undefined, 17);
  for (let j = 0; j < 4; j++) {
    const r = 0.139 - 0.014 * j;
    b.cyl(r - 0.014, r, 0.071, j % 2 ? milk : '#b12c28', [0, 0.296 + 0.071 * j, 0], undefined, 18);
    if (j % 2) {
      for (const d of sides) {
        const y = 0.295 + 0.071 * j;
        plate(b, 0.042, 0.053, 0.022, 0.01, ink, [d * (r - 0.011), y, 0.016], [0, half, 0]);
        plate(b, 0.031, 0.041, 0.018, 0.008, gold, [d * (r - 0.004), y, 0.016], [0, half, 0]);
        b.box(0.009, 0.006, 0.039, bark, [d * (r + 0.004), y, 0.016]);
        b.box(0.009, 0.043, 0.005, bark, [d * (r + 0.004), y, 0.016]);
      }
    }
  }
  plate(b, 0.049, 0.075, 0.022, 0.009, ink, [-0.133, 0.297, -0.047], [0, -half - 0.307, 0]);
  plate(b, 0.032, 0.065, 0.017, 0.007, jade, [-0.139, 0.295, -0.049], [0, -half - 0.307, 0]);
  b.ball(0.004, brass, [-0.149, 0.294, -0.046], 1, 7);
  b.cyl(0.131, 0.099, 0.026, ink, [0, 0.558, 0], undefined, 18);
  b.cyl(0.151, 0.151, 0.012, brass, [0, 0.574, 0], undefined, 18);
  b.cyl(0.089, 0.092, 0.014, '#f59939', [0, 0.591, 0]);
  b.torus(0.14, 0.007, iron, [0, 0.627, 0], [half, 0, 0]);
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) * PI * 0.25;
    b.cyl(0.005, 0.005, 0.059, iron, [0.139 * sin(a), 0.601, 0.139 * cos(a)], undefined, 5);
    b.cyl(0.005, 0.005, 0.126, bark, [0.09 * sin(a), 0.652, 0.09 * cos(a)], undefined, 5);
  }
  b.cyl(0.116, 0.116, 0.018, iron, [0, 0.712, 0], undefined, 16);
  b.cone(0.124, 0.087, cherry, [0, 0.76, 0], undefined, 16);
  b.ball(0.012, gold, [0, 0.81, 0], 1, 8);
  const tube = new T.Group();
  p.group.add(tube);
  const optics = new Paint();
  optics.l.cyl(0.08, 0.08, 0.111, '#ffe194', [0, 0.652, 0], undefined, 16, 2.3);
  const flare = halo(optics.group, [0.08, 0.653, 0], 0.591, '#f9a643', 0.67);
  tube.add(optics.finish());
  const lens = new T.ConeGeometry(0.194, 1.373, 28, 1, true);
  lens.rotateZ(half);
  const light = new T.Mesh(
    lens,
    new T.ShaderMaterial({
      blending: T.AdditiveBlending,
      transparent: true,
      side: T.DoubleSide,
      forceSinglePass: true,
      depthWrite: false,
      uniforms: { power: { value: 0 } },
      vertexShader: `
        varying vec3 n;
        varying vec3 v;
        varying float lift;
        void main() {
          vec4 view = modelViewMatrix * vec4(position, 1.);
          n = normalMatrix * normal;
          v = -view.xyz;
          lift = uv.y;
          gl_Position = projectionMatrix * view;
        }`,
      fragmentShader: `
        varying vec3 n;
        varying vec3 v;
        varying float lift;
        uniform float power;
        void main() {
          float incidence = abs(dot(normalize(n), normalize(v)));
          float haze = smoothstep(.01, .414, lift) * smoothstep(.012, .71, incidence);
          gl_FragColor = vec4(1., .741, .254, haze * power);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  light.name = 'Beacon beam';
  light.position.set(0.761, 0.651, 0);
  tube.add(light);
  // Emissive optics work without adding a light to every landscape
  // shader. The spot on the table turns with the little brass head.
  pool(tube, 0.426, 0, 0.514, 0.179, '#ffc458', 0.691, 0.009, true);
  return (angle: number, delivered: number) => {
    tube.visible = delivered > 0;
    if (!tube.visible) return;
    tube.rotation.y = angle;
    flare.material.opacity = delivered * (0.41 + 0.15 * cos(angle));
    light.material.uniforms.power.value = 0.158 * delivered;
  };
}

function lunch(p: Paint) {
  const { b } = p;
  b.lathe(
    [
      [0, 0.123],
      [0.147, 0.123],
      [0.192, 0.147],
      [0.205, 0.17],
      [0.209, 0.423],
      [0.217, 0.441],
      [0.214, 0.453],
      [0.183, 0.458],
      [0, 0.442],
    ],
    '#136767',
    undefined,
    undefined,
    32,
  );
  for (const y of [0.172, 0.412, 0.453]) b.torus(y < 0.2 ? 0.204 : 0.211, 0.011, brass, [0, y, 0], [half, 0, 0]);
  for (const s of sides) {
    b.cyl(0.043, 0.039, 0.041, brass, [0, 0.34, s * 0.21], [half, 0, 0]);
    ease(b, 0.248, 0.048, 0.101, 0.021, bark, [0, 0.34, 0.257 * s]);
    for (let k = 0; k < 9; k++) {
      const r = PI / 2 + (k - 4) * 0.236;
      const x = Math.sin(r) * s;
      b.ball(0.014, milk, [x * 0.207, 0.27, cos(r) * 0.207], [1, k % 2 ? 0.8 : 1.4, 1], 7);
    }
  }
  b.lathe(
    [
      [0, 0.45],
      [0.208, 0.45],
      [0.217, 0.466],
      [0.216, 0.478],
      [0.186, 0.493],
      [0.106, 0.539],
      [0, 0.544],
    ],
    '#af3131',
    undefined,
    undefined,
    32,
  );
  b.cyl(0.054, 0.033, 0.064, bark, [0, 0.561, 0]);
  b.cyl(0.064, 0.059, 0.027, brass, [0, 0.594, 0], undefined, 18);
  b.cyl(0.018, 0.018, 0.023, ink, [-0.094, 0.537, 0.068]);
  b.cyl(0.022, 0.018, 0.011, brass, [-0.094, 0.546, 0.068], undefined, 12);
  for (const d of sides) {
    b.cyl(0.036, 0.036, 0.012, milk, [d * 0.209, 0.35, 0], [0, 0, -half], 18);
    b.cyl(0.023, 0.023, 0.017, cherry, [d * 0.209, 0.35, 0], [0, 0, -half], 16);
    b.ball(0.011, milk, [d * 0.214, 0.36, 0.008], 1, 8);
  }
  const wisps = steam(0.513);
  wisps.mesh.position.set(-0.094, 0.552, 0.068);
  p.group.add(wisps.mesh);
  return wisps.update;
}

export class Freight {
  readonly root = new T.Group();
  private readonly beacon;
  private readonly steam;
  constructor() {
    const rack = new Paint();
    skids(rack);
    this.root.add(rack.finish());
    const items = [new Paint(), new Paint(), new Paint()];
    letter(items[0]);
    this.beacon = lamp(items[1]);
    this.steam = lunch(items[2]);
    this.root.add(...items.map((p) => p.finish()));
  }
  select(i: number) {
    this.root.children.forEach((child, n) => (child.visible = n === 0 || i === n - 1));
  }
  update(t: number, arrival: number, reduced = false) {
    if (this.root.children[2].visible)
      this.beacon(lighthouseAngle(arrival, reduced), smooth(4.51, 4.837, arrival));
    if (this.root.children[3].visible) this.steam(t);
  }
}
