import type { Arm, Figure } from '../../passengers/figure';
import { sides, tau, type Sculpt } from '../../passengers/sculpt';
import { band } from '../../passengers/tailor';

const { sin, cos, PI } = Math;

/** A looped scarf. Follow the bias of each fold, including at the back
 * of the neck where a passenger in the next row sees the woven edge. */
export function shawl(b: Sculpt, colors: [string, string, string], width = .18) {
  for (const d of sides) b.place([0, .552 + d * .022, -.005], [.083 * d, 0, -.112 * d], () => {
    const size = d > 0 ? .988 : 1;
    const profile = (u: number, v: number) => {
      const a = u * tau;
      const rib = .0023 * sin(a * 7) + .0021 * cos(a * 11 + PI * v);
      const drape = .836 + .165 * sin(PI * v);
      const w = width * size * drape + rib;
      const r = (.146 + .007 * cos(a)) * drape + rib;
      return [w * sin(a), -.056 + .108 * v + .009 * cos(2 * a), -r * cos(a)] as const;
    };
    const color = d > 0 ? colors[0] : colors[1];
    b.grid(color, 52, 13, (u, v, i, j) => {
      const [x, y, z] = profile(u, v);
      const nap = .82 + .23 * v + .084 * cos(7 * tau * u + v * PI) + .06 * (i % 2);
      return [x, y, z, nap, j === 3 || j === 5 && i % 2 === 0 ? colors[2] : color];
    }, true);
    for (const edge of [0, 1]) b.grid(color, 52, 2, (u, v) => {
      const [x, y, z] = profile(u, edge);
      return [x * (1 - .62 * v), y - .019 * v * (edge * 2 - 1), z * (1 - .62 * v), 1 - .47 * v];
    }, true, edge === 0);
  });
}

/** Brass-bound cuff facing the aisle and the window. */
export function turnback(b: Sculpt, arm: Arm, dye: string, metal: string) {
  const d = arm.side, size = arm.palmScale ?? 1;
  b.on(arm.elbow, () => b.place([0, 0, 0], [0, 0, 0], () => {
    // Pair each fold with two facets on every panel of the 14-sided
    // cuff so the undersleeve cannot break through a contrast colour.
    band(b, dye, -.181, .068, .068, .031, 0, .006, 28);
    band(b, metal, -.161, .069, .069, .004, 0, .005, 28);
    b.metal(() => {
      b.bead(metal, [d * .068, -.181, 0], [.0037, .01, .01], 9);
      b.bead('#664228', [d * .072, -.181, 0], [.0016, .0047, .0047], 8);
    });
  }, [size, 1, size]));
}

export function burst(b: Sculpt, color: string, size: number, count: number) {
  for (let j = 0; j < count; j++) {
    const a = tau * j / count;
    const r = size * (.89 + .13 * cos(j * 2.9184));
    const x = sin(a) * r, y = cos(a) * r;
    b.stroke(color, [[0, 0, 0, .001], [x * .62, y * .62, -.001, .0012],
      [x, y, -.001, .00062]], 3, 4);
    b.bead(color, [x, y, -.001], .0023, 5);
  }
}

/** Cut a long skirt over the same articulated kneefold and trailing
 * panels used by the step solver. The hem stays inside a double seat. */
export function pleats(b: Sculpt, f: Figure, colors: [string, string, string, string], length = .665) {
  const [dark, edge, light, trim] = colors;
  b.on(f.hips, () => b.loft(dark, [
    [-.132, .08, .077], [-.108, .144, .109], [-.072, .159, .132], [-.018, .168, .139], [.078, .146, .117],
  ], 24));
  const pleat = f.extra(b, 'pleat', f.robe, [0, -.363, 0], () => {});
  const drop = f.extra(b, 'drop', pleat, [0, .363, 0], () => {});
  f.extra(b, 'lap', f.robe, [0, 0, 0], () => b.flex(drop, -.268, -.463, () => {
    const surface = (a: number, v: number) => {
      const ripple = cos(12 * a + 1.24 * v);
      const skirt = 1 + .048 * ripple * (1 - v) + .016 * sin(18 * a + v * 2.31);
      const w = .244 - .052 * v - .023 * v ** 4;
      const d = .23 - .031 * v - .067 * v ** 3;
      return [w * skirt * sin(a), -.001 - length * (1 - v) + .03 * v + .016 * cos(6 * a) * (1 - v) ** 2,
        .007 - d * skirt * cos(a), .834 + .14 * ripple + .12 * v];
    };
    b.grid(dark, 72, 21, (u, v, i, j) => {
      const [x, y, z, tint] = surface(tau * u, v);
      const hem = j === 1 || j === 4 && i % 4 === 0;
      const striation = j <= 2 || i % 6 === 2;
      return [x, y, z, tint, hem ? trim : striation ? edge : i % 6 === 3 ? light : dark];
    }, true);
    b.grid(dark, 72, 2, (u, v) => {
      const [x, y, z] = surface(tau * u, 0);
      return [x * (1 - .74 * v), y + .032 * v, z * (1 - .74 * v), .71 - .42 * v];
    }, true, true);
  }));
  // The standard drape solver also positions optional apron hardware.
  // Keep those two anchors empty for a plain skirt.
  const pocket = f.extra(b, 'pocket', f.robe, [0, -.34, -.303], () => {});
  f.extra(b, 'spoons', pocket, [0, 0, 0], () => {});
}
