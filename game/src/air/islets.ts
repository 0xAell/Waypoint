import * as T from 'three';
import { Rng } from '../core/math';
import { Landscape, type Point } from '../core/scenery';
import { Paint, beam, halo, brass, ink, iron, wood, half, PI } from '../inside/art';
import { silk } from './aerostat';
import { fence, home, lamp } from './houses';
import { orchard, fir, millrace, tuft } from './uplands';
import { windmill, works } from './mills';
import { railway } from './railway';
import { distance } from './courier';
import { finish } from './assembly';
import { seaLevel, type Shade, type Shoal } from './survey';
import { surveyValley, type valley } from './valley';
import { chimneys } from './exhaust';

const sides = [-1, 1];
const { sin, cos, abs } = Math;
const plots = [
  { kind: 'sails', w: 15.648, d: 11.216 },
  { kind: 'sluice', w: 15.04, d: 8.393 },
  { kind: 'cottages', w: 16.871, d: 11.453 },
  { kind: 'ridge', w: 11.689, d: 10.673 },
] as const;
const canvas: [string, string, string][] = [
  ['#cc3527', '#8f1f27', '#eda334'],
  ['#137683', '#1d435e', '#eea652'],
  ['#f6ac49', '#ab4532', '#8f4151'],
  ['#a23e59', '#5b3b59', '#e0ab73'],
];

function balloon(i: number, far = false) {
  const p = new Paint(),
    { b, l } = p;
  const s = 5.43;
  silk(p, 0, s, canvas[i], true, far);
  // Basket, leather rim, ballast, blast shield and twin uprights.
  const y = -10.331;
  if (far) {
    b.box(2.441, 1.18, 1.531, wood, [0, y + 0.523, 0]);
    b.box(2.595, 0.197, 1.674, ink, [0, y + 1.158, 0]);
    for (const d of sides)
      beam(b, [d * 1.162, y + 1.18, 0], [d * 0.922, -s * 1.186, 0], 0.087, iron, 1, 4);
    l.ball(0.321, '#ffa232', [0, y + 3.25, 0], [0.832, 2.014, 0.832], 6, 2.243);
    return p.finish();
  }
  b.box(2.423, 0.117, 1.529, ink, [0, y, 0]);
  for (let j = 0; j < 9; j++) {
    b.box(2.241 + 0.031 * j, 0.124, 1.364 + j * 0.026, j % 2 ? wood : '#ae693b', [0, y + 0.119 + 0.114 * j, 0]);
  }
  b.box(2.598, 0.14, 1.648, ink, [0, y + 1.158, 0]);
  for (const d of sides)
    for (const k of sides) {
      const x = d * 1.128,
        z = 0.672 * k;
      beam(b, [x, y + 0.11, z], [1.263 * d, y + 2.578, 0.691 * k], 0.065, iron);
      beam(b, [1.256 * d, y + 2.515, 0.684 * k], [d * 0.818, -s * 1.221, k * 0.748], 0.049, '#74422c');
      b.ball(0.241, brass, [0.836 * d, y + 0.664, k * 0.8], [1.072, 1.477, 0.815], 6);
    }
  b.box(2.514, 0.11, 1.468, iron, [0, y + 2.54, 0]);
  b.cyl(0.394, 0.373, 0.419, ink, [0, y + 2.787, 0]);
  l.ball(0.342, '#ffa232', [0, y + 3.333, 0], [0.832, 2.014, 0.832], 10, 2.243);
  halo(p.group, [0, y + 3.267, 0], 5.82, '#ff9338', 0.324);
  for (const d of sides) {
    // A pair of post office observers, with their binoculars.
    const x = d * 0.521,
      h = y + (d < 0 ? 1.707 : 1.921);
    b.ball(0.338, d > 0 ? iron : '#862a2a', [x, h - 0.548, 0], [0.946, 1.35, 1], 10);
    b.ball(0.238, '#d29562', [x, h, 0.04], 1, 9);
    b.ball(0.272, ink, [x, h + 0.097, -0.072], [1, 0.811, 0.948], 9);
    b.cyl(0.382, 0.38, 0.065, canvas[i][0], [x, h + 0.169, 0.057]);
    b.cyl(0.231, 0.257, 0.142, canvas[i][1], [x, h + 0.248, 0.028]);
    beam(b, [x - 0.183, h - 0.48, 0], [x - 0.228, h - 0.043, 0.296], 0.132, iron);
    for (const k of sides) b.cyl(0.074, 0.102, 0.288, ink, [x + k * 0.096, h, 0.328], [half, 0, 0]);
  }
  return p.finish();
}

