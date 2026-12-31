import { Color } from 'three';
import { clamp01, smooth } from '../core/math';
import type { Human, Skin } from './portrait';
import { sides, tau, type Ring, type Sculpt, type Point } from './sculpt';

const { cos, sin, exp, abs, pow, sqrt, max, min } = Math;
const wash = (x: number, y: number) => exp(-x * x - y * y);
const spline = (a: number, b: number, c: number, d: number, t: number) =>
  b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));

/** From the jaw to the crown. Each size is in the actor's local metres.
 * Spend rows and meridians on the brow, ridge, nostrils and cheek planes.
 * Pigment follows the same surface through the jaw bend and profile. */
export function model(b: Sculpt, rows: Ring[], who: Human, skin: Skin, broad: number, old: boolean) {
  const gus = who === 'gus',
    jac = who === 'jac' || who === 'nina',
    sharp = who === 'count',
    yaga = who === 'yaga',
    commuter = who === 'local';
  const width = skin.nose ?? (gus ? 0.039 : jac ? 0.0217 : sharp ? 0.023 : yaga ? 0.03 : 0.034);
  const reach = yaga ? 0.092 : gus ? 0.064 : jac ? 0.04 : sharp ? 0.063 : commuter ? 0.021 + width * 0.674 : 0.056;
  const tip = skin.noseTip ?? (yaga ? -0.045 : jac ? -0.03 : sharp ? -0.033 : -0.028);
  const crown = sharp ? 0.166 : 0.144;
  const cheek = jac ? 0.0178 : sharp ? 0.012 : commuter ? 0.0128 : 0.0175;
  const base = new Color(skin.base),
    rose = new Color(skin.flush),
    shadow = new Color(skin.crease);
  // Keep reflected warmth proportional to the complexion. A flat ivory
  // wash bleaches dark skin, especially on the forehead and nose.
  const mid = new Color();
  const warm = base.clone().multiplyScalar(1.32).lerp(new Color('#ffe1bb'), 0.21);
  const cool = base.clone().multiply(new Color(0.66, 0.73, 0.96));
  const profile = (r: number, channel: number, fallback = 0) => {
    const y = Math.min(rows.length - 2, Math.floor(r));
    const k = (i: number) => rows[max(0, min(rows.length - 1, y + i))][channel] ?? fallback;
    return spline(k(-1), k(0), k(1), k(2), r - y);
  };
  const detail = commuter && !skin.detail ? 2 : 3;
  const whisker = skin.beard ? new Color(skin.hair) : undefined;
  // Seat each small mark on the closest point of that actor’s nose.
  // Its position follows changes to the profile and the detail level.
  const mark: Point | undefined = yaga ? [0.022, -0.042, 0] : who === 'nina' ? [-0.008, -0.026, 0] : undefined;
  let nearest = Infinity;
  const contact: Point = [0, 0, 0];
  let y = 0,
    rx = 0,
    rz = 0,
    centre = 0,
    shade = 1,
    curve = 0;
  b.skin(0.056, 0.157, () =>
    b.grid(
      skin.base,
      commuter ? (skin.detail ? 66 : 46) : 76,
      (rows.length - 1) * detail,
      (u, _v, i, j) => {
        if (!i) {
          const r = j / detail;
          y = profile(r, 0);
          curve = smooth(0.088, 0.152, y);
          rx = profile(r, 1) * (1 - crown * curve);
          rz = profile(r, 2) * (1 - 0.173 * curve);
          centre = profile(r, 3);
          shade = profile(r, 5, 1);
        }
        // Cluster vertices on the bridge without a second surface or a seam.
        const a = tau * u - 0.611 * sin(tau * u);
        const x = rx * sin(a),
          c = cos(a),
          ax = abs(x);
        let z = centre - rz * c;
        if (c <= 0 || y < -0.165) return [x * broad, y, z, shade];
        const fall = smooth(0, 0.46, c);
        const apple = wash((ax - 0.093) / 0.051, (y + 0.041) / 0.049);
        const lid = wash((ax - 0.068) / 0.042, (y - 0.013) / 0.03);
        const hollow = wash((ax - 0.078) / 0.041, (y + 0.027) / 0.027);
        const eye = wash((ax - 0.074) / 0.064, (y - 0.056) / 0.019);
        const brow = smooth(0.09, 0.17, y);
        const bridge = wash(ax / (0.0155 + width * 0.116), (y - 0.009) / 0.057);
        const bulb = exp(
          -pow(ax / (width * 0.821), 2.217) - pow(abs(y - tip) / (y > tip ? 0.041 : yaga ? 0.026 : 0.024), 2.255),
        );
        const ala = wash((ax - width * 0.864) / (width * 0.429), (y - tip + 0.007) / 0.0147);
        const blow = max(0, 0.845 * bulb + 0.383 * bridge * (1 - 0.623 * bulb) + 0.277 * ala);
        const nostril = wash((ax - width * 0.713) / (width * 0.212), (y - tip + 0.013) / 0.0051);
        const muzzle = wash(ax / 0.046, (y + 0.083) / 0.021);
        const curl = wash((ax - 0.046) / 0.015, (y + 0.085) / 0.014);
        const folds = old ? wash((ax - 0.051 + (y + 0.047) * 0.685) / 0.0057, (y + 0.072) / 0.028) : 0;
        const laughter = old ? wash((ax - 0.109) / 0.033, (y + 0.023 - 0.309 * (ax - 0.095)) / 0.0061) : 0;
        const browLine = old ? wash((ax - 0.043) / 0.042, (y - 0.099 + 0.079 * (ax - 0.045)) / 0.0047) : 0;
        const philtrum = wash((ax - 0.01) / 0.006, (y + 0.062) / 0.009);
        const lower = wash(ax / 0.037, (y + 0.131) / 0.021);
        z -=
          fall *
          (cheek * apple +
            0.0037 * eye -
            0.008 * lid +
            0.0087 * hollow +
            reach * blow -
            0.0034 * nostril +
            0.0015 * philtrum +
            0.0004 * muzzle -
            0.0017 * curl -
            0.00186 * folds -
            0.00081 * laughter -
            0.00048 * browLine -
            0.01 * brow +
            0.0053 * lower);
        if (mark && y < 0 && ax < 0.04) {
          const distance = (x * broad - mark[0]) ** 2 + (y - mark[1]) ** 2;
          if (distance < nearest) {
            nearest = distance;
            contact[0] = x * broad;
            contact[1] = y;
            contact[2] = z - 0.0011;
          }
        }
        // The flush runs from the cheekbone towards the ear. Just enough
        // asymmetry to let the face read in profile on either side.
        const blush = apple * ((jac ? 0.599 : 0.475) + x * 0.274);
        const pigment = clamp01(blush + 0.439 * bulb + 0.257 * ala + 0.107 * bridge) * fall;
        const temple = smooth(0.097, 0.16, ax) * smooth(0.004, 0.071, y);
        const underNose = wash(ax / (width * 0.86), (y - tip + 0.024) / 0.0105);
        const underLip = wash(ax / 0.029, (y + (old || gus ? 0.115 : 0.104)) / 0.009);
        const tone = clamp01(
          (0.278 * lid +
            0.067 * hollow +
            0.287 * folds +
            0.245 * laughter +
            0.179 * browLine +
            0.157 * brow +
            0.129 * temple +
            0.182 * underNose +
            0.141 * underLip +
            0.818 * nostril +
            0.103 * curl) *
            fall,
        );
        const warmth =
          (0.073 * lower + 0.108 * eye + 0.099 * bulb + 0.062 * bridge +
            0.092 * wash(x / 0.072, (y - 0.079) / 0.033)) * fall;
        const reflected = ((old ? 0.23 : 0.136) * hollow + 0.108 * temple) * fall;
        mid.copy(base).lerp(rose, pigment).lerp(cool, reflected).lerp(shadow, tone).lerp(warm, warmth);
        if (whisker) {
          // Fade the stubble into the cheek. Keep the middle of the lip
          // and the hinge on the same deforming surface as the jaw.
          const line = -.119 + .081 * smooth(.039,.146,ax);
          const grain = .858 + .041 * sin(i * 61.73 + j * 39.67);
          const w = smooth(line + .024, line - .013, y) * smooth(.015,.039,ax + .72 * abs(y + .083));
          mid.lerp(whisker, grain * w * (skin.beard ?? 0));
        }
        return [x * broad, y, z, shade * (1 - 0.283 * tone - 0.132 * nostril), mid];
      },
      true,
    ),
  );

  // Surface samples also locate the small paint marks. Use thin discs
  // tangent to the cheek and turn their colour towards the skin at the rim.
  const depth = (x: number, y: number) => {
    let row = 0;
    while (row < rows.length - 2 && rows[row + 1][0] < y) row++;
    const r = row + clamp01((y - rows[row][0]) / (rows[row + 1][0] - rows[row][0]));
    const c = sqrt(max(0.001, 1 - (x / profile(r, 1)) ** 2));
    const apple = wash((x - 0.093) / 0.051, (y + 0.041) / 0.049);
    const lid = wash((x - 0.068) / 0.039, (y - 0.013) / 0.032);
    return (
      profile(r, 3) -
      profile(r, 2) * c -
      0.00067 -
      (cheek * apple - 0.008 * lid + 0.0087 * wash((x - 0.078) / 0.041, (y + 0.027) / 0.027)) * smooth(0, 0.46, c)
    );
  };
  if (old || jac || gus || skin.freckles) {
    const col = new Color(), cheekColour = new Color();
    for (const d of sides) {
      const count = old ? 4 : 8;
      for (let i = 0; i < count; i++) {
        const shift = i * 1.941 + d * 0.86;
        const cx = 0.078 + i * 0.00538 + sin(shift) * 0.0046;
        const cy = -0.041 + sin(shift * 1.86) * 0.0076 + 0.0022 * cos(shift);
        const rad = 0.00132 + 0.00077 * (1 + sin(shift + 2.06));
        const flush = wash((cx - 0.093) / 0.051, (cy + 0.041) / 0.049) * ((jac ? 0.599 : 0.475) + d * cx * 0.274);
        const strength = (old ? 0.49 : 0.68) + 0.08 * cos(shift);
        cheekColour.copy(base).lerp(rose, flush);
        b.skin(0.034, 0.157, () => b.grid(
          skin.crease,
          8,
          2,
          (u, v) => {
            const a = u * tau;
            const x = cx + d * rad * sin(a) * v * (0.94 + 0.13 * cos(shift));
            const y = cy + rad * cos(a) * v;
            col.copy(cheekColour).lerp(shadow, strength * (1 - v * v));
            return [x * d * broad, y, depth(x, y) - 0.00069 * (1 - v), 1 - 0.081 * (1 - v), col];
          },
          true,
        ));
      }
    }
  }
  if (mark) {
    if (yaga) b.bead('#884639', contact, [0.0058, 0.0058, 0.005], 10);
    else b.bead('#434887', contact, [0.0056, 0.0058, 0.0053], 10);
  }
}

