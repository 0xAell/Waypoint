import * as T from 'three';
import { Builder } from '../core/builder';
import { Rng } from '../core/math';
import { rail, roundHead, type Point } from './craft';
import { BAY, type Route } from './route';
import type { Terrain } from './terrain';

const pi = Math.PI;
const iron = '#374346', slate = '#41475b', dark = '#222433', silver = '#959292', stone = '#807d89';
const granite = '#646473', pale = '#afa896', oak = '#684131', brass = '#b78d53';

type Site = { x: number; y: number; z: number; yaw: number };
type Locate = (along: number, back: number) => Site;

function lantern(b: Builder, l: Builder, x: number, y: number, z: number, size: number, flame: string) {
  const frame = new Builder();
  frame.cyl(.226, .161, .098, iron, [0, .046, 0], undefined, 6);
  frame.cyl(.144, .348, .193, iron, [0, .679, 0], undefined, 6);
  frame.ball(.058, brass, [0, .815, 0], 1, 6);
  for (let j = 0; j < 6; j++) {
    const a = j * pi / 3;
    rail(frame, [.192 * Math.cos(a), .046, .192 * Math.sin(a)], [.25 * Math.cos(a), .604, .25 * Math.sin(a)], .032, iron);
  }
  b.merge(frame, [x,y,z], 0, size);
  l.cyl(.233 * size, .172 * size, .519 * size, flame, [x, y + .344 * size, z], [0, pi / 6, 0], 6, 2.23);
}

function entrance(b: Builder, l: Builder, at: Locate) {
  for (const side of [-1, 1]) {
    let last = at(side * 2.4, 0);
    for (let j = 1; j <= 18; j++) {
      const a = 2.4 + j * 1.2;
      const q = at(side * a, 0);
      const thick = j % 6 === 0;
      const width = thick ? .136 : .074;
      const h = thick ? 1.784 : 1.556;
      b.box(width, h + .157, width, iron, [q.x, q.y + (h - .157) / 2, q.z], [0, q.yaw, 0]);
      b.cone(width * 1.316, .233, thick ? brass : iron, [q.x, q.y + h + .101, q.z], [0, q.yaw, 0], 4);
      for (const h of [.214, .367, 1.249, 1.365]) {
        rail(b, [last.x, last.y + h, last.z], [q.x, q.y + h, q.z], h < .25 ? .09 : .05, iron);
      }
      // The intermediate bars and both rails meet the same sloping segment.
      for (let i = 1; i <= 3; i++) {
        const f = i / 4;
        const x = last.x + f * (q.x - last.x), z = last.z + f * (q.z - last.z);
        const y = last.y + f * (q.y - last.y);
        b.box(.038, 1.241, .038, iron, [x, y + .846, z], [0, q.yaw, 0]);
        b.cone(.064, .154, iron, [x, y + 1.518, z], [0, q.yaw, 0], 4);
      }
      last = q;
    }

    const q = at(side * 2.4, 0);
    const post = new Builder(), fire = new Builder();
    post.box(.806, 3.111, .806, granite, [0, 1.414, 0]);
    for (let j = 0; j < 5; j++) {
      post.box(.829, .417, .829, j % 2 ? silver : stone, [0, .703 + j * .432, 0]);
    }
    post.box(1.003, .634, 1.003, granite, [0, .164, 0]);
    for (const h of [.447, 2.742, 2.983]) post.box(1.066, .141, 1.066, pale, [0, h, 0]);
    post.box(.496, .651, .093, iron, [0, 1.863, .44]);
    post.box(.389, .522, .102, brass, [0, 1.863, .444]);
    post.box(.216, .216, .078, iron, [0, 1.869, .466], [0, 0, pi / 4]);
    post.cyl(.152, .235, .228, iron, [0, 3.124, 0], undefined, 8);
    lantern(post, fire, 0, 3.203, 0, 1.393, '#a9e9d1');
    const yaw = q.yaw - pi / 2;
    b.merge(post, [q.x,q.y,q.z], yaw);
    l.merge(fire, [q.x,q.y,q.z], yaw);

    // Each leaf opens into the plot from a hinge in its own gatepost.
    const gate = new Builder();
    for (const height of [.287, 1.593]) gate.box(1.984, .093, .101, iron, [side * .927, height, 0]);
    let end: Point = [0, 1.903, 0];
    for (let i = 0; i < 9; i++) {
      const x = i * side * .233, top = 1.94 + .389 * Math.sin(i * .42) + .292 * i / 8;
      const point: Point = [x, top - .209, 0];
      if (i) rail(gate, end, point, .061, iron);
      end = point;
      const w = i % 4 ? .05 : .094;
      gate.box(w, top - .204, w, iron, [x, top / 2 + .102, 0]);
      gate.cone(.077, .183, i % 4 ? iron : brass, [x, top + .078, 0], undefined, 4);
    }
    gate.torus(.436, .043, brass, [side * .917,.936,0]);
    const pivot: Point = [q.x + side * .434 * Math.cos(yaw), q.y, q.z - side * .434 * Math.sin(yaw)];
    b.merge(gate, pivot, yaw + side * .979);
  }
}