// Little signs of somebody being home, coarse enough to read at speed.
function garden(p: Landscape, rng: Rng, zone: number, x: number, z: number, length: number) {
  const { b } = p;
  const flowers = [
    ['#fef195', '#ce3829', '#ffede6'],
    ['#fab836', '#cce683', '#f4e07d'],
    ['#db8282', '#8183b5', '#efa3a6'],
  ][zone];
  const leaves = ['#3d5d2d', '#36735b', '#2e5256'][zone];
  p.place([x, 0, z], 0, () => {
    b.block([0, 0.153, 0], [length, 0.332, 0.737], wood, undefined, 0.486);
    b.block([0, 0.292, 0], [length + 0.07, 0.109, 0.798], brass);
    for (let j = 0; j < length * 3.37; j++) {
      const dx = j / 3.37 - length * 0.5 + 0.117,
        z = 0.107 * sin(j);
      const h = rng.range(0.269, 0.523);
      b.clump([dx, 0.323, z], [0.321, h, 0.33], leaves, [0.079, j, 0.094], 0.331);
      b.clump([dx, h + 0.317, z + 0.086], [0.164, 0.113, 0.166], rng.pick(flowers), [0.548, j * 0.631, 0]);
    }
  });
}
function hamlet(seed: number, zone: number, kind: number, water: ReturnType<typeof millrace>) {
  const rng = new Rng(seed);
  const p = new Landscape();
  const { b } = p;
  const shadows: Shade[] = [];
  const vents: Point[] = [];
  let motion: T.Group | undefined;
  if (kind === 0) {
    motion = windmill(p, zone);
    shadows.push([0, 0, 6.211, 6.438], [-8, -1.41, 4.627, 4.741]);
    garden(p, rng, zone, 6.546, 4.066, 4.918);
    for (let c = 0; c < 7; c++)
      b.block([-3.631 - 0.63 * c, 0.051, 1.31 + 0.271 * c], [0.679, 0.109, 0.973], c % 2 ? '#d6ac83' : '#ad735e', [
        0,
        c * 0.137,
        0,
      ]);
    for (let c = 0; c < 31; c++) {
      const a = PI * 0.327 + rng.range(0.032, PI * 1.583);
      const x = 10.214 * sin(a),
        z = 7.276 * cos(a);
      tuft(p, rng, x, 0.008, z, 0.369, ['#71a034', '#376a35', '#859633']);
    }
    for (let i = 0; i < 6; i++)
      fir(p, rng, zone, 5.252 + i * 1.163, -4.549 + sin(i * 3.83) * 1.716, rng.range(3.427, 7.444));
    orchard(p, rng, zone, -6.169, 4.237, 3.879);
    fence(p, [3.624, 0, 3.724], [9.452, 0, 4.466], 4);
    for (let i = 0; i < 13; i++) {
      const x = 6.928 + 0.335 * i;
      p.b.block([x, 0.147, 1.093], [0.29, 0.373, 4.331], i % 2 ? '#c58a44' : '#e69c41', undefined, 0.739);
    }
  } else if (kind === 1) {
    motion = works(p, water, zone);
    shadows.push([-5.617, -1.37, 4.881, 4.592], [2.572, -1.129, 6.667, 5.427], [7.938, 0.419, 3.881, 4.124]);
    garden(p, rng, zone, -4.857, 3.92, 4.196);
    for (let k = 0; k < 8; k++) fir(p, rng, zone, 9.381 + k * 0.347, -3.172 + 0.789 * k, rng.range(2.431, 4.479));
    for (let k = 0; k < 5; k++)
      b.block([-1.266 - 0.633 * k, 0.102, 2.863], [0.324, 0.196, 0.587], '#634535', [0, 0.436 * k, 0]);
    vents.push(home(p, -5.669, -1.386, 0.043, zone, 2));
    orchard(p, rng, zone, -3.438, 2.367, 3.276);
    orchard(p, rng, zone, -8.56, 2.747, 4.436);
    for (let i = 0; i < 4; i++) fir(p, rng, zone, -10.141 + i * 3.324, -4.376, 5.14 + rng.range(0.18, 2.42));
    fence(p, [-7.947, 0, 4.272], [-0.472, 0, 4.379], 6);
  } else if (kind === 2) {
    const yards = [
      [-7.471, -2.24, 0.384],
      [0.03, -4.135, 0.164],
      [7.632, -1.723, -0.37],
    ];
    for (const [i, [x, z, yaw]] of yards.entries()) {
      const vent = home(p, x, z, yaw, zone, (2 * zone + 1 + i) % 4);
      if (i !== zone) vents.push(vent);
      shadows.push([x, z, 5.08, 4.872]);
    }
    for (let i = -6; i <= 6; i++) b.block([i, 0.051, 1.471], [0.971, 0.071, 1.343], i % 2 ? '#bd925f' : '#c3a172');
    for (let i = 0; i <= 8; i++)
      b.block([0.03, 0.061, -1.215 + i * 0.964], [1.884, 0.059, 0.946], i % 2 ? '#b9885f' : '#daa46a');
    for (const d of sides) {
      orchard(p, rng, zone, 10.88 * d, 2.424, 4.276);
      orchard(p, rng, zone, 5.445 * d, 3.018, 4.141);
      fence(p, [7.783 * d, 0, 5.337], [1.68 * d, 0, 7.292], 5);
      lamp(p, d * 1.397, 5.278);
      shadows.push([5.445 * d, 3.018, 2.672, 2.826]);
      garden(p, rng, zone, d * 3.894, 5.441, 3.698);
      const x = 6.69 * d;
      for (let k = 0; k < 2; k++)
        b.block([x + k * 0.518 * d, 0.103, 1.169 - 0.342 * k], [0.633, 0.138, 1.014], '#c19a68', [0, -d * 0.61, 0]);
      for (let i = 0; i < 6; i++)
        fir(p, rng, zone, (i + 0.27) * d * 1.457, -7.633 + rng.range(-0.421, 0.637), rng.range(4.172, 8.919));
    }
    b.block([0.03, 0.039, 2.254], [1.954, 0.039, 9.176], '#8e6644');
  }
  // The fourth site has no buildings. Its whole crown is cut from
  // the same rock as the face below and belongs to the current valley.
  const shape = p.finish();
  shape.name = ['The corn mill', 'The millrace', 'Kitchens', 'The ridge'][kind];
  return { shape, motion, kind, shadows, vents };
}

