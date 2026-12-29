import * as T from 'three';
import { Rng } from '../core/math';
import { canvasTexture } from '../core/builder';
import type { Passage } from '../story/route';
import { Paint, beam, brass, curve, gold, half, ink, jade, milk, PI, rust, star, wood, type XYZ } from './art';
import { furnish } from './worktops';
import { nearby, Panels } from './panels';
import { shopSheets, trades } from './shops';

// Shop assistants share the town clock. A WeakMap keeps each interior's
// moving parts with its scene, including when a save is reloaded.
type Motion = (t: number, pass: Passage, reduced: boolean) => void;
const workings = new WeakMap<T.Scene, Motion[]>();
export function wind(scene: T.Scene, move: Motion) {
  if (!workings.has(scene)) workings.set(scene, []);
  workings.get(scene)!.push(move);
}
export function tend(scene: T.Scene, t: number, pass: Passage, reduced: boolean) {
  for (const move of workings.get(scene) ?? []) move(t, pass, reduced);
}

let curl: T.Texture | undefined;
export function steam(parent: T.Group, x: number, y: number, z: number, width: number, phase: number) {
  curl ??= canvasTexture(128, 192, c => {
    const wash = c.createLinearGradient(0, 0, 0, 192);
    wash.addColorStop(0, '#ffefcb00');
    wash.addColorStop(0.49, '#fff1d9d9');
    wash.addColorStop(1, '#ffedbb00');
    c.strokeStyle = wash;
    for (const u of [31, 72, 101]) {
      c.beginPath();
      c.moveTo(43 + u * 0.36, 193);
      c.bezierCurveTo(u + 34, 133, u - 44, 115, u, 74);
      c.bezierCurveTo(u + 25, 51, u - 4, 17, u - 19, 0);
      for (const radius of [16, 9, 5]) {
        c.globalAlpha = radius === 5 ? 0.63 : 0.21;
        c.lineWidth = radius;
        c.stroke();
      }
    }
  });
  const plume = new T.Sprite(new T.SpriteMaterial({ map: curl, depthWrite: false, toneMapped: false }));
  plume.center.set(0.5, 0.02);
  plume.position.set(x, y, z);
  parent.add(plume);
  return (t: number) => {
    const a = t * 2.482 + phase;
    plume.scale.set(width, width * (1.449 + 0.322 * Math.sin(a)), 1);
    plume.material.rotation = 0.173 * Math.cos(0.69 * a);
    plume.material.opacity = 0.534 + 0.139 * Math.sin(a * 0.81);
  };
}

const coal = '#291d24', cherry = '#8b3222', copper = '#c16835', moss = '#307064';
const side = [-1, 1];

function bottle(p: Paint, x: number, y: number, z: number, h: number, c: string) {
  const r = h * 0.212;
  p.b.lathe([[0.01, 0], [r, 0], [r, h * 0.62], [r * 0.46, h * 0.76], [r * 0.46, h]], c, [x, y, z], undefined, 7);
  p.b.cyl(r * 1.04, r * 1.04, h * 0.25, '#f1c477', [x, y + h * 0.321, z], undefined, 7);
  p.b.cyl(r * 0.64, r * 0.64, 0.043, brass, [x, y + h, z], undefined, 7);
  p.l.box(r * 0.126, h * 0.196, 0.012, '#e4ae7b', [x - r * 0.44, y + h * 0.516, z + r * 0.87]);
}

