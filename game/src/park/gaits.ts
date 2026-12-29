import * as T from 'three';
import { joint, Sculpt, sides, tau } from '../passengers/sculpt';
import { welt, box } from '../world/handcraft';
import { solve, type Local, sole, upperArm, forearm, thigh, shin } from '../world/footfall';
import { smooth, clamp } from '../core/math';

const inch = 0.0254;
const radius = 13.2 * inch;
const crankHeight = 0.307,
  throwLength = 0.167,
  axle = -0.052,
  handleY = 1.075;
const silver = '#aab9b8',
  rubber = '#242328',
  saddle = '#57372b';
const { cos, sin, PI, sqrt } = Math;

/** Both tyres and the crank turn in the frame's local YZ plane. The
 * pedals stay level. The same contact points drive the boots and grips. */
export function bicycle(b: Sculpt, person: Local, ink: string) {
  const frame = person.root;
  const wheels = sides.map((side) => joint(frame, 0, radius, side * 0.54));
  const crank = joint(frame, 0, crankHeight, axle);
  const grip = sides.map((s) => new T.Vector3(0.233 * s, handleY, -0.472));
  b.on(frame, () => {
    b.metal(() => {
      welt(b, ink, [0, 0.714, 0.112], [0, 0.714, -0.395], 0.027, 7);
      welt(b, ink, [0, 0.305, axle], [0, 0.785, -0.391], 0.035, 7);
      welt(b, ink, [0, 0.305, axle], [0, 0.813, 0.138], 0.029, 7);
      for (const d of sides) {
        welt(b, ink, [0, 0.79, 0.127], [0.051 * d, radius, 0.54], 0.015, 6);
        welt(b, ink, [0.051 * d, radius, 0.54], [0.048 * d, crankHeight, axle], 0.021, 6);
        welt(b, ink, [0, 0.61, -0.44], [0.054 * d, radius, -0.54], 0.018, 6);
      }
      welt(b, silver, [0, 0.523, -0.464], [0, 0.997, -0.34], 0.024, 8);
      welt(b, silver, [0, 0.997, -0.34], [0, 1.06, -0.49], 0.019, 8);
      b.stroke(
        silver,
        [
          [-0.296, handleY, -0.46, 0.014],
          [-0.118, handleY, -0.485, 0.014],
          [0, 1.06, -0.49, 0.014],
          [0.118, handleY, -0.485, 0.014],
          [0.296, handleY, -0.46, 0.014],
        ],
        12,
        6,
      );
      welt(b, silver, [0, 0.772, 0.117], [0, 0.84, 0.138], 0.025, 8);
      for (const y of [-0.074, 0.074])
        welt(b, '#363337', [0.068, 0.307 + y, axle], [0.069, 0.336 + y * 0.56, 0.54], 0.006);
    });
    for (const s of sides) welt(b, rubber, [0.183 * s, handleY, -0.47], [0.296 * s, handleY, -0.46], 0.022, 7);
    b.bead(saddle, [0, 0.846, 0.122], [0.093, 0.038, 0.15], 10);
    b.box('#48434a', [0, 0.994, -0.422], [0.092, 0.074, 0.089]);
    b.light(1.8, () => {
      b.bead('#fffadd', [0, 0.994, -0.473], [0.034, 0.028, 0.012], 7);
      b.bead('#fe3721', [0, 0.788, 0.171], [0.038, 0.02, 0.019], 6);
    });
  });
  b.on(person.head, () => {
    b.bead(ink, [0, 0.122, -0.014], [0.16, 0.084, 0.179], 12);
    for (let j = -2; j <= 2; j++) b.bead(rubber, [0.044 * j, 0.204 - 0.0047 * j * j, -0.059], [0.009, 0.006, 0.047], 6);
    for (const side of sides)
      b.stroke(
        rubber,
        [
          [0.138 * side, 0.108, -0.022, 0.005],
          [0.119 * side, -0.025, -0.023, 0.005],
          [0.073 * side, -0.115, -0.061, 0.005],
        ],
        6,
        4,
      );
  });
  for (const wheel of wheels)
    b.on(wheel, () => {
      b.place([0, 0, 0], [0, PI / 2, 0], () => {
        b.rim(rubber, [0, 0, 0], radius - 0.019, radius - 0.019, 0.021, 24);
        b.rim(silver, [0, 0, 0], radius - 0.048, radius - 0.048, 0.011, 24);
        for (let j = 0; j < 12; j++)
          welt(
            b,
            '#838b8b',
            [0, 0, 0],
            [(radius - 0.042) * cos((j * PI) / 6), (radius - 0.042) * sin((j * PI) / 6), 0],
            0.0025,
            3,
          );
        box(b, '#fdba55', [0, radius - 0.084, 0], [0.016, 0.061, 0.014]);
      });
      welt(b, silver, [-0.054, 0, 0], [0.054, 0, 0], 0.027, 8);
    });
  b.on(crank, () => {
    for (const s of sides) welt(b, silver, [s * 0.088, 0, 0], [s * 0.094, 0, -s * throwLength], 0.019);
    b.place([0.069, 0, 0], [0, PI / 2, 0], () => b.rim('#41444c', [0, 0, 0], 0.075, 0.075, 0.013, 16));
  });
  const pedals = sides.map(() => joint(frame));
  for (const p of pedals)
    b.on(p, () => {
      box(b, rubber, [0, 0, 0], [0.113, 0.029, 0.092]);
      box(b, '#ffc251', [0, 0, 0.05], [0.072, 0.013, 0.008]);
    });
  return { crank, grip, wheels, pedals };
}
export type Bike = ReturnType<typeof bicycle>;