function chapel(b: Builder, l: Builder, site: Site) {
  const g = new Builder(), light = new Builder();
  g.box(6.492, 1.627, 6.843, granite, [0, -.218, .658]);
  g.box(6.701, .237, 6.976, silver, [0, .519, .717]);
  g.box(6.03, 3.738, 5.193, stone, [0, 2.368, 0]);
  g.box(6.694, .328, 7.184, pale, [0, 4.291, .69]);
  g.box(6.897, .159, 7.384, granite, [0, 4.466, .69]);
  for (const x of [-2.563, -1.137, 1.137, 2.563]) {
    g.cyl(.22, .273, 3.22, silver, [x, 2.327, 3.575], undefined, 10);
    g.box(.706, .285, .693, pale, [x, .781, 3.575]);
    g.box(.743, .274, .729, pale, [x, 4.041, 3.575]);
    for (const h of [.989, 3.788]) g.cyl(.324, .301, .148, granite, [x, h, 3.575], undefined, 10);
    g.cyl(.371, .298, .118, silver, [x, 3.904, 3.575], undefined, 10);
  }
  for (let i = 0; i < 4; i++) {
    g.box(3.931 + .245 * i, .798, .438, i % 2 ? stone : silver, [0, .131 - .143 * i, 4.353 + .377 * i]);
  }
  const gable = new T.Shape();
  gable.moveTo(-3.37, 4.515);
  gable.lineTo(0, 6.674);
  gable.lineTo(3.37, 4.515);
  g.extrude(gable, 7.193, granite, [0, 0, -2.916]);
  const roof = new T.Shape();
  roof.moveTo(-3.661, 4.413);
  roof.lineTo(0, 6.693);
  roof.lineTo(3.661, 4.413);
  roof.lineTo(3.661, 4.617);
  roof.lineTo(0, 6.899);
  roof.lineTo(-3.661, 4.617);
  g.extrude(roof, 7.919, slate, [0, 0, -3.231]);
  g.box(.182, .167, 8.004, pale, [0, 6.826, .734]);
  for (const d of [-1, 1]) {
    rail(g, [d * 3.663, 4.514, 4.694], [0, 6.779, 4.694], .159, silver);
    for (let i = 0; i < 8; i++) rail(g, [0, 6.814, -2.841 + 1.019 * i], [d * 3.663, 4.593, -2.841 + 1.019 * i], .072, '#52566d');
    for (const z of [-2.4, 0, 2.398]) g.box(.359, 3.862, .389, silver, [d * 3.018, 2.469, z]);
    for (const z of [-1.18, 1.18]) {
      const rot: Point = [0, d * pi / 2, 0];
      g.extrude(roundHead(.681, 1.492), .176, pale, [d * 2.969, 1.341, z], rot, 0, 6);
      g.extrude(roundHead(.563, 1.392), .141, iron, [d * 3.046, 1.42, z], rot, 0, 6);
      light.add(new T.ShapeGeometry(roundHead(.437, 1.304), 6), '#d2a265', [d * 3.193, 1.493, z], rot, 1, .862);
      g.box(.084, 1.75, .067, iron, [d * 3.225, 2.354, z]);
      for (const y of [2.047, 2.642]) g.box(.082, .065, .914, iron, [d * 3.223, y, z]);
    }
  }

  // Rose window, bronze door panels and votive lanterns under the portico.
  g.torus(.637, .084, silver, [0, 5.308, 4.359]);
  light.cyl(.592, .592, .098, '#f0a767', [0, 5.308, 4.336], [pi / 2, 0, 0], 16, 1.259);
  for (let j = 0; j < 8; j++) {
    const a = j * pi / 4;
    const x = Math.cos(a), y = Math.sin(a);
    rail(g, [0,5.308,4.403], [.639 * x,5.308 + .639 * y,4.403], .049, iron);
    if (j % 2) light.cyl(.083, .083, .024, '#aecab9', [.389 * Math.cos(a + .389), 5.308 + .389 * Math.sin(a + .389), 4.395], [pi / 2, 0, 0], 6);
  }
  g.torus(.288, .035, iron, [0, 5.308, 4.423]);
  g.extrude(roundHead(1.136, 2.296), .211, pale, [0, .58, 2.512]);
  g.extrude(roundHead(.967, 2.19), .147, dark, [0, .61, 2.665]);
  light.add(new T.ShapeGeometry(roundHead(.793, .073), 6), '#f3a457', [0, 2.793, 2.841], undefined, 1, 1.154);
  for (const d of [-1, 1]) {
    g.box(.797, 2.129, .115, oak, [d * .418, 1.706, 2.812]);
    g.box(.648, 1.16, .069, '#3f302d', [d * .417, 1.997, 2.87]);
    g.box(.637, .532, .069, '#3f302d', [d * .417, 1.041, 2.873]);
    g.cyl(.073, .067, .099, brass, [d * .177, 1.688, 2.935], [pi / 2,0,0], 8);
    rail(g, [0,2.789,2.877], [d * .594,3.397,2.877], .066, iron);
    g.box(.317, .182, .498, iron, [d * 1.929, 2.179, 2.786]);
    lantern(g, light, d * 1.929, 2.262, 2.965, .843, '#ffc178');
  }
  const p: Point = [site.x,site.y,site.z];
  b.merge(g, p, site.yaw - pi / 2);
  l.merge(light, p, site.yaw - pi / 2);
}

