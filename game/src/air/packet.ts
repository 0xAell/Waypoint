import * as T from 'three';
import { smooth, Rng, lerp } from '../core/math';
import { canvasTexture } from '../core/builder';
import { Landscape, type Point } from '../core/scenery';
import { exhaust } from './exhaust';
import { navy, cream, port, tar, gilt, sides, half, hull, deckhand, whitewater, windFlag } from './shipwright';
import { seaLevel } from './survey';
import type { Flight } from './courier';

const { sin, cos, PI } = Math;
const deck = 3.426, stem = 23.894, beam = 4.362;
const red = '#d73421', india = '#3b5359', white = '#fff5dd', blue = '#197375';
const axle = 2.713, paddle = 5.587, radius = 3.821, mid = 1.672;
const stacks = [-1.289, 5.693], rim = 18.574;

// Rotate one pair of wheels together on the exposed axle. The trailing
// buckets dip into the water and turn up a second wake beside the hull.
function sideWheels() {
  const p = new Landscape(), { b } = p;
  b.rail([-6.641, 0, 0], [6.641, 0, 0], 0.523, tar, 12);
  for (const d of sides) {
    const x = paddle * d, n = 18;
    const spoke = (angle: number, h: number, a: number): Point => [x + a * d, cos(angle) * h, sin(angle) * h];
    for (let j = 0; j < n; j++) {
      const a = (j * 2 * PI) / n, next = a + 2 * PI / n;
      b.block(spoke(a, radius - 0.302, 0), [1.878, 0.733, 0.235], j % 3 ? port : red, [a, 0, 0]);
      for (const k of [-0.815, 0.815]) {
        b.rail(spoke(a, 0, k), spoke(a, radius - 0.096, k), 0.172, red);
        for (const h of [2.788, 3.582])
          b.rail(spoke(a, h, k), spoke(next, h, k), 0.179, h < 3 ? gilt : red);
      }
      b.column(spoke(a, 2.795, 0.898), 0.134, 0.16, cream, [0, 0, half], 6);
    }
    b.column([6.489 * d, 0, 0], 0.842, 0.392, red, [0, 0, half], 14);
    b.column([6.673 * d, 0, 0], 0.624, 0.289, gilt, [0, 0, half], 14);
  }
  const wheels = p.finish();
  wheels.position.set(0, axle, mid);
  return wheels;
}

function cabin(p: Landscape, height: number, at: number, w: number, count: number, colour: string) {
  const { b, l } = p;
  const r = new Rng(31971 + count);
  const length = count * 1.778, y = height + 1.673;
  b.block([0, height + 1.441, at], [w, 2.948, length], colour, undefined, 0.595);
  for (const d of sides) {
    const x = (w * 0.5 + 0.081) * d;
    const edge = at + length * 0.502 * d;
    b.block([0, y, edge], [w * 0.953, 1.435, 0.117], india);
    for (let j = -2; j <= 2; j++) b.block([0.19 * w * j, y, edge + 0.065 * d], [0.137, 1.641, 0.132], cream);
    b.block([x, y, at], [0.145, 1.664, length * 0.983], tar);
    b.block([x, y + 0.736, at], [0.28, 0.224, length], india);
    b.block([x, y - 0.791, at], [0.253, 0.178, length], port);
    for (let j = 0; j < count; j++) {
      const z = at + (j - (count - 1) / 2) * 1.778;
      if (r.chance(0.27)) l.block([x + d * 0.131, y, z], [0.124, 1.251, 1.482], '#ffd876', undefined, 0.85, 2.17);
      else b.block([x + d * 0.131, y, z], [0.124, 1.251, 1.482], india, undefined, 0.388);
      if (r.chance(0.37)) {
        b.clump([x + d * 0.216, y + 0.097, z], [0.143, 0.209, 0.206], tar);
        b.round([x + d * 0.198, y - 0.461, z], [0.165, 0.482, 0.407], r.pick([red, blue, navy]));
      }
      b.block([x + d * 0.193, y, z - 0.892], [0.181, 1.723, 0.173], white);
    }
    b.block([x + d * 0.193, y, at + length * 0.5], [0.181, 1.723, 0.173], white);
  }
  b.block([0, height + 2.811, at], [w + 0.69, 0.221, length + 0.821], gilt);
  b.block([0, height + 3.061, at], [w + 1.018, 0.314, length + 1.112], port);
  b.block([0, height + 3.254, at], [w + 0.725, 0.181, length + 0.834], cream);
}