function baker(scene: T.Scene, p: Paint) {
  const { b, group } = p;
  // A copper oven with a stone throat. No bread until Gus reconnects it.
  b.box(1.32, 0.85, 0.56, cherry, [0, 0.414, -0.24]);
  b.cyl(0.649, 0.649, 0.551, cherry, [0, 0.781, -0.24], [half, 0, 0], 16);
  b.cyl(0.517, 0.517, 0.071, coal, [0, 0.708, 0.048], [half, 0, 0], 16);
  b.box(1.017, 0.521, 0.06, coal, [0, 0.454, 0.061]);
  for (let j = 0; j < 11; j++) {
    const a = j * PI / 10;
    b.box(0.113, 0.161, 0.112, j % 2 ? '#d17a42' : '#e69f55',
      [0.588 * Math.cos(a), 0.707 + 0.588 * Math.sin(a), 0.067], [0, 0, a]);
  }
  for (const s of side) b.box(0.123, 0.617, 0.11, '#d88746', [s * 0.589, 0.365, 0.069]);
  b.box(1.39, 0.091, 0.61, '#502b29', [0, 0.198, 0.068]);
  b.box(1.37, 0.029, 0.52, brass, [0, 0.233, 0.115]);
  for (let i = 0; i < 3; i++) {
    const x = -1.35 + i * 0.248;
    const h = [0.54, 0.77, 0.419][i];
    b.cyl(0.109, 0.13, h, i === 1 ? '#ead0a0' : '#a26030', [x, h * 0.5, 0.167], undefined, 8);
    b.cyl(0.129, 0.13, 0.048, cherry, [x, h, 0.167], undefined, 8);
    b.box(0.117, 0.153, 0.02, milk, [x, h * 0.53, 0.286]);
  }
  for (let j = -1; j <= 1; j++) b.box(0.866, 0.047, 0.52, wood, [1.108, 0.071 + (j + 1) * 0.321, 0.127]);
  for (const s of side) b.box(0.041, 0.76, 0.413, cherry, [1.108 + s * 0.409, 0.386, 0.11]);
  const heat = new Paint();
  heat.l.cyl(0.413, 0.413, 0.018, '#f3762e', [0, 0.697, 0.109], [half, 0, 0], 16, 2.2);
  heat.l.box(0.824, 0.437, 0.02, '#ff9134', [0, 0.493, 0.113], undefined, 2.13);
  for (let i = 0; i < 7; i++) {
    const x = i ? 1.108 - (i % 2 - 0.5) * 0.373 : 0;
    const y = i ? 0.205 + Math.floor((i - 1) / 2) * 0.321 : 0.406;
    const r = i ? 0.113 : 0.164;
    heat.b.ball(r, '#bb602b', [x, y, 0.22], [1.57, 1, 1.29], 8);
    for (let k = -1; k <= 1; k++)
      heat.b.box(r * 0.78, 0.018, 0.034, '#ffcf65', [x + k * r * 0.72, y + 0.78 * r, 0.29], [0, 0.89, 0]);
  }
  const oven = heat.finish();
  group.add(oven);
  wind(scene, (_, pass) => { oven.visible = pass.served.has(1); });
}

function timepieces(scene: T.Scene, p: Paint) {
  const { b, l } = p;
  b.box(0.863, 1.342, 0.416, wood, [0, 0.691, -0.047]);
  b.box(0.711, 0.732, 0.063, coal, [0, 0.389, 0.152]);
  for (const s of side) b.cyl(0.039, 0.047, 1.347, brass, [s * 0.39, 0.683, 0.18], undefined, 7);
  b.box(0.97, 0.072, 0.518, brass, [0, 0.043, -0.022]);
  for (let j = -2; j <= 2; j++) {
    const x = !j ? 0 : Math.sign(j) * (Math.abs(j) * 0.528 + 0.274);
    const r = j === 0 ? 0.417 : 0.192 + 0.055 * (j + 3) / 5;
    const y = j === 0 ? 1.051 : r + (Math.abs(j) === 2 ? 0.081 : 0.367);
    if (j) b.box(r * 2.17, y, 0.327, j < 0 ? cherry : jade, [x, y * 0.5, 0.058]);
    b.cyl(r + 0.036, r + 0.037, 0.183, coal, [x, y, 0.163], [half, 0, 0], 16);
    b.cyl(r, r, 0.026, brass, [x, y, 0.269], [half, 0, 0], 16);
    l.cyl(r * 0.86, r * 0.86, 0.022, '#ffe3a1', [x, y, 0.295], [half, 0, 0], 16, j ? 0.84 : 1.22);
    for (let k = 0; k < 12; k += j ? 3 : 1) {
      const a = k * PI / 6;
      b.box(0.024, r * 0.168, 0.014, coal, [x + 0.69 * r * Math.sin(a), y + 0.69 * r * Math.cos(a), 0.311], [0, 0, -a]);
    }
    b.box(r * 0.67, 0.025, 0.023, coal, [x + r * 0.23, y + r * 0.109, 0.322], [0, 0, 0.44]);
    b.box(0.023, r * 0.77, 0.024, coal, [x, y + r * 0.256, 0.323]);
  }
  const pendulum = new Paint();
  pendulum.b.box(0.026, 0.558, 0.027, gold, [0, -0.24, 0]);
  pendulum.b.cyl(0.151, 0.151, 0.06, brass, [0, -0.529, 0], [half, 0, 0], 14);
  star(pendulum.l, [0, -0.53, 0.04], 0.093, gold, 1.4);
  const swing = pendulum.finish();
  swing.position.set(0, 0.776, 0.237);
  p.group.add(swing);
  wind(scene, (t, pass, reduced) => {
    swing.rotation.z = pass.served.has(0) && !reduced ? 0.329 * Math.sin(t * 3.41) : 0;
  });
}