function markers(b: Builder, l: Builder, at: Locate, rng: Rng) {
  // Retain the original random spacing, tilt and cross silhouettes. Leave
  // space for the steps and foundation at the end of the upper path.
  const petals = new Rng(18221);
  for (let row = 0; row < 6; row++) {
    for (let i = -8; i <= 8; i++) {
      if (!i || rng.chance(.18)) continue;
      const a = i * 2.7 + rng.range(-.4, .4), back = 4 + row * 4.6 + rng.range(-.5, .5);
      const q = at(a, back);
      const h = rng.range(.8, 1.3);
      const c = rng.pick(['#9a9491', '#767683', '#9a9c9a', '#81897f']);
      const tilt: Point = [rng.range(-.12, .12), 0, rng.range(-.14, .14)];
      const cross = rng.chance(.25);
      if (row >= 4 && Math.abs(a - 9) < 4.5) continue;
      const grave = new Builder(), light = new Builder();
      grave.box(.949, .313, .49, granite, [0, .006, 0]);
      grave.box(.871, .111, .423, c, [0, .183, 0]);
      if (cross) {
        grave.box(.183, h * 1.3, .177, c, [0, h * .65 + .182, 0], tilt);
        grave.box(.748, .181, .179, c, [-h * .3 * tilt[2], h * .95 + .182, h * .3 * tilt[0]], tilt);
      } else {
        const arch = roundHead(.38, h * .662);
        grave.extrude(arch, .208, c, [0, .136, -.103], tilt, 0, 5);
        // Move the inset face with the marker's lean.
        const plaque = new T.ShapeGeometry(roundHead(.268, h * .49), 5);
        plaque.translate(0, .187, .214);
        grave.add(plaque, i % 2 ? granite : '#736e69', [0, .136, -.103], tilt);
        if ((i + row) % 3) {
          const motif = row % 2 ? new T.CircleGeometry(.079, 10) : new T.PlaneGeometry(.117, .117);
          motif.rotateZ(pi / 4);
          motif.translate(0, h * .49 + .267, .222);
          grave.add(motif, pale, [0, .136, -.103], tilt);
        }
        for (let line = 0; line < (i % 2 ? 3 : 2); line++) {
          const engraving = new T.PlaneGeometry(line === 0 ? .385 : .262 - line * .043, line === 0 ? .038 : .021);
          engraving.translate(0, h * .49 + .123 - line * .07, .224);
          grave.add(engraving, stone, [0,.136,-.103], tilt);
        }
      }
      if (petals.chance(.17)) {
        grave.cyl(.113, .084, .237, '#6a775e', [.409, .084, .364], undefined, 7);
        for (let j = 0; j < 6; j++) {
          const top: Point = [.423 + petals.range(-.113,.11), petals.range(.377,.544), .356 + petals.range(-.081,.081)];
          rail(grave, [.41,.159,.365], top, .01, '#4d633a');
          grave.add(new T.IcosahedronGeometry(.044), petals.pick(['#cc8463', '#ead1a6', '#9b554e']), top);
        }
      } else if (petals.chance(.145)) {
        grave.box(.37, .217, .317, granite, [-.171,.057,.266]);
        grave.cyl(.095, .081, .147, '#985130', [-.17,.238,.285], undefined, 7);
        light.cyl(.069, .091, .053, '#f7bd71', [-.17,.338,.285], undefined, 7, 1.66);
      }
      const origin: Point = [q.x,q.y,q.z];
      b.merge(grave, origin, q.yaw - pi / 2);
      if (!light.empty) l.merge(light, origin, q.yaw - pi / 2);
    }
  }
}

