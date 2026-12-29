import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { glow, matte } from '../core/builder';
import { Rng } from '../core/math';
import { Paint, beam, half, brass, gold, ink, PI, wood, type XYZ } from './art';
import { Panels, nearby, planks } from './panels';
import { masonry, paintFor, shopSheets } from './shops';
import { shopFloor } from './addresses';
export { shopFloor } from './addresses';
import { display } from './counters';

const sides = [-1, 1];
const dark = '#1a1d27', walnut = '#563331', trim = '#ad7549';
const storeys = [2, 1, 2, 3, 2, 2, 3, 1, 2, 3, 2, 1, 2, 3, 1, 2, 2, 3, 1, 2, 2, 1];

function canopy(p: Paint, cloth: Panels, x: number, w: number, stripe: string, style: number) {
  const stitched = style === 0, reach = style === 1 ? 0.737 : 1.201;
  const n = w > 4.2 ? 15 : 11;
  const dx = w / n;
  for (let j = 0; j < n; j++) {
    const shade = j % 2 === 0 || style === 1 ? stripe : '#eac992';
    const l = x - w * 0.5 + j * dx;
    for (let i = 0; i < 4; i++) {
      const surface = (f: number, k: number): XYZ => [
        l + k * dx,
        2.966 - 0.397 * f - (stitched ? 0.052 : -0.067) * Math.sin(PI * f),
        0.337 + reach * f,
      ];
      cloth.quad(surface((i + 1) / 4, 0), surface((i + 1) / 4, 1), surface(i / 4, 1), surface(i / 4, 0),
        shade, undefined, 0.8 + i * 0.079);
    }
    // A piped scallop at the hem folds back under the roller.
    const hem = (i: number, offset: number): XYZ => [
      l + dx * i / 4, 2.478 + offset - (style === 1 ? 0.025 : 0.121) * Math.sin(i * PI / 4), reach + 0.338,
    ];
    for (let i = 0; i < 4; i++) {
      cloth.quad(hem(i, 0), hem(i + 1, 0), [l + dx * (i + 1) / 4, 2.57, reach + 0.338],
        [l + dx * i / 4, 2.57, reach + 0.338], shade);
      cloth.quad(hem(i, -0.023), hem(i + 1, -0.023), hem(i + 1, 0), hem(i, 0), '#cf914e');
    }
  }
  for (const s of sides) {
    const at = x + s * (w / 2 - 0.021);
    beam(p.b, [at, 1.996, 0.396], [at, 2.531, 0.318 + reach], 0.022, trim, 1, 5);
  }
  p.b.box(w, 0.052, 0.057, trim, [x, 2.524, 0.298 + reach]);
}

