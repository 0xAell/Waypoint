import * as T from 'three';
import { smooth } from '../core/math';
import { Builder, glow } from '../core/builder';
import { courierCase, neckerchief } from '../world/courierCase';
import { trolley } from './porters';
import { PaperRoute } from '../news/letterboxes';
import { platforms } from './platforms';
import { Backrooms } from './backrooms';
import { cog } from './diorama';
import { steam, tend } from './counters';
import { Paint, beam, star, half, brass, milk, ink, gold, jade, wood, iron, rust, PI, halo } from './art';
import { cast, distance } from '../story/route';
import type { Interior } from './town';
import type { Effect } from '../core/audio';

/** Street automata share their pivots with the shop floor. The whistle
 * cues one short performance. The player can walk away at any time. */
const voice = ['clock', 'flap', 'duck', 'lamp', 'glass', 'whale', 'soup', 'step', 'journal', 'press'] as const;
const beat = [0.47, 0.57, 0.51, 0.85, 0.83, 2.5, 0.81, 0.48, 0.68, 1.86];
const sides = [-1, 1];
const sin = Math.sin,
  cos = Math.cos;
type Toy = { root: T.Group; move: (t: number, cue: number, eye: T.Vector3) => void };

// Let airborne figures lift clear when the camera crosses their orbit.
// Over the pivot the entire orbit rises together. Near its perimeter
// only the closest pieces rise. A high, overhead view needs no clearance.
function clearance(root: T.Group, local: T.Vector3, eye: T.Vector3, reach: number) {
  const r = Math.hypot(root.position.x + local.x - eye.x, root.position.z + local.z - eye.z);
  const pivot = Math.hypot(root.position.x - eye.x, root.position.z - eye.z);
  const arc = Math.min(smooth(1.47, 3.56, pivot), smooth(0.94, reach, r));
  return (1 - arc) * (1 - smooth(2.316, 3.531, eye.y - local.y));
}

/** A complete moving set shares a single conservative culling sphere.
 * Bodies and wings have separate pivots but only upload one matrix per copy. */
function copies(root: T.Group, parts: Paint, count: number, colors?: string[]) {
  const rows = parts.finish().children.map((part) => {
    const mesh = part as T.Mesh;
    const m = new T.InstancedMesh(mesh.geometry, mesh.material, count);
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.boundingSphere = new T.Sphere(new T.Vector3(0, 2.94, 0), 4.831);
    if (colors && m.material === glow)
      for (let i = 0; i < count; i++) m.setColorAt(i, new T.Color(colors[i % colors.length]));
    root.add(m);
    return m;
  });
  return (i: number, transform: T.Matrix4) => {
    for (const row of rows) {
      row.setMatrixAt(i, transform);
      if (i === count - 1) row.instanceMatrix.needsUpdate = true;
    }
  };
}

