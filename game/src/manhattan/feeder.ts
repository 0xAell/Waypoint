import * as T from 'three';
import { Builder, canvasTexture, glow, matte } from '../core/builder';
import { TrafficModel } from '../world/trafficModel';
import { rail, nearby } from '../world/craft';
import type { Shuttle } from './shuttle';
import type { CarState } from './flow';
import { smooth } from '../core/math';

type XYZ = [number, number, number];
const gasket = '#19242b',
  navy = '#153c53',
  sea = '#14867e',
  cream = '#ece8d8',
  yellow = '#ffd167',
  trim = '#829295',
  rubber = '#171c21';
const interior = new T.MeshLambertMaterial({ vertexColors: true, emissive: '#000000' });
const pane = new T.MeshPhongMaterial({
  color: '#54768a',
  transparent: true,
  depthWrite: false,
  opacity: 0.34,
  shininess: 63,
  specular: '#adcbd7',
  side: T.DoubleSide,
});
const axles = [-1.61, 2.27];
const quarter = Math.PI / 2;

function motorBody() {
  const b = new Builder('indexed'),
    lamps = new Builder('indexed'),
    glass = new Builder('indexed');
  // Roll-under ramp, low floor, raised wheel housings, insulated tail.
  b.box(1.54, 0.15, 7.14, gasket, [0, 0.292, 0]);
  b.box(2.22, 0.1, 3.03, navy, [0, 0.351, 0.31]);
  b.box(2.22, 0.1, 1.42, navy, [0, 0.351, -2.828]);
  b.box(2.23, 0.15, 6.92, cream, [0, 2.721, 0]);
  b.box(2.14, 0.164, 7.05, cream, [0, 2.697, 0]);
  b.box(2.27, 0.13, 6.87, cream, [0, 2.669, 0]);
  b.box(2.23, 0.099, 6.96, sea, [0, 2.574, 0]);
  b.box(1.88, 0.065, 6.87, gasket, [0, 2.495, 0]);
  // HVAC and cooling stack
  b.box(1.69, 0.154, 2.94, trim, [0, 2.855, 0.31]);
  b.box(1.62, 0.137, 2.88, cream, [0, 2.924, 0.31]);
  b.box(1.28, 0.071, 0.74, trim, [0, 2.819, -2.222]);
  for (const z of [-0.57, 0.36, 1.24]) {
    b.cyl(0.372, 0.372, 0.029, gasket, [0, 2.997, z], undefined, 16);
    for (let a = 0; a < 6; a++) b.box(0.033, 0.023, 0.707, trim, [0, 3.013, z], [0, (a * Math.PI) / 6, 0]);
    b.cyl(0.082, 0.084, 0.044, trim, [0, 3.021, z], undefined, 10);
  }
  for (const s of [-1, 1]) {
    const x = s * 1.11;
    const from = s > 0 ? -2.16 : -3.45;
    const to = 3.48;
    const side = (a: number, e: number, y: number, h: number, col: string, w = 0.069, t = 0) =>
      b.box(w, h, e - a, col, [x + t * s, y, (a + e) / 2]);
    side(from, to, 0.985, 0.326, cream);
    side(from, to, 1.146, 0.082, sea, 0.074);
    side(from, to, 1.198, 0.028, yellow);
    side(from, to, 1.239, 0.056, gasket);
    side(-3.46, to, 2.418, 0.202, gasket);
    side(-3.46, to, 2.526, 0.078, cream);
    for (const [a, e] of [
      [from, -2.1],
      [-1.116, 1.772],
      [2.761, to],
    ]) {
      if (e <= a) continue;
      side(a, e, 0.616, 0.451, sea);
      side(a, e, 0.337, 0.169, navy, 0.075);
      side(a, e, 0.571, 0.026, yellow, 0.08);
    }
    for (const z of axles) {
      b.box(0.46, 0.575, 0.972, gasket, [s * 0.872, 0.639, z]);
      // Form a single wheel arch from a vertical wing. The curved
      // return strips below follow its tangent, even at the shoulders.
      const wing = new T.Shape();
      wing.moveTo(-0.496, 0.254);
      wing.lineTo(-0.496, 0.825);
      wing.lineTo(0.496, 0.825);
      wing.lineTo(0.496, 0.254);
      wing.lineTo(0.456, 0.254);
      wing.lineTo(0.456, 0.399);
      wing.absarc(0, 0.399, 0.456, 0, Math.PI, false);
      wing.lineTo(-0.456, 0.254);
      wing.closePath();
      b.extrude(wing, 0.038, sea, [x - 0.019, 0, z], [0, quarter, 0], 0, 10);
      for (let j = 0; j < 13; j++) {
        const a = ((j + 0.5) * Math.PI) / 13;
        b.box(
          0.075,
          0.069,
          0.129,
          navy,
          [x, 0.399 + 0.476 * Math.sin(a), z + 0.476 * Math.cos(a)],
          [quarter - a, 0, 0],
        );
      }
    }
    // Narrow fabric pillars between the main lights, with separate vents.
    const bays = s > 0 ? [from, -1.08, 0.02, 1.11, 2.22, 3.292] : [from, -2.16, -1.08, 0.02, 1.11, 2.22, 3.292];
    for (const [j, z] of bays.entries()) {
      side(z - 0.045, z + 0.045, 1.796, 1.147, gasket);
      const e = bays[j + 1];
      if (e === undefined) continue;
      const centre = (z + e) * 0.5;
      glass.box(0.012, 1.073, e - z - 0.076, '#ffffff', [1.121 * s, 1.786, centre]);
      side(z, e, 2.098, 0.036, gasket, 0.035, 0.017);
      side(centre - 0.019, centre + 0.019, 2.227, 0.248, gasket, 0.035, 0.017);
      if (j % 2) side(z + 0.141, e - 0.128, 2.204, 0.026, trim, 0.043, 0.023);
    }
    side(3.302, 3.486, 1.797, 1.176, cream);
    side(2.939, 3.478, 0.956, 0.39, gasket, 0.041, 0.022);
    for (let j = 0; j < 8; j++) side(2.944, 3.469, 0.798 + j * 0.043, 0.02, trim, 0.031, 0.032);
    for (const z of [-2.28, -0.71, 0.84, 3.31])
      if (z > from) lamps.box(0.043, 0.046, 0.123, '#e58a23', [1.144 * s, 0.703, z]);
    for (const z of [-0.89, 0.111, 1.091]) {
      side(z, z + 0.014, 0.659, 0.495, navy, 0.02, 0.031);
      side(z + 0.038, z + 0.145, 0.749, 0.031, trim, 0.023, 0.036);
    }
    b.box(0.106, 2.255, 0.164, cream, [x * 0.978, 1.429, -3.389]);
    b.box(0.089, 1.475, 0.116, gasket, [x * 0.946, 1.715, -3.481]);
    b.box(0.124, 2.268, 0.182, cream, [x * 0.975, 1.418, 3.442]);
    const arm: XYZ = [1.319 * s, 2.238, -3.701];
    rail(b, [s * 1.016, 2.337, -3.406], arm, 0.034, gasket, true);
    rail(b, arm, [s * 1.319, 1.981, -3.701], 0.03, gasket, true);
    b.box(0.206, 0.406, 0.095, gasket, [1.302 * s, 1.816, -3.689], [0, s * -0.335, 0]);
    b.box(0.168, 0.35, 0.022, trim, [1.302 * s, 1.816, -3.636], [0.028, s * -0.335, 0]);
  }
  // Front cap and raked windscreen
  b.box(2.192, 0.721, 0.119, cream, [0, 0.633, -3.514]);
  b.box(2.062, 0.376, 0.115, gasket, [0, 2.399, -3.455]);
  b.box(2.143, 0.079, 0.135, cream, [0, 2.61, -3.454]);
  b.box(2.156, 0.154, 0.138, gasket, [0, 1.037, -3.519]);
  b.box(2.143, 0.095, 0.076, sea, [0, 0.889, -3.585]);
  b.box(2.28, 0.174, 0.212, navy, [0, 0.396, -3.55]);
  b.box(1.25, 0.053, 0.067, trim, [0, 0.425, -3.637]);
  b.box(2.156, 0.165, 0.13, rubber, [0, 0.271, -3.543]);
  glass.box(2.041, 1.143, 0.024, '#ffffff', [0, 1.654, -3.515], [0.074, 0, 0]);
  b.box(0.063, 1.167, 0.06, gasket, [0, 1.664, -3.52], [0.074, 0, 0]);
  b.box(0.457, 0.156, 0.026, yellow, [0, 0.409, -3.665]);
  b.box(1.232, 0.185, 0.042, navy, [0, 0.617, -3.581]);
  for (let j = 0; j < 3; j++) b.box(1.211, 0.015, 0.026, trim, [0, 0.554 + j * 0.055, -3.605]);
  // Rear body and top engine hatches
  b.box(2.229, 2.32, 0.167, cream, [0, 1.409, 3.469]);
  b.box(2.148, 1.213, 0.074, navy, [0, 1.96, 3.55]);
  b.box(1.974, 0.714, 0.018, '#253942', [0, 1.784, 3.605]);
  b.box(1.895, 0.463, 0.093, sea, [0, 0.925, 3.537]);
  b.box(2.27, 0.228, 0.218, gasket, [0, 0.349, 3.523]);
  b.box(0.45, 0.155, 0.035, yellow, [0, 0.348, 3.632]);
  for (let j = 0; j < 6; j++) b.box(1.254, 0.023, 0.031, navy, [0, 0.782 + j * 0.057, 3.578]);
  for (const s of [-1, 1]) {
    for (const y of [0.612, 0.722]) lamps.box(0.238, 0.066, 0.045, '#fff2c2', [s * 0.877, y, -3.583]);
    lamps.box(0.055, 0.173, 0.051, '#ff9520', [s * 1.049, 0.666, -3.587]);
    b.box(0.167, 0.653, 0.069, gasket, [s * 0.98, 0.814, 3.583]);
    for (let i = 0; i < 4; i++)
      lamps.box(0.122, 0.105, 0.03, i === 3 ? '#ff9f39' : i === 0 ? '#ffd8a5' : '#c41a24', [
        s * 0.98,
        0.6 + 0.139 * i,
        3.631,
      ]);
    for (const z of [-3.523, 3.549])
      for (const x of [0.189, 0.42, 0.963])
        lamps.box(0.087, 0.041, 0.037, z > 0 ? '#ee3831' : '#efa137', [s * x, 2.63, z]);
    rail(b, [s * 0.27, 1.114, -3.603], [s * 0.591, 1.219, -3.588], 0.014, gasket);
    rail(b, [s * 0.478, 1.162, -3.595], [s * 0.953, 1.386, -3.575], 0.019, gasket);
  }
  return { b, lamps, glass };
}