function lamps(scene: T.Scene, p: Paint, i: number) {
  const { b } = p;
  const shade = new Paint();
  for (let j = 0; j < 9; j++) {
    const x = (j % 3 - 1) * 1.053 + ((Math.floor(j / 3) - 1) * 0.271);
    const y = Math.floor(j / 3) * 0.463 + 0.31;
    b.box(0.012, 1.72 - y, 0.012, ink, [x, (1.72 + y) / 2, 0.077]);
    for (const s of side) b.cyl(0.11, 0.125, 0.055, brass, [x, y + s * 0.153, 0.077], undefined, 7);
    b.cyl(0.102, 0.09, 0.291, '#8b542c', [x, y, 0.077], undefined, 7);
    shade.l.cyl(0.119, 0.102, 0.28, ['#ffb453', '#ff8461', '#ffe09e'][j % 3], [x, y, 0.077], undefined, 8, 2.32);
  }
  const light = shade.finish();
  p.group.add(light);
  wind(scene, (_, pass) => { light.visible = pass.served.has(i === 15 ? 4 : 3); });
}

function wharf(p: Paint, office: boolean) {
  const { b, l } = p;
  b.lathe([[0.34, 0], [0.46, 0.288], [0.464, 0.35]], wood, [-0.37, 0.019, 0], undefined, 12);
  b.box(1.761, 0.181, 0.393, office ? jade : cherry, [-0.31, 0.238, 0.056]);
  b.box(1.921, 0.053, 0.417, brass, [-0.31, 0.329, 0.052]);
  b.box(0.031, 1.312, 0.036, brass, [-0.419, 0.956, 0.039]);
  for (const s of side) {
    const shape = new T.Shape();
    shape.moveTo(-0.419 + s * 0.054, 0.456);
    shape.lineTo(-0.419 + s * 0.703, 0.456);
    shape.quadraticCurveTo(-0.419 + s * 0.59, 0.838, -0.419 + s * 0.054, s < 0 ? 1.4 : 1.541);
    shape.closePath();
    b.extrude(shape, 0.028, s < 0 ? rust : '#ffe09d', [0, 0, 0.083], undefined, 0, 4);
  }
  for (let j = 0; j < 6; j++) l.cyl(0.031, 0.031, 0.044, gold, [-0.97 + 0.262 * j, 0.224, 0.258], [half, 0, 0], 8);
  b.add(new T.TorusGeometry(0.362, 0.087, 5, 16), rust, [1, 0.467, 0.118]);
  for (let j = 0; j < 4; j++) {
    const a = j * half + 0.54;
    b.box(0.121, 0.171, 0.178, milk, [1 + Math.sin(a) * 0.363, 0.467 + Math.cos(a) * 0.363, 0.118], [0, 0, -a]);
  }
}

