import * as T from 'three';
import { Rng, lerp, smooth } from '../core/math';
import { Landscape, type Point } from '../core/scenery';
import { STEP, type Flight } from './courier';

const { atan2, cos, hypot, sin, tanh } = Math;
const chalk = '#fff5df', slate = '#22304a', vermilion = '#e36021';
const shoulder = 0.079, elbow = 0.645;
const capacity = 42;
const patterns = [
  { neck: 0.337, wing: '#b5967a', breast: '#f2cba4', head: '#443e45', scale: 0.879 },
  { neck: 0.113, wing: '#9aaebf', breast: chalk, head: chalk, scale: 0.783 },
  { neck: 0.489, wing: '#edebff', breast: '#fff7eb', head: '#eaf8ff', scale: 1.034 },
];

function batch(p: Landscape) {
  const mesh = p.b.finish(p.root)!;
  const flight = new T.InstancedMesh(mesh.geometry, mesh.material, capacity);
  flight.instanceMatrix.setUsage(T.DynamicDrawUsage);
  flight.frustumCulled = false;
  return flight;
}

// Local -Z points through the beak. The body is small, but its long
// profile is visible when a whole V crosses the clear stretch ahead.
function bird(zone: number) {
  const { neck, breast, head } = patterns[zone];
  const p = new Landscape(), b = p.b;
  b.round([0, 0, 0.03], [0.149, 0.174, 0.461], breast, [0.131, 0, 0], 0.61);
  const tip: Point = [0, 0.113 + neck * 0.217, -0.326 - neck];
  b.rail([0, 0.012, -0.176], tip, 0.138, head, 6);
  b.round(tip, [0.094, 0.101, 0.149], head, undefined, 0.643);
  b.clump([0, tip[1] - 0.024, tip[2] - 0.184], [0.068, 0.051, 0.122], vermilion, [0.104, 0, 0]);
  for (const d of [-1, 1]) {
    b.clump([0.081 * d, tip[1] + 0.023, tip[2] - 0.04], [0.019, 0.023, 0.023], slate);
    b.clump([0.061 * d, -0.063, 0.466], [0.091, 0.042, 0.189], zone ? breast : slate, [0.121, 0.294 * d, 0]);
    b.rail([0.028 * d, -0.078, 0.211], [0.057 * d, -0.126, 0.462], 0.023, vermilion);
  }
  return batch(p);
}

function wing(zone: number, side: number, distal: boolean) {
  const p = new Landscape();
  const base = patterns[zone].wing;
  const strip = distal ?
    [[elbow, 0, -0.363, 0.128], [0.867, 0.026, -0.277, 0.202], [1.054, 0.006, -0.104, 0.268],
      [1.249, -0.018, 0.064, 0.316], [1.366, -0.04, 0.238, 0.354]] :
    [[shoulder, 0, -0.207, 0.284], [0.241, 0.044, -0.247, 0.337], [0.428, 0.056, -0.296, 0.263],
      [elbow, 0, -0.363, 0.128]];
  const pivot = distal ? elbow : shoulder;
  const pt = (i: number, t: number, offset: number): Point => {
    const [span, y, front, back] = strip[i];
    return [side * (span - pivot), y + offset, front + t * (back - front)];
  };
  for (let i = 1; i < strip.length; i++) {
    for (const face of [-1, 1]) {
      const d = face * side > 0;
      for (let k = 0; k < 3; k++) {
        const baseColour = distal && (i > 2 || (i > 1 && k === 2)) ? slate : base;
        const pigment = k === 0 && !distal ? chalk : k === 2 && !zone ? slate : baseColour;
        const step = [0, 0.257, 0.777, 1];
        const at = (j: number, m: number) => pt(j, step[m], (m === 1 || m === 2 ? 0.019 : 0) * face);
        const l = d ? k : k + 1, h = d ? k + 1 : k;
        p.b.facet(at(i - 1, l), at(i - 1, h), at(i, h), pigment, 1 - 0.054 * k, at(i, l));
      }
    }
    // Free ends of the longer primary feathers catch the light.
    if (distal) {
      for (let k = 0; k < 2; k++) {
        const a = pt(i, 0.72 + k * 0.091, 0);
        const b = pt(i - 1, 0.953, 0);
        const c: Point = [a[0] + 0.036 * side, a[1] - 0.014, a[2] + 0.128 + 0.014 * k];
        p.b.facet(a, b, c, slate);
        p.b.facet(b, a, c, slate);
      }
    }
  }
  return batch(p);
}

function skein(zone: number) {
  const root = new T.Group(), body = bird(zone);
  const parts = [-1, 1].map((d) => ({ d, arm: wing(zone, d, false), hand: wing(zone, d, true) }));
  root.name = ['Wild geese', 'Herring gulls', 'Tundra swans'][zone];
  root.add(body);
  for (const { arm, hand } of parts) root.add(arm, hand);
  return { root, body, parts };
}

const events = [
  [[152, -1, 9], [398, 1, 11], [875, -1, 8]],
  [[95, -1, 12], [267, 1, 8], [568, -1, 11], [918, 1, 7]],
  [[156, -1, 8], [497, 1, 9], [739, -1, 11]],
];

