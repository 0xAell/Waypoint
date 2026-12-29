import { lerp, smooth } from '../core/math';

type Point = readonly [number, number, number];
const { sin } = Math;

/**
 * One light escapes from Alba's lantern during the long instrumental.
 * XY are cabin metres. The origin stays at the pointed end of the achene.
 * Keeping the motion on the recording clock lets someone replay the moment
 * and see where it went from a different seat.
 */
export function seedPose(time: number, lamp: Point, reduced = false) {
  if (time <= 191.72 || time >= 252 || (reduced && time < 218.8)) return null;
  const t = time - 191.72;
  const lifted = smooth(1.12, 4.13, t);
  const aisle = smooth(3.45, 16.7, t);
  const desk = smooth(15.7, 23.1, t);
  const tall = smooth(0.22, 5.05, t);
  const land = smooth(20.15, 25.3, t);
  const still = smooth(24.11, 27.06, t);
  const air = (1 - land) * smooth(0.58, 2.7, t);
  const breeze = 0.13 * sin(1.13 * t - 0.19) + 0.042 * sin(2.17 * t);
  const forward = smooth(0.15, 2.13, t);
  const x = lerp(lamp[0] * (1 - lifted), -0.304, desk) + air * breeze;
  const z =
    lerp(lerp(lamp[2] - 0.212 * forward, -3.557, aisle), -5.139, desk) +
    0.084 * air * sin(0.95 * t + 0.25) -
    still * 0.008;
  const sky = 2.031 + 0.138 * sin(t * 1.12 - 0.52) + 0.039 * sin(t * 2.27);
  const table = 1.29;
  const y =
    lerp(lerp(lamp[1] + 0.128, sky, tall), table + 0.0048, land) +
    0.008 * sin(3.29 * (t - 25.3)) ** 2 * smooth(25.28, 25.46, t) * (1 - still);
  const alpha = smooth(0, 1, t) * (1 - smooth(53.91, 60.28, t));
  const pitch = air * (0.1 + 0.201 * sin(t * 1.91)) + 1.143 * still;
  const roll = 0.114 * sin(t * 2.03) * air;
  const turn = lerp(1.19 * t + 0.39 * sin(t * 1.78), 33.96, smooth(18.085, 25.7, t));
  return { x, y, z, alpha, turn, pitch, roll, height: Math.max(0, y - table - 0.005) };
}
