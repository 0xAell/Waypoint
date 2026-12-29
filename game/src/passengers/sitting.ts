import { type Ring, type Side, type Knot, Sculpt, sides } from './sculpt';
import { ink, saddle } from './tailor';

const { cos } = Math;
function brogue(b: Sculpt, d: Side, upper: string) {
  b.place([0.121 * d, 0.014, -0.279 + d * 0.028], [0, -d * 0.144, 0], () => {
    const width: number = 0.069;
    const shape: Ring[] = [
      [0, width, 0.139, -0.04, 0, 0.66],
      [0.019, 0.073, 0.144, -0.04, 0, 0.73],
      [0.03, 0.071, 0.141, -0.039],
      [0.054, 0.07, 0.137, -0.039],
      [0.069, width, 0.13, -0.038],
      [0.082, 0.066, 0.117, -0.032],
      [0.098, 0.062, 0.091, -0.017],
      [0.121, 0.059, 0.068, 0.007],
      [0.146, 0.061, 0.061, 0.011],
      [0.149, 0.037, 0.052, 0.012],
      [0.15, 0, 0, 0.001],
    ];
    b.loft(upper, shape, 18, (p, a, j) => {
      if (j <= 1) p[4] = ink;
      if (j === 2) p[4] = '#a26538';
      if (j === 5 && cos(a) > 0.672) p[4] = '#7d4a36';
      if (j === 7 && cos(a) > 0.52) p[3] = 0.713;
    });
    for (let i = 0; i < 3; i++) {
      const z = -0.108 + i * 0.023;
      const y = 0.087 + 0.012 * i;
      b.stroke(
        '#a3684b',
        [
          [-0.036, y - 0.008, z, 0.003],
          [0, y, z - 0.003, 0.004],
          [0.036, y - 0.008, z, 0.003],
        ],
        5,
        5,
      );
    }
  });
}

export function breeches(b: Sculpt, c = '#283d40', stripe = '#68869b', leather = saddle) {
  for (const d of sides) {
    brogue(b, d, leather);
    const x = 0.117 * d;
    // The back of the low cuff sits just over the tongue. The outer
    // seam continues down around the pressed knee to the heel.
    // Between the timber seat lip and the next shell the boots have
    // only 114 mm at shin height. Tuck the socks into the boots, then
    // let the knees curve up and back above the upholstered edge.
    const hem: Ring[] = [
      [0.114, 0.056, 0.06, -0.27 + d * 0.026, x, 0.48],
      [0.112, 0.077, 0.079, -0.27 + d * 0.026, x, 0.71],
      [0.148, 0.076, 0.081, -0.277 + d * 0.024, x],
      [0.158, 0.075, 0.079, -0.282 + d * 0.023, x, 0.75],
      [0.171, 0.064, 0.069, -0.289 + d * 0.022, x, 0.66],
      [0.214, 0.077, 0.072, -0.307 + d * 0.017, x],
      [0.266, 0.068, 0.066, -0.332 + d * 0.009, x, 0.84],
      [0.367, 0.059, 0.052, -0.356, x],
      [0.411, 0.06, 0.05, -0.356, x, 0.966],
      [0.464, 0.063, 0.052, -0.356, x, 0.967],
      [0.495, 0.074, 0.061, -0.347, x, 0.98],
      [0.567, 0.089, 0.076, -0.339, x],
      [0.595, 0.087, 0.069, -0.337, x],
    ];
    b.loft(c, hem, 14, (p, a, j) => {
      if (j === 2) p[4] = stripe;
      if (j > 2 && j < 7) p[2] += 0.006 * cos(6 * a + j * 0.449);
    });
    b.stroke(
      stripe,
      hem.slice(2).map(([y, r, , z]) => [x + d * r, y, z!, 0.0038]),
      14,
      5,
    );
    const path: Knot[] = [
      [d * 0.095, 0.578, 0.074, 0.092],
      [d * 0.102, 0.589, -0.113, 0.11],
      [x, 0.589, -0.251, 0.092],
      [x, 0.587, -0.32, 0.086],
      [x, 0.564, -0.341, 0.071],
      [x, 0.525, -0.35, 0.048],
    ];
    b.stroke(c, path, 13, 13);
    b.stroke(
      stripe,
      [
        [x + d * 0.091, 0.593, -0.133, 0.003],
        [x + d * 0.094, 0.595, -0.265, 0.004],
        [x + d * 0.094, 0.58, -0.319, 0.004],
        [x + d * 0.088, 0.556, -0.344, 0.003],
      ],
      8,
      5,
    );
  }
  b.bead(c, [0, 0.587, -0.007], [0.213, 0.116, 0.162], 14);
}