// Each skein has an independent heading and beat. The wings share the
// actual shoulder and wrist matrices, including while banking or coasting.
export class Flocks {
  readonly root = new T.Group();
  private species = [0, 1, 2].map(skein);
  private frame = new T.Object3D();
  private arm = new T.Object3D();
  private tip = new T.Object3D();
  private phalanx = new T.Matrix4();
  private wrist = new T.Matrix4();
  private entries: { at: number; height: number; bearing: number; scale: number; trailing: number;
    side: number; beat: number; idle: number; seed: number; escort?: boolean }[] = [];
  constructor() {
    this.root.add(...this.species.map((m) => m.root));
  }
  choose(zone: number, visit: number) {
    this.species.forEach((m, i) => (m.root.visible = zone === i));
    const r = new Rng(111721 + zone * 273 + visit * 419);
    this.entries.length = 0;
    for (const [pos, level, count] of events[zone]) {
      const at = pos + r.range(-13, 27), bearing = r.chance(0.5) ? 1 : -1;
      for (let i = 0; i < count; i++) {
        const side = i ? i % 2 ? 1 : -1 : 0;
        this.entries.push({
          at, height: level * 22.12 + r.range(-0.39, 0.39), bearing,
          trailing: Math.ceil(i / 2) * 2.463 + r.range(-0.38, 0.36),
          side, beat: r.range(11.8, 14.63), idle: r.range(0.82, 1.334), seed: r.next() * 6.28,
          scale: patterns[zone].scale * r.range(0.839, 1.116),
        });
      }
    }
    const pass = [4.5, 7.5, 10.5][zone] + visit % 2;
    for (let i = 0; i < 3; i++) this.entries.push({
      at: STEP * pass, height: -22.51, bearing: i, escort: true,
      trailing: 2.41 - 2.887 * i, side: (i === 1 ? 1 : -1) * (visit % 2 ? 1 : -1),
      beat: r.range(12.1, 14.7), idle: r.range(0.86, 1.328), seed: r.next() * 6.28,
      scale: patterns[zone].scale * r.range(0.936, 1.037),
    });
  }
  update(t: number, f: Flight, reduced: boolean) {
    const { body, parts } = this.species[f.course];
    const { frame, arm, tip, wrist, phalanx } = this;
    let j = 0;
    for (const a of this.entries) {
      const d = f.s - a.at;
      if (d < -451 || d > 237) continue;
      const cross = tanh((d - a.trailing) * 0.021), turn = 1 - cross * cross;
      const speed = 0.419 * turn * a.bearing;
      const rise = 0.039 * cos(d * 0.051 + a.seed * 0.137);
      const phase = a.beat * t + a.seed;
      const work = smooth(-0.793, 0.291, sin(t * a.idle + a.seed)) * (reduced ? 0.36 : 1);
      const beat = 0.738 * sin(phase) * work;
      const breadth = a.trailing * a.side * 1.086;
      const spread = (0.823 + f.boost * 0.08) * sin(0.031 * d + a.seed);
      frame.position.set(
        a.bearing * cross * 20.04 + breadth + spread,
        a.height + 0.761 * sin(d * 0.051 + a.seed * 0.137) - 0.124 * beat,
        -a.at - 72 - 0.491 * d + a.trailing * 1.113 + 0.441 * sin(a.seed + d * 0.037),
      );
      frame.rotation.set(atan2(rise, hypot(speed, 0.491)), -atan2(speed, 0.491),
        a.bearing * cross * turn * 1.17 + sin(a.seed + t * 1.233) * 0.098, 'YXZ');
      if (a.escort) {
        // A small group rides the updraft just outside Marigold's
        // flippers. They come up between two marks and drop below
        // the next pair before crossing its plane.
        const lift = smooth(-46, 0, d) * smooth(41, 12, d);
        const arc = 0.586 * Math.sin(d * 0.087 + a.seed);
        const lane = a.side * (7.646 + 1.438 * a.bearing + arc);
        const altitude = f.y + (a.bearing - 1) * 1.147 - (reduced ? 7 : 0.219);
        frame.position.set(f.x + lane, lerp(a.height, altitude, lift) - 0.168 * beat,
          -f.s + a.trailing + d * 0.275);
        frame.rotation.set(-0.591 * Math.sin(d * 0.079) * smooth(49, 24, Math.abs(d)) + f.pitch * lift,
          -atan2(f.vx, 15.73), a.side * arc * 0.426 + f.bank, 'YXZ');
      }
      frame.scale.setScalar(a.scale * smooth(-451, -294, d));
      frame.updateMatrix();
      body.setMatrixAt(j, frame.matrix);
      for (const { d: side, arm: upper, hand } of parts) {
        arm.position.set(side * shoulder, 0.048, 0);
        arm.rotation.z = side * (0.147 + beat);
        arm.updateMatrix();
        wrist.multiplyMatrices(frame.matrix, arm.matrix);
        upper.setMatrixAt(j, wrist);
        tip.position.set(side * (elbow - shoulder), 0, 0);
        tip.rotation.z = side * (-0.347 + 0.472 * work * sin(phase - 1.107));
        tip.updateMatrix();
        phalanx.multiplyMatrices(wrist, tip.matrix);
        hand.setMatrixAt(j, phalanx);
      }
      j++;
    }
    body.count = j;
    body.visible = j > 0;
    body.instanceMatrix.needsUpdate = true;
    for (const { arm, hand } of parts) {
      arm.count = hand.count = j;
      arm.visible = hand.visible = j > 0;
      arm.instanceMatrix.needsUpdate = hand.instanceMatrix.needsUpdate = true;
    }
  }
}
