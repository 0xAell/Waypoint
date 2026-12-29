import * as T from 'three';
import { lerp, Rng } from '../core/math';
import { canvasTexture } from '../core/builder';
import { Landscape, type Point } from '../core/scenery';
import type { Flight } from './courier';
import { seaLevel } from './survey';
import { navy, cream, port, tar, gilt, sides, hull, deckhand, whitewater, windFlag } from './shipwright';

const { sin, cos, PI } = Math;
const pennants = [
  ['#ffefc1', '#de3823', '#922d30'],
  ['#e44722', '#ffda82', '#8c2531'],
  ['#0d838b', '#ffefbe', '#123759'],
  ['#fdc53e', '#3b566a', '#b64026'],
  ['#fff6d6', '#1c7881', '#154364'],
];

// A different loft supplied each cutter, with a common mark for the
// mail service. Small differences in colour along the seams catch light
// as the sails cross the reflection of the afternoon sun.
function sailcloth(index: number) {
  const [paint, accent, leather] = pennants[index];
  const r = new Rng(index * 734 + 63913);
  return canvasTexture(576, 864, (c, w, h) => {
    c.fillStyle = paint;
    c.fillRect(0, 0, w, h);
    for (let j = 0; j < 12; j++) {
      const y = j * 72;
      c.fillStyle = j === 0 || j === 9 ? accent : j === 11 ? leather :
        j % 2 ? '#f9f5d63c' : '#be73451c';
      c.fillRect(0, y, w, 72);
      c.fillStyle = '#4f232654';
      c.fillRect(0, y, w, 3);
      c.fillStyle = '#ffebbd69';
      c.fillRect(0, y + 3, w, 4);
      for (let i = 0; i < 35; i++) c.fillRect(i * 17, y + 8, 7, 1.8);
    }
    c.save();
    c.translate(w * 0.5, h * 0.438);
    c.scale(1.223, 0.835);
    const stamp = (r: number, colour: string) => {
      c.beginPath();
      c.arc(0, 0, r, 0, PI * 2);
      c.fillStyle = colour;
      c.fill();
    };
    stamp(164, accent);
    stamp(151, leather);
    stamp(139, paint);
    stamp(131, accent);
    c.rotate(-0.113);
    c.fillStyle = leather;
    c.fillRect(-99, -62, 198, 124);
    c.fillStyle = cream;
    c.fillRect(-94, -55, 188, 110);
    c.beginPath();
    for (const d of sides) {
      c.moveTo(92 * d, 54);
      c.lineTo(d * 13, -2);
    }
    c.moveTo(-94, -53);
    c.lineTo(0, 13);
    c.lineTo(94, -53);
    c.strokeStyle = leather;
    c.lineWidth = 9;
    c.stroke();
    stamp(23, port);
    c.restore();
    for (const d of [0, w - 11]) {
      c.fillStyle = leather;
      c.fillRect(d, 0, 11, h);
      c.fillStyle = accent;
      c.fillRect(d + 4, 0, 3, h);
    }
    for (let j = 0; j < 11081; j++) {
      c.fillStyle = r.chance(0.485) ? '#5a3d2429' : '#ffdfbc38';
      c.fillRect(r.next() * w, r.next() * h, r.range(2, 19), 1);
    }
  });
}