const jackets = ['#994236', '#3e5961', '#376177', '#85513d', '#847464', '#784e67'];
const faces = ['#774036', '#b8744d', '#dfa881', '#a2613e', '#f0b68b'];
function sitter(b: Builder, x: number, y: number, z: number, id: number, atWheel = false) {
  const ink = atWheel ? navy : jackets[id % jackets.length],
    skin = faces[id % faces.length],
    hair = ['#321f1c', '#403027', '#a69b85', '#1c161b'][id % 4];
  const a = y + 0.68;
  b.cyl(0.145, 0.19, 0.463, ink, [x, y + 0.273, z], [0.109, 0, 0], 8);
  b.ball(0.169, ink, [x, y + 0.447, z + 0.013], [1.31, 0.56, 0.831], 8);
  b.cyl(0.067, 0.083, 0.14, skin, [x, a - 0.169, z], undefined, 8);
  b.ball(0.112, skin, [x, a - 0.012, z], [0.88, 1.27, 1], 9);
  b.ball(0.091, skin, [x, a - 0.072, z - 0.023], [0.82, 0.846, 1.04], 8);
  b.ball(0.111, hair, [x, a + 0.055, z + 0.019], [0.98, 0.842, 1.018], 8);
  b.ball(0.095, hair, [x, a, z + 0.068], [0.99, 1.29, 0.695], 8);
  b.ball(0.071, hair, [x - 0.034, a + 0.081, z - 0.041], [0.974, 0.675, 0.827], 8);
  if (id % 3 === 0 && !atWheel) b.ball(0.106, hair, [x, a - 0.1, z + 0.093], [1.05, 1.38, 0.77], 7);
  b.ball(0.018, skin, [x, a - 0.03, z - 0.106], [0.88, 1.24, 1], 6);
  b.box(0.054, 0.009, 0.017, hair, [x, a - 0.073, z - 0.107]);
  b.cyl(0.097, 0.122, 0.052, atWheel ? cream : navy, [x, a - 0.182, z], undefined, 8);
  if (atWheel) {
    b.cyl(0.119, 0.11, 0.065, navy, [x, a + 0.124, z], undefined, 12);
    b.ball(0.104, navy, [x, a + 0.096, z - 0.088], [1, 0.115, 0.716], 8);
    b.box(0.051, 0.033, 0.025, yellow, [x, a + 0.131, z - 0.103]);
  }
  for (const s of [-1, 1]) {
    b.ball(0.019, hair, [x + s * 0.037, a - 0.008, z - 0.103], [0.721, 0.498, 0.44], 6);
    b.box(0.04, 0.008, 0.014, hair, [x + s * 0.038, a + 0.016, z - 0.105], [0, 0, s * -0.19]);
    b.ball(0.019, skin, [x + s * 0.095, a - 0.025, z], [0.76, 1.77, 0.91], 6);
    const elbow: XYZ = [x + s * 0.219, y + 0.193, z - 0.065];
    const hand: XYZ = atWheel ? [x + s * 0.155, y + 0.413, z - 0.344] : [x + s * 0.119, y + 0.151, z - 0.265];
    rail(b, [x + s * 0.167, y + 0.453, z + 0.035], elbow, 0.069, ink, true);
    rail(b, elbow, hand, 0.05, ink, true);
    b.ball(0.052, skin, hand, [0.73, 0.854, 1.09], 7);
    rail(b, [x + s * 0.094, y + 0.045, z + 0.047], [x + s * 0.115, y + 0.051, z - 0.352], 0.077, gasket, true);
    rail(b, [x + s * 0.115, y + 0.052, z - 0.352], [x + s * 0.117, y - 0.317, z - 0.366], 0.064, gasket, true);
    b.box(0.126, 0.084, 0.226, rubber, [x + s * 0.117, y - 0.323, z - 0.409]);
  }
}
function coachCabin(number: number) {
  const b = new Builder('indexed');
  const seat = (x: number, y: number, z: number) => {
    b.box(0.424, 0.104, 0.403, navy, [x, y - 0.031, z - 0.099]);
    b.box(0.427, 0.61, 0.072, sea, [x, y + 0.26, z + 0.147], [0.081, 0, 0]);
    b.box(0.46, 0.078, 0.091, gasket, [x, y + 0.568, z + 0.174]);
    b.cyl(0.043, 0.049, 0.36, gasket, [x, y - 0.18, z - 0.015], undefined, 7);
  };
  // Twelve seats. Over each wheel box the deck rises by a single step.
  b.box(2.192, 0.07, 6.451, trim, [0, 0.411, 0.184]);
  for (const s of [-1, 1]) {
    b.box(0.644, 0.26, 1.54, navy, [s * 0.74, 0.565, 2.435]);
    b.box(0.83, 0.255, 1.268, navy, [s * 0.66, 0.57, -1.584]);
    for (let n = 0; n < 6; n++) {
      const z = -1.69 + n * 0.887;
      const x = s * 0.748;
      const id = number + n + (s + 1) * 2;
      const y = n === 0 || n >= 4 ? 1.111 : 0.872;
      seat(x, y, z);
      if (id % 3 !== 1 && n !== 1) sitter(b, x, y, z, id);
      if (n % 2 === 0) rail(b, [s * 0.46, y - 0.048, z + 0.174], [s * 0.46, 2.453, z + 0.174], 0.022, yellow, true);
    }
    rail(b, [s * 0.461, 2.227, -2.25], [s * 0.461, 2.227, 3.137], 0.022, yellow, true);
    b.box(0.069, 0.026, 5.296, cream, [s * 0.21, 2.447, 0.414]);
  }
  seat(-0.566, 0.936, -2.681);
  sitter(b, -0.566, 0.936, -2.681, number + 3, true);
  b.torus(0.193, 0.021, rubber, [-0.566, 1.232, -3.025], [1.07, 0, 0]);
  rail(b, [-0.566, 0.742, -3.116], [-0.566, 1.231, -3.031], 0.046, gasket, true);
  b.box(1.171, 0.219, 0.374, navy, [-0.405, 1.001, -3.306], [0.123, 0, 0]);
  b.box(0.256, 0.186, 0.039, gasket, [-0.13, 1.178, -3.333], [-0.32, -0.411, 0]);
  b.box(0.176, 0.143, 0.03, '#80acba', [-0.12, 1.181, -3.299], [-0.32, -0.411, 0]);
  b.box(0.231, 0.815, 0.241, navy, [0.423, 0.812, -3.252]);
  b.box(0.208, 0.114, 0.253, trim, [0.423, 1.24, -3.252]);
  rail(b, [0.385, 0.404, -2.208], [0.385, 2.447, -2.208], 0.029, yellow, true);
  rail(b, [0.389, 1.164, -2.213], [1.085, 1.164, -2.213], 0.023, yellow, true);
  b.box(0.544, 0.018, 1.029, gasket, [0.786, 0.427, -2.773]);
  b.box(0.092, 0.028, 1.067, yellow, [1.051, 0.449, -2.773]);
  return b.mesh(interior, false);
}