function kitchen(scene: T.Scene, p: Paint, tea: boolean, index: number) {
  const { b, l } = p;
  const rise = steam(p.group, tea ? 0.89 : 0.013, tea ? 0.942 : 0.746, 0.124, tea ? 0.344 : 0.481, index);
  wind(scene, (t, _, reduced) => rise(reduced ? 0 : t));
  b.lathe([[0.281, 0], [0.465, 0.135], [0.52, 0.421], [0.473, 0.717]],
    tea ? '#7da494' : copper, [-0.117, 0.014, -0.037], undefined, 14);
  b.cyl(0.5, 0.54, 0.057, brass, [-0.117, 0.73, -0.037], undefined, 14);
  if (tea) {
    b.cyl(0.15, 0.52, 0.154, '#d29150', [-0.117, 0.827, -0.037]);
    b.ball(0.094, wood, [-0.117, 0.946, -0.037], 1, 7);
    curve(b, [[0.321, 0.303, 0], [0.598, 0.497, 0], [0.75, 0.883, 0], [0.903, 0.92, 0]], 0.082, brass, 6);
    b.add(new T.TorusGeometry(0.268, 0.051, 6, 12), brass, [-0.644, 0.593, 0]);
  } else {
    l.cyl(0.476, 0.476, 0.039, '#ffa33b', [-0.117, 0.761, -0.037], undefined, 14, 1.47);
    beam(b, [-0.012, 0.511, 0.046], [0.239, 1.328, -0.077], 0.044, wood);
    b.ball(0.121, wood, [0.24, 1.33, -0.077], [0.724, 1.34, 0.49], 7);
    for (const s of side) b.add(new T.TorusGeometry(0.16, 0.037, 5, 12), brass, [-0.117 + s * 0.53, 0.547, 0]);
  }
  for (const s of side) for (let j = 0; j < 3; j++) {
    const x = s * (1.143 + 0.019 * j);
    if (index === 17 || index === 2 && s > 0) continue;
    b.cyl(0.221, 0.144, 0.176, j % 2 ? jade : '#e9c689', [x, j * 0.114 + 0.099, 0.131], undefined, 10);
    b.cyl(0.223, 0.227, 0.026, brass, [x, j * 0.114 + 0.181, 0.131], undefined, 10);
  }
}

function darkroom(p: Paint) {
  const { b, l } = p;
  const cards = new Panels(), atlas = shopSheets();
  for (let j = -1; j <= 1; j++) {
    const x = j * 0.606;
    beam(b, [x, 0, j ? 0.225 : -0.35], [0, 0.607, -0.063], 0.046, brass);
  }
  b.box(1.07, 0.583, 0.59, cherry, [0, 0.857, -0.106]);
  b.box(0.95, 0.497, 0.611, coal, [0, 0.854, -0.106]);
  for (let k = 0; k < 4; k++) b.box(0.647 - 0.041 * k, 0.557 - 0.031 * k, 0.06,
    k % 2 ? coal : '#584045', [0, 0.83, 0.209 + 0.051 * k]);
  b.cyl(0.19, 0.177, 0.13, brass, [0, 0.853, 0.392], [half, 0, 0], 14);
  b.cyl(0.153, 0.156, 0.067, '#092635', [0, 0.853, 0.461], [half, 0, 0], 14);
  l.ball(0.031, '#77ced8', [0.064, 0.906, 0.495], 1, 6);
  for (const s of side) {
    for (let j = 0; j < 3; j++) {
      const x = s * (0.75 + j * 0.271), y = 1.119 + j * 0.098;
      b.box(0.237, 0.281, 0.023, milk, [x, y, 0.123], [0, 0, j * 0.113 * s]);
      b.box(0.199, 0.194, 0.014, '#36525a', [x, y + 0.024, 0.14], [0, 0, j * 0.113 * s]);
      const a = j * 0.113 * s;
      const corner = (d: number, e: number): XYZ => [x + 0.094 * d * Math.cos(a) - 0.088 * e * Math.sin(a),
        y + 0.025 + 0.094 * d * Math.sin(a) + 0.088 * e * Math.cos(a), 0.158];
      cards.quad(corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1), '#fce3c1',
        atlas.print(j * 3 + (s > 0 ? 0 : 2)));
      b.box(0.04, 0.091, 0.042, wood, [x, y + 0.14, 0.131]);
      b.cyl(0.089, 0.086, 0.37, j % 2 ? copper : ink, [x, 0.19, 0.122], undefined, 7);
      b.cyl(0.089, 0.091, 0.045, brass, [x, 0.342, 0.122], undefined, 7);
    }
    beam(b, [s * 0.47, 1.153, 0.118], [s * 1.567, 1.578, 0.118], 0.011, wood);
  }
  cards.hang(p.group, atlas.enamel);
}

