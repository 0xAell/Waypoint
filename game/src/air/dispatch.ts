import * as T from 'three';
import { clamp, smooth, Rng, lerp } from '../core/math';
import { plate } from '../core/joinery';
import { Landscape } from '../core/scenery';
import {
  Paint,
  halo,
  pool,
  brass,
  iron,
  ink,
  milk,
  gold,
  beam,
  curve,
  half,
  sign,
  vec,
  type XYZ,
} from '../inside/art';
import { clockFace } from '../inside/station';
import { professor, babaYaga, mothman } from '../passengers/cast';
import type { Figure } from '../passengers/figure';
import { letters, type Flight } from './courier';
import { finish } from './assembly';
import { upperLanding } from './survey';
import { signal, trestle } from './trestle';
import { Planks } from './planks';
import { handcart, mailbags, parcels, valises } from './handcart';

const timber = '#91513b',
  stain = '#472735',
  green = '#17605e',
  wine = '#922536';
const sides = [-1, 1];
const floor = upperLanding.deck;
export const channel = upperLanding.channel;
const { sin } = Math;

// A baggage gallery above the departure pier. Cast columns divide
// the clerestory into bays and carry the scalloped canopy brackets.
function shed(side: number) {
  const p = new Paint(),
    { b, l } = p;
  const colour = side === 1 ? green : wine;
  const x0 = 15.041 * side;
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, c: string) =>
    b.box(w, h, d, c, [x0 + x * side, y, z]);
  const post = (x: number, y: number, z: number): XYZ => [x0 + x * side, y, z];
  box(2.74, 2.256, 6.017, 1.136, 4.553, 14.681, colour);
  for (const y of [0.264, 0.828, 3.058, 3.76, 4.316]) {
    box(2.109, y, 6.017, 0.211, 0.138, 14.698, ink);
    box(2.037, y + 0.041, 6.017, 0.147, 0.036, 14.706, brass);
  }
  for (let i = 0; i < 6; i++) {
    const z = -1.178 + i * 2.833;
    if (i !== 5) {
      l.box(0.083, 2.246, 2.591, '#ffc068', post(2.152, 2.092, z + 1.411), undefined, 1.336);
      for (let j = 1; j <= 3; j++) box(2.017, 2.061, z + j * 0.708, 0.168, 2.241, 0.049, ink);
      box(2.017, 2.57, z + 1.416, 0.167, 0.091, 2.831, ink);
      for (let j = 0; j < 5; j++) {
        box(2.031, 3.403, z + 0.33 + j * 0.529, 0.154, 0.132, 0.371, gold);
      }
    }
    for (const x of [1.995, -2.76]) {
      const c = x < 0 ? colour : ink;
      b.cyl(0.081, 0.132, 4.316, c, post(x, 2.158, z), undefined, 9);
      for (const y of [0.193, 0.536, 3.328, 3.956, 4.214])
        b.cyl(0.157, 0.17, 0.083, brass, post(x, y, z), undefined, 9);
      for (const d of sides) {
        if ((i === 0 && d === -1) || (i === 5 && d === 1)) continue;
        const tip = post(x, 4.112, z + 1.137 * d);
        beam(b, post(x, 3.407, z), tip, 0.058, ink);
        b.torus(0.172, 0.023, brass, post(x, 3.934, z + 0.303 * d), [0, half, 0]);
      }
    }
    beam(b, post(-2.765, 3.301, z), post(-1.528, 4.19, z), 0.077, colour);
    box(-0.173, 4.198, z, 6.45, 0.194, 0.172, ink);
  }
  for (const d of sides) {
    const x = -0.176 + d * 1.68;
    b.box(3.712, 0.174, 15.75, colour, post(x, 5.006, 5.914), [0, 0, -0.46 * d * side]);
    for (let i = 0; i <= 15; i++) {
      b.box(3.743, 0.211, 0.074, i % 5 ? ink : brass, post(x, 5.061, -1.861 + i * 1.043), [0, 0, -0.46 * d * side]);
    }
  }
  box(-0.176, 5.816, 5.914, 0.304, 0.176, 15.982, brass);
  box(-3.443, 4.206, 5.914, 0.237, 0.382, 15.727, ink);
  box(-3.565, 4.213, 5.914, 0.041, 0.097, 15.755, gold);
  for (let i = 0; i < 3; i++) {
    const z = 0.236 + i * 5.66;
    b.cyl(0.021, 0.021, 0.87, ink, post(-1.561, 3.843, z));
    b.cone(0.377, 0.259, brass, post(-1.561, 3.442, z));
    l.ball(0.177, milk, post(-1.561, 3.323, z), 1, 10, 2);
    halo(p.group, post(-1.561, 3.329, z), 1.76, '#ffcc66', 0.32);
  }
  return p.finish();
}