function outerRooms(root: T.Group, i: number, rng: Rng, lit: Panels, p: Paint, small: Paint) {
  const { b, l } = p;
  const [paint, base, , , wall] = paintFor(i);
  const floors = storeys[i] ?? 1;
  const roofline = 3.99 + floors * 2.44 + rng.range(0.07, 0.48);
  const top = rng.range(1.63, 3.17);
  const stone = new Panels();
  const sheets = shopSheets();
  // Wall setback leaves a real recess below for the shop and counter.
  b.box(5.999, roofline, 4.98, base, [0, roofline / 2, -3.41]);
  b.box(5.997, roofline - 3.97, 0.916, wall, [0, (roofline + 3.97) / 2, -0.468]);
  stone.front(0, (roofline + 3.96) / 2, 0.005, 5.999, roofline - 3.96, wall, [0, 0, 1.73, (roofline - 3.96) / 3]);
  stone.hang(root, masonry(), true);
  const bay = [1, 5, 11, 16, 20].includes(i);
  for (let floor = 0; floor < floors; floor++) {
    const y = 5.181 + floor * 2.44;
    const count = bay && !floor ? 2 : 3;
    const width = count === 2 ? 1.587 : 1.123;
    let previous = -1;
    for (let j = 0; j < count; j++) {
      const x = (j - (count - 1) / 2) * (count === 2 ? 2.613 : 1.813);
      const depth = count === 2 ? 0.373 : 0.123;
      b.box(width + 0.232, 1.817, depth, dark, [x, y, depth * 0.5 + 0.024]);
      const awake = rng.chance(floor ? 0.41 : 0.79);
      const choices = awake ? [1, 2, 3, 4, 6, 7, 8, 9, 11, 12, 13, 14] : [0, 5, 10, 15];
      const sash = rng.pick(choices.filter(i => i !== previous));
      previous = sash;
      lit.front(x, y, depth + 0.027, width, 1.61, '#ffeed4', sheets.sash(sash), awake ? rng.range(0.64, 1.64) : 0.49);
      b.box(width + 0.436, 0.116, depth + 0.282, '#98725b', [x, y - 0.873, (depth + 0.282) * 0.5]);
      b.box(width + 0.353, 0.093, depth + 0.193, base, [x, y + 0.916, (depth + 0.193) * 0.5]);
      if (floor === 0) {
        small.b.box(0.038, 1.605, 0.047, walnut, [x, y, depth + 0.053]);
        small.b.box(width, 0.051, 0.051, walnut, [x, y + 0.209, depth + 0.053]);
        if ((j + i) % 3 === 0) {
          for (const side of sides) {
            const u = x + side * (width * 0.5 + 0.198);
            small.b.box(0.241, 1.653, 0.081, paint, [u, y, depth + 0.054]);
            for (let v = -3; v < 4; v++) small.b.box(0.224, 0.074, 0.044, base, [u, y + v * 0.202, depth + 0.097]);
          }
        } else {
          small.b.box(width + 0.042, 0.207, 0.31, walnut, [x, y - 0.731, depth + 0.115]);
          small.b.box(width + 0.049, 0.038, 0.341, trim, [x, y - 0.645, depth + 0.122]);
          for (let k = 0; k < 11; k++) {
            const u = x + width * (k / 11 - 0.445), v = y - rng.range(0.48, 0.627);
            small.b.add(new T.OctahedronGeometry(0.119), rng.pick(['#42755d', '#395348', '#66804b']),
              [u, v, depth + 0.189], [0, k, k * 0.917], [1.41, 1.12, 0.7]);
            if (k % 2) small.l.add(new T.OctahedronGeometry(0.072), rng.pick(['#e76b3e', '#ffd982', '#dd5251']),
              [u, v + 0.091, depth + 0.222], undefined, 1, 0.89);
          }
        }
      }
    }
    b.box(5.957, 0.093, 0.196, base, [0, y + 1.197, 0.116]);
  }
  for (const s of sides) {
    b.box(0.125, roofline - 3.852, 0.168, dark, [s * 2.83, (roofline + 3.852) / 2, 0.073]);
    for (let h = 4.33; h < roofline; h += 2.3) small.b.box(0.163, 0.053, 0.226, trim, [s * 2.83, h, 0.084]);
  }
  const gable = new T.Shape();
  gable.moveTo(-3, 0);
  if (i % 4 === 2) {
    gable.lineTo(-1.276, top * 0.864);
    gable.lineTo(1.276, top * 0.864);
  } else gable.lineTo((i % 3 - 1) * 0.274, top);
  gable.lineTo(3, 0);
  gable.closePath();
  b.extrude(gable, 5.36, wall, [0, roofline, -5.264]);
  b.box(6.011, 0.191, 0.56, ink, [0, roofline, 0.046]);
  const roof = rng.pick(['#314655', '#2a5b59', '#663b43', '#354255']);
  for (const s of sides) {
    const dw = i % 4 === 2 ? 1.731 : 3 - s * (i % 3 - 1) * 0.274;
    const dy = i % 4 === 2 ? top * 0.864 : top;
    b.box(Math.hypot(dw, dy) + 0.284, 0.18, 5.92, roof, [s * (3 - dw / 2), roofline + dy / 2, -2.5], [0, 0, -s * Math.atan(dy / dw)]);
    b.box(Math.hypot(dw, dy) + 0.274, 0.055, 0.11, trim, [s * (3 - dw / 2), roofline + dy / 2, 0.466], [0, 0, -s * Math.atan(dy / dw)]);
  }
  if (i % 4 === 2) b.box(2.698, 0.181, 5.91, roof, [0, roofline + top * 0.864, -2.5]);
  b.cyl(0.438, 0.438, 0.157, base, [0, roofline + 0.789, 0.159], [half, 0, 0], 12);
  l.cyl(0.333, 0.333, 0.037, i % 3 ? '#ffbd57' : '#659096', [0, roofline + 0.789, 0.238], [half, 0, 0], 12, 0.92);
  b.box(0.058, 0.69, 0.084, dark, [0, roofline + 0.789, 0.274]);
  b.box(0.72, 0.046, 0.084, dark, [0, roofline + 0.789, 0.274]);
  b.box(0.621, top, 0.621, walnut, [1.75, roofline + top * 0.85, -2.4]);
  b.box(0.777, 0.147, 0.755, '#352833', [1.75, roofline + top * 1.355, -2.4]);
}

