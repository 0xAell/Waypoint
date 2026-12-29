import * as T from 'three';
import { smooth } from '../core/math';
import { Landscape, type Point } from '../core/scenery';
import { brass, gold, ink, iron, milk, wood } from '../inside/art';
import { quayEdge } from './survey';

const { sin, cos, sqrt, PI } = Math;
const sides = [-1, 1];
const axis: Point = [PI / 2, 0, 0];
const tau = PI * 2;
const red = '#b53727', petrol = '#115261', copper = '#bf6137', shadow = '#281f2b';
const pitch = 0.0727;

function wheel(n: number, paint: string) {
  const p = new Landscape(), { b } = p;
  const r = n * pitch, edge = r - 0.103;
  const at = (a: number, w: number, z = 0.096): Point => [w * cos(a), w * sin(a), z];
  for (let i = 0; i < n; i++) {
    const a = tau * i / n, next = tau * (i + 1) / n;
    b.facet(at(a, edge - 0.15), at(a, edge), at(next, edge), paint, 1, at(next, edge - 0.15));
    b.facet(at(a, edge, -0.08), at(next, edge, -0.08), at(next, edge), brass, 0.82, at(a, edge));
    b.block(at(a, r - 0.021, 0.008), [0.224, 0.172, 0.174], paint, [0, 0, a], 0.836);
  }
  for (let i = 0; i < 6; i++) {
    const a = i * PI / 3;
    b.rail([0, 0, 0], at(a, edge - 0.051, 0), 0.111, paint);
    b.column(at(a, edge - 0.08, 0.108), 0.048, 0.043, milk, axis, 7);
  }
  b.column([0, 0, 0], 0.251, 0.244, paint, axis, 16);
  b.column([0, 0, 0.136], 0.159, 0.119, ink, axis);
  b.column([0, 0, 0.202], 0.107, 0.069, gold, axis);
  return p.finish();
}

// The school keeps its master clock in the masonry below the tower.
// Its wheels share a tooth pitch. When a tooth points along the line
// of centres its neighbour presents the space between two teeth.
function clockwork(p: Landscape, root: T.Group, side: number) {
  const { b } = p, teeth = [17, 12, 9], level = -7.824;
  const parts = teeth.map((n, i) => {
    const x = -1.581 + (i ? (teeth[0] + teeth[1]) * pitch : 0) + (i === 2 ? (teeth[1] + n) * pitch : 0);
    const gear = wheel(n, [brass, copper, gold][i]);
    gear.position.set(x, level, 0.917);
    gear.name = 'Drive wheel ' + (i + 1);
    b.column([x, level, 0.529], 0.227, 0.839, iron, axis);
    root.add(gear);
    return gear;
  });
  const length = 3.711, turn = -0.471 * side;
  const rod = new Landscape();
  rod.b.block([0, -length * 0.5, 0], [0.137, length + 0.136, 0.141], brass);
  rod.b.column([0, -length, 0], 0.488, 0.171, copper, axis, 24);
  rod.b.column([0, -length, 0.084], 0.413, 0.114, gold, axis, 24);
  rod.b.column([0, -length, 0.147], 0.187, 0.124, red, axis, 16);
  const pendulum = rod.finish();
  pendulum.name = 'Pendulum';
  pendulum.position.set(turn, -6.093, 1.369);
  root.add(pendulum);
  b.column([turn, -6.093, 0.697], 0.238, 1.472, iron, axis, 10);
  b.column([turn, -6.093, 1.439], 0.142, 0.063, gold, axis);
  for (const d of sides) {
    b.block([d * 2.995, -8.01, 0.571], [0.096, 4.28, 0.179], copper);
    b.rail([d * 2.996, -9.243, 0.608], [d * 2.461, -10.079, 0.608], 0.094, brass);
  }
  return (t: number) => {
    let angle = t * 0.438 * side;
    for (const [i, gear] of parts.entries()) {
      if (i) angle = PI + (PI - angle * teeth[i - 1]) / teeth[i];
      gear.rotation.z = angle;
    }
    pendulum.rotation.z = 0.291 * sin(t * sqrt(9.81 / length) + side * PI / 2);
  };
}

