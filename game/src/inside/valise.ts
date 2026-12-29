import { Paint, half, ink, PI, brass, curve, pool, beam, type XYZ } from './art';
import { Panels } from './panels';
import { ease, plate } from '../core/joinery';
import { hangPrints, localFrame, luggageTag } from './broadsides';
import { lastRow, rowSpacing, aisleX } from './layout';

const rust = '#8c4230',
  leather = '#69302b',
  oak = '#502620',
  silk = '#416060',
  ivory = '#f2cf8e';
const lilt = -0.074;
export const pocket = localFrame([0, 0.296, -0.155], [lilt, 0, 0]);
export const lining = 0.129,
  seat = 0.595;

export function valise() {
  const p = new Paint(),
    { b } = p;
  const photos = new Panels();
  // The bottom is no wider than the cushion. A front piping seam and a
  // narrow welt around the lip carry through to the matching hinged lid.
  const flat: XYZ = [half, 0, 0];
  plate(b, 0.523, 0.342, 0.112, 0.041, leather, [0, 0.062, 0], flat, 0.011);
  plate(b, 0.524, 0.346, 0.086, 0.041, rust, [0, 0.065, 0], flat, 0.006);
  for (const h of [0.018, 0.11, 0.118])
    plate(b, 0.526, 0.347, 0.006, 0.041, h === 0.118 ? brass : oak, [0, h, 0], flat, 0.0008);
  plate(b, 0.499, 0.331, 0.013, 0.027, '#3f2123', [0, 0.116, 0], flat);
  plate(b, 0.486, 0.318, 0.012, 0.027, '#d09f5d', [0, 0.12, 0], flat);
  plate(b, 0.479, 0.311, 0.013, 0.022, '#aa6638', [0, 0.121, 0], flat);
  // A frayed plaid is tucked under the front lip.
  for (let i = 0; i < 8; i++) {
    const u = -0.184 + i * 0.05;
    for (const s of [-1, 1]) b.box(0.004, 0.001, 0.297, s === 1 ? '#652b22' : '#d7995e', [u + 0.005 * s, 0.128, 0]);
  }
  for (let i = 0; i < 6; i++) b.box(0.466, 0.001, 0.005, i % 2 ? leather : ivory, [0, 0.1285, -0.134 + 0.052 * i]);
  const base = localFrame([0, 0.29, -0.165], [lilt, 0, 0]);
  const axis: XYZ = [lilt, 0, 0];
  plate(b, 0.518, 0.344, 0.035, 0.039, oak, base(0, 0, 0), axis, 0.006);
  plate(b, 0.525, 0.349, 0.008, 0.039, brass, base(0, 0, 0.014), axis);
  plate(b, 0.501, 0.329, 0.009, 0.033, leather, base(0, 0, 0.022), axis);
  plate(b, 0.466, 0.307, 0.009, 0.024, silk, base(0, 0, 0.028), axis);
  for (let j = 0; j < 9; j++) {
    const x = -0.213 + 0.053 * j;
    beam(b, base(x, -0.128, 0.032), base(x, 0.146, 0.032), 0.0021, '#3c5256');
  }
  for (let j = 0; j < 3; j++) {
    const y = -0.084 + j * 0.106;
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.108;
      b.cyl(0.006, 0.006, 0.004, '#b78748', base(x, y, 0.034), [half + lilt, 0, 0], 8);
    }
  }
  // A gusseted document pocket. The book rests behind this piece of
  // leather until Pip reads it, leaving the flap empty on the way out.
  plate(b, 0.291, 0.082, 0.008, 0.014, '#2d4846', pocket(-0.058, -0.086, 0.069), axis);
  for (const s of [-1, 1]) {
    b.box(0.003, 0.079, 0.043, silk, pocket(-0.058 + s * 0.144, -0.085, 0.044), axis);
  }
  b.box(0.28, 0.005, 0.043, silk, pocket(-0.058, -0.128, 0.044), axis);
  b.box(0.28, 0.005, 0.003, brass, pocket(-0.058, -0.048, 0.074), axis);
  for (const d of [-1, 1]) {
    const x = 0.18 * d;
    ease(b, 0.047, 0.11, 0.018, 0.005, oak, [x, 0.063, 0.17]);
    for (const h of [0.013, 0.091]) b.box(0.05, 0.008, 0.022, leather, [x, h, 0.17]);
    plate(b, 0.043, 0.046, 0.008, 0.007, brass, [x, 0.079, 0.183]);
    b.cyl(0.012, 0.016, 0.007, ivory, [x, 0.08, 0.189], flat, 12);
    b.cyl(0.004, 0.004, 0.003, oak, [x, 0.08, 0.194], flat, 8);
    b.box(0.003, 0.011, 0.003, oak, [x, 0.075, 0.194]);
    b.cyl(0.013, 0.013, 0.071, '#b7823c', [x, 0.122, -0.172], [0, 0, half], 10);
    b.box(0.044, 0.036, 0.011, brass, base(x, 0.154, 0.031), axis);
    b.box(0.021, 0.015, 0.013, oak, base(x, 0.155, 0.036), axis);
    b.cyl(0.015, 0.015, 0.021, brass, [0.086 * d, 0.064, 0.181], flat, 11);
    // Stitches near the edges of the reinforcing straps.
    for (let j = -1; j < 2; j += 2) {
      for (let i = 0; i < 3; i++) b.box(0.0019, 0.005, 0.0018, '#d8ac70', [x + j * 0.017, 0.028 + i * 0.01, 0.179]);
    }
  }
  curve(
    b,
    [
      [-0.086, 0.064, 0.189],
      [-0.078, 0.035, 0.209],
      [-0.052, 0.026, 0.216],
      [0.053, 0.026, 0.216],
      [0.078, 0.035, 0.209],
      [0.086, 0.064, 0.189],
    ],
    0.0081,
    ink,
    14,
  );
  beam(b, [-0.049, 0.025, 0.216], [0.049, 0.025, 0.216], 0.01, '#402327', 1, 9);
  // A pair of souvenirs and a railway label, all from stops on the route.
  for (let i = 0; i < 3; i++) {
    const tilt: XYZ = i === 2 ? [-0.14, 0.23, -0.16] : [lilt, 0, (i ? 1 : -1) * 0.093];
    const at = localFrame(i === 2 ? [0.11, 0.051, 0.207] : base(0.152, 0.076 - i * 0.071, 0.039), tilt);
    const w = i === 2 ? 0.048 : 0.064,
      h = w * 0.303;
    plate(b, 2 * w + 0.005, 2 * h + 0.004, 0.004, 0.003, '#af7543', at(0, 0, 0), tilt, 0.0005);
    photos.quad(
      at(-w, -h, 0.0025),
      at(w, -h, 0.0025),
      at(w, h, 0.0025),
      at(-w, h, 0.0025),
      '#ffedbc',
      luggageTag(i + 1),
      1.54,
    );
  }
  curve(
    b,
    [
      [0.088, 0.072, 0.189],
      [0.104, 0.089, 0.204],
      [0.141, 0.059, 0.205],
    ],
    0.0019,
    ivory,
    6,
  );
  hangPrints(photos, p.group, 'Where Marmalade has been');
  pool(p.group, 0, 0, 0.73, 0.472, '#221224', 0.826, 0.012);
  const basket = p.finish(true),
    z = lastRow + 2 * rowSpacing + 0.04;
  basket.position.set(aisleX(z) - 0.829, seat, z);
  basket.rotation.y = PI * 0.026;
  basket.name = 'The travelling library';
  return basket;
}
