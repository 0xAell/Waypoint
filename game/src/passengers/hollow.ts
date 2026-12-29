import type { BufferAttribute, SkinnedMesh } from 'three';
import { clamp01, damp, lerp, smooth, Rng } from '../core/math';
import type { Reading } from './direction';
import { tau, type Sample, type Sculpt } from './sculpt';

const { abs, sin, cos, max, min, pow, exp, round } = Math;
const extent = 0.814,
  height = 0.182;
const radius = (a: number, y: number) =>
  0.218 *
  (0.948 + 0.052 * cos(10 * a + 0.77 * y) + 0.009 * sin(3 * a + 4 * y) - 0.004 * cos(20 * a)) *
  pow(max(0.000025, 1 - pow(abs(y / height), 2.42)), 0.413);
function cuts(a: number) {
  const x = abs(a);
  const centre = -0.076 + 0.045 * (a / extent) ** 2 + 0.0047 * sin(3.2 * a);
  const width = 0.027 * pow(clamp01(1 - (x / extent) ** 2), 0.56);
  const square = (t: number, k: number) => 1 - smooth(k - 0.018, k + 0.027, abs(t));
  const tooth = 0.021 * square(a + 0.028, 0.079) + 0.014 * square(a - 0.406, 0.069);
  const edge = 0.008 * square(a + 0.367, 0.052);
  const u = clamp01((x - 0.117) / 0.581);
  const bottom = 0.009 + 0.027 * (u - 0.384) ** 2 + 0.028 * u + 0.005 * sin(a * 8);
  const window = 0.081 * pow(max(0, sin(u * 3.14159265)), 0.68) * (1.154 - u * 0.34);
  return [centre - width + edge, centre + width - tooth, bottom - 0.117 * window, bottom + 0.826 * window];
}

function peel(a: number, y: number, ink: string, dist = 0, tint = 1): Sample {
  const r = radius(a, y) + dist;
  return [r * sin(a), y, -r * cos(a), tint, ink];
}

// Five strips meet the same four curves. This also defines
// the walls inside each cut, so the depth is real on a profile shot.
export function carve(b: Sculpt) {
  const face = 74,
    back = 84,
    cols = face + back;
  const profile = Array.from({ length: cols }, (_, i) => {
    const a = i <= face ? extent * ((2 * i) / face - 1) : extent + ((tau - 2 * extent) * (i - face)) / back;
    const [l, h, x, y] = cuts(i > face ? extent : a);
    return { a, zone: [-height, l, h, x, y, height] };
  });
  const skin = '#eb7826';
  for (let z = 0; z < 3; z++)
    b.surface(0.044, 0.83, () => {
      b.grid(
        skin,
        cols,
        [12, 6, 11][z],
        (_u, v, i) => {
          const { a, zone } = profile[i],
            j = 2 * z;
          const y = lerp(zone[j], zone[j + 1], v);
          const groove = cos(10 * a + 0.77 * y),
            rise = 0.5 + y / (2 * height);
          const q = sin(26 * a + 13 * y) * 0.021 + sin(91 * a - 7 * y) * 0.025;
          return peel(
            a,
            y,
            groove < -0.66 ? '#b3451a' : groove < 0.27 ? '#d55717' : skin,
            0,
            0.836 + 0.136 * groove + 0.176 * rise + q,
          );
        },
        true,
      );
    });
  // Darkened knife edges and a bevel of pale flesh, lit from within.
  for (let j = 1; j <= 4; j++) {
    const high = j % 2 === 0;
    const deep = j < 3 ? 0.018 : 0.021;
    b.surface(
      0.01,
      0.43,
      () =>
        b.grid(
          '#973215',
          face,
          4,
          (_u, _v, i, row) => {
            const { a, zone } = profile[i],
              y = zone[j];
            const span = zone[high ? j : j + 1] - zone[high ? j - 1 : j];
            const r = min(1, span / 0.019);
            const depth = [0, 0.001, 0.003, 0.012, deep][row];
            const shift = [0, 0.0021, 0.0024, 0.0011, 0][row] * r * (high ? -1 : 1);
            return peel(
              a,
              y + shift,
              ['#7b2b17', '#96411d', '#f2993c', '#bf4d1e', '#732018'][row],
              -depth * r,
              1 + 0.04 * sin(a * 145),
            );
          },
          false,
          high,
        ),
      0.046,
    );
  }
  // The emitting surfaces form one contiguous range of vertex attributes.
  for (let j = 1; j <= 3; j += 2)
    b.light(j === 1 ? 3 : 2, () => {
      b.grid('#fff7cf', face, 10, (_u, v, i) => {
        const { a, zone } = profile[i],
          y = lerp(zone[j], zone[j + 1], v);
        const span = zone[j + 1] - zone[j];
        const core = pow(4 * v * (1 - v), 0.6) * min(1, span / 0.046);
        return peel(
          a,
          y,
          core < 0.057 ? '#a03817' : core < 0.596 ? '#ee7225' : j === 1 ? '#ffaf43' : '#ffcf53',
          -(j === 1 ? 0.018 : 0.021) * min(1, span / 0.019),
          0.541 + 0.195 * core,
        );
      });
    });

  const rng = new Rng(4308);
  for (let i = 0; i < 198; i++) {
    const a = (rng.next() - 0.5) * 2.86,
      y = rng.range(-0.135, 0.146),
      [l, h, p, q] = cuts(a);
    if ((y > l - 0.009 && y < h + 0.01) || (y > p - 0.01 && y < q + 0.01)) continue;
    const r = radius(a, y) - 0.0002,
      w = rng.range(0.00067, 0.00291);
    b.bead(rng.next() < 0.59 ? '#d14e19' : '#f28c32', [sin(a) * r, y, -cos(a) * r], [w, 0.78 * w, w], 6);
  }
  // Two brows cut on slightly different slants.
  for (const d of [-1, 1]) {
    const path = (u: number): [number, number, number, number] => {
      const a = d * (0.135 + 0.572 * u),
        y = 0.081 + 0.036 * sin(Math.PI * u) + 0.017 * u + 0.004 * d;
      const r = radius(a, y) + 0.001;
      return [r * sin(a), y, -r * cos(a), 0.0014 + 0.0062 * (1 - u) + 0.003 * sin(Math.PI * u)];
    };
    b.stroke('#8c3119', [0, 0.25, 0.5, 0.75, 1].map(path), 14, 7);
  }
}

