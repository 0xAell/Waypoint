import * as T from 'three';
import { Builder, glow, matte } from '../core/builder';
import { Rng } from '../core/math';
import type { Box } from './colliders';
import { nearby, rail, type Point } from './craft';
import type { Route } from './route';
import type { Terrain } from './terrain';

const pi = Math.PI;
const trim = '#e2d1b7', base = '#625d59', iron = '#2e3d3f', brass = '#b98247', wood = '#754633';

export const doorBay = (bays: number) => Math.round(.3 * bays - .5);

function doorX(b: Box) {
  const bays = Math.round(b.hx * 2 / 2.6);
  return b.hx * (2 * (doorBay(bays) + .5) / bays - 1);
}

/** Porch, steps, path and opening in the fence all use the same threshold. */
function local(b: Box, x: number, z: number): [number,number] {
  return [b.x + x * Math.cos(b.yaw) + z * Math.sin(b.yaw), b.z - x * Math.sin(b.yaw) + z * Math.cos(b.yaw)];
}

export function cottageFloor(b: Box, terrain: Terrain) {
  return Math.max(...[-b.hx, doorX(b), b.hx].map(x => terrain.surface(...local(b, x, b.hz)))) + .127;
}

type Home = { plot: Box; floor: number; paint: string };
type Kit = { solid: Builder; light: Builder; fine: Builder };

function porch(home: Home, kit: Kit, rng: Rng) {
  const { plot, floor, paint } = home;
  const b = new Builder(), l = new Builder(), f = new Builder();
  const door = doorX(plot);
  const [x,z] = local(plot, door, plot.hz);
  const offset: Point = [x,floor,z];
  const hipped = rng.chance(.64), on = rng.chance(.72);
  b.box(plot.hx * 2 + .135, 1.697, plot.hz * 2 + .129, base, [-door, -.821, -plot.hz]);
  b.box(2.609, .953, 1.616, '#92877b', [0, -.446, .791]);
  b.box(2.713, .151, 1.677, '#aa9982', [0, .022, .788]);
  b.box(2.234, .558, .392, '#8c7f73', [0, -.306, 1.772]);

  // Cover a full ground-floor bay behind the casing, including its sill.
  b.box(1.999, 2.546, .129, '#96846f', [0, 1.279, .026]);
  b.box(1.485, 2.394, .162, trim, [0, 1.288, .064]);
  b.box(1.199, 2.244, .109, paint, [0, 1.233, .164]);
  (on ? l : b).box(.922, .753, .028, on ? '#ffc575' : '#304253', [0, 1.804, .237], undefined, .874);
  for (const k of [-1, 0, 1]) b.box(.051, .826, .071, paint, [k * .465, 1.804, .255]);
  b.box(.987, .058, .054, paint, [0, 1.797, .258]);
  for (const side of [-1,1]) {
    f.box(.386, .784, .056, '#273836', [side * .256, .74, .217]);
    f.box(.328, .718, .064, paint, [side * .256, .748, .222]);
    b.box(.144, 2.298, .147, trim, [side * 1.129, 1.246, 1.379]);
    b.box(.198, .549, .189, '#b9ab98', [side * 1.129, .371, 1.379]);
    for (const h of [.692, 2.251]) f.box(.225, .081, .216, trim, [side * 1.129, h, 1.379]);
    rail(f, [side * 1.129, 1.974, 1.379], [side * .699, 2.456, 1.379], .108, trim);
  }
  f.box(.371, .084, .088, brass, [0, 1.228, .241]);
  f.cyl(.062, .049, .184, brass, [.493, 1.087, .269], [pi / 2,0,0], 8);
  b.box(2.792, .146, 1.763, trim, [0, 2.448, .861]);
  if (hipped) {
    const gable = new T.Shape();
    gable.moveTo(-1.448, 2.504);
    gable.lineTo(0, 3.151);
    gable.lineTo(1.448, 2.504);
    b.extrude(gable, 1.773, paint, [0, 0, 0]);
    for (const side of [-1,1]) {
      b.box(1.721, .139, 1.911, iron, [side * .738, 2.862, .942], [0, 0, -side * .436]);
      rail(b, [side * 1.528, 2.498, 1.884], [0, 3.169, 1.884], .096, trim);
    }
    f.cyl(.128, .128, .049, brass, [0, 2.777, 1.783], [pi / 2,0,0], 8);
  } else {
    b.box(2.894, .142, 1.876, paint, [0, 2.584, .912]);
    b.box(2.981, .082, 1.944, iron, [0, 2.689, .923]);
  }
  b.cyl(.104, .179, .166, iron, [0, 2.362, 1.057], undefined, 8);
  (on ? l : b).ball(.102, on ? '#ffcf8a' : '#b8a37a', [0, 2.243, 1.057], [1,1.188,1], 8, on ? 1.92 : 1);

  kit.solid.merge(b, offset, plot.yaw);
  kit.fine.merge(f, offset, plot.yaw);
  if (!l.empty) kit.light.merge(l, offset, plot.yaw);
}

