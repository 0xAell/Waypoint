import * as T from 'three';
import { Rng, lerp } from '../core/math';
import { Landscape, type Point } from '../core/scenery';
import { brass, gold, milk, rust, iron, ink, wood, half } from '../inside/art';
import { home, roof, fence, lamp as lantern } from './houses';
import { orchard, fir } from './uplands';

// The mail shuttle runs in the clear strip between the upper pennants
// and the cloud banks. Coordinates local to the centre span, +X along track.
const ends = [-1, 1];
const steel = '#58404a',
  girder = '#963527',
  aged = '#386868',
  pewter = '#68636a',
  lamp = '#ffbd57';
const viaduct = 60,
  platform = 78,
  axle = 0.361;
const floor = 1.333, lip = -0.0655, clockY = 5.712, clockZ = 2.817;
function suspension(p: Landscape) {
  const { b, l } = p;
  b.block([0, 0.15, 0], [182, 0.38, 3.622], wood, undefined, 0.671);
  for (let i = -120; i <= 120; i++) b.block([i * 0.75, 0.395, 0], [0.221, 0.12, 2.563], steel);
  for (const d of ends) {
    b.block([0, 0.528, d * 0.754], [182, 0.146, 0.153], ink);
    b.block([0, 0.611, d * 0.754], [182, 0.028, 0.194], pewter);
    const z = d * 1.917;
    b.block([0, 0.124, z], [181.936, 0.913, 0.257], aged, undefined, 0.548);
    b.block([0, -1.86, z], [137, 0.421, 0.276], steel);
    b.block([0, 1.173, z], [137, 0.125, 0.153], milk);
    for (let j = -16; j <= 16; j++) {
      const x = 4 * j;
      b.block([x, -0.362, z], [0.146, 3.122, 0.15], aged);
      if (j % 2 === 0) l.column([x, 1.354, z], 0.172, 0.364, lamp, undefined, 6, 2.593);
      if (j < 16) b.rail([x, j % 2 ? -0.164 : -1.858, z], [x + 4, j % 2 ? -1.858 : -0.164, z], 0.153, aged);
    }
    const cable = (x: number): Point => [x, 5.42 + 13.63 * (x / viaduct) ** 2, d * 2.588];
    for (let j = -20; j < 20; j++) {
      const x = j * 3;
      b.rail(cable(x), cable(x + 3), 0.189, steel, 6);
      if (j !== -20) b.rail(cable(x), [x, 0.061, z], 0.081, ink);
    }
    const x = d * viaduct;
    for (const k of ends) {
      const e = k * 2.588;
      b.block([x, 6.306, e], [1.566, 26.043, 0.943], girder, undefined, 0.408);
      b.block([x, -3.12, e], [2.68, 5.143, 1.697], steel);
      for (const y of [0.09, 6.05, 11.876, 15.127, 19.012]) b.block([x, y, e], [1.864, 0.314, 1.317], rust);
      for (const r of [-0.34, 0.34]) {
        b.rail([x, 19.028, e + r], [x + d * 8.226, -0.216, e + r], 0.159, iron, 5);
      }
      b.block([d * (viaduct + 8.34), 0.328, e], [2.48, 1.656, 1.738], pewter, undefined, 0.685);
      b.cone([x, 19.948, e], 0.883, 1.322, brass);
      l.column([x, 20.64, e], 0.211, 0.48, '#ff4831', undefined, 6, 3.299);
    }
    for (const y of [6.166, 11.827, 18.861]) b.block([x, y, 0], [1.486, 0.831, 5.36], girder);
    for (const y of [6.143, 12.457])
      for (const k of ends) b.rail([x, y, k * 2.588], [x, y + 5.671, k * -2.588], 0.428, girder);
    for (const y of [0.16, -1.855]) {
      for (let i = 1; i < 17; i++) b.block([4 * i * d, y, 0], [0.251, 0.26, 4.012], steel);
    }
    // A buffer beyond the end of the platform, with a working light.
    b.block([d * 77.22, 0.024, 0], [26.771, 0.314, 3.522], pewter);
    b.block([90.3 * d, 1.529, 0], [0.263, 0.363, 2.212], rust);
    for (const k of ends) b.rail([90.388 * d, 1.693, k * 0.848], [90.96 * d, 0.61, k * 0.848], 0.248, ink);
    l.block([d * 90.114, 1.637, 0], [0.164, 0.19, 0.28], '#f5422f', undefined, 1, 2.28);
  }
}