function cuckoo(): Toy {
  const p = new Paint(),
    { b, l, group } = p;
  b.box(1.36, 1.77, 0.51, wood, [0, 0.1, 0]);
  b.box(1.456, 0.106, 0.64, brass, [0, -0.801, 0]);
  b.box(1.389, 0.048, 0.62, ink, [0, -0.879, 0]);
  const gable = new T.Shape();
  gable.moveTo(-0.686, 0.946);
  gable.lineTo(0, 1.521);
  gable.lineTo(0.686, 0.946);
  gable.closePath();
  b.extrude(gable, 0.504, '#713421', [0, 0, -0.251]);
  b.box(1.354, 0.064, 0.587, brass, [0, 0.979, 0]);
  for (const z of [-0.254, 0.254]) {
    b.cyl(0.177, 0.177, 0.041, ink, [0, 1.205, z], [half, 0, 0], 18);
    star(l, [0, 1.207, z * 1.143], 0.116, gold, 1.72);
  }
  // The gear train is visible from the other end of the street.
  b.box(1.086, 1.458, 0.042, '#592e27', [0, 0.047, -0.261]);
  b.cyl(0.489, 0.489, 0.047, brass, [0, 0.051, -0.287], [half, 0, 0], 24);
  b.cyl(0.451, 0.451, 0.044, ink, [0, 0.051, -0.301], [half, 0, 0], 24);
  const wheels = [cog(18, 0.254), cog(12, 0.169, '#c87539')];
  wheels[0].position.set(-0.113, -0.034, -0.338);
  wheels[1].position.set(0.172, 0.228, -0.338);
  for (const wheel of wheels) wheel.rotation.y = PI;
  group.add(...wheels);
  b.box(1.128, 0.517, 0.058, ink, [0, 0.67, 0.28]);
  b.box(0.91, 0.491, 0.061, milk, [0, 0.691, 0.28]);
  for (const d of sides) {
    b.box(0.97, 0.16, 0.76, jade, [d * 0.357, 1.24, 0], [0, 0, -d * 0.689]);
    b.box(0.493, 0.52, 0.064, rust, [d * 0.65, 0.682, 0.322], [0, d * 0.61, 0]);
    b.cyl(0.082, 0.092, 0.317, brass, [d * 0.72, 1.053, 0]);
    b.ball(0.083, gold, [d * 0.72, 1.198, 0]);
    for (const z of [-0.255, 0.255]) {
      b.cyl(0.037, 0.037, 1.566, brass, [0.602 * d, 0.075, z], undefined, 7);
      b.box(0.891, 0.036, 0.087, brass, [d * 0.346, 1.18, z * 1.461], [0, 0, -d * 0.689]);
    }
    for (let i = -1; i <= 1; i++) {
      b.box(0.037, 0.164, 0.164, '#603429', [d * 0.682, 0.098 + i * 0.458, 0], [PI / 4, 0, 0]);
      b.box(0.044, 0.091, 0.091, brass, [d * 0.69, 0.098 + i * 0.458, 0], [PI / 4, 0, 0]);
    }
    const length = d < 0 ? 0.501 : 0.287;
    b.cyl(0.012, 0.012, length, brass, [0.438 * d, -0.851 - length / 2, 0], undefined, 5);
    b.lathe(
      [
        [0.002, -0.161],
        [0.061, -0.12],
        [0.073, 0.086],
        [0.037, 0.128],
        [0.008, 0.14],
      ],
      '#bc773b',
      [0.438 * d, -0.969 - length, 0],
      undefined,
      7,
    );
    b.cyl(0.079, 0.078, 0.033, gold, [0.438 * d, -0.949 - length, 0], undefined, 7);
  }
  b.cyl(0.499, 0.498, 0.061, brass, [0, -0.171, 0.289], [half, 0, 0], 24);
  l.cyl(0.431, 0.431, 0.07, milk, [0, -0.171, 0.29], [half, 0, 0], 24, 1.57);
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6;
    b.box(0.027, 0.086, 0.041, ink, [0.36 * sin(a), -0.171 + 0.36 * cos(a), 0.339], [0, 0, -a]);
  }
  for (let j = 0; j < 60; j++) {
    if (!(j % 5)) continue;
    const a = (j * PI) / 30;
    b.box(0.012, 0.023, 0.011, wood, [0.401 * sin(a), -0.171 + 0.401 * cos(a), 0.329], [0, 0, -a]);
  }
  const arm = new Paint();
  arm.b.box(0.033, 0.423, 0.046, ink, [0, 0.132, 0]);
  arm.b.box(0.24, 0.045, 0.038, rust, [-0.109, 0, 0.015]);
  arm.b.ball(0.07, wood, [0, 0, 0]);
  const hands = arm.finish();
  hands.position.set(0, -0.171, 0.368);
  const pend = new Paint();
  pend.b.cyl(0.023, 0.023, 0.754, gold, [0, -0.357, 0]);
  pend.b.cyl(0.172, 0.172, 0.074, brass, [0, -0.724, 0], [half, 0, 0]);
  star(pend.l, [0, -0.724, 0.041], 0.107, gold);
  const swing = pend.finish();
  swing.position.set(0, -0.795, 0);
  // The miniature rises on a spring carriage behind the clock hands.
  const toy = new Paint();
  const casing = new Builder('indexed'), lamps = new Builder('indexed');
  courierCase(casing, lamps);
  neckerchief(casing);
  toy.b.merge(casing, [0, 0, 0], 0, 0.733);
  toy.l.merge(lamps, [0, 0, 0], 0, 0.733);
  const courier = toy.finish();
  group.add(hands, swing, courier);
  return {
    root: p.finish(),
    move(t, cue, eye) {
      swing.rotation.z = 0.39 * sin(t * 4.1);
      wheels[0].rotation.z = t * 0.723 + cue * 2.193;
      wheels[1].rotation.z = -wheels[0].rotation.z * 1.5 + 0.28;
      hands.rotation.z = -t * 0.221 - cue * t * 1.09;
      const out = Math.pow(Math.max(0, cos(t * (cue ? 10 : 1.66))), 3);
      courier.position.set(0, 0.679 + out * 0.109, 0.411 + 0.326 * out);
      courier.rotation.x = out * 0.36;
      courier.scale.setScalar(0.68 + 0.37 * out);
      const d = Math.hypot(group.position.x - eye.x, group.position.z - eye.z);
      const arc = (1 - smooth(1.421, 3.492, d)) * (1 - smooth(4.072, 5.211, eye.y));
      group.position.y = 3.424 + 0.164 * sin(t * 1.36) + arc * Math.max(0, eye.y - 1.188);
      group.rotation.z = 0.058 * sin(t * 2.05);
    },
  };
}
function parade(): Toy {
  const group = new T.Group();
  const stars = Array.from({ length: 6 }, (_, i) => {
    const p = new Paint(),
      { b, l } = p;
    const col = [gold, '#ff8665', '#8cfcee'][i % 3];
    const skew = i === 0 ? 0.162 : 0;
    if (i === 0) {
      for (const side of [0, PI]) star(l, [0, 0, 0], 0.543, col, 2.71, skew + side * 0.41);
      b.torus(0.679, 0.039, brass);
      l.torus(0.642, 0.016, milk);
    } else {
      l.ball(0.328, col, [0, 0, 0], [1, 1.4, 1], 9, 2.73);
      for (const d of sides) b.cyl(0.181, 0.181, 0.079, wood, [0, d * 0.41, 0], undefined, 9);
      for (let j = -1; j <= 1; j++)
        b.add(new T.TorusGeometry(0.32, 0.015, 5, 14), brass, [0, 0, 0], [0, (j * PI) / 3, 0], [1, 1.34, 1]);
    }
    b.cyl(0.021, 0.029, 0.349, brass, [0, -0.619, 0]);
    b.cone(0.084, 0.247, rust, [0, -0.835, 0]);
    halo(p.group, [0, 0, 0], 2.27, col, 0.502);
    const m = p.finish();
    group.add(m);
    return m;
  });
  return {
    root: group,
    move(t, cue, eye) {
      stars.forEach((m, i) => {
        const a = t * 0.61 - i * 0.67;
        const curl = sin(t * 1.731 + i * 0.61);
        m.position.set(2.211 * sin(a), 3.419 + curl * 0.39 + cue * (i === 0 ? 0.61 : -1.54), cos(a) * 1.46);
        m.position.y += clearance(group, m.position, eye, 3.213) * Math.max(0, eye.y + 1.906 - m.position.y);
        m.rotation.set(0.11 * curl, 0.31 * sin(a), 0.119 * cos(t * 2.017 + i));
      });
    },
  };
}

