import { lerp, smooth } from '../core/math';
const { sin, cos, PI } = Math;
const gate = (t: number, a: number, b: number, c: number, d: number) => smooth(a, b, t) * (1 - smooth(c, d, t));

/** A lane of herons runs three blocks with the coach. The head leads the
 * catch and the wrists trail the shoulders. Clock-based motion keeps the
 * same posture in a reflection, through a camera cut and after a seek. */
export function dawn(time: number, bird: number, reach: number, still = false) {
  const phase = bird * 2.39 + reach * 1.135;
  const at = still ? 3.4 : time;
  const t = at - 73.35 - bird * 0.52 - reach * 1.42;
  const trip = smooth(-0.87, 32.94, t);
  const fly = gate(t, 0.24, 1.54, 31.28, 32.34);
  const stretch = gate(t, -1.01, 0.71, 31.5, 33.43);
  const climb = gate(t, 0.39, 7.74, 24.5, 32.47);
  const bank = gate(t, 3.1, 11.23, 21.75, 29.6);
  const reachUp = gate(t, -3.03, -1.83, -1.1, -0.38);
  const dip = gate(t, -0.96, -0.28, 0.02, 0.5) + gate(t, 32.18, 32.57, 32.67, 33.08);
  const rest =
    gate(t, 5.22, 6.89, 9.31, 10.01) + gate(t, 14.15, 16.1, 19.81, 21.04) + gate(t, 23.65, 24.86, 26.9, 28.18);
  // A slower cruise than take-off. Preserve a continuous phase between them.
  const beat =
    2 * PI * ((1.49 + bird * 0.034) * t + 0.376 * Math.min(t, 4.8) + 0.155 * sin(1.29 * t) + 0.215 * phase);
  const pumping = fly * (1 - 0.985 * rest);
  const level = 0.057 + 0.039 * sin(t * 0.952 + phase);
  const stroke =
    lerp(level, 0.912 * sin(beat) + 0.192, pumping) +
    (0.967 * gate(t, -0.87, 0.07, 0.19, 0.58) + 0.81 * gate(t, 31.75, 32.36, 32.68, 33.35)) * (1 - fly);
  const wrist = lerp(-0.061, -0.23 + 0.496 * sin(beat - 1.29), pumping);
  const height =
    0.511 +
    0.011 * sin(at * 1.801 + phase) -
    0.099 * dip +
    (0.981 + 0.054 * bird) * fly +
    (5.54 + 0.61 * bird) * climb +
    0.634 * climb * sin(0.679 * t + phase) -
    0.057 * cos(beat - 0.42) * pumping;
  const swim =
    gate(t, -15.01, -13.72, -12.93, -11.82) +
    gate(t, 40.4, 42.11, 42.53, 43.45) +
    gate(t, 62.85, 64.43, 65.01, 66.43) +
    gate(t, 118.32, 119.67, 120.02, 121.15);
  const watch =
    0.27 * sin(at * 0.536 + phase) + 0.11 * sin(at * 1.13 + phase) + 0.32 * gate(t, 34.88, 35.62, 38.2, 39.4);
  const sweep = bank * (4 + 0.9 * sin(t * 0.33 + phase) + 0.34 * bird);
  return {
    trip,
    fly,
    stretch,
    stroke,
    wrist,
    height,
    bank,
    sweep,
    swim,
    watch,
    reachUp,
    roll: 0.094 * climb * sin(t * 0.57 + phase) - 0.184 * bank * cos(t * 0.33),
    tilt:
      0.094 * sin(at * 0.591 + phase) * (0.35 + 0.65 * climb) -
      0.16 * gate(t, -0.9, 0.45, 3.1, 6.2) +
      0.156 * gate(t, 27, 29.5, 31.1, 32.7),
    lean: 0.382 * sin(t * 0.328 + phase) * (1 - climb) + 0.057 * climb * cos(t * 0.5 + phase),
    kick: gate(t, -0.55, 0.068, 1.41, 2.09) * 0.492 * sin(t * 9.63 + phase),
    splash: smooth(0.0, 0.32, t) * (1 - smooth(0.36, 2.39, t)) + gate(t, 31.91, 32.66, 32.88, 34.18),
    feet: gate(t, 0.39, 1.94, 29.44, 31.63),
    wake: gate(t, -13.58, -13.24, -12.82, -10.74) + gate(t, 41.94, 42.24, 42.37, 44.44),
    scale: 1.08 - bird * 0.077,
  };
}
