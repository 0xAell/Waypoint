import { Rng, smooth } from '../core/math';
import { Landscape, type Point } from '../core/scenery';
import { deckhand, half, sides, navy, cream, gilt, tar } from './shipwright';
import { nightLift } from './survey';
import type { Flight } from './courier';

const { cos, sin, PI, cosh, sinh, atan } = Math;
const scarlet = '#bc3128', teal = '#1c7779', timber = '#764539', snow = '#dfedff';
const { crossing, shore } = nightLift;
const halfSpan = 58.661, rail = 4.516, wheel = 0.327, bogie = 0.762;
const berth = 54.176, drop = 0.781, tension = 211.4;

// Line of the stationary carrying rope. The small difference in
// elevation between the two landing stages gives the line a tilt.
function cable(x: number) {
  return -34.831 + tension * (cosh(x / tension) - 1) + 0.026 * x;
}

function trolleyPose(x: number) {
  const angle = atan(sinh(x / tension) + 0.026);
  const offset = bogie * cos(angle);
  const y = (cable(x - offset) + cable(x + offset)) * 0.5;
  return { angle, y, pinX: x + drop * sin(angle), pinY: y - drop * cos(angle) };
}

function cables(p: Landscape) {
  const { b, l } = p;
  const n = 112;
  for (const d of sides) {
    for (let j = 0; j < n; j++) {
      const x = halfSpan * (2 * j / n - 1), u = halfSpan * (2 * (j + 1) / n - 1);
      const at = (x: number, k: number): Point => [x, cable(x) + k, d * rail];
      b.rail(at(x, 0), at(u, 0), 0.143, tar);
      b.rail(at(x, 0.866), at(u, 0.866), 0.077, gilt);
      b.rail(at(x, 1.955), at(u, 1.955), 0.048, navy);
      if (j % 6 === 2) {
        b.rail(at(x, 1.955), at(x, 1.721), 0.104, gilt);
        l.round(at(x, 1.667), [0.213, 0.207, 0.19], '#ffbb4c', undefined, 0.711, 3.91);
      }
    }
  }
}

function bogies() {
  const p = new Landscape(), { b } = p;
  for (const d of sides) {
    const x = d * bogie;
    b.column([x, wheel, 0], wheel, 0.279, tar, [half, 0, 0], 14);
    b.column([x, wheel, 0], 0.183, 0.462, gilt, [half, 0, 0], 12);
  }
  for (const d of sides) {
    const z = 0.303 * d;
    b.block([0, wheel, z], [2.151, 0.248, 0.148], teal);
    b.rail([0, wheel + 0.539, z], [0, -0.832, z], 0.219, navy);
    b.rail([0.897, wheel, z], [0, -0.657, z], 0.162, gilt);
    b.rail([-0.897, wheel, z], [0, -0.657, z], 0.162, gilt);
  }
  b.column([0, -drop, 0], 0.243, 0.977, scarlet, [half, 0, 0], 12);
  b.block([0, 0.872, 0], [0.835, 0.218, 0.843], tar);
  return p.finish();
}