function nameboards(p: Landscape) {
  const map = canvasTexture(1024, 224, (c, w, h) => {
    c.fillStyle = '#75292d';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#cb3725';
    c.fillRect(8, 8, w - 16, h - 16);
    c.strokeStyle = '#ffc069';
    c.lineWidth = 7;
    c.strokeRect(14, 14, w - 28, h - 28);
    c.fillStyle = '#fff3c1';
    c.font = 'bold 171px Georgia,serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('SEA POST', w / 2, h * 0.536, w * 0.819);
    for (const d of sides) {
      c.beginPath();
      for (let j = 0; j < 8; j++) {
        const r = j % 2 ? 15 : 39, a = j * PI / 4;
        c.lineTo(w * 0.5 + d * 438 + r * cos(a), h * 0.5 + r * sin(a));
      }
      c.fill();
    }
  });
  const plane = new T.PlaneGeometry(11.531, 2.522);
  const sign = new T.MeshLambertMaterial({ map, emissive: white, emissiveMap: map, emissiveIntensity: 0.286 });
  for (const d of sides) {
    for (const z of [-3.12, 1.63, 6.417])
      p.b.rail([d * 2.648, 9.816, z], [d * 2.648, 12.46, z], 0.208, navy);
    const board = new T.Mesh(plane, sign);
    board.rotation.y = half * d;
    board.position.set(d * 2.761, 11.392, 1.784);
    p.root.add(board);
  }
}

function mast(p: Landscape) {
  const { b } = p;
  const top: Point = [0, 22.151, -18.713], foot: Point = [0, 3.312, top[2]];
  b.rail(foot, top, 0.278, '#784932', 8);
  b.rail([0, 3.72, -23.716], top, 0.08, tar);
  for (const d of sides) {
    b.rail([3.339 * d, 3.418, -15.817], top, 0.067, tar);
    b.rail([0, 18.574, top[2]], [3.819 * d, 18.574, top[2]], 0.143, gilt);
    b.rail([0, 21.596, top[2]], [3.819 * d, 18.574, top[2]], 0.059, tar);
  }
  const colours = [blue, red, white, gilt];
  const rig = (a: Point, q: Point, n: number) => {
    const line = (u: number, h: number): Point => [
      lerp(a[0], q[0], u), lerp(a[1], q[1], u) - sin(PI * u) - h, lerp(a[2], q[2], u),
    ];
    for (let i = 0; i < n; i++) {
      const c = line((i + 0.43) / n, 1.258), d = line(i / n, 0), e = line((i + 0.886) / n, 0);
      b.rail(d, line((i + 1) / n, 0), 0.059, navy);
      const col = colours[i % colours.length];
      b.facet(d, e, c, col);
      b.facet(e, d, c, col);
    }
  };
  rig([0, 21.025, top[2]], [0, 17.658, stacks[0]], 14);
  const aft: Point = [0, 11.534, 19.153];
  b.rail([0, 3.377, aft[2]], aft, 0.253, '#784932', 8);
  rig([0, 17.693, stacks[1]], aft, 11);
  return windFlag(p, [0, 21.671, top[2]], 0.33, port);
}