function hatstand(p: Paint, index: number) {
  const { b } = p;
  for (let j = 0; j < 5; j++) {
    if (index === 0 && (j === 2 || j === 1)) continue;
    const x = (j - 2) * (index === 0 ? .695 : .592), h = [0.33, 0.75, 0.53, 0.95, 0.495][j];
    const dye = [moss, cherry, ink, '#70324a', copper][j];
    b.cyl(0.076, 0.195, 0.095, wood, [x, 0.05, 0.06], undefined, 8);
    b.cyl(0.046, 0.057, h, brass, [x, h * 0.5, 0.06], undefined, 8);
    b.cyl(0.309, 0.329, 0.047, dye, [x, h, 0.06]);
    b.cyl(0.188, 0.216, 0.287, dye, [x, h + 0.132, 0.063]);
    b.cyl(0.214, 0.216, 0.069, gold, [x, h + 0.063, 0.066]);
    if (j % 2) b.add(new T.SphereGeometry(0.085, 6, 4), milk, [x - 0.239, h + 0.298, 0.127], [0, 0, 0.39], [0.68, 3.33, 0.293]);
  }
}

function shipping(p: Paint, rng: Rng, mail: boolean, index: number) {
  const { b } = p;
  for (let j = -2; j <= 2; j++) {
    const x = j * 0.593;
    const layers = (index === 19 || index === 21) && Math.abs(j) <= 1 ? Number(j !== 0) : (j % 2 ? 2 : 3);
    for (let k = 0; k < layers; k++) {
      const h = 0.279 * k;
      const colour = mail ? rng.pick(['#a96c39', '#dd9d57', '#be7136']) : rng.pick([moss, cherry, wood, ink]);
      b.box(0.529, 0.277, 0.416, colour, [x, h + 0.139, 0.079]);
      b.box(0.529, 0.023, 0.423, mail ? milk : brass, [x, h + 0.155, 0.079]);
      for (const s of side) b.box(0.032, 0.281, 0.425, mail ? milk : wood, [x + s * 0.173, h + 0.137, 0.079]);
      b.box(0.12, 0.089, 0.027, mail ? milk : brass, [x, h + 0.144, 0.293], [0, 0, mail ? 0.12 : 0]);
      if (mail) b.box(0.03, 0.034, 0.012, rust, [x + 0.034, h + 0.163, 0.314]);
    }
  }
}

function stage(p: Paint, index: number) {
  const { b, l } = p;
  b.box(1.533, 0.33, 0.706, cherry, [0, 0.17, -0.05]);
  for (const y of [0.051, 0.333]) b.box(1.581, 0.044, 0.753, brass, [0, y, -0.05]);
  b.cyl(0.436, 0.449, 0.055, coal, [0, 0.377, -0.057], undefined, 18);
  b.cyl(0.119, 0.121, 0.044, gold, [0, 0.396, -0.054]);
  curve(b, [[-0.561, 0.33, -0.189], [-0.579, 1.081, -0.169], [-0.313, 1.093, -0.037]], 0.066, brass, 8);
  b.lathe([[0.067, 0], [0.106, 0.141], [0.259, 0.279], [0.483, 0.423], [0.471, 0.436], [0.21, 0.28], [0.06, 0.141]],
    '#ebaf55', [-0.324, 1.073, -0.121], [1.317, 0, -0.727], 12);
  for (const s of side) {
    const start = index === 14 && s > 0 ? 3.455 : 1.033;
    for (let i = 0; i < 4; i++) {
      const x = s * (start + i * 0.145);
      b.cyl(0.114, 0.108, 1.799, i % 2 ? '#862833' : '#9e3430', [x, 0.843, -0.11], undefined, 8);
      b.cyl(0.114, 0.116, 0.088, brass, [x, 0.551, -0.108], undefined, 8);
    }
    star(l, [s * (start + .177), 0.986, 0.034], 0.187, gold, 1.21);
  }
}

function paper(p: Paint, rng: Rng, index: number) {
  const { b } = p;
  const images = new Panels(), atlas = shopSheets();
  const edition = index === 6 ? 1 : 2;
  for (let j = -1; j <= 1; j++) {
    const x = j * 0.997;
    for (let i = 0; i < (!j && index === 6 ? 3 : 5); i++) {
      const h = 0.087 * i;
      b.box(0.765, 0.079, 0.321, rng.pick([cherry, moss, copper]), [x, h + 0.041, 0.073]);
      b.box(0.69, 0.049, 0.35, milk, [x, h + 0.041, 0.073]);
    }
    if (!j && index === 6) continue;
    const h = 0.931 + (j ? -0.053 : 0.092);
    b.box(0.766, h, 0.15, wood, [x, h / 2 + 0.438, -0.118]);
    b.box(0.694, h - 0.069, 0.156, '#f5d597', [x, h / 2 + 0.438, -0.11]);
    b.box(0.593, h * 0.507, 0.047, '#633728', [x, h * 0.623 + 0.438, -0.027]);
    images.front(x, h * 0.623 + 0.438, 0.004, 0.557, h * 0.461, '#fff1d9', atlas.print((j + 1) * 3 + edition));
    for (const y of [0.582, 0.649]) b.box(y > 0.6 ? 0.432 : 0.261, 0.018, 0.026, wood, [x, y, -0.025]);
  }
  images.hang(p.group, atlas.enamel);
}