function departureBoard(p: Paint, d: number, planks: Planks) {
  const q = new Paint(),
    { b, l } = q;
  const w = 5.197;
  for (const x of [-2.339, 2.339]) {
    b.cyl(0.087, 0.132, 4.227, iron, [x, 2.109, 0]);
    b.cyl(0.213, 0.224, 0.076, ink, [x, 0.033, 0], undefined, 12);
    for (let j = 0; j < 6; j++) {
      const a = j * Math.PI / 3;
      b.cyl(0.024, 0.026, 0.039, brass, [x + 0.169 * sin(a), 0.079, 0.169 * Math.cos(a)], undefined, 6);
    }
    for (const y of [0.111, 1.222, 2.262, 3.414, 4.125]) b.cyl(0.137, 0.158, 0.111, brass, [x, y, 0]);
    beam(b, [x, 1.431, 0], [x * 0.706, 2.354, 0], 0.064, iron);
    b.cyl(0.159, 0.174, 0.093, ink, [x, 4.207, 0]);
    if (x * d > 0) {
      l.ball(0.141, milk, [x, 4.354, 0], [1, 1.29, 1], 9, 2.78);
      halo(q.group, [x, 4.351, 0.031], 1.71, gold, 0.483);
      b.cyl(0.063, 0.159, 0.174, ink, [x, 4.584, 0]);
    } else signal(q, d, x);
  }
  plate(b, w, 1.69, 0.313, 0.209, brass, [0, 3.037, 0.126]);
  plate(b, w - 0.089, 1.6, 0.279, 0.209, ink, [0, 3.037, 0.152]);
  const face = sign(q.group, {
    text: d < 0 ? 'ALDERWICK' : 'AIR MAIL',
    sub: d < 0 ? 'UPPER   LANDING' : ' ',
    w: w - 0.144,
    h: 1.538,
    pos: [0, 3.037, 0.305],
    bg: d < 0 ? '#123e49' : '#761f31',
    fg: '#fff3cd',
    light: 1.14,
  });
  const map = face.material.map!, canvas = map.image as HTMLCanvasElement;
  const c = canvas.getContext('2d')!, w0 = canvas.width, h = canvas.height;
  const enamel = c.createLinearGradient(0, 0, 0, h);
  enamel.addColorStop(0.029, '#fcf2b127');
  enamel.addColorStop(0.48, '#ffffff0a');
  enamel.addColorStop(0.52, '#3a123309');
  enamel.addColorStop(0.97, '#00141b2d');
  c.fillStyle = enamel;
  c.beginPath();
  c.roundRect(8, 8, w0 - 16, h - 16, 19);
  c.fill();
  for (const x of [21, w0 - 21]) {
    for (const y of [22, h - 22]) {
      c.beginPath();
      c.arc(x, y, 4.7, 0, Math.PI * 2);
      c.fillStyle = '#100d31';
      c.fill();
      c.beginPath();
      c.arc(x, y - 0.86, 3.93, 0, Math.PI * 2);
      c.fillStyle = '#eabb65';
      c.fill();
    }
  }
  if (d > 0) face.name = 'Route board';
  const board = q.finish();
  board.position.set(d < 0 ? -10.728 : 10.369, 0, -3.439);
  board.rotation.y = d < 0 ? 0.397 : -0.51;
  for (const x of [-2.339, 2.339]) {
    const at = board.localToWorld(vec(x, 0, 0));
    planks.shadow(at.x, at.z, 0.532, 0.463);
  }
  p.group.add(board);
}

