import * as T from 'three';
import { Builder, roundedRect } from '../core/builder';
import { ease, plate } from '../core/joinery';
import { mark, type MetalPress } from './panels';
import { BUS } from './physics';

export const claret = '#a5322a', butter = '#efe3c6', gilt = '#dfa74d',
  nickel = '#b9b5a6', steel = '#716e64', ink = '#1b2528', rubber = '#25252b';
export type Point = [number, number, number];
export type Metalwork = { paint: Builder; metal: Builder; dark: Builder; press?: MetalPress };
const half = Math.PI / 2;
const corner = .103, halfWidth = 1.255, halfLength = 5.555;
const tangent = halfLength - corner, cheek = halfWidth - corner;

type Pane = [number, number, number, number];
type Span = { from: number; to: number; windows: Pane[] };

// A fixed quarter-light between the mirror post and front door frame.
// Its head clears the two upper bolts and the bottom rests on the ledge.
export const quarterLight: Pane = [-5.393, -5.116, 1.337, 2.148];

// One set of cut lines for the sheet metal, rubbed seals, paintwork and
// upper ventilators. The two open spans on the right admit the door leaves.
export function bays(side: number): Span[] {
  if (side < 0) {
    const windows: Pane[] = [[-5.2, -4.1, 1.28, 2.42]];
    for (let i = 0; i < 6; i++) windows.push([-3.9 + i * 1.5, -2.54 + i * 1.5, 1.3, 2.38]);
    return [{ from: -tangent, to: tangent, windows }];
  }
  return [
    { from: -tangent, to: -5.05, windows: [quarterLight] },
    { from: -3.85, to: -.7, windows: [[-3.7, -2.36, 1.3, 2.38], [-2.2, -.86, 1.3, 2.38]] },
    { from: .7, to: tangent, windows: [[.86, 2.2, 1.3, 2.38], [2.34, 3.68, 1.3, 2.38], [3.82, 5.16, 1.3, 2.38]] },
  ];
}

function outline(w: number, h: number, r: number, offset: number) {
  const x = w * .5 + offset, y = h * .5 + offset;
  return roundedRect(-x, -y, x * 2, y * 2, r + offset).getPoints(5);
}

/** Sweep a curved section round the pressing. The first dimension is
 * the distance outside the rebate, the second its height above the face. */
