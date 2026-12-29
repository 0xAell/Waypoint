import * as T from 'three';
import { waypoint } from './waypoint';
import { mark } from './panels';
import { Builder } from '../core/builder';
import { ease, plate } from '../core/joinery';
import { beam, curve } from '../inside/art';
import { bead, butter, gilt, ink, nickel, rubber, steel, type Metalwork, type Point } from './coachwork';
import { panes, wing } from './mirror';

const half = Math.PI * .5;
const front: Point = [0, Math.PI, 0], back: Point = [0, 0, 0], across: Point = [half, 0, 0];

/** A cast Waypoint badge. The steering wheel, ticket machine, radiator
 * and rear fascia all use the same enamel and four raised route segments. */
export function crest(metal: Builder, ground: Builder, p: Point, width: number, direction: number) {
  const [x, y, z] = p;
  const u = width / 112;
  const face = direction > 0 ? back : front;
  const at = (a: number, b: number, depth: number): Point => [x + a * u, y + b * u, z + direction * depth * u];
  plate(metal, 58 * u, 36 * u, 2.7 * u, 9 * u, gilt, at(0, 0, 1.24), face, 0.4 * u);
  plate(ground, 54 * u, 32 * u, 0.84 * u, 7 * u, waypoint.bottle, at(0, 0, 2.7), face, 0.18 * u);
  const path = waypoint.line.map(([a, b]) => at((a - 50) * 0.48, (32 - b) * 0.48, 3.29));
  for (let i = 1; i < path.length; i++) beam(metal, path[i - 1], path[i], 1.24 * u, waypoint.gold, 1, 8);
  for (const i of [0, 4]) metal.cyl(2.9 * u, 2.9 * u, 1.5 * u, waypoint.ivory,
    [path[i][0], path[i][1], z + direction * 3.84 * u], across, 12);
  for (const i of [1, 3]) metal.ball(1.25 * u, waypoint.gold, path[i], 1, 7);
  const diamond = new T.Shape();
  for (const [i, [a, b]] of waypoint.diamond.entries()) {
    const dx = (a - 50) * 0.48 * u, dy = (32 - b) * 0.48 * u;
    if (!i) diamond.moveTo(dx, dy);
    else diamond.lineTo(dx, dy);
  }
  diamond.closePath();
  metal.extrude(diamond, 1.44 * u, waypoint.ember, at(0, 0, 3.09), face, 0.15 * u);
  for (const d of [-1, 1]) for (let i = 0; i < 3; i++) {
    const w = 28 - 4.7 * i;
    metal.box(w * u, 4 * u, 1.9 * u, gilt, at(d * (27.9 + w / 2), 8 - i * 8, 1.27));
  }
}

function rollBoxes({ paint, metal, dark }: Metalwork) {
  // Small projecting brows shelter the roll of cloth without cutting into
  // the glazed openings. Keep the side box above the ventilator latches.
  plate(paint, 2.179, .51, .206, .081, butter, [0, 2.806, -5.501], front, .031);
  for (const [w, h, pos, angle, depth] of [
    [2, .375, [0, 2.82, -5.645], Math.PI, .092],
    [1.62, .3, [1.325, 2.62, -2.3], half, .082],
    [1.7, .32, [0, 2.52, 5.627], 0, .08],
  ] as [number, number, Point, number, number][]) {
    const [x, y, z] = pos;
    const turn: Point = [0, angle, 0];
    const face = (dx: number, dz: number): Point =>
      [x + Math.cos(angle) * dx + Math.sin(angle) * dz, y, z + Math.cos(angle) * dz - Math.sin(angle) * dx];
    plate(dark, w + .151, h + .107, depth, .045, '#131c22', face(0, -.004 - depth / 2), turn, .008);
    bead(metal, w, h, .016, [[.038, -.01], [.031, .008], [.02, .01], [.013, .001]], nickel, pos, turn);
    for (const d of [-1, 1]) {
      const screw = face(d * (w / 2 + .056), -.003);
      metal.cyl(.01, .013, .009, gilt, screw, [half, angle, 0], 8);
    }
  }
}