function routeBoard(face: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>, i: number) {
  const map = face.material.map!, canvas = map.image as HTMLCanvasElement;
  const c = canvas.getContext('2d')!, w = canvas.width, h = canvas.height;
  const y = h * 0.783;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#391c2b';
  c.fillRect(50, y - 16, w - 100, 32);
  c.strokeStyle = '#dc925a';
  c.lineWidth = 1;
  c.strokeRect(50.5, y - 15.5, w - 101, 31);
  c.font = '700 22px "Overpass Mono",monospace';
  c.fillStyle = '#ffdd84';
  c.fillText('0' + (i + 1), 84, y + 1);
  c.fillStyle = '#ffebb2';
  c.fillRect(116, y - 10, 2, 20);
  c.fillText(letters[i].place.toUpperCase(), 286, y + 1, 314);
  map.needsUpdate = true;
}

export function* piers() {
  const p = new Paint(),
    { b, l } = p;
  const rng = new Rng(24713);
  const planks = new Planks(-0.0005), base = new Landscape();
  planks.shadow(-8.544, 4.935, 0.612, 0.51, 0.477);
  yield;
  for (const d of sides) {
    const col = d < 0 ? wine : green;
    const x = (channel + 4.94) * d;
    b.box(9.88, 0.554, 22.1, stain, [x, -0.395, 6.244]);
    trestle(base, d);
    for (const off of [0, 4.28, 9]) {
      b.box(0.211, 0.73, 22.17, iron, [(channel + off + 0.1) * d, -0.475, 6.244]);
      for (const y of [-0.129, -0.763]) b.box(0.284, 0.093, 22.18, brass, [(channel + off + 0.113) * d, y, 6.244]);
    }
    b.box(0.082, 0.007, 21.936, gold, [(channel + 1.229) * d, 0.002, 6.244]);
    b.box(0.051, 0.009, 21.936, milk, [(channel + 1.362) * d, 0.002, 6.244]);
    for (let j = 0; j < 8; j++) {
      const z = upperLanding.post(j),
        x = (channel + 0.196) * d;
      planks.shadow(x, z, 0.368, 0.527);
      b.cyl(0.135, 0.182, 0.936, col, [x, 0.466, z], undefined, 11);
      for (const y of [0.104, 0.76, 0.963]) b.cyl(0.202, 0.206, 0.069, brass, [x, y, z]);
      l.cyl(0.137, 0.141, 0.239, '#ffdc94', [x, 1.113, z], undefined, 8, 2.432);
      b.cone(0.191, 0.157, iron, [x, 1.303, z], undefined, 9);
      if (j % 2 === 0) halo(p.group, [x, 1.11, z], 1.314, '#ffa556', 0.442);
      if (j > 0 && j !== 3) {
        for (const h of [0.477, 0.819])
          curve(
            b,
            [
              [x, h, z],
              [x, h - 0.197, z - 1.534],
              [x, h, z - 3.066],
            ],
            0.027,
            '#c29453',
            9,
          );
      }
      if (j % 2 === 1) b.torus(0.414, 0.147, ink, [x - d * 0.305, -0.448, z], [0, half, 0]);
      // Angle braces end at the pier's own support columns.
      b.box(0.389, 4.413, 0.381, col, [x + 3.831 * d, -2.641, z]);
      beam(b, [x, -0.611, z], [x + 3.831 * d, -4.479, z], 0.169, ink);
    }
    p.group.add(shed(d));
    departureBoard(p, d, planks);
    for (let j = 0; j < 3; j++) {
      const cx = [11.292, 10.513, 10.896][j] * d, cz = [0.821, 3.592, 8.394][j];
      const yaw = 0.113 * sin(j * 1.61 + d);
      planks.shadow(cx, cz, 0.872, 1.477, 0.803);
      base.place([cx, 0, cz], yaw, () => {
        handcart(base, j === 1 ? col : green);
        [parcels, mailbags, valises][j](base);
      });
    }
    yield;
    for (let j = 0; j < 6; j++) planks.shadow(d * 12.281, -1.178 + j * 2.833, 0.384, 0.451, 0.819);
    for (let j = 0; j < 55; j++) {
      const z = -4.602 + j * 0.401;
      planks.board(x, z, 9.88, 0.392, rng.pick([timber, '#874939', '#a35d38', '#ad633d', '#9c5832']));
      for (const v of [0.126, 2.439, 3.96])
        b.cyl(0.019, 0.021, 0.009, ink, [d * (channel + v), -0.001, z], undefined, 6);
    }
    const d1 = clockFace(0.61);
    d1.hour.position.set(d * 12.488, 2.126, 0.171);
    d1.hour.rotation.y = -d * 1.02;
    d1.hand.rotation.z = -Math.PI * 13 / 30;
    beam(b, [d * 12.488, 4.176, -1.251], [d * 12.488, 4.176, 1.693], 0.097, iron);
    beam(b, [d * 12.488, 4.176, 0.171], [d * 12.488, 2.612, 0.171], 0.047, brass);
    p.group.add(d1.hour);
    yield;
  }
  base.root.name = 'Landing piers';
  p.group.add(planks.finish(), base.finish());
  yield;
  pool(p.group, -8.544, 4.935, 1.841, 1.231, stain, 0.726);
  const piers = p.finish();
  piers.position.y = floor;
  return piers;
}