function fireflies(): Toy {
  const root = new T.Group();
  const colors = ['#fff4d1', '#ffa977', '#a0f8e4'];
  const glints = Array.from({ length: 9 }, (_, i) => halo(root, [0, 0, 0], 0.892, colors[i % 3], 0.407));
  const p = new Paint();
  p.b.ball(0.078, ink, [0, 0, 0], [1, 1, 2], 7);
  p.l.ball(0.073, '#ffffff', [0, 0, 0.121], 1, 7, 2.54);
  const body = copies(root, p, glints.length, colors);
  const wings = sides.map((d) => {
    const a = new Paint();
    a.l.ball(0.115, '#ffffff', [d * 0.124, 0, 0.003], [1.42, 0.138, 0.85], 8, 1.8);
    a.b.ball(0.073, brass, [d * 0.071, 0, 0.143], [1, 0.238, 1.3], 7);
    return copies(root, a, glints.length, colors);
  });
  const m = new T.Object3D(),
    flap = new T.Matrix4();
  return {
    root,
    move(t, cue, eye) {
      glints.forEach((spot, i) => {
        const a = i * 2.17 - t * 0.784;
        const b = (i % 3) - 1;
        const h = Math.floor(i / 3);
        const s = 1 - cue;
        m.position.set(
          s * sin(a) * (1.35 + 0.24 * cos(t + i)) + cue * b * 0.615,
          s * (2.34 + sin(t * 1.92 + i) * 0.846) + cue * (2.88 + h * 0.61),
          s * cos(a) * 1.41 + cue * 0.09,
        );
        const lift = clearance(root, m.position, eye, 2.528);
        m.position.y += lift * Math.max(0, eye.y + 1.283 - m.position.y);
        m.rotation.y = a * s;
        m.rotation.z = 0.176 * cos(t * 2.43 + i);
        m.updateMatrix();
        body(i, m.matrix);
        spot.position.set(0, 0, 0.121).applyMatrix4(m.matrix);
        const angle = 0.691 + 0.61 * sin(i + t * 16.661);
        wings[0](i, flap.makeRotationZ(-angle).premultiply(m.matrix));
        wings[1](i, flap.makeRotationZ(angle).premultiply(m.matrix));
      });
    },
  };
}

