import { clamp, lerp, smooth } from '../../../core/math';

// Coordinates on the sheet. +Z is the long board nearest Fifth. Introduce
// curvature gradually, so the two tracks are parallel even where an edge
// catches. A raw capsule would instantaneously accelerate the outer foot.
const { sin, cos, PI } = Math;
const length = 8.23,
  bend = 12.73,
  rise = 1.88,
  half = length + bend;
const rounding = PI / (bend - rise);
export const sweep = 2 * half;

function angle(s: number) {
  if (s <= 0) return 0;
  const u = Math.min(s, bend - s);
  const a = u / rise;
  // Integral of the smoothstep ramp at the two ends of a turn.
  const section = u >= rise ? u - 0.5 * rise : rise * a * a * a * (1 - 0.5 * a);
  return s <= bend * 0.5 ? section * rounding : PI - section * rounding;
}

// Integrate just the curve. The opposite half is the same path turned over.
const n = 384,
  delta = bend / n;
const xs = new Float64Array(n + 1),
  zs = new Float64Array(n + 1);
for (let i = 1; i <= n; i++) {
  const a = angle(delta * (i - 0.5));
  xs[i] = xs[i - 1] + delta * cos(a);
  zs[i] = zs[i - 1] - delta * sin(a);
}
const lane = -zs[n] * 0.5;
interface Edge {
  x: number;
  z: number;
  yaw: number;
  curve: number;
}
export function oval(distance: number, out: Edge) {
  const turn = Math.floor(distance / half);
  const s = distance - turn * half - length;
  const sign = turn % 2 ? -1 : 1;
  const k = clamp(s / delta, 0, n),
    i = Math.min(Math.floor(k), n - 1);
  out.x = sign * (0.5 * length + Math.min(0, s) + lerp(xs[i], xs[i + 1], k - i));
  out.z = sign * (lane + lerp(zs[i], zs[i + 1], k - i));
  out.yaw = angle(s) + (sign === 1 ? -0.5 : 0.5) * PI;
  out.curve = rounding * smooth(0, rise, Math.min(s, bend - s));
  return out;
}

const ankle = () => ({ x: 0, z: 0, lift: 0, yaw: 0, pitch: 0 });
export const frame = () => ({
  x: 0,
  z: 0,
  yaw: 0,
  curve: 0,
  bank: 0,
  hip: 0,
  stroke: 0,
  flex: 0,
  feet: [ankle(), ankle()],
});
export type Glide = ReturnType<typeof frame>;
export const steel = 0.147,
  socket = 0.096;
export type Partner = -1 | 1;
export const scale = (side: Partner) => (side < 0 ? 0.949 : 1.027);
const tau = PI * 2;
const derivative = (a: number, b: number, t: number) => {
  const f = clamp((t - a) / (b - a), 0, 1);
  return (6 * f * (1 - f)) / (b - a);
};

export function motion(t: number, side: Partner, g: Glide) {
  const pace = 3.56 + 0.18 * cos(0.87 * t) + 0.132 * cos(0.41 * t + 0.3);
  oval(3.74 + 3.56 * t + (0.18 / 0.87) * sin(0.87 * t) + (0.132 / 0.41) * sin(0.41 * t + 0.3), g);
  const rail = 0.549 * side;
  const balance = g.curve / rounding;
  const size = scale(side);
  const speed = pace * (1 + rail * g.curve);
  g.bank = Math.atan((pace * g.curve * speed) / 9.81);
  const rate = 0.619 + 0.028 * side;
  const step = t * rate + 0.039 * sin(t * 0.94) + side * 0.045;
  const tempo = rate + 0.039 * 0.94 * cos(t * 0.94);
  const sway = -0.048 * sin(tau * (step - 0.244)) * (1 - 0.48 * balance);
  const over = rail + size * (sway - 0.686 * sin(g.bank));
  const along = 0.063 * side * sin(0.92 * t + 0.63);
  const c = cos(g.yaw),
    s = sin(g.yaw);
  g.x += c * over - s * along;
  g.z -= s * over + c * along;
  g.stroke = sin(tau * (step - 0.26));
  g.flex = 0.5 + 0.5 * cos(2 * tau * (step - 0.074));
  g.hip = steel + 0.715 - 0.042 * g.flex - 0.052 * balance;
  for (const [i, foot] of g.feet.entries()) {
    const leg = i ? 1 : -1;
    const phase = step + 0.5 * i - Math.floor(step + 0.5 * i);
    const extension = smooth(0, 0.56, phase) * (1 - smooth(0.56, 1, phase));
    const thrust = tempo * (derivative(0, 0.56, phase) - derivative(0.56, 1, phase));
    const swing = smooth(0.465, 0.713, phase) * (1 - smooth(0.713, 0.951, phase));
    const stride = 0.375 - 0.167 * balance;
    const edge = 0.23 - 0.171 * balance;
    foot.x = leg * (socket - 0.012 + edge * extension) - sway + 0.686 * sin(g.bank);
    foot.z = stride * (extension - 0.348);
    foot.lift = (0.109 - 0.034 * balance) * swing;
    // Point the runner along the actual velocity of the planted skate.
    const vx = size * (leg * edge * thrust + pace * g.curve * foot.z);
    foot.yaw = Math.atan2(-vx, speed - size * stride * thrust);
    foot.pitch = -0.262 * swing;
    const dx = foot.x - leg * socket;
    const limit = steel + foot.lift + Math.sqrt(Math.max(0.01, 0.752 ** 2 - dx * dx - foot.z * foot.z));
    g.hip = Math.min(g.hip, limit);
  }
  return g;
}