export class Dispatch {
  private signals: T.Object3D[];
  constructor(readonly root = finish(piers())) {
    this.signals = root.getObjectsByProperty('name', 'Departure signal');
  }
  private senders: (Figure | undefined)[] = [];
  private last = 0;
  prepare(i: number) {
    return (this.senders[i] ??= i === 0 ? professor() : i === 1 ? mothman() : babaYaga());
  }
  reset(i: number) {
    const a = this.prepare(i);
    routeBoard(this.root.getObjectByName('Route board') as T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>, i);
    if (!a.root.parent) this.root.add(a.root);
    this.senders.forEach((h) => {
      if (h) h.root.visible = h === a;
    });
    a.root.position.set(-8.544, 0, 4.935);
    a.greeting = 0;
    a.update(2, 0.4);
    this.last = 0;
  }
  update(f: Flight, reduced: boolean) {
    this.root.visible = f.s < 39;
    if (!this.root.visible) return;
    const a = this.senders[f.course]!;
    const open = smooth(0.296, 1.092, f.t);
    const settle = reduced ? 0 : 0.066 * sin(14.21 * (f.t - 0.849)) * smooth(0.743, 0.929, f.t) * smooth(1.431, 0.921, f.t);
    for (const arm of this.signals) arm.rotation.z = open * 1.017 + settle;
    const send = smooth(0.296, 1.984, f.t);
    a.reduced = reduced;
    a.greeting = f.t < 2.49 ? 1 : 0;
    a.focus = true;
    a.root.rotation.y = -2.059 + send * 1.066;
    a.turn = 0.373 + 0.824 * send;
    a.update(clamp(f.t - this.last, 0, 0.064), f.t + 0.496);
    a.head.rotation.x += 0.146;
    this.last = f.t;
  }
}

const d0 = vec(0, 0, 0),
  d1 = vec(0, 0, 0);
// Track the sender's last wave, then let go of the dock. In narrow
// windows widen the lens and move toward centre to keep both in shot.
export function launchCamera(cam: T.PerspectiveCamera, f: Flight, still: boolean) {
  if (still || f.t >= 2.217 || f.s > 35) return;
  const q = smooth(0.392, 2.217, f.t);
  const slim = smooth(1.457, 0.413, cam.aspect);
  const scene = smooth(0, 1.752, f.t);
  cam.getWorldDirection(d0).multiplyScalar(22).add(cam.position);
  d1.set(-6.227 + 1.705 * slim, 1.874 + 0.652 * slim, 11.764 + 5.226 * slim + scene * 0.49);
  cam.position.lerp(d1, 1 - q);
  d1.set(-3.474 - 0.964 * slim, 0.731, -0.214 + 0.46 * slim - 1.68 * scene);
  cam.lookAt(d1.lerp(d0, q));
  cam.fov = lerp(62.94 + 22.87 * slim, cam.fov, q);
}