// Four flights from the station cottages to the platforms. The top of
// the final riser is level with the carriage step, including the small
// drop to the stone terrace below the rails.
function stairs(p: Landscape, k: number) {
  const { b } = p;
  const x = 5.338 * k, run = 0.237, rise = floor / 8;
  const from = lip - 7 * run;
  for (let i = 0; i < 7; i++) {
    const h = (i + 1) * rise, z = from + (i + 0.5) * run;
    b.block([x, (h - 0.024) * 0.5, z], [1.684, h + 0.024, run], '#93735e', undefined, 0.658);
  }
  for (const d of ends) {
    const u = x + d * 0.77;
    for (const j of [0, 3, 7]) {
      const v = from + (j + 0.187) * run;
      b.block([u, j * rise + 0.582, v], [0.082, 1.246, 0.081], aged);
    }
    b.rail([u, 1.176, from], [u, 1.176 + rise * 7, lip + 0.042], 0.081, brass);
  }
}

function stationClock(p: Landscape) {
  const { b, l } = p;
  const axis: Point = [half, 0, 0];
  for (const k of ends) {
    b.rail([k * 0.942, 4.486, 2.363], [k * 0.467, clockY, clockZ], 0.214, aged);
    for (let j = 0; j < 3; j++)
      b.rail([k * 0.807, clockY + 0.113 - j * 0.299, clockZ],
        [k * (4.073 - j * 0.572), clockY + 0.502 - j * 0.336, clockZ], 0.221, j === 1 ? girder : brass);
  }
  b.column([0, clockY, clockZ], 1.149, 0.361, aged, axis, 20);
  b.column([0, clockY, clockZ + 0.153], 1.08, 0.147, brass, axis, 20);
  l.column([0, clockY, clockZ + 0.227], 0.971, 0.052, milk, axis, 20, 1.76);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    b.block([0.817 * Math.sin(a), clockY + 0.817 * Math.cos(a), clockZ + 0.268],
      [i % 3 ? 0.079 : 0.116, 0.203, 0.051], ink, [0, 0, -a]);
  }
  b.column([0, clockY, clockZ + 0.344], 0.119, 0.211, girder, axis);
}

// One turn of the minute hand corresponds to one round trip. Both
// stations keep time even when the shuttle is hidden behind the towers.
function timekeepers(root: T.Group) {
  const hands = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial({ color: ink }), 4);
  const matrix = new T.Matrix4(), scale = new T.Vector3();
  hands.name = 'Short line clocks';
  hands.frustumCulled = false;
  root.add(hands);
  return (time: number) => {
    const minutes = time / 34;
    for (const d of ends) {
      for (let k = 0; k < 2; k++) {
        const angle = 2 * Math.PI * (k ? minutes : (9.11 + minutes) / 12);
        const radius = k ? 0.358 : 0.241;
        scale.set(k ? 0.094 : 0.136, 2 * radius, 0.066);
        matrix.makeRotationZ(-angle).scale(scale).setPosition(d * platform + Math.sin(angle) * radius,
          clockY - 0.07 + Math.cos(angle) * radius, clockZ + 0.318 - 3.96 + 0.072 * k);
        hands.setMatrixAt(1 + d + k, matrix);
      }
    }
    hands.instanceMatrix.needsUpdate = true;
  };
}

function traveller(p: Landscape, x: number, i: number) {
  const { b } = p;
  const coat = [girder, aged, '#bd7f27', '#4d3245'][i], cap = [ink, girder, '#3a4757', '#dd9251'][i];
  p.place([x, floor, 1.592], 0.373 * (i % 2 ? -1 : 1), () => {
    for (const d of ends) {
      b.block([d * 0.133, 0.376, 0], [0.164, 0.752, 0.176], ink, undefined, 0.431);
      b.block([d * 0.133, 0.056, 0.067], [0.177, 0.113, 0.303], steel);
      b.rail([d * 0.226, 1.139, 0], [d * 0.329, 0.742, 0.068], 0.164, coat);
    }
    b.block([0, 0.932, 0], [0.469, 0.706, 0.37], coat, undefined, 0.536);
    b.block([0, 1.249, 0], [0.514, 0.116, 0.396], i % 2 ? brass : milk);
    b.clump([0, 1.433, 0], [0.217, 0.216, 0.217], ['#a15534', '#e7a967', '#784231', '#af6442'][i]);
    b.column([0, 1.562, -0.031], 0.251, 0.216, cap);
    b.column([0, 1.508, 0.013], i === 2 ? 0.341 : 0.267, 0.074, cap);
    b.block([0.42, 0.264, 0], [0.239, 0.527, 0.657], '#82362b', undefined, 0.459);
    for (const k of ends) b.block([0.42, 0.264, 0.171 * k], [0.256, 0.539, 0.068], brass);
    b.block([0.42, 0.568, 0], [0.061, 0.113, 0.209], ink);
  }, [0.94, 1.023, 0.863, 1.081][i]);
}