// The helix folds from the temple round to the ear lobe. Keep the tip
// of the Count's ear in the same piece as the rim, even in profile.
export function ear(b: Sculpt, side: -1 | 1, x: number, who: Human, skin: Skin) {
  const sharp = who === 'count';
  const { base, flush, crease } = skin;
  const local = who === 'local';
  const rim = new Color(base).lerp(new Color(flush), 0.35);
  const dish = new Color(flush).lerp(new Color(crease), 0.4);
  const radius = [0, 0.25, 0.414, 0.544, 0.651, 0.768, 0.917, 1, 0.907, 0.666, 0];
  const depth = [0.014, 0.016, 0.024, 0.021, 0.02, 0.029, 0.026, 0.01, -0.002, -0.013, -0.019];
  const tones = [crease, dish, rim, rim, dish, rim, base, rim, rim, flush, base];
  b.skin(0.042, 0.139, () =>
    b.grid(
      base,
      local ? 13 : 23,
      radius.length - 1,
      (u, _v, _i, j) => {
        const a = u * tau,
          r = radius[j],
          k = r * sin(a),
          t = r * cos(a);
        const point = sharp ? Math.max(0, cos(a - 0.774)) ** 9 * r : 0;
        const lobe = smooth(0.524, 0.928, -t);
        const h = k * (0.032 + 0.006 * t) + 0.006 * t + 0.042 * point;
        const z = 0.007 + 0.014 * k - 0.004 * t + 0.032 * point - depth[j] - 0.006 * lobe;
        return [
          x + side * h,
          -0.014 + t * 0.054 + point * 0.071,
          z,
          0.866 + 0.133 * r + 0.065 * t,
          lobe > 0.79 ? rim : tones[j],
        ];
      },
      true,
      side < 0,
    ),
  );
  if (!local) {
    b.stroke(
      rim.getStyle(),
      [
        [x - side * 0.008, -0.041, -0.014, 0.0015],
        [x + side * 0.004, -0.029, -0.019, 0.0053],
        [x + side * 0.01, -0.01, -0.013, 0.0037],
        [x + side * 0.004, 0.005, -0.02, 0.0008],
      ],
      9,
      6,
    );
  }
}