function stamps(p: Paint) {
  const { b } = p;
  const sheet = new Panels(), atlas = shopSheets();
  for (const d of side) {
    const x = d * 0.624;
    b.box(1.233, 1.237, 0.218, cherry, [x, 0.715, 0.056]);
    b.box(1.141, 1.158, 0.092, '#3d252b', [x, 0.716, 0.154]);
    for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
      const u = x + j * 0.337, y = 0.723 + k * 0.337;
      b.box(0.312, 0.293, 0.055, '#f3d291', [u, y, 0.212]);
      sheet.front(u, y + 0.021, 0.242, 0.257, 0.185, '#fff2cb', atlas.print(4 + j * d + k * 3));
      b.box(0.122, 0.017, 0.023, cherry, [u, y - 0.106, 0.241]);
    }
    for (let k = 0; k < 2; k++) {
      const h = k * 0.553;
      b.cyl(0.114, 0.116, 0.518, k ? jade : '#a9482b', [d * 1.413, h + 0.264, 0.081], undefined, 8);
      b.cyl(0.117, 0.121, 0.053, brass, [d * 1.413, h + 0.476, 0.081], undefined, 8);
    }
  }
  b.box(2.544, 0.138, 0.418, wood, [0, 0.067, 0.082]);
  b.box(0.069, 1.232, 0.087, brass, [0, 0.715, 0.219]);
  sheet.hang(p.group, atlas.enamel);
}

export function display(scene: T.Scene, shop: T.Group, index: number, x: number, width = 1) {
  const p = new Paint();
  const rng = new Rng(1311 + index);
  switch (trades[index]) {
    case 'bakery': baker(scene, p); break;
    case 'time': timepieces(scene, p); break;
    case 'office': case 'wharf': case 'chandler': wharf(p, index === 13); break;
    case 'oil': case 'lights': lamps(scene, p, index); break;
    case 'tea': case 'soup': case 'kettle': case 'silver': kitchen(scene, p, [2, 8, 18].includes(index), index); break;
    case 'photo': darkroom(p); break;
    case 'milliner': case 'coats': hatstand(p, index); break;
    case 'stamps': stamps(p); break;
    case 'mail': case 'lost': case 'parcels': case 'cases':
      shipping(p, rng, [19, 25].includes(index), index); break;
    case 'stage': case 'dancing': stage(p, index); break;
    case 'cards': break; // Each driver's own prints hang in the two racks.
    case 'press': case 'moon': paper(p, rng, index); break;
    case 'parasols':
      for (let i = -2; i <= 2; i++) {
        const xx = i * 0.531;
        p.b.cyl(0.025, 0.026, 1.47, brass, [xx, 0.762, 0.081], undefined, 7);
        p.b.cyl(0.217, 0.035, 1.012, [cherry, moss, copper, ink, wood][i + 2], [xx, 0.567, 0.081], undefined, 7);
        p.b.add(new T.TorusGeometry(0.115, 0.031, 5, 9, PI * 1.24), brass, [xx + 0.115, 1.415, 0.081]);
        p.b.cyl(0.146, 0.139, 0.045, brass, [xx, 0.596, 0.081], undefined, 7);
      }
      break;
    default:
      for (let j = -6; j <= 6; j++) if (Math.abs(j) >= 5)
        bottle(p, j * 0.309, 0, j % 2 ? 0.074 : 0.203, rng.range(0.46, 0.812), rng.pick([rust, moss, ink, wood]));
  }
  const counter = furnish(p, index).finish();
  counter.position.set(x, 0.654, 0);
  counter.scale.x = width;
  nearby(shop, counter, 31, [x, 1.34, 0.27]);
}
