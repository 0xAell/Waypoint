import * as T from 'three';
import { clamp01, lerp, smooth } from '../core/math';
import { pool, PI } from './art';
import { aisleX } from './layout';
import { valise, lining } from './valise';
import { marmalade } from './tabby';

const first = 0.771,
  land = 1.305,
  next = 4.681,
  arrive = 5.345;
const carpet = 0.014,
  limit = 96;
const curve = (z: number) => Math.atan2(aisleX(z + 0.035) - aisleX(z - 0.035), 0.07);
const pounce = (a: number, b: number, d: number, u: number) => lerp(a, b, u) + 0.5 * 9.81 * d * d * u * (1 - u);
function pulse(lo: number, mid: number, hi: number, time: number) {
  return smooth(lo, mid, time) * smooth(hi, mid, time);
}

/** Measure the bend in metres. A step advances the same distance over
 * the rug whether the aisle runs straight or bends between the desks. */
function route(start: number, end: number) {
  const z = (i: number) => lerp(start, end, i / limit);
  const table = [0];
  for (let n = 1; n <= limit; n++)
    table.push(table[n - 1] + Math.hypot(z(n) - z(n - 1), aisleX(z(n)) - aisleX(z(n - 1))));
  return (t: number) => {
    // Velocity is continuous at the start and end of the run.
    const rise = 0.27,
      fall = 0.334,
      span = next - land;
    const u = span * clamp01((t - land) / span),
      length = span - (rise + fall) * 0.5;
    const d =
      u < rise ? (0.5 * u * u) / rise : u > span - fall ? length - (0.5 * (span - u) ** 2) / fall : u - 0.5 * rise;
    const metres = Math.min((d * table[limit]) / length, table[limit]);
    let lo = 0,
      hi = limit;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (table[mid] < metres) lo = mid;
      else hi = mid;
    }
    return {
      z: z(lo + (metres - table[lo]) / (table[hi] - table[lo])),
      metres,
      pace: clamp01(Math.min(u / rise, (span - u) / fall)),
    };
  };
}

// The lip, tongue and surface mark share one short, fixed beat.
export const drinking = (t: number) => smooth(5.81, 6.414, t) * smooth(7.712, 7.28, t);
export const lapCount = (t: number) => (t - 6.514) / 0.27;
export function stowaway(scene: T.Group, destination: T.Vector3) {
  const basket = valise(),
    skin = marmalade(),
    cat = skin.root;
  const bed = basket.position.clone();
  bed.y += lining;
  const path = route(bed.z - 0.284, destination.z + 0.19);
  const shade = pool(scene, 0, 0, 0.371, 0.624, '#180f11', 0.83);
  scene.add(basket, cat);
  function update(
    t: number,
    elapsed: number,
    rotation: number,
    watch: boolean,
    read: boolean,
    reduced: boolean,
    flipped: number,
    stroke = 3,
    cheek = 1,
  ) {
    const step = path(elapsed);
    const drop = clamp01((elapsed - first) / (land - first)),
      leap = clamp01((elapsed - next) / (arrive - next));
    const stand = smooth(0.232, 0.737, elapsed) * (1 - smooth(5.369, 5.918, elapsed));
    const tip = smooth(5.219, 5.811, elapsed);
    const air = Math.sin(drop * PI) + Math.sin(leap * PI);
    const up = pulse(0.512, first, 0.934, elapsed) + pulse(4.37, next, 4.793, elapsed);
    const squash = pulse(1.287, 1.39, 1.634, elapsed) + pulse(5.344, 5.421, 5.627, elapsed);
    const y1 = pounce(bed.y, carpet, land - first, drop);
    const y2 = pounce(carpet, destination.y, arrive - next, leap);
    cat.position.set(
      lerp(lerp(bed.x, aisleX(step.z), drop), destination.x, leap),
      elapsed < next ? y1 : y2,
      lerp(lerp(bed.z, step.z, drop ** 1.44), destination.z, leap),
    );
    const pivot = lerp(basket.rotation.y + 1.273, 1.914, smooth(0.394, 1.084, elapsed));
    const direction = lerp(pivot, PI + curve(step.z), smooth(1.032, 1.554, elapsed));
    const mount = lerp(direction, 1.5 * PI, smooth(4.222, 4.866, elapsed));
    cat.rotation.y = lerp(mount, rotation + 1.12, smooth(4.817, 5.735, elapsed));
    const sip = drinking(elapsed);
    const n = lapCount(elapsed);
    const tongueOut = n > -0.5 && n < 3.5 ? Math.cos(PI * n) ** 4 : 0;
    skin.animate(t, {
      sip,
      tongueOut,
      stroke,
      cheek,
      pitch: -0.232 * air * Math.cos(PI * (drop < 1 ? drop : leap)),
      stand,
      air,
      reach: air,
      pace: step.pace,
      distance: step.metres,
      spring: -up * 0.035 - squash * 0.042 + 0.007 * air,
      attend:
        watch || read ? 1 : elapsed < 0 ? 0 : smooth(0, 0.191, elapsed) * (1 - 0.93 * smooth(7.712, 8.35, elapsed)),
      book: read ? 0.583 + 0.196 * flipped : 0,
      tea: tip,
      reduced,
    });
    const surface = elapsed < 0.947 ? bed.y : elapsed > 5.072 ? destination.y : carpet;
    shade.position.copy(cat.position);
    shade.position.y = surface + 0.003;
    shade.rotation.z = cat.rotation.y;
    shade.material.opacity = 0.856 - 0.751 * clamp01((cat.position.y - surface) * 1.5);
    shade.visible = (elapsed < 0.883 || elapsed > 1.031) && (elapsed < 4.863 || elapsed > 5.129);
  }
  return { update, basket, cat, skin };
}