const davit = 1.467;
const reach = 2.433;
function skiff(p: Landscape, root: T.Group, side: number) {
  const { b } = p;
  const craft = new Landscape(), hull = craft.b;
  const colour = side < 0 ? red : petrol;
  const top = -2.119, length = 2.433;
  const width = (x: number) => 0.081 + 0.658 * Math.max(0, 1 - (x / length) ** 2) ** 0.724;
  const sheer = (x: number) => top + 0.181 * (x / length) ** 4;
  const section = (j: number, d: number) => {
    const x = (j / 12 - 1) * length, w = d * width(x), y = sheer(x);
    const rib = (r: number, dy: number, flare: number): Point => [x * flare, y + dy, w * r];
    return [rib(0.11, -0.86, 0.839), rib(0.692, -0.614, 0.934), rib(0.942, -0.331, 0.982),
      rib(0.964, -0.236, 0.991), rib(1, 0, 1)];
  };
  const bands = [ink, colour, milk, colour];
  const mirror = ([x, y, z]: Point): Point => [x, y, -z];
  for (const d of sides) {
    const end = section(d < 0 ? 0 : 24, d);
    for (const [k, paint] of bands.entries()) {
      const u = end[k], v = end[k + 1];
      hull.facet(u, mirror(u), mirror(v), paint, 1, v);
      hull.facet(mirror(u), u, v, wood, 0.786, mirror(v));
    }
    let a = section(0, d);
    for (let j = 1; j <= 24; j++) {
      const q = section(j, d);
      for (const [k, paint] of bands.entries()) {
        const x = d < 0 ? q : a, z = d < 0 ? a : q;
        hull.facet(x[k], z[k], z[k + 1], paint, 1, x[k + 1], 0.713);
        hull.facet(z[k], x[k], x[k + 1], wood, 0.741, z[k + 1], 0.431);
      }
      hull.facet(a[0], q[0], mirror(q[0]), d < 0 ? ink : wood, 0.57, mirror(a[0]));
      hull.rail(a[4], q[4], 0.086, milk);
      if (j % 3 === 1) hull.rail(q[4], q[1], 0.064, brass);
      a = q;
    }
    const x = d * davit, y = sheer(x);
    for (const k of sides) {
      const anchor: Point = [x, y + 0.069, width(x) * k];
      hull.rail([x, 0, 0], anchor, 0.049, '#efba6e');
      hull.round(anchor, [0.073, 0.113, 0.073], brass);
    }
    b.block([x, -5.637, reach * 0.5], [0.187, 0.177, reach + 0.453], iron);
    b.rail([x, -6.977, 0.123], [x, -5.637, 2.232], 0.127, iron);
    b.column([x, -5.637, reach], 0.179, 0.26, brass, [0, 0, PI / 2]);
    // Lifebuoys hang by the windows on the wall behind the rescue boat.
    b.block([d * 1.969, -8.416, 0.588], [0.141, 0.147, 0.508], brass);
    b.block([d * 1.969, -8.391, 0.897], [0.067, 0.226, 0.109], iron);
    for (let i = 0; i < 16; i++) {
      const ring = (a: number): Point => [d * 1.969 + 0.48 * cos(a), -8.917 + 0.48 * sin(a), 0.781];
      b.rail(ring(i * PI / 8), ring((i + 1) * PI / 8), 0.211, i % 4 ? red : milk, 8);
    }
  }
  for (const x of [-1.624, -0.544, 0.544, 1.624])
    hull.block([x, sheer(x) - 0.1, 0], [0.287, 0.087, 1.93 * width(x)], wood);
  hull.block([0, top - 0.807, 0], [4.082, 0.147, 0.436], ink);
  for (const d of sides) hull.rail([d * 2.019, top, d * 0.379], [-d * 2.017, top, d * 0.268], 0.074, brass);
  const tender = craft.finish();
  tender.name = 'Rescue boat';
  tender.position.set(0, -5.637, reach);
  root.add(tender);
  // The ropes and the hull share both real pivots on the davits.
  return (t: number) => {
    tender.rotation.x = 0.074 * sin(2.17 * t + 1.426 * side) + 0.021 * sin(0.782 * t);
  };
}