function coach(index: number) {
  const p = new Landscape(), { b, l } = p;
  const paint = index ? teal : scarlet;
  const floor = -5.662, panel = -3.749;
  b.block([0, floor + 0.61, 0], [6.514, 1.226, 3.286], paint, undefined, 0.518);
  b.block([0, floor + 0.889, 0], [6.573, 0.18, 3.384], gilt);
  b.block([0, floor, 0], [6.791, 0.339, 3.446], navy);
  b.block([0, panel, 0], [6.346, 1.813, 3.021], tar);
  b.block([0, -2.796, 0], [6.807, 0.226, 3.476], gilt);
  b.block([0, -2.577, 0], [7.042, 0.261, 3.635], navy);
  b.block([0, -2.409, 0], [6.833, 0.198, 3.536], snow);
  for (const d of sides) {
    b.rail([0, 0, d * 0.504], [0, -0.764, d * 0.504], 0.196, navy);
    for (const k of sides) {
      b.rail([0, -0.573, d * 0.504], [k * 2.637, -2.434, d * 1.374], 0.128, gilt);
      b.rail([d * 1.98, -2.571, k * 1.104], [d * 2.175, -2.307, k * 1.161], 0.101, tar);
      b.block([k * 3.195, panel, d * 1.487], [0.241, 2.091, 0.286], paint);
    }
    l.block([d * 3.193, panel + 0.055, 0], [0.086, 1.491, 2.617], '#ffcd71', undefined, 0.597, 3.642);
    b.block([d * 3.256, panel, 0], [0.127, 1.936, 0.203], paint);
    for (let j = 0; j < 5; j++) {
      const x = 1.209 * (j - 2), z = d * 1.573;
      l.block([x, panel + 0.048, z], [1.081, 1.492, 0.152], '#ffca62', undefined, 0.721, 3.23);
      b.block([x - 0.588, panel, z + d * 0.091], [0.164, 1.861, 0.115], paint);
      if ((j + index) % 3 === 1) {
        b.clump([x, panel + 0.029, d * 1.68], [0.22, 0.262, 0.119], navy);
        b.round([x, panel - 0.528, d * 1.68], [0.45, 0.401, 0.144], tar);
        b.block([x, panel + 0.169, d * 1.706], [0.696, 0.084, 0.074], scarlet);
      }
    }
    for (const x of [-2.811, 2.811]) {
      b.block([x, floor - 0.198, d * 1.534], [0.494, 0.182, 0.419], gilt);
      l.round([x, floor - 0.446, d * 1.526], [0.184, 0.318, 0.177], cream, undefined, 0.72, 3.744);
    }
  }
  return p.finish();
}

