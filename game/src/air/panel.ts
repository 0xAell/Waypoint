import * as T from 'three';
import { Builder, canvasTexture } from '../core/builder';
import { clamp, Rng, smooth } from '../core/math';
import { Paint, brass, curve, gold, half, ink, iron, milk, type XYZ } from '../inside/art';
import { crosswind, type Flight } from './courier';

export const burnished = new T.MeshPhongMaterial({
  vertexColors: true,
  specular: '#74573d',
  shininess: 49,
});

const welt = '#46222b', russet = '#9b5033', cream = '#f6b966';
const width = 0.233;
const bend = (x: number) => (x / width) ** 2;
const front = (x: number) => 0.009 + 0.056 * bend(x);
const edge = (x: number, top: boolean) => top ? 0.05 + 0.04 * bend(x) : -0.076 + 0.029 * bend(x);

function saddleLeather() {
  return canvasTexture(768, 256, (c, w, h) => {
    const stain = c.createLinearGradient(0, 0, 0, h);
    stain.addColorStop(0, '#642429');
    stain.addColorStop(0.12, '#bc6444');
    stain.addColorStop(0.31, '#a74535');
    stain.addColorStop(0.77, '#752630');
    stain.addColorStop(1, '#3d1526');
    c.fillStyle = stain;
    c.fillRect(0, 0, w, h);
    const rng = new Rng(2409);
    for (let j = 0; j < 3400; j++) {
      const x = rng.next() * w, y = rng.next() * h;
      const length = rng.range(0.75, 6);
      c.fillStyle = '#290e1c43';
      c.fillRect(x, y, length, 2);
      c.fillStyle = '#ffb05c40';
      c.fillRect(x + 0.5, y + 2, length * 0.9, 1.5);
    }
    for (const x of [-48, w + 48]) {
      const socket = c.createRadialGradient(x, 118, 173, x, 118, 246);
      socket.addColorStop(0, '#2b151de0');
      socket.addColorStop(1, '#2b161b00');
      c.fillStyle = socket;
      c.fillRect(0, 0, w, h);
    }
    c.lineCap = 'round';
    for (const y of [26, h - 29]) {
      for (let x = 0; x < w; x += 20) {
        const shift = rng.range(-0.7, 0.7);
        c.strokeStyle = '#421623';
        c.lineWidth = 6;
        c.beginPath();
        c.moveTo(x, y + shift + 2);
        c.lineTo(x + 12, y + shift);
        c.stroke();
        c.strokeStyle = '#ffc77b';
        c.lineWidth = 3;
        c.stroke();
      }
    }
  });
}

// Wrap a leather cover around a bent wooden yoke. The ends are recessed
// in the backs of the two dials. Both folded edges follow the same cut.
function yoke(panel: Paint) {
  const geometry = new T.BoxGeometry(width * 2, 1, 1, 32);
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    position.setXYZ(i, x, edge(x, position.getY(i) > 0), front(x) + (position.getZ(i) - 0.5) * 0.029);
  }
  geometry.computeVertexNormals();
  const facing = new T.Mesh(geometry, new T.MeshLambertMaterial({ map: saddleLeather() }));
  facing.name = 'Saddle yoke';
  panel.group.add(facing);
  for (const top of [false, true]) {
    const roll = (z: number): XYZ[] => Array.from({ length: 13 }, (_, j) => {
      const x = width * (j / 6 - 1);
      return [x, edge(x, top), front(x) + z];
    });
    curve(panel.b, roll(-0.004), 0.0075, top ? russet : welt, 24);
    curve(panel.b, roll(-0.022), 0.009, welt, 24);
  }
}

const travel = 0.097, curvature = 0.026 / (travel * travel);
const track = (x: number) => -0.016 + 0.5 * curvature * x * x;
const tilt = (x: number) => Math.atan(curvature * x);
const railHeight = 0.0182, railRadius = 0.0036, railZ = 0.052;
const radius = 0.0137, bearingZ = 0.0562;
const separation = Math.sqrt((radius + railRadius) ** 2 - (bearingZ - railZ) ** 2);

