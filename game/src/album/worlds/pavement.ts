import type { Box } from '../../world/colliders';
import { smooth } from '../../core/math';
import { type World, type Pin } from './world';
import { newspaper } from './newspaper';
import { wharf } from './wharf';
import { clearing } from './clearing';
import { atelier } from './atelier';
import { mail } from './letterbox';
import { chestnuts } from './roaster';
import { watchpost } from './watchpost';

// The crest of a calendar, an empty winter platform, the interval
// before the last screening. Only streets where a late cart belongs.
export function trade(n: number) {
  if ([6, 10, 11, 36, 43, 52, 68, 83, 86, 88, 89, 91, 92, 104, 109, 112, 117, 120].includes(n)) return 'roaster';
  if ([21, 35, 40, 50, 51, 78, 79, 82, 85, 87, 98, 99, 107, 110, 114, 115, 119].includes(n)) return 'post';
  if ([2, 31, 34, 45, 46, 63, 80, 90, 118].includes(n)) return 'painter';
  if ([5, 7, 9, 13, 14, 16, 38, 41, 48, 49, 62, 65, 71, 76, 81, 93, 113, 116].includes(n)) return 'deer';
  if ([4, 15, 23, 64, 74, 84, 106, 111].includes(n)) return 'newspaper';
  if ([1, 3, 12, 37, 39, 42, 47, 75, 77, 94, 101, 103].includes(n)) return 'wharf';
  if ([25, 44, 70, 100, 102, 105, 108].includes(n)) return 'courier';
  return undefined;
}

/** The ordinary sidewalk extends behind the pale line even over a quay.
 * Allow the width of two passing passengers in front of the cart, and
 * preserve the queue at the far end of each boarding block. */
export function pitches(w: World, boxes: Box[]) {
  const n = w.place.number;
  const steps = boxes.filter((b) => b.hx < 2 && b.hz < 2 && b.surface !== 'glass' && b.surface !== 'masonry');
  const sides = [2, 0, 3, 1];
  const pins = w.row((lot) => {
    if (lot.i < 59 || lot.i > 95 || lot.span < 40) return;
    // One pitch per pair of streets, alternating pavements and avenues.
    // Sight lines into the turn at the end of each route stay clear.
    const block = lot.i - 59;
    const sequence = Math.floor(block / 2);
    if ((block + n + (sequence >> 2)) % 2 !== 0 || sides[(sequence + n) % 4] !== lot.lane) return;
    const reach = Math.min(19, lot.span * 0.5 - 10.4);
    const offset = reach - ((sequence * 13 + n) % 5);
    const pitch = lot.at(4.41, lot.outer ? offset : offset * (sequence % 3 === 1 ? 1 : -1));
    const m = pitch.matrix.elements;
    for (const b of steps) {
      if (Math.abs(m[14] - b.z) > 4.6 || Math.abs(m[12] - b.x) > 4.6) continue;
      const ax = Math.abs(Math.cos(b.yaw)),
        az = Math.abs(Math.sin(b.yaw));
      if (
        Math.abs(m[12] - b.x) < 1.12 + b.hx * ax + b.hz * az &&
        Math.abs(m[14] - b.z) < 1.71 + b.hz * ax + b.hx * az
      )
        return;
    }
    return pitch;
  });
  return w.assembly(w.grade(pins), 95);
}

// Centre and half-extents, in each prop's own coordinates. In particular
// the roaster rests on two wheels and the hound sits beside the pillar.
type Pad = readonly [x: number, z: number, width: number, depth: number];
type Trade = NonNullable<ReturnType<typeof trade>>;
const feet: Record<Trade, readonly [Pad, Pad]> = {
  roaster: [[-.852, .28, .067, .292], [.852, .28, .067, .292]],
  post: [[-.49, .062, .193, .173], [.655, -.067, .576, .404]],
  painter: [[-.28, .059, .401, .128], [.81, -.05, .197, .492]],
  deer: [[-.183, -.116, .497, .122], [.409, -.273, .758, .245]],
  newspaper: [[-.77, -.018, .561, .482], [.77, -.018, .561, .482]],
  wharf: [[-.357, -.033, .731, .298], [1.083, .136, .256, .352]],
  courier: [[-.244, .086, .164, .086], [.184, -.09, .194, .116]],
};

/** The closest pair of pitches in the survey is over 150 metres apart.
 * Fade out well before the mobile cut at 65 m. No decal layer or draw. */
function cast(w: World, sites: Pin[], kind: Trade) {
  const { castFoot, castWeight } = w.stallCast;
  let last: Pin | undefined;
  w.site.move.push(() => {
    const { x, z } = w.site.focus;
    castWeight.value = 0;
    for (const p of sites) {
      const e = p.matrix.elements;
      const d = (x - e[12]) ** 2 + (z - e[14]) ** 2;
      if (d >= 57 * 57) continue;
      castWeight.value = 1 - smooth(34 * 34, 57 * 57, d);
      if (p !== last) {
        // Pitches are turned a quarter turn towards their avenue.
        for (let i = 0; i < 2; i++) {
          const [u, v, width, depth] = feet[kind][i];
          castFoot.value[i].set(e[12] + e[8] * v, e[14] + e[2] * u, depth, width);
        }
        last = p;
      }
      break;
    }
  });
}

export function pavement(w: World, boxes: Box[]) {
  const kind = trade(w.place.number);
  if (!kind) return;
  const sites: Pin[] = pitches(w, boxes);
  if (!sites.length) return;
  cast(w, sites, kind);
  if (kind === 'roaster') chestnuts(w, sites);
  else if (kind === 'post') mail(w, sites);
  else if (kind === 'newspaper') newspaper(w, sites);
  else if (kind === 'wharf') wharf(w, sites);
  else if (kind === 'deer') clearing(w, sites);
  else if (kind === 'courier') watchpost(w, sites);
  else atelier(w, sites);
}
