import type * as T from 'three';
import { Paint, sign } from '../inside/art';

/** The carriage end as seen looking back up the walk. The deck is y = 0,
 * the seam is z = 0, and the aisle stays open straight through to the cab. */
export function landing(): T.Group {
  const p = new Paint();
  const b = p.b;
  const side = 1.1815, head = 2.253, end = 2.71;
  const ink = '#17151b', walnut = '#492421', cherry = '#7d4031', honey = '#b26b48';
  const green = '#153437', enamel = '#215152', brass = '#bf8644', edge = '#f2ca83';

  // Negative Z faces the arcade. Set the visible surface of each layer
  // explicitly, leaving a little relief for raking views along the boards.
  function panel(x: number, y: number, w: number, h: number, face: number, tone: string, depth = 0.012) {
    b.box(w, h, depth, tone, [x, y, depth / 2 - face]);
  }

  const line = head + 0.263;
  panel(0, line, end * 2, 0.526, 0.042, green, 0.04);
  panel(0, head + 0.018, end * 2, 0.036, 0.083, walnut, 0.046);
  panel(0, head + 0.032, end * 2, 0.009, 0.086, brass);
  // Laminated roof eave with a shallow turned lip.
  panel(0, 2.767, 5.43, 0.079, 0.078, cherry, 0.076);
  panel(0, 2.801, 5.45, 0.021, 0.106, brass, 0.105);
  panel(0, 2.854, 5.47, 0.093, 0.128, ink, 0.129);
  panel(0, 2.884, 5.47, 0.012, 0.132, enamel);

  for (const s of [-1, 1]) {
    const middle = s * (end + side) / 2;
    const width = end - side;
    panel(middle, head / 2, width, head, 0.034, walnut, 0.033);
    panel(middle, 0.097, width, 0.194, 0.053, ink, 0.023);
    panel(middle, 0.185, width, 0.012, 0.057, brass);

    // Tongue-and-groove panels with a low ventilation grille and a
    // continuous waist rail at the height of the seat backs.
    const stride = (width - 0.158) / 11;
    for (let i = -5; i <= 5; i++) {
      const tint = ['#693329', '#723b2c', '#804332', '#713528'][(i + 5) % 4];
      const x = middle + stride * i;
      panel(x, 0.572, stride - 0.004, 0.764, 0.044, tint);
      panel(x - stride / 2 + 0.007, 0.572, 0.006, 0.762, 0.046, honey);
    }
    panel(middle, 0.461, 0.788, 0.317, 0.051, brass);
    panel(middle, 0.461, 0.756, 0.289, 0.055, ink);
    for (let i = -2; i <= 2; i++) {
      b.box(0.709, 0.018, 0.032, cherry, [middle, 0.461 + i * 0.051, -0.067], [-0.47, 0, 0]);
    }
    panel(middle, 0.955, width, 0.111, 0.072, cherry, 0.04);
    for (const y of [0.92, 0.996]) panel(middle, y, width, 0.009, 0.077, brass);

    // Reeded glass inset in the outer part of each wing. Opaque paint
    // keeps the continuation of the scenery from showing through the glass.
    const pane = s * 2.068;
    panel(pane, 1.64, 0.966, 1.089, 0.045, cherry);
    panel(pane, 1.64, 0.911, 1.039, 0.049, brass);
    panel(pane, 1.64, 0.884, 1.012, 0.052, ink);
    for (let i = -7; i <= 7; i++) {
      const x = pane + i * 0.057;
      panel(x, 1.64, 0.055, 0.976, 0.055, i % 4 === 0 ? '#305052' : '#274147');
      panel(x - 0.018, 1.64, 0.006, 0.973, 0.057, '#56807b');
    }
    panel(pane, 1.885, 0.893, 0.035, 0.072, walnut, 0.022);
    panel(pane, 1.897, 0.894, 0.008, 0.074, brass);
    panel(pane, 1.093, 1.001, 0.039, 0.079, honey, 0.048);

    // Worn inner stiles meet the bus's existing grab rails. The rest
    // of the detail stays outside the width of the last row.
    for (const x of [s * (side + 0.031), s * (end - 0.052)]) {
      panel(x, head / 2, 0.118, head, 0.091, cherry, 0.089);
      panel(x, head / 2, 0.064, head, 0.094, honey);
      panel(x, head / 2, 0.042, head, 0.096, walnut);
      for (const y of [0.19, 0.92, 2.195]) panel(x, y, 0.126, 0.027, 0.106, brass, 0.094);
    }

    // One pair of warm opal reading lamps, with a ribbed brass skirt.
    const lamp = s * 1.416;
    panel(lamp, 1.671, 0.197, 0.613, 0.061, ink, 0.032);
    panel(lamp, 1.671, 0.172, 0.579, 0.07, brass);
    p.l.cyl(0.066, 0.066, 0.362, '#ffcf85', [lamp, 1.671, -0.083], undefined, 12, 1.6);
    for (const y of [1.469, 1.873]) {
      b.cyl(0.078, 0.078, 0.047, walnut, [lamp, y, -0.083]);
      b.cyl(0.081, 0.081, 0.018, edge, [lamp, y, -0.083]);
    }
    for (const dx of [-0.045, 0.045]) b.cyl(0.005, 0.005, 0.365, brass, [lamp + dx, 1.671, -0.135], undefined, 6);

    // Two speed lines either side of the enamel route plate.
    for (const i of [-1, 0, 1]) {
      const length = i === 0 ? 1.97 : 1.67;
      panel(s * (0.592 + length / 2), line + i * 0.052, length, i === 0 ? 0.021 : 0.009, 0.048, brass);
    }
  }
  panel(0, line, 1.08, 0.369, 0.075, ink, 0.036);
  panel(0, line, 1.055, 0.343, 0.082, brass);
  sign(p.group, {
    text: 'LINE 13', w: 1.032, h: 0.32, pos: [0, line, -0.085], rot: [0, Math.PI, 0],
    bg: '#122b2e', fg: '#ffe0a8', light: 1.17,
  });
  p.group.name = 'Line 13 · carriage end';
  return p.finish();
}