function wheelset() {
  const b = new Builder('indexed');
  b.cyl(0.415, 0.415, 0.247, rubber, undefined, [0, 0, quarter], 26);
  b.cyl(0.354, 0.354, 0.259, gasket, undefined, [0, 0, quarter], 20);
  b.cyl(0.267, 0.267, 0.267, trim, undefined, [0, 0, quarter], 19);
  b.cyl(0.207, 0.207, 0.273, '#374145', undefined, [0, 0, quarter], 18);
  b.cyl(0.147, 0.147, 0.286, '#b5b7ac', undefined, [0, 0, quarter], 16);
  b.cyl(0.072, 0.072, 0.31, navy, undefined, [0, 0, quarter], 9);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    b.box(0.284, 0.108, 0.058, '#bcc2b9', [0, 0.207 * Math.cos(a), 0.207 * Math.sin(a)], [a, 0, 0]);
    b.cyl(0.017, 0.017, 0.305, trim, [0, 0.109 * Math.cos(a), 0.109 * Math.sin(a)], [0, 0, quarter], 6);
  }
  const tyre = new T.InstancedMesh(b.geometry(), matte, 4);
  tyre.frustumCulled = false;
  return tyre;
}

function serviceSign(number: number) {
  const map = canvasTexture(512, 76, (g, w, h) => {
    g.fillStyle = '#171e20';
    g.fillRect(0, 0, w, h);
    g.textBaseline = 'middle';
    g.font = 'bold 58px sans-serif';
    g.fillStyle = '#ffbf45';
    g.fillText('L' + number, 13, 40, 122);
    g.font = 'bold 37px sans-serif';
    g.fillText('5 AV  •  PARK AV', 161, 40, 329);
    g.fillStyle = '#110f0e55';
    for (let x = 0; x <= w; x += 4) g.fillRect(x, 0, 0.8, h);
    for (let y = 0; y <= h; y += 4) g.fillRect(0, y, w, 0.8);
  });
  const mat = new T.MeshBasicMaterial({ map });
  const board = new T.Group();
  const plate = (w: number, x: number, y: number, z: number, angle: number) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, (w * 76) / 512), mat);
    m.position.set(x, y, z);
    m.rotation.y = angle;
    board.add(m);
  };
  plate(1.939, 0, 2.397, -3.524, Math.PI);
  plate(1.453, 0, 2.31, 3.594, 0);
  plate(1.331, 1.153, 2.414, -1.411, quarter);
  return {
    board,
    release: () => {
      mat.dispose();
      map.dispose();
    },
  };
}
function panels(parent: T.Group) {
  const door: T.Mesh[] = [];
  for (const s of [-1, 1]) {
    const b = new Builder('indexed');
    const t = -s * 0.277;
    b.box(0.055, 1.898, 0.041, gasket, [0, 0, t * 2]);
    b.box(0.054, 1.898, 0.044, gasket);
    for (const y of [-0.896, 0.896, 0.051]) b.box(0.048, 0.109, 0.546, navy, [0, y, t]);
    rail(b, [-0.06, -0.566, t], [-0.06, 0.544, t], 0.019, yellow, true);
    const m = b.mesh();
    // Two front leaves fold back inside the entrance.
    m.position.set(1.103, 1.366, -2.798 + s * 0.554);
    parent.add(m);
    door.push(m);
  }
  return door;
}