export function bead(
  b: Builder, width: number, height: number, radius: number,
  section: [number, number][], tone: string, position: Point, rotation: Point,
) {
  const points: number[] = [], faces: number[] = [];
  for (const [k, [offset, depth]] of section.entries()) {
    const loop = outline(width, height, radius, offset);
    // The repeated endpoint has the same normal on each side of its seam.
    loop.pop();
    const n = loop.length;
    for (let i = 0; i < n; i++) {
      points.push(loop[i].x, loop[i].y, depth);
      if (k === 0) continue;
      const j = k * n + i, next = k * n + (i + 1) % n;
      faces.push(j - n, next - n, j, next - n, next, j);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  b.add(g, tone, position, rotation);
}

function seal(kit: Metalwork, w: number, h: number, r: number, p: Point, turn: Point) {
  bead(kit.dark, w, h, r, [[.028, -.002], [.022, .011], [.007, .017], [-.009, .015], [-.013, -.03]], rubber, p, turn);
  bead(kit.metal, w, h, r, [[.019, .013], [.015, .017], [.011, .016]], nickel, p, turn);
}

function sidePanel(from: number, to: number, base: number, holes: Pane[], r: number) {
  const s = new T.Shape();
  s.moveTo(from, base);
  s.lineTo(to, base);
  s.lineTo(to, 2.74);
  s.lineTo(from, 2.74);
  s.closePath();
  for (const [a, c, low, high] of holes)
    s.holes.push(roundedRect(a, low, c - a, high - low, r, new T.Path()) as T.Path);
  return s;
}

/** A regular grid on each skirt lets a local impact crease the sheet
 * without pulling the corners of the next window out of the jamb. */
function skirt(b: Builder, from: number, to: number, x: number, end?: number) {
  const rim: [number, number][] = [];
  const add = (a: number, c: number) => {
    const n = Math.max(1, Math.ceil((c - a) / .148));
    for (let i = 0; i <= n; i++) rim.push([a + (c - a) * i / n, .32]);
  };
  let z = from;
  if (!end) for (const axle of [BUS.front, BUS.rear]) {
    if (axle < from || axle > to) continue;
    add(z, axle - .62);
    for (let j = 0; j <= 22; j++) {
      const t = j * Math.PI / 22;
      rim.push([axle - .62 * Math.cos(t), .48 + .62 * Math.sin(t)]);
    }
    z = axle + .62;
  }
  add(z, to);
  const pos: number[] = [], index: number[] = [];
  const n = rim.length;
  const flip = end ? end < 0 : x > 0;
  // The narrow returns at each end of a wheel cut need only a single
  // vertical seam. Share the same horizontal panel courses on both sides.
  for (let i = 0; i <= 6; i++) {
    for (let j = 0; j < n; j++) {
      const [u, low] = rim[j];
      const y = low + (1.12 - low) * i / 6;
      if (end) pos.push(u, y, end);
      else pos.push(x, y, u);
      if (!j || !i || Math.abs(rim[j - 1][0] - u) < 1e-6) continue;
      const k = i * n + j;
      if (flip) index.push(k - n - 1, k - 1, k - n, k - n, k - 1, k);
      else index.push(k - n - 1, k - n, k - 1, k - n, k, k - 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  b.add(g, claret);
  if (!end) {
    for (const axle of [BUS.front, BUS.rear]) {
      if (axle < from || axle > to) continue;
      const arch = new T.CylinderGeometry(.62, .62, .06, 22, 1, true, 0, Math.PI);
      // This return faces the tread. Reverse the winding by flipping the
      // axial coordinate, keeping the curved half above the wheel centre.
      arch.scale(1, -1, 1);
      arch.computeVertexNormals();
      b.add(arch, '#502628', [x - .027 * Math.sign(x), .48, axle], [0, 0, half]);
      for (const s of [-1, 1]) b.box(.056, .16, .008, '#702925',
        [x - Math.sign(x) * .027, .4, axle + s * .621]);
    }
  }
}

function wrap(kit: Metalwork, side: number, sign: number) {
  const turn = side > 0 ? (sign > 0 ? 0 : half) : (sign > 0 ? -half : Math.PI);
  const quadrant = (b: Builder, h0: number, h1: number, extra: number, tone: string, steps = 1) => {
    const r = corner + extra;
    const g = new T.CylinderGeometry(r, r, h1 - h0, 7, steps, true, turn, half);
    b.add(g, tone, [side * cheek, (h0 + h1) / 2, sign * tangent]);
  };
  quadrant(kit.paint, .32, 1.12, 0, claret, 6);
  quadrant(kit.paint, 1.12, 2.74, 0, butter);
  // Finish the inside of the pillar as well. From the driver's seat
  // the top return is visible beyond the end of the sun visor.
  const r = corner - .055;
  const lining = new T.CylinderGeometry(r, r, 1.62, 5, 1, true, turn, half);
  lining.scale(1, -1, 1);
  lining.computeVertexNormals();
  kit.paint.add(lining, butter, [side * cheek, 1.93, sign * tangent]);
  quadrant(kit.metal, 1.108, 1.153, .013, gilt);
  quadrant(kit.metal, 1.044, 1.066, .016, gilt);
  quadrant(kit.metal, 2.434, 2.474, .015, steel);
  quadrant(kit.paint, 2.696, 2.751, .014, '#873127');
  quadrant(kit.metal, 2.683, 2.701, .014, gilt);
}

function body(kit: Metalwork) {
  const { paint, metal, dark } = kit;
  const sideway: Point = [0, -half, 0];
  const sidePanelAt = (s: T.Shape, side: number) => {
    paint.extrude(s, .055, butter, [side < 0 ? -1.2 : 1.255, 0, 0], sideway, 0, 6);
  };
  for (const side of [-1, 1]) {
    for (const { from, to, windows } of bays(side)) {
      skirt(paint, from, to, side * halfWidth);
      const fixed = windows[0] === quarterLight;
      const r = fixed ? .067 : .14;
      sidePanelAt(sidePanel(from, to, 1.12, windows, r), side);
      metal.box(.015, .045, to - from, gilt, [side * 1.261, 1.13, (from + to) * .5]);
      for (const [a, c, low, high] of windows) {
        const mid = (a + c) * .5;
        seal(kit, c - a, high - low, r, [side * halfWidth, (low + high) * .5, mid], [0, side * half, 0]);
        if (fixed) {
          seal(kit, c - a, high - low, r, [1.2, (low + high) * .5, mid], [0, -half, 0]);
          continue;
        }
        metal.box(.036, .025, c - a, steel, [side * 1.243, 2.085, mid]);
        metal.box(.01, .006, c - a, nickel, [side * 1.262, 2.093, mid]);
        dark.box(.024, .043, .148, ink, [side * 1.249, 2.081, c - .202]);
        metal.box(.024, .022, .116, gilt, [side * 1.255, 2.074, c - .202]);
      }
    }
    if (side > 0) for (const [a, c] of [[-5.05, -3.85], [-.7, .7]])
      sidePanelAt(sidePanel(a, c, 2.5, [], 0), side);
    for (const sign of [-1, 1]) wrap(kit, side, sign);
  }

  for (const sign of [-1, 1]) {
    const wind = sign < 0;
    const pane: Pane = wind ? [-1.12, 1.12, 1.26, 2.36] : [-.95, .95, 1.35, 2.3];
    const z = sign * halfLength;
    const turn: Point = [0, wind ? Math.PI : 0, 0];
    paint.extrude(sidePanel(-cheek, cheek, 1.12, [pane], .2), .055, butter, [0, 0, wind ? z : z - .055]);
    skirt(paint, -cheek, cheek, 0, z);
    seal(kit, pane[1] - pane[0], pane[3] - pane[2], .2, [0, (pane[2] + pane[3]) * .5, z], turn);
    metal.box(2 * cheek, .045, .016, gilt, [0, 1.13, z + sign * .005]);
    metal.box(2 * cheek, .022, .022, gilt, [0, 1.055, z + sign * .005]);
    metal.box(2 * cheek, .04, .021, steel, [0, 2.454, z + sign * .005]);
    paint.box(2 * cheek, .055, .018, '#873127', [0, 2.723, z + sign * .005]);
    metal.box(2 * cheek, .018, .018, gilt, [0, 2.692, z + sign * .006]);
  }
  dark.box(.055, 1.109, .083, rubber, [0, 1.81, -5.533]);
  metal.box(.026, 1.111, .015, nickel, [0, 1.81, -5.575]);
}

const rise = (u: number) => Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 3));
const roofY = (x: number) => 2.731 + .396 * rise(x / 1.258);

function roof(kit: Metalwork) {
  const { paint, metal, dark } = kit;
  // Continuous transverse curvature, easing down into the end caps. The
  // cross seams are pressed onto this same surface, including the shoulders.
  const strips: [number, number, number][] = [];
  const n = 32;
  for (let j = -6; j <= 6; j++) {
    const t = Math.max(0, Math.abs(j) - 1) * half / 5;
    const z = Math.sign(j) * (tangent + corner * Math.sin(t));
    strips.push([z, cheek + (corner + .003) * Math.cos(t), .31 + .086 * Math.cos(t)]);
  }
  const p: number[] = [], index: number[] = [];
  for (const [i, [z, w, h]] of strips.entries()) {
    for (let j = 0; j <= n; j++) {
      const u = Math.sin((2 * j / n - 1) * half);
      const k = i * (n + 1) + j;
      p.push(w * u, 2.731 + h * rise(u), z);
      if (i && j) index.push(k - n - 2, k - 1, k - n - 1, k - n - 1, k - 1, k);
    }
  }
  const hood = new T.BufferGeometry();
  hood.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  hood.setIndex(index);
  hood.computeVertexNormals();
  paint.add(hood, butter);
  const end = new T.Shape();
  end.moveTo(-cheek, 2.728);
  for (let j = 0; j <= n; j++) {
    const u = Math.sin((2 * j / n - 1) * half);
    end.lineTo(cheek * u, 2.731 + .31 * rise(u));
  }
  end.closePath();
  for (const sign of [-1, 1]) {
    paint.add(new T.ShapeGeometry(end), butter, [0, 0, sign * halfLength], [0, sign < 0 ? Math.PI : 0, 0]);
    metal.box(.044, .038, 9.85, steel, [sign * .901, roofY(.901), -.03]);
    metal.box(.021, .012, 9.867, nickel, [sign * .901, roofY(.901) + .021, -.03]);
    for (const z of [-4.85, -3.09, -2.2, -.36, .97, 2.32, 3.99, 4.81])
      dark.box(.079, .03, .11, '#584537', [sign * .901, roofY(.901) + .001, z]);
  }
  for (const z of [-5.02, -3.143, -2.184, -.794, .581, 1.363, 3.781, 4.905]) {
    const seam = new T.BoxGeometry(2.44, .021, .038, 28, 1, 1);
    const q = seam.getAttribute('position');
    for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) + roofY(q.getX(i)));
    seam.computeVertexNormals();
    paint.add(seam, '#c5b392', [0, 0, z]);
  }

  // Two escape hatches. Each lid sits in a rubber seal above its curb.
  const up: Point = [-half, 0, 0];
  for (const [w, length, z] of [[.826, 1.123, -3.926], [.774, .896, -1.501]]) {
    ease(paint, w + .065, .079, length + .061, .029, '#bbaa8a', [0, 3.131, z]);
    plate(dark, w, length, .033, .059, rubber, [0, 3.174, z], up);
    const lid = mark(kit, z < -2 ? 'front lid' : 'rear lid');
    plate(metal, w - .026, length - .025, .056, .074, nickel, [0, 3.201, z], up, .011);
    plate(paint, w - .093, length - .117, .021, .061, '#486164', [0, 3.233, z], up, .009);
    for (const side of [-1, 1]) {
      const x = side * .223;
      metal.cyl(.017, .017, .111, steel, [x, 3.216, z + length / 2], [0, 0, half], 8);
      metal.box(.09, .015, .109, nickel, [x, 3.233, z + length / 2 - .039]);
    }
    lid();
  }
  // The intake cowl has a polished leading edge and overlapping shutters.
  ease(paint, 1.531, .16, 1.977, .067, '#c0ab8a', [0, 3.153, 2.61]);
  ease(paint, 1.504, .084, 1.94, .036, '#ede1c0', [0, 3.217, 2.61]);
  plate(dark, 1.341, 1.632, .026, .042, ink, [0, 3.256, 2.652], up);
  for (let i = 0; i < 10; i++) {
    const blade = mark(kit, 'blade');
    const z = 1.965 + i * .154;
    metal.box(1.302, .025, .131, '#bca678', [0, 3.284, z], [.397, 0, 0]);
    metal.box(1.304, .019, .018, '#ead1a2', [0, 3.311, z - .058]);
    blade();
  }
  const frame = mark(kit,'frame');
  for (const x of [-.669, 0, .669]) {
    ease(metal, .039, .064, 1.654, .013, nickel, [x, 3.291, 2.652]);
    for (let j = 0; j < 4; j++)
      dark.cyl(.009, .013, .006, steel, [x, 3.325, 1.892 + j * .504], undefined, 7);
  }
  frame();
  for (const side of [-1, 1]) for (let i = 0; i < 8; i++)
    dark.box(.016, .043, .119, '#4a413d', [side * .762, 3.167, 2 + i * .175]);
}

export function coachwork(kit: Metalwork) {
  body(kit);
  roof(kit);
}