// A loaded trolley can roll all the way to the platform without using
// the steps. The lower landing turns through a right angle at the stop.
function freight(p: Landscape, d: number) {
  const { b } = p;
  const x = 16.167, first = 7.884, deck = 0.112, z = 1.064;
  const angle = Math.atan2(floor - deck, x - first);
  b.block([d * (x + first) * 0.5, (floor + deck) * 0.5 - 0.094, z],
    [Math.hypot(x - first, floor - deck), 0.185, 1.621], wood, [0, 0, -angle * d]);
  for (const k of ends) {
    const v = z + k * 0.795;
    for (let j = 0; j <= 4; j++) {
      const h = lerp(floor, deck, j / 4), u = d * lerp(first, x, j / 4);
      b.block([u, (h + 0.906) / 2, v], [0.117, h + 0.953, 0.128], steel);
    }
    b.rail([d * first, floor + 0.91, v], [d * x, deck + 0.91, v], 0.098, milk);
    b.rail([d * first, floor + 0.051, v], [d * x, deck + 0.051, v], 0.129, aged);
  }
  b.block([17.521 * d, 0.041, 2.84], [2.713, 0.142, 5.267], pewter);
  b.block([14.931 * d, 0.04, 3.768], [2.513, 0.144, 3.41], steel);
  fence(p, [19.13 * d, 0, 0.383], [19.13 * d, 0, 5.215], 4);
  lantern(p, 18.393 * d, 0.984, 2.827);
  p.place([16.278 * d, deck, 3.812], d * 0.2, () => {
    for (const k of ends) {
      const u = 0.937 * k;
      b.column([u, 0.361, 0], 0.111, 1.939, iron, [half, 0, 0], 6);
      for (const v of ends) {
        b.column([u, 0.361, v * 0.814], 0.364, 0.162, steel, [half, 0, 0], 10);
        b.column([u, 0.361, v * 0.899], 0.201, 0.054, girder, [half, 0, 0], 8);
      }
    }
    b.block([0, 0.524, 0], [2.886, 0.223, 1.381], aged);
    b.block([0, 0.661, 0], [3.078, 0.165, 1.801], wood);
    for (let i = 0; i < 3; i++) {
      const h = [1.036, 0.674, 0.863][i], x = (i - 1) * 0.956;
      b.block([x, 0.74 + h / 2, 0], [0.916, h, 1.526], [girder, '#c69360', '#a1653f'][i], undefined, 0.474);
      for (const k of ends) b.block([x + 0.314 * k, 0.743 + h / 2, 0], [0.088, h + 0.037, 1.573], milk);
    }
    const u = -1.426 * d;
    for (const k of ends)
      b.rail([u, 0.581, k * 0.671], [u - 0.345 * d, 1.521, k * 0.671], 0.095, steel);
    b.block([u - 0.345 * d, 1.521, 0], [0.108, 0.109, 1.482], brass);
  });
}

function station(p: Landscape, rng: Rng, d: number) {
  const at = d * platform,
    zone = d > 0 ? 1 : 0;
  p.place([at, -0.07, -3.96], 0, () => {
    const { b, l } = p;
    for (const k of ends) {
      home(p, 5.451 * k, -4.833, 0.037 * -k, zone, k < 0 ? 2 : 3);
      fir(p, rng, zone, 9.912 * k, -5.907, 7.45);
      orchard(p, rng, zone, 10.61 * k, -0.693, 4.587);
      fir(p, rng, zone, 14.633 * k, -1.784, 5.27);
      stairs(p, k);
    }
    // Station waiting shed on the far side of the track.
    b.block([0, 0.588, 1.137], [15.622, 1.241, 2.233], iron, undefined, 0.371);
    b.block([0, floor - 0.0965, lip + 1.21], [15.794, 0.193, 2.42], milk);
    b.block([0, 5.284, 1.114], [15.276, 0.238, 0.212], steel);
    for (let j = -3; j <= 3; j++) {
      const x = j * 2.338;
      b.column([x, 2.918, 0.997], 0.126, 3.366, aged);
      b.block([x, 4.476, 1.114], [0.184, 0.211, 2.672], steel);
      b.block([x, 4.881, 1.114], [0.183, 0.834, 0.179], steel);
      for (const k of ends)
        b.rail([x, 3.79, 0.997], [x, 4.478, 1.114 + 0.868 * k], 0.113, aged);
      if (j % 2) l.block([j * 2.338, 4.294, 1.564], [1.27, 0.165, 0.295], gold, undefined, 1, 2.526);
    }
    p.place([0, 0, 1.114], half, () => roof(p, 4.546, 2.498, 15.163, 0.891, zone));
    stationClock(p);
    freight(p, d);
    for (const [i, x] of [-5.923, -3.14, 2.828, 4.41].entries()) traveller(p, d * x, i);
    for (let k = 0; k < 9; k++) {
      const x = rng.range(-14.86, 13.26);
      if (Math.abs(x) < 6) continue;
      fir(p, rng, zone, x, 7.694 + rng.range(-0.561, 1.195), rng.range(1.96, 5.013));
    }
    for (let k = 0; k < 2; k++) orchard(p, rng, zone, -0.81 + k * 1.77, -3.814 - k * 4.157, rng.range(3.56, 4.422));
    fence(p, [-9, 0, 6.291], [9, 0, 6.291], 10, 0.84);
  });
}

