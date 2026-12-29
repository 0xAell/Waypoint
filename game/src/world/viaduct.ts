import * as T from 'three';
import { Builder, canvasTexture, enamel, glow, matte } from '../core/builder';
import { grain, rail, type Point } from './craft';
import { BRIDGE_Z, type Route, type Sample } from './route';

const metal = '#4a666d', edge = '#86a1a6', copper = '#bf8750';
const granite = '#8e9089', footing = '#626d71', iron = '#354f5a';
const pi = Math.PI;

function enamelPlate() {
  const map = canvasTexture(946, 150, (g, w, h) => {
    g.fillStyle = '#284247';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#be945f';
    g.lineWidth = 4;
    g.strokeRect(13, 9, w - 26, 132);
    g.fillStyle = '#f6ddb4';
    g.textAlign = 'center';
    g.font = '700 101px "Barlow Condensed"';
    g.letterSpacing = '10px';
    g.fillText('LONG BRIDGE', w / 2, 110, w - 266);
    for (const side of [-1, 1]) {
      g.save();
      g.translate(w / 2 + side * 376, 75);
      for (let k = -1; k <= 1; k++) g.fillRect(-52 + 24 * Math.abs(k), k * 19 - 4, 104 - Math.abs(k) * 48, 8);
      g.restore();
    }
    grain(g, 9, 174);
  });
  const material = new T.MeshBasicMaterial({ map });
  material.color.setScalar(.767);
  return material;
}

function crosshead(b: Builder, lights: Builder, p: Sample) {
  const half = p.hw + .8;
  const frame = new Builder();
  // The arch springs from the two piers, entirely above the deck lights.
  const arch = new T.Shape();
  arch.moveTo(-half, 8.31);
  arch.quadraticCurveTo(-half * .7, 13.51, 0, 13.548);
  arch.quadraticCurveTo(half * .7, 13.51, half, 8.31);
  arch.lineTo(half, 15.03);
  arch.lineTo(-half, 15.03);
  arch.closePath();
  frame.extrude(arch, 1.18, metal, [0, 0, -.59]);
  frame.box(2 * half + .61, .261, 1.65, iron, [0, 15.026, 0]);
  frame.box(2 * half + .21, .067, 1.677, edge, [0, 15.137, 0]);
  for (const side of [-1, 1]) {
    frame.box(7.019, 1.216, .111, copper, [0, 14.251, .624 * side]);
    const under = (u: number): Point => [
      half * u * (.7 * (2 - 2 * Math.abs(u)) + Math.abs(u)),
      13.526 - 5.18 * u * u,
      .624 * side,
    ];
    for (let j = -8; j < 8; j++) rail(frame, under(j / 8), under((j + 1) / 8), .169, edge);
    for (let k = -3; k <= 3; k++) {
      if (!k) continue;
      const x = 3.293 * Math.sign(k) + k * 1.45;
      const h = .561 + Math.abs(k) * .726;
      frame.box(.195, h, .209, iron, [x, 14.95 - h * .5, side * .683]);
      frame.box(.076, h * .919, .055, edge, [x, 14.95 - h * .5, side * .785]);
      if (Math.abs(k) === 2) {
        frame.box(.578, .33, .392, iron, [x, 12.385, side * .418]);
        lights.box(.437, .11, .377, '#f5ca82', [p.x + x, p.y + 12.167, p.z + side * .418], undefined, 1.951);
      }
    }
  }
  b.merge(frame, [p.x, p.y, p.z]);
}

function pier(b: Builder, posts: Builder, lights: Builder, p: Sample) {
  for (const side of [1, -1]) {
    const x = p.x + side * (p.hw + 1.6);
    b.box(2.23, 14, 3.106, granite, [x, p.y - 7.5, p.z]);
    b.box(2.96, 1.26, 4.655, footing, [x, .213, p.z]);
    b.box(2.536, 3.183, 3.16, granite, [x + side * .279, p.y + .591, p.z]);
    for (const y of [.21, 2.101]) b.box(2.738, .231, 3.469, iron, [x + side * .279, p.y + y, p.z]);
    b.add(new T.CylinderGeometry(.75, 1.15, 46, 8), '#999e97', [x - side * 1.4, p.y + 22, p.z], [0, 0, side * .075]);
    const axis = (h: number) => x - side * (1.4 + (h - 22) * Math.tan(.075));
    for (const h of [2.31, 8.39, 15.33, 22.61, 33.992, 44.748]) {
      const r = 1.365 - (h / 46) * .38;
      b.cyl(r, r + .019, .541, metal, [axis(h), p.y + h, p.z], [0, 0, side * .075], 8);
      b.cyl(r + .037, r + .06, .095, copper, [axis(h + .24), p.y + h + .24, p.z], [0, 0, side * .075], 8);
    }
    // Reflector strips and cast shoes remain on the outside of the curb.
    for (const h of [.72, 1.457]) posts.box(.037, .265, 2.916, copper, [x - side, p.y + h, p.z]);
    for (const dir of [-1, 1]) {
      rail(b, [axis(2.52), p.y + 2.523, p.z + dir * 1.131], [axis(43.996), p.y + 43.996, p.z + dir * .77], .173, iron);
      for (let j = 1; j <= 8; j++) {
        const raised = 44 - j * 2.1;
        const r = 1.151 - (raised + 1) * .4 / 46;
        posts.box(.55, .658, .37, metal, [axis(raised), p.y + raised, p.z + dir * r]);
      }
    }
  }
  b.box(p.hw * 2 + 1, 1.4, 1.5, granite, [p.x, p.y + 34, p.z]);
  b.box(p.hw * 2 + 1.244, .18, 1.672, metal, [p.x, p.y + 34.715, p.z]);
  b.box(p.hw * 2 + .6, 1.2, 1.4, granite, [p.x, p.y + 44.6, p.z]);
  b.box(p.hw * 2 + 1, .231, 1.6, iron, [p.x, p.y + 45.232, p.z]);
  b.cyl(.315, .52, .72, iron, [p.x, p.y + 45.653, p.z], undefined, 8);
  lights.add(new T.IcosahedronGeometry(.395), '#ff4630', [p.x, p.y + 46.183, p.z], undefined, 1, 2.84);
}