function frontWalk(home: Home, route: Route, terrain: Terrain, kit: Kit) {
  const { plot, floor } = home;
  const [x,z] = local(plot, doorX(plot), plot.hz + 1.958);
  const { s, lat } = route.project(x, z, 45);
  const p = route.at(s), side = lat > 0 ? 1 : -1;
  const exit = route.offset(s, side * (p.hw + (side > 0 ? p.bay : 0) + 3.623));
  const dx = exit.x - x, dz = exit.z - z;
  const d = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(d / .635));
  const yaw = Math.atan2(dx, dz);
  for (let i = 0; i < n; i++) {
    const f = (i + .5) / n;
    const a = x + dx * f, c = z + dz * f;
    const y = terrain.surface(a,c);
    // Flat stones at the threshold, then steps up to the raised footpath.
    const rise = Math.max(.047, floor - y - .103 * i, p.y + .135 - (n - i) * .081 - y);
    kit.solid.box(1.232, rise + .153, d / n - .018, i % 2 ? '#8e8371' : '#9d9683',
      [a, y + (rise - .153) / 2, c], [0,yaw,0]);
  }
  return { s, side };
}

function flowerBed(home: Home, kit: Kit, terrain: Terrain, rng: Rng) {
  const { plot } = home;
  const flowerBox = rng.chance(.53);
  const x = plot.hx * .514;
  const [mx,mz] = local(plot, x, plot.hz + .697);
  const y = terrain.surface(mx,mz);
  const bed = new Builder();
  const w = rng.range(2.31,3.78);
  const leaf = rng.pick(['#426348','#68814e','#557954','#355749']);
  const bloom = rng.pick(['#dd9760','#bd684b','#dac4a7','#b34744']);
  if (flowerBox) {
    bed.box(w, .557, .685, wood, [0, .042, 0]);
    bed.box(w + .111, .084, .765, '#985a3b', [0, .31, 0]);
    bed.box(w - .109, .108, .622, '#493323', [0, .319, 0]);
  }
  const count = flowerBox ? 13 : 7;
  for (let i = 0; i < count; i++) {
    const u = w * ((i + .5) / count - .5);
    const h = flowerBox ? rng.range(.118,.269) : rng.range(.349,.583);
    const z = rng.range(-.152,.142);
    const [x0,z0] = local(plot, x + u, plot.hz + .697 + z);
    const base = flowerBox ? .342 : terrain.surface(x0,z0) - y;
    bed.add(new T.IcosahedronGeometry(1), leaf, [u, base + h * .522, z], [0,i,.24], [h * 1.268,h,h * 1.196]);
    if (flowerBox) {
      for (const side of [-1,1]) bed.add(new T.IcosahedronGeometry(.071), bloom, [u + side * .079, base + h * 1.479, z + .05]);
    }
  }
  kit.solid.merge(bed, [mx,y,mz], plot.yaw);
}

function mailbox(kit: Kit, q: Site, side: number, ink: string) {
  const b = new Builder();
  b.box(.114, 1.739, .12, wood, [0, .265, 0]);
  b.box(.384, .078, .666, trim, [0, 1.137, 0]);
  const bin = new T.Shape();
  bin.moveTo(-.164, 0);
  bin.lineTo(.164, 0);
  bin.lineTo(.164, .166);
  bin.absarc(0, .166, .164, 0, pi, false);
  b.extrude(bin, .504, ink, [0, 1.17, -.252], undefined, 0, 5);
  b.box(.209, .086, .019, trim, [0, 1.304, .259]);
  b.box(.031, .312, .037, '#b93629', [.172, 1.449, .062]);
  b.box(.032, .085, .15, '#dd4c36', [.174, 1.599, .002]);
  kit.fine.merge(b, [q.x,q.y + .356,q.z], q.yaw - side * pi / 2);
}

type Site = { x: number; y: number; z: number; yaw: number };

function pumpkin(kit: Kit, at: Site, yaw: number, size: number) {
  const b = new Builder(), l = new Builder();
  const body = new T.SphereGeometry(.395, 20, 9);
  const p = body.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const ridge = 1 + .061 * Math.cos(10 * Math.atan2(x,z));
    p.setXYZ(i, x * ridge, y * (.842 - .55 * y * y), z * ridge);
  }
  body.computeVertexNormals();
  b.add(body, '#cd6121', [0, .281, 0]);
  b.cyl(.042, .087, .192, '#695b2f', [0, .631, 0], [0, 0, .31], 6);
  for (const d of [-1, 1]) {
    const eye = new T.Shape();
    eye.moveTo(-.092, 0);
    eye.lineTo(.068, 0);
    eye.lineTo(0, .129);
    l.extrude(eye, .142, '#ffb437', [d * .096,.348,.272], [.252, d * .384, 0]);
  }
  const grin = new T.Shape();
  grin.moveTo(-.185, .239);
  grin.lineTo(-.059,.198);
  grin.lineTo(-.045,.169);
  grin.lineTo(.015,.171);
  grin.lineTo(.026,.198);
  grin.lineTo(.185,.239);
  grin.quadraticCurveTo(0,.026,-.185,.239);
  l.extrude(grin, .114, '#ffb437', [0,-.046,.287], [-.198,0,0], 0, 5);
  const root: Point = [at.x, at.y, at.z];
  kit.solid.merge(b, root, yaw, size);
  kit.light.merge(l, root, yaw, size);
}