const part = new T.Object3D();
export class Feeder extends TrafficModel {
  private readonly hubs = wheelset();
  private readonly door = panels(this);
  private readonly signs;
  private readonly lights: T.Mesh[] = [];
  constructor(link: Shuttle, pool: T.Mesh, foot: T.Mesh) {
    const { b, lamps, glass } = motorBody();
    super('shuttle', b, lamps, pool, foot, []);
    this.name = 'Crosstown · ' + link.north;
    this.signs = serviceSign(link.north);
    pool.position.z = -6.2;
    foot.scale.set(1.28, 1, 1.45);
    this.add(this.hubs, this.signs.board, glass.mesh(pane, false), nearby(69, coachCabin(link.north)));
    for (const s of [-1, 1]) {
      const light = new Builder('indexed');
      for (const z of [-3.619, 3.654])
        light.box(0.126, 0.103, 0.049, '#ffae33', [s * 1.021, z > 0 ? 1.017 : 0.674, z], undefined, 1.66);
      const part = light.mesh(glow, false);
      this.lights.push(part);
      this.add(part);
    }
  }
  pose(c: CarState, damaged: boolean, time: number, night: number) {
    interior.emissive.setRGB(0.096 * night, 0.071 * night, 0.043 * night);
    const door = damaged ? 0 : smooth(0, 1, c.shuttle!.door);
    this.userData.door = door;
    for (let i = 0; i < this.door.length; i++) {
      const p = this.door[i],
        s = i * 2 - 1;
      p.position.x = 1.103 - 0.121 * smooth(0, 0.24, door);
      p.rotation.y = s * 1.484 * door;
      this.lights[i].visible = !!(damaged || c.indicating === s) && Math.sin(time * 9.24) > 0;
    }
    let n = 0;
    for (const s of [-1, 1])
      for (const z of axles) {
        part.position.set(s * 0.971, 0.416, z);
        part.rotation.set(c.roll, z < 0 ? c.spin : 0, 0, 'YXZ');
        part.updateMatrix();
        this.hubs.setMatrixAt(n++, part.matrix);
      }
    this.hubs.instanceMatrix.needsUpdate = true;
    this.brakes(damaged || c.braking);
  }
  dispose() {
    this.hubs.dispose();
    this.signs.release();
  }
}