function stays(route: Route, deck: Builder, ropes: Builder, p: Sample) {
  for (const side of [1, -1]) for (let k = 1; k <= 8; k++) {
    const h = 44 - k * 2.1;
    const x = p.x + side * (p.hw + .2 - (h - 22) * Math.tan(.075));
    const r = 1.151 - (h + 1) * .4 / 46;
    for (const dir of [-1, 1]) {
      const q = route.at(route.project(375, p.z + dir * k * 9.4).s);
      const top: Point = [x, p.y + h, p.z + r * dir];
      const foot: Point = [q.x + side * (q.hw + .552), q.y + .716, q.z];
      rail(ropes, top, foot, .118, '#b7b7a9', true);
      const next: Point = [foot[0] * .968 + top[0] * .032, foot[1] * .968 + top[1] * .032, foot[2] * .968 + top[2] * .032];
      rail(deck, foot, next, .189, edge, true);
      deck.box(.656, .331, 1.324, footing, [foot[0], q.y + .187, foot[2]]);
      deck.box(.562, .597, .987, iron, [foot[0], q.y + .482, foot[2]]);
      deck.box(.569, .122, .785, copper, [foot[0], q.y + .597, foot[2]]);
    }
  }
}

export function bridgeTowers(route: Route, group: T.Group, from: number, to: number) {
  const piers = new Builder(), lights = new Builder(), cables = new Builder(), hardware = new Builder();
  const name = enamelPlate();
  for (let s = from, i = 0; s <= to; s += 6, i++) {
    const p = route.at(s), q = route.at(s + 6);
    for (const side of [1, -1]) {
      const a = route.offset(s, side * (p.hw + .35)), b = route.offset(s + 6, side * (q.hw + .35));
      hardware.box(.12, 1.1, .12, iron, [a.x, a.y + .75, a.z]);
      hardware.box(.187, .102, .189, edge, [a.x, a.y + 1.263, a.z]);
      if (i % 2 === 0) lights.box(.15, .085, .148, '#edb36f', [a.x, a.y + 1.17, a.z], undefined, .79);
      if (s + 6 <= to) {
        const mid: Point = [(a.x + b.x) * .5, (a.y + b.y) * .5 + .429, (a.z + b.z) * .5];
        rail(hardware, [a.x, a.y + 1.143, a.z], mid, .044, '#506376');
        rail(hardware, [b.x, b.y + 1.143, b.z], mid, .044, '#506376');
      }
    }
  }
  const mid = (BRIDGE_Z[0] + BRIDGE_Z[1]) * .5;
  for (const dir of [1, -1]) {
    const p = route.at(route.project(375, mid + dir * 88).s);
    pier(piers, hardware, lights, p);
    stays(route, hardware, cables, p);
    crosshead(piers, lights, p);
    const plate = new T.Mesh(new T.PlaneGeometry(6.843, 1.066), name);
    plate.rotation.y = dir > 0 ? 0 : pi;
    plate.position.set(p.x, p.y + 14.238, p.z + dir * .693);
    group.add(plate);
  }
  for (let z = BRIDGE_Z[0] - 14; z > BRIDGE_Z[1] + 10; z -= 46) {
    const p = route.at(route.project(375, z).s);
    piers.box(p.hw * 1.6, 3, 2.2, '#7d796f', [p.x, p.y - 3, p.z]);
    for (const side of [1, -1]) piers.cyl(1, 1.2, 20, '#7d796f', [p.x + side * p.hw * .55, p.y - 13, p.z]);
  }
  group.add(piers.mesh(matte), hardware.mesh(matte, false), lights.mesh(glow, false), cables.mesh(enamel, false));
}