function mirror({ dark, metal, paint }: Metalwork, d: number) {
  const { x, z, angle, point, drop } = wing(d);
  const pivotZ = d < 0 ? -5.323 : -5.391;
  plate(dark, .143, .208, .034, .024, rubber, [d * 1.261, 2.303, pivotZ], [0, d * half, 0]);
  for (const h of [2.232, 2.374]) {
    metal.cyl(.019, .016, .024, nickel, [d * 1.28, h, pivotZ], [0, 0, half], 10);
  }
  const stem = point(0, 2.195, 0)[2];
  curve(dark, [[d * 1.268, 2.344, pivotZ], [d * 1.396, 2.356, pivotZ + (stem - pivotZ) * .231],
    [x * .968, 2.339, z + (pivotZ - z) * .158], [x, 2.292, stem], [x, 2.179, stem]], .018, ink, 18);
  beam(metal, [d * 1.28, 2.234, pivotZ], [x, 2.236, stem], .011, steel, 1, 9);
  metal.cyl(.031, .031, .044, nickel, [x, 2.235, stem], undefined, 12);
  if (drop) {
    metal.cyl(.018, .018, drop + .015, steel, [x, 2.174 - drop / 2, stem], undefined, 10);
    const foot = point(0, 1.723, 0);
    plate(dark, .097, .116, .038, .019, rubber, [d * 1.261, 1.559, pivotZ], [0, d * half, 0]);
    for (const h of [1.522, 1.596]) metal.cyl(.01, .013, .027, nickel, [d * 1.278, h, pivotZ], [0, 0, half], 8);
    curve(dark, [[d * 1.257, 1.558, pivotZ], [d * 1.358, 1.535, pivotZ + .031],
      [d * 1.551, 1.524, foot[2] - .035], [foot[0], 1.542, foot[2]], foot], .014, ink, 12);
  }
  dark.cyl(.034, .031, .066, rubber, [x, 2.189 - drop, stem], undefined, 12);
  plate(dark, .254, .438, .088, .052, ink, point(0, 1.976, 0), angle, .021);
  // A rubber-wrapped repeater, inboard of the silvered glass.
  plate(dark, .076, .09, .065, .019, ink, point(-d * .149, 1.952, .006), angle, .009);
  plate(metal, .057, .073, .009, .012, '#463728', point(-d * .152, 1.952, .041), angle);
  plate(dark, .049, .064, .009, .009, '#241e15', point(-d * .152, 1.952, .044), angle);
  plate(paint, .228, .406, .045, .045, '#4a3832', point(0, 1.976, -.036), angle, .016);
  bead(metal, .232, .42, .048, [[.009, .023], [.006, .04], [0, .048], [-.006, .044]], nickel, point(0, 1.976, 0), angle);
  for (const [mid, height] of panes) {
    plate(metal, .207, height, .009, .026, '#677b84', point(0, mid, .046), angle);
  }
  dark.cyl(.026, .023, .04, ink, point(0, 1.744, 0), angle, 9);
  metal.cyl(.024, .021, .012, nickel, point(0, 1.721, 0), angle, 9);
}