function limbs(p: Local) {
  const pos = p.body.position;
  for (const leg of p.legs) {
    const gap = leg.boot.position;
    const r = shin + thigh - 0.002;
    const limit = r * r - (gap.x - pos.x - leg.side * 0.094) ** 2 - (gap.z - pos.z) ** 2;
    pos.y = Math.min(pos.y, gap.y + sqrt(Math.max(0.016, limit)));
  }
  for (const leg of p.legs) {
    const { side, boot } = leg;
    leg.thigh.position.set(pos.x + side * 0.094, pos.y, pos.z);
    solve(leg.thigh, leg.shin, boot.position, thigh, shin, side * 0.15, 0, -1);
  }
  for (const arm of p.arms) {
    arm.upper.position
      .set(arm.side * p.shoulder, 0.459, 0.003)
      .applyQuaternion(p.body.quaternion)
      .add(pos);
    solve(arm.upper, arm.lower, arm.hand.position, upperArm, forearm, arm.side * 0.39, -1, 0.34);
  }
}

export function pedal(p: Local, cycle: Bike, d: number, t: number, quiet: boolean) {
  const angle = -d / (radius * 2.32);
  cycle.crank.rotation.x = angle;
  for (const wheel of cycle.wheels) wheel.rotation.x = -d / radius;
  p.body.position.set(0, 0.934, 0.106);
  p.body.rotation.set(-0.48, 0.02 * sin(angle), quiet ? 0 : 0.023 * sin(angle - 0.7), 'YXZ');
  p.head.rotation.set(0.43, quiet ? 0 : 0.053 * sin(t * 0.79), 0);
  for (const [i, leg] of p.legs.entries()) {
    const k = leg.side * throwLength;
    const foot = cycle.pedals[i].position.set(leg.side * 0.134, crankHeight + k * sin(angle), axle - k * cos(angle));
    leg.boot.position.copy(foot);
    leg.boot.position.y += 0.097;
    leg.boot.position.z += 0.044;
    leg.boot.rotation.x = 0.022 * cos(angle);
    const a = p.arms[i];
    a.hand.position.copy(cycle.grip[i]);
    a.hand.rotation.set(1.37, -0.08 * leg.side, -0.17 * leg.side);
  }
  limbs(p);
}

export function sprint(p: Local, d: number, t: number, stride: number, quiet: boolean) {
  // Dwell covers less than half the stride, allowing a brief flight phase.
  // Relative stance speed cancels root travel, even across frame rates.
  const u = d / (stride * 2);
  const swing = sin(tau * (u - 0.174));
  const push = cos(2 * tau * (u - 0.16));
  p.body.position.set(0, 0.866 - 0.046 * push, 0);
  p.body.rotation.set(-0.173, -0.134 * swing, 0.044 * sin(tau * u), 'YXZ');
  p.head.rotation.set(0.136, 0.075 * swing + (quiet ? 0 : 0.064 * sin(t)), 0);
  for (const leg of p.legs) {
    const side = leg.side;
    const at = (u + (side === 1 ? 0.5 : 0)) % 1;
    const end = 0.346,
      span = (at - end) / (1 - end),
      contact = at <= end;
    const f = contact ? 0 : clamp(span, 0, 1);
    const step = contact
      ? (at - 0.5 * end) * 2 * stride
      : stride * end * (1 - 2 * smooth(0.15, 0.86, f)) + 0.144 * sin(tau * f);
    const lift = contact ? 0 : Math.pow(Math.max(sin(PI * f), 0), 1.4) * (0.24 + 0.12 * cos(PI * f));
    leg.planted = contact;
    leg.boot.position.set(side * 0.087, sole + lift, step);
    leg.boot.rotation.set(contact ? 0 : -0.63 * sin(PI * f) * Math.max(0, 1 - 1.34 * f), -side * 0.04, 0);
  }
  for (const { side, hand } of p.arms) {
    const f = side * swing;
    hand.position.set(side * (0.218 + 0.039 * f), p.body.position.y + 0.186 + 0.18 * f, -0.294 - 0.208 * f);
    hand.rotation.set(1.66 + 0.45 * f, 0, side * 0.14);
  }
  limbs(p);
}