function fences(route: Route, terrain: Terrain, from: number, to: number, doors: { s: number; side: number }[], kit: Kit, rng: Rng) {
  for (const side of [-1,1]) {
    const openings = doors.filter(d => d.side === side);
    const at = (s: number, over = 4.247) => {
      const q = route.offset(s, side * (route.at(s).hw + over));
      return { ...q, y: terrain.surface(q.x,q.z) };
    };
    const breaks = [...openings.map(d => [d.s - .913, d.s + .913]), [route.stops[10] - 24, route.stops[10] + 24]].sort((a,b) => a[0] - b[0]);
    const span = (a: number, b: number) => {
      if (b - a < .728) return;
      const n = Math.ceil((b - a) / 2.733);
      const paint = rng.pick(['#c3b8a6', '#a1aea2', '#cabda2', '#c3b7a2']);
      let last = at(a);
      for (let i = 0; i <= n; i++) {
        const s = a + (b - a) * i / n;
        const q = at(s);
        const end = i === 0 || i === n;
        const width = end ? .174 : .116;
        const h = end ? 1.571 : 1.423;
        kit.solid.box(width, h + .152, width, paint, [q.x, q.y + (h - .152) / 2, q.z], [0,q.yaw,0]);
        if (end) {
          kit.solid.box(.24, .083, .24, trim, [q.x, q.y + h, q.z], [0,q.yaw,0]);
          if (rng.chance(.354)) pumpkin(kit, { ...q, y: q.y + h + .045 }, q.yaw - side * pi / 2, .625);
          else kit.fine.cone(.157, .148, trim, [q.x, q.y + h + .113, q.z], [0, q.yaw + pi / 4, 0], 4);
        }
        if (!i) continue;
        for (const level of [.698, 1.131]) rail(kit.solid, [last.x,last.y + level,last.z], [q.x,q.y + level,q.z], .083, paint);
        const count = Math.max(2, Math.ceil(Math.hypot(last.x - q.x, last.z - q.z) / .33));
        for (let j = 1; j < count; j++) {
          const u = j / count;
          const x = last.x + (q.x - last.x) * u, z = last.z + (q.z - last.z) * u;
          const y = last.y + (q.y - last.y) * u;
          const setback = .048 * side;
          kit.solid.box(.054, 1.417, .163, paint, [x - setback * Math.cos(q.yaw), y + .657, z + setback * Math.sin(q.yaw)], [0,q.yaw,0]);
        }
        if (i > 1 && i < n && rng.chance(.356)) {
          const p = at(s, 5.271);
          pumpkin(kit, p, p.yaw - side * pi / 2 + rng.range(-.33,.33), rng.range(.736,1.095));
        }
        last = q;
      }
      if (b - a > 3.47 && rng.chance(.737)) mailbox(kit, at(b - .45, 4.485), side, rng.pick(['#567066','#98402f','#2a4d5a']));
    };
    let start = from;
    for (const [a,b] of breaks) {
      if (a > start) span(start, Math.min(a,to));
      start = Math.max(start,b);
    }
    if (start < to) span(start,to);
  }
}

export function frontGardens(route: Route, terrain: Terrain, homes: Home[], [from, to]: [number,number]) {
  const kit: Kit = { solid: new Builder(), light: new Builder(), fine: new Builder() };
  const rng = new Rng(1771), beds = new Rng(8181);
  const gates = homes.map(home => {
    porch(home, kit, rng);
    flowerBed(home, kit, terrain, beds);
    return frontWalk(home, route, terrain, kit);
  });
  fences(route, terrain, from, to, gates, kit, rng);
  const center = route.at((from + to) / 2);
  const batch = (distance: number, ...pieces: T.Mesh[]) => {
    for (const mesh of pieces) mesh.position.set(-center.x, 0, -center.z);
    const level = nearby(distance, ...pieces);
    level.position.set(center.x, 0, center.z);
    return level;
  };
  const group = new T.Group();
  group.add(batch(224, kit.solid.mesh(matte), kit.light.mesh(glow, false)), batch(127, kit.fine.mesh(matte, false)));
  return group;
}