// The three runs have a shared geography of twelve settlements.
// None of these models is allowed into the companion lanes on a bend.
export function* surveyBanks() {
  const water = millrace();
  const sites = [];
  for (let k = 0; k < 12; k++) {
    sites.push(hamlet(82236 + 847 * k, k % 3, k % 4, water));
    if (k % 2) yield;
  }
  const sky = canvas.map((_, i) => balloon(i));
  yield;
  const high = canvas.map((_, i) => balloon(i, true));
  yield;
  const rail = railway();
  return { water, sites, sky, high, rail };
}
export function geography({ water, sites, sky, high, rail } = finish(surveyBanks())) {
  const root = new T.Group();
  const rng = new Rng(334);
  const traffic = Array.from({ length: 15 }, (_, i) => {
    const near = sky[i % 4].clone(), far = high[i % 4].clone();
    const m = new T.Group();
    m.add(near, far);
    m.scale.setScalar(rng.range(0.813, 1.041));
    root.add(m);
    return { m, near, far, y: rng.range(-9.127, 22.159), lift: 0 };
  });
  const banks: ReturnType<typeof valley>[] = [];
  const shoals: Shoal[] = [];
  const smoke = chimneys(sites.reduce((n, site) => n + site.vents.length, 0));
  const offset = new T.Vector3();
  const survey = (m: T.Object3D, width: number, depth: number, dx = 0, dz = 0, dy = 0) => {
    offset.set(dx, dy, dz).applyQuaternion(m.quaternion).add(m.position);
    const site: Shoal = {
      x: offset.x,
      z: offset.z,
      height: offset.y - seaLevel,
      yaw: m.rotation.y,
      w: width * m.scale.x,
      d: depth * m.scale.z,
    };
    shoals.push(site);
    return site;
  };
  root.add(rail.root, smoke.mesh, ...sites.map((m) => m.shape));
  const speeds = [23, 13, 19];
  let season = 0;
  let chart: { course: number; parts: ReturnType<typeof surveyValley> } | undefined;
  return {
    root,
    rail,
    sites,
    traffic,
    shoals, smoke,
    banks,
    *prepare(course: number) {
      season = course;
      const side = course === 1 ? 1 : -1;
      const centre = [436, 732, 597][course];
      rail.root.position.set(side * 82.3, -10.44, -centre);
      rail.root.rotation.y = -side * 1.49;
      shoals.length = 0;
      smoke.sources.length = 0;
      for (const k of sides) {
        const site = survey(rail.root, 24.16, 13.671, k * 78, -3.96, -0.07);
        site.village = { kind: 'station', scale: 1, shadows: [[0, 1.196, 11.4, 3.43],
          [-5.451, -4.833, 4.84, 4.614], [5.451, -4.833, 4.84, 4.614]] };
      }
      shoals.push({ x: 0, z: -distance - 23.126, w: 17.41, d: 12.51, yaw: 0, height: -seaLevel - 0.511 });
      const mills: { shape: T.Group; site: Shoal }[] = [];
      const rng = new Rng(1423982 + 34531 * course);
      for (let i = 0; i < sites.length; i++) {
        const { shape: m, kind, shadows, vents } = sites[(i * 5 + course * 4) % sites.length];
        const s = 96 + i * 90.121;
        const bank = abs(s - centre) < 139 ? -side : side * (i % 2 ? 1 : -1);
        const elevation = rng.range(-23.007, 4.14);
        const x = bank * rng.range(81.763, 105.481);
        m.scale.setScalar(rng.range(1.003, 1.247));
        m.position.set(x, elevation, -s);
        m.rotation.y = -bank * rng.range(0.733, 1.133);
        for (const vent of vents)
          smoke.sources.push(new T.Vector3(...vent).multiply(m.scale).applyQuaternion(m.quaternion).add(m.position));
        const plot = plots[kind];
        const site = survey(m, plot.w, plot.d);
        site.village = { kind: plot.kind, scale: m.scale.x, shadows };
        if (site.village.kind === 'sluice') mills.push({ shape: m, site });
      }
      if (!banks[course]) {
        // If the player confirms the suggested route half way through
        // its survey, resume with the next row of the very same atlas.
        if (chart?.course !== course) chart = { course, parts: surveyValley(course, shoals) };
        const terrain = yield* chart.parts;
        chart = undefined;
        banks[course] = terrain;
        root.add(terrain.root);
      }
      banks.forEach((v, i) => (v.root.visible = i === course));
      banks[course].streams.forEach((stream, i) => {
        const [x, , z] = stream.route[stream.route.length - 1];
        mills[i].site.outfall = [x, z];
        water.fit(mills[i].shape, stream);
      });
      shoals.forEach((a, i) => {
        a.rim = banks[course].rims[i];
        a.landing = banks[course].landings[i];
      });
      shoals.push(...banks[course].reefs);
      // A balloon rally over the fields, coast watchers in the high
      // air above the bay and the lamplighters' shift after sundown.
      const drifting = [
        [0, 1, 2, 5, 7, 8, 9, 12, 14],
        [1, 6, 12],
        [0, 3, 4, 8, 11, 12],
      ][course];
      for (let i = 0; i < traffic.length; i++) {
        const { m } = traffic[i],
          side = (i + course) % 2 ? 1 : -1;
        m.position.set(side * rng.range(49.146, 50.78), 0, -78 - i * 68.837);
        m.rotation.y = -side * rng.range(0.371, 1.093);
        traffic[i].lift = drifting.includes(i) ? 0 : 89 + 24 * sin(i * 37.1);
      }
    },
    choose(course: number) {
      finish(this.prepare(course));
    },
    update(t: number, s: number) {
      water.advance(t);
      smoke.update(t, s, season);
      for (const [i, { m, y, near, far, lift }] of traffic.entries()) {
        m.visible = abs(m.position.z + s) < 578;
        if (!m.visible) continue;
        near.visible = abs(m.position.z + s) < 141;
        far.visible = !near.visible;
        m.position.y = y + lift + sin(0.318 * t + i) * 2.306;
        m.rotation.z = sin(0.518 * t + i * 5.528) * 0.073;
      }
      rail.root.visible = abs(rail.root.position.z + s) < 654;
      if (rail.root.visible) rail.advance(t + speeds[season]);
      banks[season].update(s, t);
      sites.forEach(({ shape, motion }, i) => {
        shape.visible = abs(shape.position.z + s) < 511;
        if (shape.visible && motion) motion.rotation.z = t * (i % 4 === 0 ? 0.513 + 0.053 * i : -0.763);
      });
    },
  };
}