function rig(p: Landscape, d: number, index: number) {
  const { b } = p;
  const z = -1.586;
  const head: Point = [0, 23.746, z], foot: Point = [0, 2.181, z];
  const sprit: Point = [0, 3.617, -12.711];
  b.rail(foot, head, 0.312, '#6f412c', 8);
  b.rail([0, 2.237, -6.369], sprit, 0.277, '#9c5c34', 7);
  b.column([0, 23.61, z], 0.299, 0.369, gilt, undefined, 7);
  for (const side of sides) {
    b.rail([side * 2.689, 2.247, 1.307], head, 0.044, tar);
    b.rail([side * 2.237, 2.527, -5.389], head, 0.047, tar);
    b.rail([side * 1.188, 2.573, -7.667], sprit, 0.069, navy);
  }
  b.rail(sprit, head, 0.06, tar);
  b.rail([0, 2.936, 9.682], head, 0.05, tar);
  const corners: [Point, Point, Point, Point][] = [
    [[0.078 * d, 4.721, z], [9.516 * d, 4.673, 4.486], [0.078 * d, 22.762, z], [3.112 * d, 20.771, 0.501]],
    [[-0.076 * d, 4.714, z], [-7.764 * d, 4.473, -7.216], [-0.076 * d, 20.079, z], [-0.389 * d, 19.549, -1.916]],
  ];
  const points: number[] = [], tints: number[] = [], uv: number[] = [], triangles: number[] = [];
  for (const [kind, [a, b0, c, e]] of corners.entries()) {
    b.rail(a, b0, 0.185, '#6b482d', 6);
    b.rail(c, e, 0.116, '#6b482d', 6);
    b.rail(b0, head, 0.039, tar);
    b.rail(b0, kind ? sprit : [d * 2.611, 2.357, 4.826], 0.054, tar);
    for (let j = 0; j <= 22; j++) {
      for (let k = 0; k <= 14; k++) {
        const u = k / 14, v = j / 22;
        const billow = sin(u * PI) * sin(v * PI);
        const wrinkle = 0.19 * sin(PI * 12 * v + u * 4.17);
        const value = (i: number) => lerp(lerp(a[i], b0[i], u), lerp(c[i], e[i], u), v);
        const x = value(0) + d * 0.83 * billow;
        const h = value(1), depth = value(2) - billow * (1.838 + wrinkle);
        const m = points.length / 3;
        points.push(x, h, depth);
        const light = 0.729 + 0.239 * v + 0.196 * billow + wrinkle * 0.131;
        tints.push(light, light, light * 0.966);
        uv.push(kind ? u * 0.126 : u, v);
        if (j && k) triangles.push(m - 16, m - 15, m, m - 16, m, m - 1);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(tints, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(triangles);
  g.computeVertexNormals();
  const map = sailcloth(index);
  p.root.add(new T.Mesh(g, new T.MeshLambertMaterial({
    side: T.DoubleSide, vertexColors: true, map, emissiveMap: map, emissive: '#ffefcf', emissiveIntensity: 0.263,
  })));
  return windFlag(p, [0, 23.081, z], d, pennants[index][1]);
}

function cutter(index: number, side: number) {
  const p = new Landscape(), { b } = p;
  const paint = pennants[index][2];
  hull(p, 9.761, 3.141, 2.127, paint);
  b.block([0, 2.471, 0.926], [3.139, 0.748, 3.156], navy);
  b.block([0, 2.941, 0.926], [3.382, 0.211, 3.469], cream);
  b.block([0, 3.09, 0.821], [1.391, 0.201, 1.607], '#ad6a32');
  for (const d of sides) {
    b.block([1.968 * d, 2.512, 4.239], [0.668, 0.711, 3.817], cream);
    b.block([1.968 * d, 2.949, 4.239], [0.772, 0.174, 3.909], '#944d31');
    b.rail([d * 1.527, 2.182, 5.906], [d * 1.214, 3.273, 6.302], 0.078, navy);
    b.block([0.643 * d, 2.469, -5.396], [1.067, 0.598, 1.824], navy, [0, -d * 0.143, 0]);
    for (let j = 0; j < 3; j++) {
      b.clump([d * 1.641, 2.409, -4.46 + j * 1.126], [0.426, 0.445, 0.527], j % 2 ? port : cream);
      b.column([d * 1.641, 2.408, -4.46 + j * 1.126], 0.442, 0.126, gilt, undefined, 7);
    }
  }
  b.block([0, 2.563, 6.228], [2.859, 0.607, 0.625], paint);
  b.rail([0, 2.864, 7.752], [0, 3.093, 5.096], 0.163, navy);
  deckhand(p, 0.331, 2.184, 5.139, port, cream);
  deckhand(p, -side * 1.949, 2.184, -0.02, cream, port);
  const wave = rig(p, side, index);
  return { body: p.finish(), wave };
}

// Wide enough separation to overtake the first sailing on either tack.
// The larger boats run a little further out, beyond the two smaller ones.
const fleet = [
  [175, -31, 1.018, 0.217, -0.017],
  [211, 31, 1.036, 0.263, 0.027],
  [248, -10, 1.194, 0.217, 0.061],
  [292, 26, 0.926, 0.248, -0.008],
  [339, -27, 1.109, 0.257, -0.047],
];

export function sailPast() {
  const root = new T.Group();
  root.name = 'The cutters';
  const ships = fleet.map(([crossing, lane, scale, rate, drift], index) => {
    const d = index % 2 ? 1 : -1;
    const { body, wave } = cutter(index, d), wash = whitewater(9.761, 3.141);
    const pivot = new T.Group();
    pivot.scale.setScalar(scale);
    pivot.add(body, wash.mesh);
    root.add(pivot);
    return { body, wave, pivot, wash, crossing, lane, rate, d, drift };
  });
  let mirror = 1;
  return {
    root, ships,
    choose(visit: number) {
      mirror = visit % 2 ? -1 : 1;
    },
    update(t: number, f: Flight, reduced: boolean) {
      root.visible = f.s < 417;
      if (!root.visible) return;
      for (const [i, { body, wave, pivot, wash, crossing, lane, rate, d, drift }] of ships.entries()) {
        const dist = crossing - f.s;
        pivot.visible = dist > -76;
        if (!pivot.visible) continue;
        const tack = drift * mirror;
        const phase = t * 1.497 + i * 1.712;
        pivot.position.set(mirror * lane - tack * dist, seaLevel, -crossing + rate * dist);
        pivot.rotation.y = -Math.atan2(tack, rate);
        body.position.y = 0.146 * sin(phase);
        body.rotation.x = 0.028 * sin(phase);
        body.rotation.z = (reduced ? 0.024 : 0.047) * cos(0.747 * phase) + d * 0.071;
        wash.u.time.value = t + 2.71 * i;
        wave(t + i * 1.86);
      }
    },
  };
}