function shoe(col: string, d: number) {
  const a = new Paint(),
    { b } = a;
  b.ball(0.157, ink, [0, 0.073, 0.074], [0.993, 0.41, 1.737], 9);
  b.ball(0.152, col, [0, 0.144, 0.099], [1, 0.816, 1.641], 10);
  b.cyl(0.101, 0.137, 0.204, col, [0, 0.229, -0.022]);
  b.box(0.103, 0.053, 0.043, brass, [0, 0.216, 0.238]);
  b.box(0.046, 0.061, 0.053, ink, [0, 0.216, 0.235]);
  b.cyl(0.117, 0.111, 0.032, gold, [0, 0.329, -0.019]);
  const m = a.finish(true);
  m.rotation.y = d * 0.109;
  return m;
}
function stepper(soup: boolean): Toy {
  const root = new T.Group();
  const pairs = sides.map((d) => {
    const body = new T.Group();
    const shoes = sides.map((k) => shoe(d > 0 ? rust : ink, k));
    body.add(...shoes);
    const p = new Paint(),
      { b, l } = p;
    const rise = soup ? steam(p.group, -0.063, 0.682, 0.019, 0.447, d * 1.3) : undefined;
    if (soup) {
      b.cyl(0.5, 0.224, 0.348, d < 0 ? milk : jade, [0, 0.498, 0], undefined, 18);
      b.torus(0.5, 0.045, brass, [0, 0.67, 0], [half, 0, 0]);
      l.cyl(0.474, 0.318, 0.037, '#e88427', [0, 0.654, 0], undefined, 18, 1.33);
      for (let i = 0; i < 7; i++)
        b.box(
          0.121,
          0.064,
          0.107,
          [milk, '#78ba54', '#be4024'][i % 3],
          [0.269 * cos(i), 0.678, 0.254 * sin(i)],
          [0.4, i, 0.1],
        );
      beam(b, [0.157, 0.671, -0.119], [0.431, 1.114, -0.154], 0.033, wood);
      b.ball(0.076, wood, [0.43, 1.114, -0.154], [1, 1.75, 0.635], 9);
      for (const s of sides) {
        b.torus(0.126, 0.032, brass, [s * 0.459, 0.593, 0]);
        b.ball(0.042, ink, [s * 0.147, 0.539, 0.385], 1, 9);
      }
    } else {
      b.box(0.145, 0.041, 0.395, brass, [0, 0.051, 0.008]);
      l.torus(0.472, 0.012, d > 0 ? '#f3a9c0' : '#6eefe4', [0, 0.084, 0], [half, 0, 0], PI * 2, 2.86);
    }
    const bowl = p.finish(true);
    body.add(bowl);
    root.add(body);
    return { body, bowl, shoes, d, rise };
  });
  return {
    root,
    move(t, cue) {
      pairs.forEach(({ body, bowl, shoes, d, rise }, i) => {
        const a = soup ? t * 0.9 : t * 0.766,
          pace = t * (soup ? 11.14 : 6.403) + i * PI;
        body.position.set(d * (1.23 + cue * 0.414) * cos(a), 0.02, d * 1.29 * sin(a));
        body.rotation.y = (soup ? -a : -a - half) + i * PI + 0.331 * sin(pace * 0.5);
        bowl.position.y =
          (soup ? 0.11 : 0.017) * Math.abs(cos(pace)) + cue * (soup ? 0.47 : 0) * Math.max(0, sin(pace * 0.41));
        bowl.rotation.z = 0.1 * sin(pace);
        rise?.(t);
        shoes.forEach((m, k) => {
          const h = sin(pace + k * PI);
          m.position.set((k ? 1 : -1) * 0.171, (0.135 + cue * 0.127) * Math.max(0, h), 0.157 * cos(pace + k * PI));
          m.rotation.x = -Math.max(0, h) * 0.436;
        });
      });
    },
  };
}

