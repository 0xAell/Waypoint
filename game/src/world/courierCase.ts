import { Shape } from 'three';
import type { Builder } from '../core/builder';

const half = Math.PI / 2;
const teal = 0x115260, glass = 0x071b26, navy = 0x12334b;
const bronze = 0xc18a43, gold = 0xffcc71, amber = 0xffc45a, ivory = 0xffedcb;

// The punched bezel, the gasket and the enamel shell turn as one.
// The lamp centres also define the spindle for the two visor shutters.
export const lampX = 0.091, lampZ = 0.166;
export function bezel(b: Builder, colour: number, w: number, h: number, r: number,
  z: number, depth: number, x = 0, y = 0, bevel = 0) {
  const a = w / 2, c = h / 2;
  const outline = new Shape();
  outline.moveTo(-a + r, -c);
  outline.lineTo(a - r, -c);
  outline.quadraticCurveTo(a, -c, a, -c + r);
  outline.lineTo(a, c - r);
  outline.quadraticCurveTo(a, c, a - r, c);
  outline.lineTo(-a + r, c);
  outline.quadraticCurveTo(-a, c, -a, c - r);
  outline.lineTo(-a, -c + r);
  outline.quadraticCurveTo(-a, -c, -a + r, -c);
  b.extrude(outline, depth, colour, [x, y, z], undefined, bevel, 4);
}

export function courierCase(b: Builder, l: Builder, enamel = teal, rim = bronze) {
  bezel(b, enamel, .472, .342, .086, -.158, .292, 0, 0, .012);
  bezel(b, rim, .452, .309, .078, .135, .018, 0, 0, .005);
  bezel(b, glass, .407, .268, .066, .154, .011, 0, 0, .003);
  for (const d of [-1, 1]) {
    const x = d * lampX;
    b.cyl(.068, .068, .03, glass, [x, 0, lampZ], [half, 0, 0], 16);
    bezel(l, amber, .064, .095, .031, lampZ + .0155, .006, x);
    l.box(.022, .008, .003, ivory, [x - .008, .03, .19]);
    b.cyl(.014, .014, .014, gold, [d * .222, 0, .156], [half, 0, 0], 9);
    b.box(.017, .004, .003, glass, [d * .222, 0, .164], [0, 0, d * .58]);
    b.box(.057, .011, .004, ivory, [d * .026, -.093, .171], [0, 0, d * .224]);
  }
  // Navy peaked cap, with a stopped clock between the two gold stripes.
  b.cyl(.227, .189, .081, navy, [0, .212, -.005], undefined, 20);
  b.ball(1, navy, [0, .247, -.005], [.229, .041, .23], 12);
  b.cyl(.199, .194, .013, rim, [0, .186, -.005], undefined, 20);
  b.ball(1, glass, [0, .156, .133], [.206, .02, .145], 13);
  b.cyl(.041, .042, .024, rim, [0, .226, .211], [half, 0, 0], 15);
  b.cyl(.033, .033, .006, gold, [0, .226, .226], [half, 0, 0], 15);
  for (const d of [-1, 1]) {
    for (let j = 0; j < 2; j++) b.box(.046 - .013 * j, .01, .011, gold,
      [d * (.056 - .006 * j), .231 - .015 * j, .207], [0, d * .25, d * .13]);
    b.box(d < 0 ? .019 : .028, .006, .003, glass,
      [d * (d < 0 ? .007 : .009), .232, .231], [0, 0, d * .689]);
  }
}

export function neckerchief(b: Builder) {
  b.cyl(.183, .162, .071, 0xb4272b, [0, -.194, -.008], undefined, 16);
  b.ball(1, 0xd64231, [.12, -.199, .116], [.057, .047, .051], 9);
  b.box(.066, .125, .035, 0xab2327, [.152, -.24, .104], [0, .21, .433]);
  b.box(.068, .013, .037, ivory, [.17, -.279, .105], [0, .21, .433]);
}