function bumper({ dark, metal }: Metalwork, sign: number) {
  // A continuous rolled channel with rounded returns. Subdivide the long
  // face too, so a local dent can follow the metal round either corner.
  const along: [number, number, number][] = [];
  for (const side of [-1, 1]) {
    if (side > 0) for (let n = -9; n <= 9; n++) along.push([.108 * n, 5.469, 0]);
    for (let i = 0; i <= 7; i++) {
      const u = side * (side < 0 ? 7 - i : i);
      along.push([side * 1.088, 5.469, u * half / 7]);
    }
  }
  along.unshift([-1.088, 5.206, -half]);
  along.push([1.088, 5.206, half]);
  const rail = (b: Builder, section: [number, number][], color: string) => {
    const p: number[] = [], idx: number[] = [];
    const n = along.length;
    for (const [i, [h, r]] of section.entries()) for (const [j, [x, z, a]] of along.entries()) {
      p.push(x + r * Math.sin(a), h, sign * (z + r * Math.cos(a)));
      if (!j || !i) continue;
      const k = i * n + j;
      if (sign > 0) idx.push(k - n - 1, k - n, k - 1, k - n, k, k - 1);
      else idx.push(k - n - 1, k - 1, k - n, k - n, k - 1, k);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    b.add(g, color);
  };
  // Give the backing strip the same longitudinal cuts as the two lips,
  // so it stays behind them when the outer channel crumples.
  rail(dark, [[.323, .059], [.338, .115], [.482, .118], [.501, .059]], '#35292a');
  rail(metal, [[.316, .074], [.318, .136], [.327, .164], [.351, .182],
    [.459, .184], [.495, .179], [.513, .153], [.517, .076]], nickel);
  rail(dark, [[.367, .18], [.375, .196], [.427, .197], [.435, .18]], rubber);
  rail(metal, [[.463, .183], [.47, .188], [.477, .182]], '#d3b07f');
  for (const d of [-1, 1]) {
    const x = d * .765;
    ease(dark, .154, .215, .079, .019, rubber, [x, .419, sign * 5.65]);
    ease(metal, .119, .023, .082, .009, steel, [x, .49, sign * 5.653]);
    for (const y of [.343, .465]) metal.cyl(.011, .012, .018, steel, [x, y, sign * 5.688], across, 6);
    dark.box(.096, .057, .114, '#24252b', [d * .492, .307, sign * 5.551]);
    dark.torus(.045, .011, '#635142', [d * .492, .264, sign * 5.572]);
    for (const u of [.263, 1.014]) metal.cyl(.014, .017, .011, steel, [d * u, .453, sign * 5.655], across, 7);
    dark.box(.037, .199, .065, rubber, [d * 1.26, .417, sign * 5.219]);
  }
}

function radiator(kit: Metalwork) {
  const { metal, dark } = kit;
  plate(dark, 1.103, .434, .046, .068, '#141c20', [0, .798, -5.566]);
  const grille = mark(kit, 'grille');
  bead(metal, 1.074, .413, .059, [[.013, 0], [.004, .026], [-.008, .033], [-.02, .012]],
    nickel, [0, .798, -5.568], front);
  for (let i = -10; i <= 10; i++)
    dark.box(.011, .327, .021, '#313337', [i * .046, .797, -5.587]);
  for (let j = 0; j < 5; j++) {
    const y = .657 + j * .069;
    metal.box(.994, .028, .049, steel, [0, y, -5.603], [-.386, 0, 0]);
    metal.box(.99, .012, .012, nickel, [0, y + .002, -5.63]);
  }
  grille();
  const badge = mark(kit,'badge');
  plate(dark, .618, .13, .041, .023, ink, [0, .935, -5.621]);
  crest(metal, dark, [0, .94, -5.642], .589, -1);
  badge();

  for (const s of [-1, 1]) {
    const x = .88 * s;
    dark.cyl(.211, .21, .045, rubber, [x, .8, -5.565], across, 36);
    metal.add(new T.TorusGeometry(.187, .021, 8, 32), nickel, [x, .8, -5.588]);
    metal.add(new T.TorusGeometry(.202, .005, 5, 32), '#e1ba78', [x, .8, -5.589]);
    metal.add(new T.TorusGeometry(.166, .004, 5, 32), steel, [x, .8, -5.604]);
    for (let n = 0; n < 4; n++) {
      const a = Math.PI / 4 + n * half;
      dark.cyl(.009, .009, .012, '#48413e', [x + .19 * Math.cos(a), .8 + .19 * Math.sin(a), -5.607], across, 8);
    }
    // The dished reflector and two snapped filament supports are
    // normally covered by the lens. A hard impact can expose them.
    metal.lathe([[.161, .016], [.141, .0125], [.094, .005], [.052, .0025], [.031, .002]],
      '#71736f', [x, .8, -5.588], [-half, 0, 0], 28);
    dark.cyl(.046, .044, .011, '#302926', [x, .8, -5.591], across, 22);
    metal.cyl(.036, .032, .013, '#998258', [x, .8, -5.595], across, 8);
    dark.cyl(.022, .021, .008, '#383431', [x, .8, -5.6], across, 16);
    for (const d of [-1, 1]) {
      metal.cyl(.003, .003, .008, '#c69b63', [x + .013 * d, .8, -5.603], across, 7);
      metal.box(.008, .002, .002, nickel, [x + .009 * d, .801, -5.6065], [0, 0, -.24]);
    }
  }
}

function serviceHatch(kit: Metalwork) {
  const { metal, paint, dark } = kit;
  bead(dark, 1.732, .499, .045, [[.009, 0], [.002, .011], [-.008, .001]], '#541f25', [0, .807, 5.554], back);
  plate(dark, .698, .258, .037, .024, rubber, [0, .782, 5.57]);
  bead(metal, .68, .242, .019, [[.01, -.004], [.005, .01], [-.001, .009]], nickel, [0, .782, 5.583], back);
  ease(metal, .435, .058, .094, .014, steel, [0, .976, 5.582], [.115, 0, 0]);
  for (const s of [-1, 1]) {
    const x = .612 * s;
    const louvre = mark(kit, 'rear louvre');
    plate(dark, .404, .297, .033, .026, '#211e24', [x, .785, 5.565]);
    for (let j = 0; j < 5; j++) {
      const y = .675 + .056 * j;
      paint.box(.389, .027, .037, '#7a2926', [x, y, 5.588], [.465, 0, 0]);
      metal.box(.382, .006, .009, '#ce9372', [x, y - .002, 5.609]);
    }
    louvre();
    metal.cyl(.016, .014, .095, steel, [x, 1.039, 5.568], [0, 0, half], 9);
    metal.box(.123, .049, .018, nickel, [x, 1.015, 5.568]);
    dark.cyl(.021, .022, .017, ink, [x, .597, 5.565], across, 14);
    metal.cyl(.015, .016, .012, nickel, [x, .597, 5.575], across, 8);
    // Plated recess for the lamp cluster, a locking rail at the back glass.
    const lamp = 1.021 * s;
    plate(dark, .241, .538, .055, .078, rubber, [lamp, .806, 5.567], undefined, .007);
    bead(metal, .226, .52, .064, [[.006, -.006], [.001, .023], [-.008, .034], [-.014, .021]],
      nickel, [lamp, .806, 5.571], back);
    for (const [y, r] of [[.94, .089], [.748, .079]]) {
      metal.add(new T.TorusGeometry(r, .007, 5, 24), steel, [lamp, y, 5.604]);
    }
    metal.box(.038, 1.484, .02, steel, [s * 1.071, 1.9, 5.564]);
    metal.box(.014, 1.474, .011, nickel, [s * 1.071, 1.9, 5.578]);
    for (const y of [1.204, 1.832, 2.583])
      dark.cyl(.008, .008, .007, rubber, [s * 1.071, y, 5.584], across, 7);
  }
  crest(metal, dark, [0, 2.871, 5.555], .434, 1);
}

export function hardware(kit: Metalwork) {
  rollBoxes(kit);
  for (const sign of [-1, 1]) {
    mirror(kit, sign);
    bumper(kit, sign);
  }
  radiator(kit);
  serviceHatch(kit);
}