function packet() {
  const p = new Landscape(), { b, l } = p;
  hull(p, stem, beam, deck, navy, true);
  cabin(p, deck, 0.644, 6.483, 17, white);
  cabin(p, 6.764, 0.914, 5.32, 14, cream);
  cabin(p, 10.094, -7.885, 3.79, 3, red);
  nameboards(p);
  const flag = mast(p);
  for (const d of sides) {
    // The outer bearings bolt to the outriggers beyond the sweep of
    // the buckets. Nothing fixed crosses the plane of the spokes.
    b.column([d * 6.95, axle, mid], 0.493, 0.314, gilt, [0, 0, half], 12);
    for (const u of sides) {
      const tie: Point = [d * 6.95, deck, mid + u * 4.367];
      b.rail([d * 6.95, axle, mid], tie, 0.229, gilt);
      b.rail([d * 4.01, deck, tie[2]], tie, 0.292, port);
    }
    for (const z of [-13.638, -10.319, -6.813, 7.915, 10.973, 14.317])
      b.rail([d * 3.724, deck, z], [d * 3.724, 6.478, z], 0.157, white);
    b.rail([d * 2.97, 10.031, -11.603], [d * 3.248, 11.163, -11.603], 0.105, cream);
    b.rail([d * 3.248, 11.163, -11.603], [d * 3.248, 11.163, 13.293], 0.106, gilt);
    for (let j = 0; j < 11; j++) {
      const z = -10.689 + 2.382 * j;
      b.rail([d * 2.927, 10.122, z], [d * 3.248, 11.163, z], 0.067, navy);
    }
    b.clump([d * 1.611, 13.789, -9.364], [0.234, 0.379, 0.262], tar);
    l.round([d * 1.611, 13.901, -9.364], [0.261, 0.201, 0.259], d < 0 ? '#ff542c' : '#58ff92', undefined, 1, 3);
    for (let j = 0; j < 3; j++) {
      const x = d * (1.471 - j * 0.247), z = 16.426 + j * 1.765;
      b.block([x, 4.277, z], [1.853, 1.674, 1.631], j % 2 ? gilt : blue);
      b.block([x, 4.317, z], [0.243, 1.701, 1.678], cream);
    }
    deckhand(p, d * 2.721, 10.116, -9.656, d < 0 ? red : blue, cream);
    deckhand(p, d * 1.694, 3.434, -17.634, cream, navy);
    deckhand(p, d * 1.386, 10.09, 11.614, blue, red);
  }
  for (const z of stacks) {
    b.column([0, 10.589, z], 1.826, 1.384, india, undefined, 18);
    b.column([0, 14.387, z], 1.458, 8.191, tar, undefined, 18);
    b.column([0, 14.005, z], 1.496, 5.487, red, undefined, 18);
    b.column([0, 15.384, z], 1.512, 0.971, cream, undefined, 18);
    for (const y of [11.742, 14.727, 16.008, 16.795, 18.476]) b.column([0, y, z], 1.587, 0.19, gilt, undefined, 18);
    b.column([0, rim, z], 1.368, 0.029, tar, undefined, 18);
    for (const d of sides) b.rail([0.921 * d, 17.489, z], [d * 2.517, 10.109, z - 2.732], 0.072, tar);
  }
  const wheels = sideWheels();
  p.root.add(wheels);
  return { body: p.finish(), flag, wheels };
}

// A broadside crossing of the bay on the seaward side of the chalk
// stacks. On the return sailing she is heavier with the day's letters.
export function seaPost() {
  const root = new T.Group();
  const { body, flag, wheels } = packet();
  const wash = whitewater(stem, beam, paddle), puffs = exhaust(52);
  const matrix = new T.Matrix4();
  body.add(puffs);
  root.add(body, wash.mesh);
  root.name = 'Sea post';
  let way = 1, rate = 0;
  return {
    root, ships: [{ pivot: root, body, wash }], paddles: wheels,
    choose(visit: number) {
      way = visit % 2 ? -1 : 1;
      const crossing = way === 1 ? 0.21 : -0.143;
      rate = Math.hypot(crossing, 0.031);
      root.rotation.y = -Math.atan2(crossing, 0.031);
    },
    update(t: number, f: Flight, reduced: boolean) {
      root.visible = f.s > 456 && f.s < 982;
      if (!root.visible) return;
      const travel = (f.s - 800) * rate;
      root.position.set((way > 0 ? -23 : -27) - travel * sin(root.rotation.y), seaLevel, -912 - travel * cos(root.rotation.y));
      wheels.rotation.x = -travel / (radius * 0.876);
      body.position.y = 0.16 * sin(t * 1.476);
      body.rotation.x = (reduced ? 0.006 : 0.014) * sin(t * 1.346);
      body.rotation.z = 0.026 * sin(t * 1.82);
      wash.u.time.value = t;
      flag(t);
      for (let j = 0; j < puffs.count; j++) {
        const u = (j / puffs.count + f.s * 0.00931 + t * 0.113) % 1;
        const size = (2.629 + 9.686 * u) * (1.053 + 0.118 * sin(4.713 * j));
        const h = rim + u * (10.638 + 0.713 * sin(1.692 * j + t));
        const z = stacks[j % 2] + u * (12.574 + 51.1 * rate);
        const a = 0.496 * smooth(1, 0.112, u);
        matrix.makeScale(size, size, a).setPosition(u * 1.913 * cos(3.72 * j), h, z);
        puffs.setMatrixAt(j, matrix);
      }
      puffs.instanceMatrix.needsUpdate = true;
    },
  };
}