function mail(): Toy {
  const root = new T.Group();
  const p = new Paint(),
    { b } = p;
  b.box(0.497, 0.33, 0.041, milk);
  for (const d of sides) {
    beam(b, [0.236 * d, 0.143, 0.026], [0, -0.04, 0.026], 0.013, wood);
    beam(b, [0.231 * d, -0.146, 0.026], [0, 0.031, 0.026], 0.008, brass);
  }
  b.cyl(0.064, 0.064, 0.04, rust, [0, -0.027, 0.043], [half, 0, 0]);
  star(p.l, [0, -0.027, 0.069], 0.035, gold);
  // Addresses and cancellation marks are visible as the envelopes turn.
  for (let j = 0; j < 3; j++) b.box(0.182 - j * 0.025, 0.011, 0.013, '#80533a', [-0.052, 0.011 - j * 0.036, -0.02]);
  b.box(0.078, 0.083, 0.014, jade, [-0.18, 0.098, -0.021]);
  b.box(0.053, 0.054, 0.015, brass, [-0.18, 0.098, -0.026]);
  b.add(new T.TorusGeometry(0.043, 0.005, 4, 10), rust, [-0.124, 0.076, -0.031]);
  const m = new T.Object3D();
  const letter = copies(root, p, 7);
  return {
    root,
    move(t, cue, eye) {
      for (let i = 0; i < 7; i++) {
        const a = t * 1.19 + i * 0.86,
          r = 1.264 + cue * 0.37;
        m.position.set(r * cos(a), 1.53 + 0.59 * sin(a + i) + cue * (0.831 + i * 0.179), r * sin(a));
        const lift = clearance(root, m.position, eye, 2.919);
        m.position.y += lift * Math.max(0, eye.y + 1.534 + 0.153 * sin(a + i) - m.position.y);
        m.rotation.set(0.227 * sin(a * 4 + i) + lift * 0.407, -a * 0.97 + 1.072, 0.33 * sin(a * 2));
        m.updateMatrix();
        letter(i, m.matrix);
      }
    },
  };
}

// A pocket railway. A whole town rides in a bus, a bus fits in a cap.
function keepsake(): Toy {
  const p = new Paint(),
    { b, l } = p;
  b.box(0.39, 0.445, 1.242, '#a73e32', [0, 0.34, 0]);
  b.box(0.405, 0.058, 1.26, ink, [0, 0.597, 0]);
  b.box(0.417, 0.038, 1.261, brass, [0, 0.229, 0]);
  for (const d of sides) {
    for (let i = -2; i <= 2; i++) l.box(0.409, 0.198, 0.167, gold, [0, 0.416, 0.22 * i], undefined, 1.41);
    l.box(0.348, 0.186, 0.039, milk, [0, 0.414, 0.616 * d], undefined, 1.27);
    b.box(0.414, 0.07, 0.037, iron, [0, 0.136, 0.614 * d]);
    for (const z of [-0.37, 0.4]) {
      b.cyl(0.109, 0.109, 0.086, ink, [0.172 * d, 0.129, z], [0, 0, half]);
      b.cyl(0.066, 0.066, 0.023, brass, [0.216 * d, 0.129, z], [0, 0, half]);
    }
    l.ball(0.032, milk, [0.147 * d, 0.218, 0.626], 1, 7, 3);
  }
  const bus = p.finish(true);
  const group = new T.Group();
  group.add(bus);
  return {
    root: group,
    move(t, cue) {
      const a = t * 1.23;
      bus.position.set(1.98 * cos(a), 0.026 + 0.354 * cue * (1 + sin(a * 3)), 1.98 * sin(a));
      bus.rotation.set(0.091 * sin(a * 5) * cue, -a, 0.081 + 0.176 * cue);
    },
  };
}