const canvas = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
export function shop(scene: T.Scene, i: number, depot = false) {
  const root = new T.Group(), p = new Paint(), small = new Paint();
  const { b, l } = p;
  const room = new Panels(), type = new Panels(), woodwork = new Panels(), cloth = new Panels();
  const rng = new Rng(5231 + i);
  const atlas = shopSheets();
  const [paint, base, stripe, gilt] = paintFor(i);
  const { plot, jamb: s, bay, door } = shopFloor(i);
  const short = [1, 5, 7, 11, 12, 15, 19, 23].includes(i);
  outerRooms(root, i, rng, room, p, small);

  // A 1.3 metre deep bay. Frame, sill, stock and the back room occupy
  // separate depth planes so they read convincingly from either side.
  for (const x of [-2.839, 2.839, 1.141 * s]) {
    b.box(0.281, 3.08, 1.331, base, [x, 1.538, -0.291]);
    b.box(0.208, 2.831, 0.148, paint, [x, 1.523, 0.401]);
    small.b.box(0.071, 2.581, 0.036, '#3b282b', [x, 1.494, 0.488]);
    for (const y of [0.134, 0.463, 2.48, 2.81]) {
      small.b.box(0.263, 0.074, 0.191, trim, [x, y, 0.415]);
      small.b.box(0.232, 0.021, 0.199, gilt, [x, y + 0.035, 0.413]);
    }
  }
  b.box(5.84, 0.147, 1.54, dark, [0, 0.066, -0.227]);
  // The panelling ends at the back of the worktop, leaving 69 cm for staff.
  b.box(3.769, 0.471, 0.651, paint, [bay, 0.349, 0.125]);
  b.box(3.821, 0.108, 0.846, wood, [bay, 0.594, 0.223]);
  b.box(3.861, 0.039, 0.141, trim, [bay, 0.623, 0.597]);
  for (let j = -1; j <= 1; j++) {
    const x = bay + j * 1.187;
    small.b.box(1.099, 0.345, 0.043, base, [x, 0.351, 0.459]);
    small.b.box(1.006, 0.246, 0.054, paint, [x, 0.348, 0.472]);
    small.b.box(0.132, 0.132, 0.026, trim, [x, 0.348, 0.511], [0, 0, PI / 4]);
  }
  room.front(bay, 1.57, -0.861, 3.806, 2.094, '#ffe8ca', atlas.room(i), .936);
  b.box(3.82, 0.358, 0.166, walnut, [bay, 2.652, -0.844]);
  b.box(3.881, 0.188, 1.474, base, [bay, 2.842, -0.198]);
  b.box(3.894, 0.108, 0.16, base, [bay, 2.19, 0.48]);
  b.box(3.855, 0.028, 0.146, trim, [bay, 2.168, 0.512]);
  const muntin = [0, 1, 2, 6, 9, 12, 13, 14, 17, 19, 21].includes(i) ? 1.297 : .934;
  for (const d of sides) {
    b.box(0.064, 1.631, 0.102, base, [bay + d * muntin, 1.396, 0.497]);
    small.b.box(0.021, 1.531, 0.034, trim, [bay + d * muntin, 1.397, 0.546]);
    const x = bay + d * 1.247;
    small.b.cyl(0.016, 0.016, 0.301, walnut, [x, 2.584, -0.12], undefined, 5);
    small.b.cyl(0.062, 0.186, 0.174, paint, [x, 2.368, -0.12], undefined, 8);
    small.l.cyl(0.169, 0.176, 0.025, '#ffd180', [x, 2.278, -0.12], undefined, 8, 2.13);
    small.l.ball(0.068, '#ffcb6c', [x, 2.22, -0.117], 1, 6, 2.32);
  }
  for (let j = 0; j < 9; j++) {
    const u = bay + (j - 4) * 0.414;
    b.box(0.374, 0.365, 0.073, base, [u, 2.421, 0.413]);
    l.box(0.335, 0.248, 0.027, j % 2 ? '#eb8d40' : '#ffc477', [u, 2.376, 0.465], undefined, 0.683);
    if (j % 2 === 0) small.b.box(0.114, 0.114, 0.024, paint, [u, 2.367, 0.491], [0, 0, PI / 4]);
  }
  display(scene, root, i, bay);

  // Recessed shop door, kickplate and a canvas-bound mail slot.
  b.box(1.512, 2.813, 0.819, base, [door, 1.397, -0.512]);
  b.box(1.311, 2.719, 0.188, paint, [door, 1.371, -0.017]);
  woodwork.front(door, 0.65, 0.081, 1.247, 1.079, paint);
  type.front(door, 1.816, 0.092, 1.034, 1.269, '#ffe1bb', atlas.door(i), 0.987);
  b.box(0.054, 1.354, 0.067, base, [door, 1.821, 0.128]);
  b.box(1.137, 0.073, 0.065, base, [door, 1.983, 0.125]);
  for (const d of sides) {
    small.b.box(0.401, 0.559, 0.06, base, [door + d * 0.241, 0.602, 0.114]);
    small.b.box(0.327, 0.464, 0.076, paint, [door + d * 0.241, 0.128 + 0.481, 0.121]);
    small.b.box(0.03, 1.302, 0.029, trim, [door + d * 0.531, 1.818, 0.134]);
  }
  for (const y of [0.212, 1.153, 2.454]) small.b.box(1.153, 0.041, 0.075, trim, [door, y, 0.106]);
  small.b.box(0.451, 0.097, 0.067, brass, [door, 0.988, 0.123]);
  small.b.box(0.374, 0.039, 0.031, dark, [door, 0.987, 0.163]);
  small.b.ball(0.071, gold, [door - s * 0.521, 1.043, 0.184], 1, 8);
  b.box(1.396, 0.093, 0.74, '#ad8363', [door, 0.123, 0.267]);
  if (i === 11) {
    // The two heights in Tock's notebook. One small chalk star above the
    // second nick, beside the door and well outside the playable pavement.
    for (const y of [1.051, 1.532]) {
      small.b.box(0.159, 0.014, 0.033, '#f4d594', [-1.138, y, 0.511]);
      small.b.box(0.105, 0.011, 0.03, '#eab37d', [-1.159, y + 0.017, 0.51]);
    }
    small.l.box(0.039, 0.043, 0.026, gilt, [-1.139, 1.619, 0.52], [0, 0, PI / 4]);
  }

  // Enamel fascia, raised beads and the narrow light under the cornice.
  b.box(5.911, 1.025, 1.379, base, [0, 3.417, -0.24]);
  b.box(5.846, 0.941, 0.112, trim, [0, 3.456, 0.446]);
  type.front(0, 3.464, 0.506, 5.514, 0.868, '#ffecd1', atlas.name(i), 1.16);
  for (const y of [2.972, 3.944]) {
    b.box(5.979, 0.111, 0.859, base, [0, y, 0.221]);
    b.box(5.891, 0.043, 0.082, brass, [0, y - 0.013, 0.638]);
  }
  if (short) {
    canopy(p, cloth, bay, 3.844, stripe, i % 3);
    b.box(1.424, 0.105, 0.553, base, [door, 2.57, 0.286]);
    l.box(1.153, 0.039, 0.169, '#ffc973', [door, 2.51, 0.331], undefined, 1.314);
  } else canopy(p, cloth, 0, 5.442, stripe, i % 3);
  room.hang(root, atlas.inside);
  type.hang(root, atlas.enamel);
  woodwork.hang(root, planks());
  cloth.hang(root, canvas);
  if (!p.b.empty) root.add(p.b.mesh(matte, false));
  if (!p.l.empty) root.add(p.l.mesh(glow, false));
  nearby(root, small.finish(), 20.8, [0, 1.824, 0.327]);
  if (!depot) {
    root.position.set(plot.x, 0, plot.z);
    root.rotation.y = plot.yaw;
  }
  root.name = 'Shop';
  return root;
}

// Batch three or four adjacent shop shells per street section. The
// close-up displays keep their own culling volumes and mechanical pivots.
export function block(houses: T.Group[]) {
  const root = new T.Group();
  root.name = 'Shops';
  const batches = new Map<T.Material, T.BufferGeometry[]>();
  for (const h of houses) {
    h.updateMatrix();
    for (const m of [...h.children]) {
      if (!(m instanceof T.Mesh)) continue;
      if (!batches.has(m.material)) batches.set(m.material, []);
      batches.get(m.material)!.push(m.geometry.applyMatrix4(h.matrix));
      m.removeFromParent();
    }
    root.add(h);
  }
  for (const [material, shapes] of batches) {
    const mesh = new T.Mesh(mergeGeometries(shapes), material);
    mesh.receiveShadow = material === masonry() || material === matte || material === canvas;
    root.add(mesh);
    for (const g of shapes) g.dispose();
  }
  return root;
}