// A landing has three narrow platforms and two open berths. With a
// sloping cable the approaching car is still climbing when the doors
// pass the edge of the platform, so the space below it stays open too.
function landing(p: Landscape, d: number) {
  const { b, l } = p;
  const rng = new Rng(6373 + d);
  const level = trolleyPose(berth * d).pinY - 5.864;
  const sheave = cable(halfSpan * d) - level;
  const bearing = level - shore;
  const posts = [-7.716, 0.073, 4.647];
  const paint = d < 0 ? scarlet : teal;
  p.place([d * halfSpan, level, 0], d < 0 ? PI : 0, () => {
    b.block([4.373, -0.292, 0], [8.687, 0.584, 18.239], timber, undefined, 0.62);
    b.block([-4.166, -0.223, 0], [8.511, 0.446, 4.316], timber);
    b.block([-4.166, -0.016, 0], [8.552, 0.072, 4.38], snow);
    b.block([5.939, -bearing * 0.5 - 1.539, 0], [5.391, bearing + 2.391, 16.354], '#424367', undefined, 0.379);
    for (const side of sides) {
      b.block([-4.167, -0.238, 7.963 * side], [8.492, 0.476, 2.314], timber);
      b.block([-4.167, -0.014, 7.963 * side], [8.522, 0.071, 2.357], snow);
      for (const z of [1.517 * side, 7.923 * side]) {
        for (const [j, x] of posts.entries()) {
          b.block([x, -13.644, z], [0.67, 27.168, 0.648], navy, undefined, 0.481);
          b.block([x, -bearing + 0.53, z], [0.923, 1.22, 0.932], '#414268');
          b.block([x, -1.142, z], [0.848, 0.331, 0.827], gilt);
          if (j < posts.length - 1) {
            const q = posts[j + 1];
            b.rail([x, -bearing + 0.717, z], [q, -1.427, z], 0.256, paint);
            b.rail([x, -1.427, z], [q, -bearing + 0.717, z], 0.225, paint);
          }
        }
      }
      for (let j = 0; j < 6; j++) {
        const x = -8.312 + 2.093 * j;
        b.block([x, 0.573, side * 8.931], [0.173, 1.251, 0.173], navy);
        if (j % 2 === 0) {
          b.column([x, 1.339, side * 8.931], 0.245, 0.238, gilt);
          l.round([x, 1.619, side * 8.931], [0.243, 0.379, 0.243], '#ffc057', undefined, 0.787, 3.89);
        }
      }
      b.block([-3.144, 1.153, side * 8.931], [10.652, 0.161, 0.152], cream);
      for (const z of [2.056 * side, 6.922 * side]) {
        b.block([0.642, sheave * 0.5 + 0.99, z], [0.689, sheave + 2.267, 0.667], paint);
        b.block([3.231, sheave * 0.5 + 0.99, z], [0.641, sheave + 2.269, 0.697], navy);
        b.rail([0.642, sheave + 1.874, z], [3.239, 0.206, z], 0.319, gilt);
      }
      const z = rail * side;
      // Carrying rope and hauling rope terminate at separate sheaves.
      for (const [y, r] of [[sheave - 1.366, 1.369], [sheave + 0.323, 0.542]]) {
        b.column([0.271, y, z], r, 0.731, tar, [half, 0, 0], 18);
        b.column([0.271, y, z], r * 0.865, 0.784, paint, [half, 0, 0], 18);
        for (let j = 0; j < 5; j++)
          b.block([0.271, y, z], [r * 1.671, 0.12, 0.838], gilt, [0, 0, j * PI / 5]);
        b.column([0.271, y, z], 0.223, 5.216, gilt, [half, 0, 0], 9);
        b.rail([0.19 + r, y, z], [0.19 + r, 0.118, z], 0.117, tar);
      }
      b.rail([0, sheave + 1.955, z], [0.491, sheave + 2.183, z], 0.114, gilt);
      const at = [5.426, 1.742, side * 4.269] as Point;
      b.block(at, [5.921, 3.556, 7.193], timber, undefined, 0.468);
      for (const u of sides) {
        b.block([2.472, 1.947, at[2] + u * 1.373], [0.227, 1.774, 1.674], navy);
        l.block([2.316, 1.947, at[2] + u * 1.373], [0.116, 1.52, 1.437], '#ffb157', undefined, 0.733, 3.24);
      }
      b.block([5.468, 3.617, at[2]], [6.467, 0.328, 7.672], snow);
      for (let j = 0; j < 3; j++) {
        const x = -5.218 + j * 1.214;
        const h = rng.range(0.804, 1.461);
        b.block([x, h * 0.5, side * 7.986], [1.134, h, 1.357], j % 2 ? paint : timber);
        b.block([x, h * 0.5, side * 7.986], [0.212, h + 0.033, 1.389], gilt);
      }
    }
    b.block([1.883, sheave + 2.128, 0], [4.159, 0.458, 16.649], navy);
    for (const k of sides) {
      b.block([1.89 + k * 1.741, sheave + 3.129, 0], [4.04, 0.318, 18.117], paint, [0, 0, -k * 0.457]);
      b.block([1.89 + k * 1.741, sheave + 3.332, 0], [3.945, 0.127, 17.993], snow, [0, 0, -k * 0.457]);
    }
    b.block([1.899, sheave + 4.116, 0], [0.342, 0.362, 18.476], gilt);
    deckhand(p, -2.872, 0.015, 0.891, teal, cream);
    deckhand(p, -7.724, 0.015, 0.017, scarlet, cream);
  });
}

export function nightCable() {
  const p = new Landscape();
  for (const d of sides) landing(p, d);
  cables(p);
  const root = p.finish();
  root.name = 'The night workers';
  root.position.z = -crossing;
  const cars = sides.map((d, i) => {
    const trolley = bogies(), car = coach(i);
    root.add(trolley, car);
    return { d, trolley, car };
  });
  let way = 1;
  return {
    root, cars, cable,
    choose(visit: number) { way = visit % 2 ? -1 : 1; },
    update(t: number, f: Flight, reduced: boolean) {
      root.visible = f.s > crossing - 492 && f.s < crossing + 93;
      if (!root.visible) return;
      const progress = smooth(crossing - 309, crossing + 76, f.s);
      const work = reduced ? 0 : sin(progress * PI);
      for (const { d, trolley, car } of cars) {
        const x = d * way * berth * (progress * 2 - 1);
        const { angle, y, pinX, pinY } = trolleyPose(x);
        trolley.position.set(x, y, d * rail);
        trolley.rotation.z = angle;
        car.position.set(pinX, pinY, d * rail);
        car.rotation.z = work * (0.038 * sin(t * 1.937 + d) + d * way * 0.023 * cos(progress * PI));
      }
    },
  };
}