function path(b: Builder, at: Locate) {
  const stone = (a: number, back: number, turn: boolean, index: number) => {
    const q = at(a, back);
    const colour = index % 3 ? '#858074' : '#77726e';
    b.box(1.411, .152, .693, colour, [q.x, q.y - .031, q.z], [0, q.yaw + (turn ? 0 : pi / 2), 0]);
  };
  for (let j = 0; j < 30; j++) stone(0, -1.65 + .72 * j, false, j);
  for (let j = 0; j < 12; j++) stone(1.104 + .72 * j, 19.131, true, j);
  for (let j = 0; j < 3; j++) stone(9, 20.193 + .72 * j, false, j);
  // Slip behind the shelter from either end of the raised pavement.
  for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {
    const q = at(side * (1.017 + i * .594), -1.373);
    const h = .082 + i * .063;
    b.box(1.195, h + .137, .568, silver, [q.x, q.y + (h - .137) * .5, q.z], [0, q.yaw, 0]);
  }
}

function boundary(b: Builder, at: Locate) {
  const rng = new Rng(4231);
  const yew = (q: Site, height: number) => {
    b.cyl(.076, .138, height * .544, '#594a3d', [q.x, q.y + height * .187, q.z], undefined, 7);
    for (let j = 0; j < 6; j++) {
      const w = height * (.189 - .015 * j), h = height * (.307 + j * .109);
      b.add(new T.IcosahedronGeometry(1), rng.pick(['#25433a','#375441','#365347','#325148']),
        [q.x + rng.range(-.169,.164), q.y + h, q.z + rng.range(-.141,.171)], [0,j * 1.83,.069], [w, height * .246, w * .956]);
    }
  };
  const link = (q: Site, p: Site, column: boolean) => {
    for (const [y, size, c] of [[.095,.614,granite], [.502,.478,stone], [.774,.537,silver]] as const) {
      rail(b, [q.x, q.y + y, q.z], [p.x, p.y + y, p.z], size, c);
    }
    if (column) {
      b.box(.682, 1.366, .682, granite, [p.x,p.y + .488,p.z], [0,p.yaw,0]);
      b.box(.794, .143, .796, pale, [p.x,p.y + 1.178,p.z], [0,p.yaw,0]);
    }
  };
  let prev = at(-24, 31);
  for (let j = 1; j <= 32; j++) {
    const q = at(-24 + j * 1.5, 31);
    link(prev, q, j % 4 === 0);
    if (j % 6 === 2 || j === 4) yew(at(-24 + j * 1.5, 32.33), rng.range(3.73, 6.84));
    prev = q;
  }
  for (const side of [-1, 1]) {
    prev = at(side * 24, 0);
    for (let j = 1; j <= 20; j++) {
      const q = at(side * 24, j * 1.55);
      link(prev, q, j % 4 === 0);
      if (j === 8 || j === 16) yew(at(side * 25.24, j * 1.55), rng.range(3.76, 5.18));
      prev = q;
    }
  }
}

export function churchyard(route: Route, terrain: Terrain, b: Builder, l: Builder, rng: Rng) {
  const s = route.stops[9];
  const margin = route.at(s).hw + BAY + 5.4;
  const at: Locate = (along, back) => {
    const q = route.offset(s + along, margin + back);
    return { ...q, y: terrain.surface(q.x, q.z) };
  };
  entrance(b, l, at);
  boundary(b, at);
  chapel(b, l, at(9, 26));
  markers(b, l, at, rng);
  path(b, at);
  return at;
}