// Two little diesel cars in a permanent pair. People are silhouetted
// against the warm windows, down to their small differences in height.
function shuttle() {
  const p = new Landscape(),
    { b, l } = p,
    rng = new Rng(29753);
  const headlamps: T.Group[] = [];
  b.block([0, 1.31, 0], [1.991, 0.156, 0.391], ink);
  for (const d of ends) {
    const centre = d * 5.037,
      carmine = '#ac2920';
    p.place([centre, 0, 0], 0, () => {
      b.block([0, 1.033, 0], [9.366, 0.371, 1.94], ink);
      b.block([0, 1.713, 0], [9.618, 1.327, 2.616], carmine, undefined, 0.53);
      b.block([0, 2.627, 0], [9.58, 1.69, 2.559], milk, undefined, 0.727);
      b.block([0, 1.977, 0], [9.701, 0.132, 2.662], brass);
      b.block([0, 3.468, 0], [9.826, 0.224, 2.821], steel);
      b.block([0, 3.634, 0], [9.557, 0.181, 2.477], pewter);
      for (const u of ends) {
        const edge = u * 1.301;
        for (let i = -3; i <= 3; i++) {
          const x = i * 1.296;
          if (i === -3 * d) {
            b.block([x, 2.184, edge], [1.184, 2.33, 0.11], rust);
            b.block([x, 1.206, edge], [1.254, 0.114, 0.366], steel);
          }
          b.block([x, 2.737, edge], [1.127, 1.052, 0.171], iron);
          l.block([x, 2.719, u * 1.385], [1.017, 0.939, 0.044], gold, undefined, 1, 1.742);
          if (rng.chance(0.71) && i !== -3 * d) {
            const y = rng.range(2.626, 2.961);
            b.clump([x + 0.034, y, u * 1.447], [0.161, 0.201, 0.021], steel);
            b.block([x, (y + 2.139) * 0.5, u * 1.441], [0.447, y - 2.382, 0.029], steel);
          }
        }
        l.block([4.805 * d, 2.673, 0.586 * u], [0.086, 0.824, 0.915], lamp, undefined, 1, 1.83);
        for (const offset of [-3.68, -2.51, 2.51, 3.68]) {
          b.column([offset, 0.625 + axle, 0.748 * u], axle, 0.198, steel, [half, 0, 0], 12);
        }
        b.block([3.07 * u, 3.771, 0], [1.082, 0.269, 1.115], aged);
      }
    });
    const lights = new Landscape();
    for (const k of ends) lights.l.column([0, 0, 0.824 * k], 0.211, 0.184, milk, [0, 0, half], 8, 3.756);
    lights.root.position.set(9.853 * d, 1.764, 0);
    headlamps.push(lights.finish());
    p.root.add(lights.root);
  }
  return { train: p.finish(), headlamps };
}

export function railway() {
  const p = new Landscape();
  const rng = new Rng(976255);
  for (const side of ends) station(p, rng, side);
  suspension(p);
  const { train, headlamps } = shuttle();
  const root = p.finish();
  root.name = 'The short line';
  root.add(train);
  const clocks = timekeepers(root);
  clocks(0);
  return {
    root,
    train,
    advance(time: number) {
      // The shuttle pauses for three seconds at each platform. A
      // trapezoidal velocity ramp allows it to coast on the long span.
      const t = time % 34,
        dir = t < 17 ? 1 : -1;
      const u = Math.max(0, (t % 17) - 3);
      const phase = u < 2 ? 0.25 * u * u : u > 12 ? 12 - 0.25 * (14 - u) ** 2 : u - 1;
      train.position.x = dir * lerp(-platform, platform, phase / 12);
      clocks(time);
      headlamps[0].visible = dir < 0;
      headlamps[1].visible = dir > 0;
    },
  };
}