// The roll indicator is an open brass race. A captive ball rolls
// against the lower rail, between the two marks in level, still air.
function race(b: Builder) {
  const rim = (r: number, z: number, depth: number, bevel: number, color: string) => {
    const s = new T.Shape(), x = travel, y = track(x), mid = 2 * track(0) - y;
    s.moveTo(-x, y - r);
    s.quadraticCurveTo(0, mid - r, x, y - r);
    s.absarc(x, y, r, -half, half, false);
    s.quadraticCurveTo(0, mid + r, -x, y + r);
    s.absarc(-x, y, r, half, 3 * half, false);
    b.extrude(s, depth, color, [0, 0, z], undefined, bevel, 7);
  };
  rim(0.033, 0.006, 0.025, 0.0015, welt);
  rim(0.03, 0.03, 0.005, 0.002, brass);
  rim(0.024, 0.035, 0.004, 0.001, iron);
  rim(0.019, 0.039, 0.002, 0, ink);
  for (const side of [-1, 1]) {
    const rail = Array.from({ length: 13 }, (_, i) => {
      const x = travel * (i / 6 - 1);
      return new T.Vector3(x, track(x) + side * railHeight, railZ);
    });
    b.add(new T.TubeGeometry(new T.CatmullRomCurve3(rail), 20, railRadius, 12), side > 0 ? brass : cream);
    const x = side * travel, y = track(x);
    b.cyl(0.006, 0.007, 0.015, brass, [x + side * 0.021, y, 0.043], [half, 0, 0], 12);
    b.box(0.009, 0.0016, 0.001, welt, [x + side * 0.021, y, 0.0502], [0, 0, -0.62 * side]);
    for (let j = -1; j <= 1; j += 2)
      b.cyl(0.0041, 0.005, 0.016, cream, [x, y + j * railHeight, 0.046], [half, 0, 0], 9);
  }
  for (let i = -5; i <= 5; i++) {
    if (!i) continue;
    const x = i * 0.018, reference = Math.abs(i) === 1;
    b.box(reference ? 0.0034 : 0.0026, reference ? 0.032 : 0.009, 0.0017, reference ? milk : gold,
      [x, track(x) + (reference ? 0 : 0.011), 0.0415], [0, 0, tilt(x)]);
  }
}

export function instrumentPanel(p: Paint) {
  const panel = new Paint();
  yoke(panel);
  race(panel.b);
  const frame = panel.b.mesh(burnished, false);
  frame.name = 'Slip rails';
  panel.group.add(frame);
  panel.group.position.set(0, 1.751, -0.973);
  panel.group.rotation.x = -0.552;
  const bearing = new Builder(), stripe = 0.122;
  const band = (angle: number, length: number, segments: number, colour: string) => {
    const geometry = new T.SphereGeometry(radius, 24, segments, 0, Math.PI * 2, angle, length);
    bearing.add(geometry, colour, [0, 0, 0], [0, 0, half], 1, 1.36);
  };
  band(0, half - stripe, 6, milk);
  band(half - stripe, 2 * stripe, 2, '#a7271d');
  band(half + stripe, half - stripe, 6, milk);
  const ball = bearing.mesh(burnished, false);
  ball.name = 'Slip ball';
  panel.group.add(ball);
  p.group.add(panel.group);

  // Marigold leans into a turn just after the first sideways push.
  // Use that difference for the skid and the same gust as the flags.
  let last = -1, offset = 0, velocity = 0;
  return (f: Flight) => {
    const skid = f.vx + f.bank / 0.031;
    const force = -0.126 * crosswind(f.course, f.t) - 0.034 * skid - 0.295 * f.bank;
    const target = travel * clamp(force, -1, 1) * smooth(2, 17, f.speed) * smooth(0.7, 0, f.end);
    const dt = f.t - last;
    last = f.t;
    if (dt < 0 || dt > 0.33) {
      velocity = 0;
      offset = target;
    } else if (dt > 0) {
      // Critically damped, including when a render takes several steps.
      const rate = 19, e = Math.exp(-rate * dt);
      const v = velocity + rate * (offset - target);
      offset = target + (offset - target + v * dt) * e;
      velocity = (velocity - rate * v * dt) * e;
    }
    // Stay tangent to the lower rail. Integrate its arc length so the
    // painted stripe rolls with the ball, even near the rounded stops.
    const a = tilt(offset), slope = curvature * offset;
    const arc = 0.5 * (offset * Math.hypot(1, slope) + Math.asinh(slope) / curvature);
    ball.position.set(offset - separation * Math.sin(a), track(offset) - railHeight + separation * Math.cos(a), bearingZ);
    ball.rotation.z = -(arc - a * separation) / radius;
  };
}