interface Ember {
  index: number;
  x: number;
  y: number;
  lip: boolean;
  fall: number;
}

/** A pulse of candlelight behind an unmoving carving. The flame
 * brightens on vowels and travels a little with the actor's gaze. */
export class Lamplight {
  private finish: BufferAttribute;
  private samples: Ember[] = [];
  private level = 0;
  private range = 0;
  private last = -1;
  constructor(mesh: SkinnedMesh) {
    const { position, finish } = mesh.geometry.attributes;
    this.finish = finish as BufferAttribute;
    for (let i = 0; i < position.count; i++) {
      const f = finish.getY(i);
      if (f < 1.99) continue;
      const x = position.getX(i),
        y = position.getY(i),
        z = position.getZ(i);
      const lip = f > 2.5;
      const a = Math.atan2(x, -z);
      const [l, h, p, q] = cuts(a);
      const v = clamp01(lip ? (y - l) / max(0.001, h - l) : (y - p) / max(0.001, q - p));
      const fall = 4 * v * (1 - v) * (lip ? min(1, (extent - abs(a)) * 6) : 1);
      this.samples.push({ index: i, x, y: v - 0.5, lip, fall });
    }
    this.range = this.samples.length * 3;
  }
  update(t: number, dt: number, voice: number, reduced: boolean, act?: Reading) {
    // Keep the buffer still in reduced-motion mode and limit the time
    // resolution of the small unlit face on the road.
    const step = reduced ? -2 : round(t * (act ? 48 : 15));
    if (this.last === step) return;
    this.last = step;
    this.level = damp(this.level, voice, 17, dt);
    const breath = reduced ? 0 : sin(5 * t) * 0.058 + 0.021 * cos(t * 11.3);
    const open = reduced ? 0.188 : this.level;
    const flick = 0.364 + breath;
    const gazeX = (act?.gaze ?? 0) * 0.061 + 0.014 * sin(t * 1.631) * Number(!reduced);
    const gazeY = (act?.focus ?? 0) * 0.72;
    const lids = 1 - (act?.lids ?? 0);
    for (const s of this.samples) {
      let gain;
      if (s.lip) {
        const u = s.x / 0.175;
        gain = flick * 0.46 + s.fall * (0.162 + open * (0.795 + 1.571 * (1 - u * u)));
      } else {
        const u = (abs(s.x + gazeX) - 0.071) / 0.024;
        const v = (s.y - gazeY) * 1.877;
        gain = 0.039 + 0.207 * breath + lids * s.fall * (flick + 0.146 + exp(-u * u - v * v) * 1.607);
      }
      this.finish.setY(s.index, gain);
    }
    this.finish.clearUpdateRanges();
    this.finish.addUpdateRange(this.samples[0].index * 3, this.range);
    this.finish.needsUpdate = true;
  }
}