export class Clockwork {
  readonly counters = new Backrooms();
  private toys = new Map<number, Toy>();
  private factories: Record<number, () => Toy> = {
    0: cuckoo,
    3: parade,
    4: fireflies,
    6: () => stepper(true),
    7: () => stepper(false),
    8: mail,
    9: keepsake,
  };
  private street = new T.Group();
  readonly trolleys: ReturnType<typeof trolley>[];
  private platforms=platforms(this.street);
  private papers?: PaperRoute;
  private call = -1;
  private life = 0;
  private step = 0;
  private echoes = 0;
  private wait = 0;
  constructor(scene: T.Scene) {
    scene.add(this.street);
    this.trolleys = sides.map((d) => trolley(this.street, d));
  }
  punchCall(w: Interior) {
    const closest = cast
      .map((n, i) => ({ i, d: distance(w.driver, n) }))
      .filter((c) => c.d < 5.9 && w.pass.served.has(c.i))
      .sort((a, b) => a.d - b.d)[0];
    this.counters.call(w);
    this.life = 4.12;
    this.call = closest?.i ?? -1;
    this.step = 0.62;
    this.echoes = 0;
    if (closest) w.sparkle(cast[closest.i], 1.65);
    return this.call;
  }
  run(w: Interior, t: number, dt: number, reduced: boolean, fx?: (name: Effect, pitch?: number) => void) {
    tend(w.scene, t, w.pass, reduced);
    const live = w.view === 'walk';
    this.platforms(w.pass.stage);
    this.street.visible = live || w.view==='barrow'|| w.view === 'vista' || w.view === 'postcard';
    if (!this.street.visible) return;
    if (w.backStep?.paper || w.pass.subscribers) this.papers ??= new PaperRoute(this.street);
    this.papers?.update(w,dt,reduced);
    const p = w.driver;
    this.life = Math.max(0, this.life - dt);
    const cue = this.life > 0 ? Math.min(smooth(0, 0.86, this.life), smooth(4.12, 3.63, this.life)) : 0;
    this.wait -= dt;
    if (live && this.life > 0) {
      if (this.call >= 0) {
        const i = this.call;
        if ((this.step -= dt) < 0 && this.echoes < 4) {
          this.step += beat[i];
          fx?.(voice[i], 0.84 + 0.17 * (this.echoes % 3));
          if (i === 2) w.fleet.answer(this.echoes);
          this.echoes++;
        }
        const { body } = w.locals[i];
        body.arms[1].rotation.x += cue * 0.594;
        body.head.rotation.z = cue * 0.118 * sin(t * 5);
        if (this.call === 1) w.finale.loaf.root.position.y -= cue * 0.873;
        if (this.call === 5 && !reduced) {
          const m = w.whales[2].root;
          m.position.x += (cast[5].x + sin(t * 1.83) * 2.05 - m.position.x) * cue;
          m.position.y += (3.62 + 0.21 * sin(t * 4) - m.position.y) * cue;
          m.position.z += (cast[5].z - 1.73 - m.position.z) * cue;
        }
      }
      w.pip.hands.forEach((m, i) => (m.rotation.z += (i ? 1 : -1) * cue * (0.74 + 0.38 * cos(t * 8))));
    }
    this.trolleys.forEach((roll) => roll.update(t,w,cue,dt,reduced,live ? fx : undefined));
    for (const [id, make] of Object.entries(this.factories)) {
      const i = Number(id),
        n = cast[i],
        d = distance(p, n);
      let act = this.toys.get(i);
      if (!w.pass.served.has(i) || d > 31 || (i === 9 && w.pass.last === 'bridge')) {
        if (act) act.root.visible = false;
        continue;
      }
      if (!act) {
        act = make();
        this.toys.set(i, act);
        this.street.add(act.root);
        act.root.position.set(n.x, 0, n.z);
        if (i === 0) act.root.rotation.y = 0.472;
      }
      act.root.visible = true;
      act.move(t, this.call === i ? cue : 0, w.camera.position);
      if (live && d < 3.34 && this.wait <= 0 && this.life === 0 && !w.speaking) {
        this.wait = 6.9;
        fx?.(voice[i], 0.91);
      }
    }
  }
}
