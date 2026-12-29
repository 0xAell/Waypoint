import { Rng, smooth } from '../core/math';
import { FIFTH, MADISON, width, latitude, half } from './line';

/** A fabrication schedule shared by asphalt renderer and suspension.
 * All geometry in city metres. No time noise or invisible obstacles. */
export type Furniture = {
  block: number;
  kind: 'iron' | 'steel' | 'cut';
  x: number;
  z: number;
  w: number;
  d: number;
};
export const ironwork: Furniture[] = [];
const bins = new Map<number, Furniture[]>();
function item(m: Furniture) {
  ironwork.push(m);
  for (let i = Math.floor((m.z - m.d / 2 - 0.3) / 16); i <= Math.floor((m.z + m.d / 2 + 0.3) / 16); i++) {
    const fixtures = bins.get(i) ?? [];
    fixtures.push(m);
    bins.set(i, fixtures);
  }
}
for (const avenue of [FIFTH, MADISON]) {
  const south = avenue === FIFTH,
    dir = south ? 1 : -1,
    q = avenue - dir * (half(avenue) - 1.96);
  const dice = new Rng(south ? 411 : 791);
  for (let block = 57; block <= 96; block++) {
    const top = latitude(block + 1) + width(block + 1),
      bottom = latitude(block) - width(block);
    const phase = (block + (south ? 1 : 4)) % 9;
    const near = south ? top : bottom,
      far = south ? bottom : top;
    // There is more than one utility run under an avenue. Alternate
    // between the centre lane, kerbside access and an old trench.
    item({
      block,
      kind: 'iron',
      x: avenue + dice.range(-1.64, 1.92),
      z: dice.range(top + 7, bottom - 7),
      w: 0.89,
      d: 0.89,
    });
    if (phase === 4 || phase === 7) {
      const full = phase === 4;
      item({
        block,
        kind: 'steel',
        x: q + (full ? 0 : dir * 0.88),
        z: near + dir * dice.range(10, 17),
        w: full ? 2.98 : 1.38,
        d: full ? 1.43 : 1.84,
      });
    } else if (phase === 2 || phase === 8) {
      item({ block, kind: 'cut', x: q + dir * 0.08, z: far - dir * dice.range(8.4, 13.6), w: 3.23, d: 0.85 });
    } else if (phase !== 5) {
      item({
        block,
        kind: 'iron',
        x: q + dir * dice.pick([-1.07, 0.92, 0.24]),
        z: near + dir * dice.range(9, 17),
        w: 0.86,
        d: 0.86,
      });
    }
  }
}

/** The pneumatic footprint feathers the edge over ~20 cm. A recessed
 * cover pulls a wheel down. Bridge plates and cut repairs stand proud. */
export function roadInput(x: number, z: number) {
  const list = bins.get(Math.floor(z / 16));
  let rise =
    0.0019 * Math.sin(0.82 * z + 0.65 * x) +
    0.00086 * Math.sin(2.3 * z - 1.13 * x) +
    0.00062 * Math.sin(3.1 * x + 4.12 * z);
  if (list)
    for (const m of list) {
      const dx = Math.abs(x - m.x),
        dz = Math.abs(z - m.z),
        a = dx - m.w * 0.5,
        b = dz - m.d * 0.5;
      if (a > 0.15 || b > 0.16) continue;
      if (m.kind === 'iron') {
        const edge = Math.hypot(dx, dz) - m.w * 0.5;
        rise -= 0.0131 * (1 - smooth(-0.155, 0.096, edge));
      } else {
        const footprint = (1 - smooth(-0.111, 0.15, a)) * (1 - smooth(-0.121, 0.16, b));
        rise += (m.kind === 'steel' ? 0.023 : 0.011) * footprint;
      }
    }
  return rise;
}