function mailCage(p: Landscape, root: T.Group, side: number) {
  const car = new Landscape(), ropes = new Landscape();
  const { b, l } = car;
  const track = 1.894, axle = -5.668, lift = 1.966;
  const lower = -12.604, travel = 4.737;
  // A pair of rolling doors opens on to the shaft. The thresholds
  // sit flush with the car and leave room for its back rail to pass.
  for (const y of [lower, lower + travel]) {
    p.b.block([0, y + 0.932, 0.307], [3.281, 1.887, 0.718], iron);
    p.b.block([0, y + 0.013, 0.726], [3.753, 0.127, 1.673], brass);
    p.b.block([0, y + 1.766, 0.706], [3.351, 0.141, 0.543], red);
    for (const d of sides) {
      p.b.block([d * 0.742, y + 0.874, 0.714], [1.453, 1.591, 0.122], petrol);
      p.b.block([d * 1.532, y + 0.887, 0.763], [0.138, 1.769, 0.23], brass);
      for (let j = 0; j < 4; j++)
        p.l.block([d * (0.248 + j * 0.319), y + 1.244, 0.784], [0.271, 0.518, 0.031],
          '#ffb858', undefined, 0.477, 2.564);
      p.b.block([d * 0.183, y + 0.774, 0.818], [0.049, 0.298, 0.086], brass);
    }
  }
  b.block([0, -0.099, 0], [3.612, 0.211, 1.581], petrol, undefined, 0.411);
  b.block([0, 0.031, 0], [3.446, 0.091, 1.543], brass);
  b.block([0, 1.826, 0], [3.52, 0.191, 1.567], red, undefined, 0.547);
  for (const d of sides) {
    const x = d * track;
    p.b.block([x, -9.397, reach], [0.147, 7.846, 0.134], iron);
    p.b.block([x, -9.397, reach + 0.013], [0.042, 7.847, 0.148], brass);
    for (const y of [-5.707, -12.936]) {
      p.b.block([x, y, reach * 0.53], [0.223, 0.181, reach + 0.287], iron);
      p.b.rail([x, y - 1.308, 0.009], [x, y, reach - 0.089], 0.183, iron);
    }
    p.b.column([d * 1.043, axle, reach], 0.214, 0.222, brass, axis);
    p.b.column([d * 1.043, axle, reach + 0.018], 0.091, 0.338, iron, axis);
    ropes.b.block([d * 1.257, -0.5, 0], [0.069, 1, 0.071], '#ebba6a');
    b.block([d * 1.658, 0.977, 0], [0.187, 1.797, 1.511], petrol);
    for (const y of [0.336, 1.56])
      b.block([d * 1.782, y, 0], [0.291, 0.221, 0.359], brass);
    b.block([d * 1.257, lift - 0.103, 0], [0.321, 0.206, 0.322], brass);
    l.block([d * 1.487, 1.596, 0.701], [0.171, 0.232, 0.173], gold, undefined, 0.728, 3.162);
    for (const y of [0.28, 0.68]) b.block([0, y, 0.765 * d], [3.482, 0.062, 0.062], brass);
  }
  p.b.block([0, axle, reach - 0.238], [3.882, 0.198, 0.237], petrol);
  p.b.block([0, -12.947, reach - 0.157], [3.941, 0.275, 2.479], iron);
  for (let i = 0; i < 5; i++) {
    let floor = 0.076;
    for (let j = 0; j < (i % 3 ? 3 : 2); j++) {
      const h = 0.379 + 0.112 * sin(i * 2.72 + side * j);
      const x = (i - 2) * 0.613, y = floor + h * 0.5;
      b.block([x, y, 0.12], [0.572, h, 0.91], (i + j) % 2 ? '#dc9946' : '#a95434', undefined, 0.597);
      b.block([x, y, 0.12], [0.057, h + 0.011, 0.936], milk);
      b.block([x + 0.153, y + 0.06, 0.59], [0.172, 0.083, 0.022], milk);
      floor += h;
    }
  }
  const carBody = car.finish(), rope = ropes.finish();
  carBody.position.z = reach;
  carBody.name = 'Parcel lift';
  rope.position.set(0, axle, reach);
  rope.name = 'Lift cables';
  root.add(carBody, rope);
  return (t: number) => {
    const v = smooth(-0.821, 0.821, side * sin(0.422 * t + 0.619));
    carBody.position.y = lower + v * travel;
    rope.scale.y = axle - carBody.position.y - lift;
  };
}

export function dockworks(p: Landscape, zone: number) {
  const animate: ((t: number) => void)[] = [];
  for (const side of sides) {
    const centre = 8.027, pos: Point = [side * centre, 0, quayEdge(centre) + 0.471];
    const yaw = side * Math.atan2(quayEdge(4.683) - quayEdge(11.372), 11.372 - 4.683);
    const root = new T.Group();
    root.position.set(...pos);
    root.rotation.y = yaw;
    p.root.add(root);
    // The frame keys into both bays of the retaining wall.
    p.place(pos, yaw, () => {
      p.b.block([0, -7.927, -0.189], [6.338, 4.342, 1.163], shadow, undefined, 0.319);
      for (let k = -5; k <= 5; k++)
        p.b.block([k * 0.572, -7.893, 0.404], [0.538, 4.128, 0.088], zone === 1 ? petrol : '#4e252a', undefined, 0.406);
      for (const y of [-5.843, -9.972]) {
        p.b.block([0, y, 0.36], [6.609, 0.202, 0.412], iron);
        p.b.block([0, y, 0.553], [6.572, 0.098, 0.073], brass);
      }
      animate.push([clockwork, skiff, mailCage][zone](p, root, side));
    });
  }
  return (t: number) => {
    for (const advance of animate) advance(t);
  };
}
