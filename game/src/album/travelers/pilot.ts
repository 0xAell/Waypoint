import { Euler, Quaternion, Vector3, type Bone } from 'three';
import { smooth } from '../../core/math';
import type { Arm, Figure } from '../../passengers/figure';
import { lock } from '../../passengers/portrait';
import { sides, tau, type Sculpt, type Side } from '../../passengers/sculpt';
import { band, button, glint, gold } from '../../passengers/tailor';
import { curl, depth, grasp } from './acting';
import type { Part } from './part';

const { PI, sin, cos } = Math;
const spruce = '#155158', lining = '#247374', night = '#102d3e', lapis = '#253557', air = '#87f1ef';
const ivory = '#ffebc7', sand = '#d69662', hide = '#713830', cord = '#482736', copper = '#bf7040';
const scarlet = '#f0382e', peach = '#ff8760', fold = '#981731', wine = '#881f35', lamp = '#ffb753';
const nose = -.096, sweep = .068, tilt = .291;
const hold = (t: number, a: number, b: number, c: number, d: number) => smooth(a, b, t) - smooth(c, d, t);
const hatch = (t: number) => hold(t, 77.37, 80.41, 100.47, 102.931);
const surface = (t: number) => hold(t, 80.442, 84.19, 97.11, 100.41);
const climb = (t: number) => hold(t, 31.5, 34.196, 36.593, 40.3)
  + hold(t, 108.19, 111.103, 119.373, 123.602) + smooth(148.987, 153.17, t);

// Two false starts. The first full opening comes on the climb out of
// the second dip. In the long middle fold the wings lie almost flat.
function opening(t: number) {
  return .42 * hold(t, 4.67, 6.16, 9.982, 13.442) + .53 * hold(t, 22.49, 26.917, 27.167, 30.91)
    + .89 * hold(t, 31.55, 34.196, 38.69, 43.79) + .61 * hold(t, 45.615, 50.159, 52.049, 56.234)
    + .72 * hold(t, 62.447, 66.938, 69.4, 72.51) + .943 * hold(t, 73.43, 77.37, 102.931, 107.71)
    + .89 * hold(t, 108.19, 111.103, 119.373, 128.31) + .64 * hold(t, 129.843, 134.361, 137.735, 143.2)
    + .89 * smooth(146.698, 151.161, t);
}

// In the wing frame, +Z follows the long crease from the nose to
// the trailing edge and +Y is the printed face of the paper.
const course = [[.012, .048], [.026, .079], [.014, .096], [.031, .112], [.019, .143], [.051, .153]];
function signal(b: Sculpt) {
  b.light(1.47, () => {
    b.grid(lamp, 16, 2, (u, v, i) => {
      const r = v * (i % 2 ? .0033 : i % 4 ? .0062 : .0093);
      return [r * sin(tau * u), .00063 * (1 - v), r * cos(tau * u), 1, i % 2 ? lamp : ivory];
    }, true);
    b.bead(air, [0, .00061, 0], [.0021, .00063, .0021], 8);
  });
}

function paper(b: Sculpt, f: Figure, panel: Bone, d: Side) {
  for (const face of sides) {
    const lower = face < 0;
    b.surface(.041, .49, () => {
      b.grid(lower ? fold : scarlet, 6, 3, (u, v, i) => [
        d * .111 * u * v, .00042 * face, (.171 + .015 * u) * v, .74 + .18 * v + .17 * u,
        i === 0 ? fold : i === 6 ? peach : lower ? wine : scarlet,
      ], false, d !== face);
    }, .14);
    // Alternating red and cream dashes from the border of the envelope.
    for (let j = 0; j < 9; ++j) {
      b.grid(j % 2 ? lapis : ivory, 1, 1, (u, v) => {
        const z = .035 + .016 * j + .011 * v + .003 * u;
        return [d * (.111 / .186 * z - .009 + .006 * u), face * .00061, z];
      }, false, d !== face);
    }
    b.stroke(lower ? peach : ivory, [[0, .00047 * face, .002, .0002],
      [d * .035, .00047 * face, .06, .00075], [d * .11, .00047 * face, .185, .0011]], 7, 5);
  }
  b.stroke(ivory, [[0, 0, .171, .0007], [d * .111, 0, .186, .0011]], 3, 6);
  b.stroke(fold, [[0, -.00039, 0, .00019], [d * .111, -.00039, .186, .00089]], 3, 5);
  // A second turn at the wingtip leaves a small upturned triangular fin.
  for (const back of [false, true]) b.grid(scarlet, 3, 1, (u, v) => [
    d * (.086 + .025 * u + .005 * u * v), .0005 + .017 * u * v,
    .145 + (.041 + .003 * v) * u, .83 + .21 * v, v ? ivory : scarlet,
  ], false, back);
  b.metal(() => {
    b.stroke(gold, course.map(([x, z]) => [d * x, .00073, z, .00061]), 17, 5);
    for (const [x, z] of course) b.place([d * x, .00089, z], [-PI / 2, 0, 0], () => {
      b.rim(gold, [0, 0, 0], .0062, .0062, .00086, 16);
      b.bead(night, [0, 0, 0], [.0058, .0058, .00084], 14);
      b.bead(glint, [0, 0, .00091], [.0013, .0013, .00053], 7);
    });
  });
  course.forEach(([x, z], i) => f.extra(b, 'port' + (2 * i + (d > 0 ? 1 : 0)), panel,
    [d * x, .00197, z], () => signal(b)));
}

// A laminated paper submarine slides inside the hollow keel. Its
// periscope retracts before the two little covers swing back into place.
function vessel(b: Sculpt, f: Figure, item: Bone) {
  const hull = f.extra(b, 'submarine', item, [0, -.016, .024], () => {
    b.place([0, 0, 0], [PI / 2, 0, 0], () => b.loft(night, [
      [-.041, 0, 0], [-.039, .00089, .004], [-.032, .00146, .0067], [-.019, .0016, .008],
      [.017, .0016, .0076], [.029, .00119, .0053], [.038, .00084, .0026], [.04, 0, 0],
    ], 16, (p, a) => { p[4] = cos(a) > .22 ? lining : night; }));
    for (const d of sides) {
      b.stroke(copper, [[d * .0012, 0, -.039, .00031], [d * .00163, 0, 0, .00071],
        [d * .0011, 0, .037, .00039]], 8, 5);
      for (let j = 0; j < 7; j++) b.light(.85, () =>
        b.bead(lamp, [d * .00152, .0034, -.026 + .008 * j], [.00041, .00139, .00139], 8));
      for (const back of [false, true]) b.grid(lapis, 2, 1, (u, v) => [
        0, d * .011 * v, .027 + .012 * v + .013 * (1 - v) * u, .71 + .21 * v, v ? glint : lapis,
      ], false, back);
    }
    b.box(lapis, [0, .0091, -.006], [.0031, .0069, .017], .001);
    b.box(gold, [0, .0127, -.006], [.0036, .0013, .018], .00047);
    for (let j = -1; j <= 1; j++) b.light(1.1, () =>
      b.box(air, [0, .0103, -.006 + j * .0046], [.0033, .0019, .0029], .00041));
  });
  f.extra(b, 'periscope', hull, [0, .012, -.007], () => {
    b.stroke(copper, [[0, -.014, 0, .0011], [0, -.002, 0, .0012],
      [0, 0, -.0012, .0014], [0, 0, -.005, .00136]], 11, 7);
    b.light(1.31, () => b.bead(air, [0, 0, -.005], [.00139, .00139, .00057], 9));
  });
}

function glider(b: Sculpt, f: Figure, item: Bone) {
  const w = .171 * sin(sweep), tail = nose + .171 * cos(sweep);
  for (const d of sides) {
    const side = d < 0 ? 'L' : 'R';
    for (const back of [false, true]) b.grid(back ? wine : fold, 3, 2, (u, v) =>
      [d * w * v * u, -.054 * v * (1 - u), nose + v * (tail - nose), .61 + .44 * u], false, back);
    b.stroke(peach, [[0, 0, nose, .0004], [d * w, 0, tail, .0011]], 3, 5);
    b.stroke(fold, [[0, -.054, tail, .0007], [d * w, 0, tail, .0013]], 2, 5);
    f.extra(b, 'paper' + side, item, [0, 0, nose], (_, wing) => paper(b, f, wing, d));
    f.extra(b, 'hatch' + side, item, [0, 0, nose], () => {
      for (const back of [false, true]) b.grid(back ? gold : peach, 3, 1, (u, v) => {
        const z = .171 * v;
        return [-d * z * u * Math.tan(sweep), 0, z, .78 + .22 * u, u === 1 ? wine : back ? gold : peach];
      }, false, back);
    });
  }
  b.stroke(scarlet, [[0, 0, nose, .00037], [0, -.054, tail, .001]], 3, 5);
  b.grid(wine, 3, 1, (u, v) => [(2 * u - 1) * w * v, -.054 * (1 - v), tail], false, true);
  vessel(b, f, item);
}

const pad = new Vector3(), aim = new Vector3(), attitude = new Quaternion(), angles = new Euler();
const normal = new Vector3(0, sin(tilt), cos(tilt));
function swivel(joint: Bone, amount: number) {
  joint.quaternion.setFromAxisAngle(normal, amount);
  joint.position.copy(pad).applyQuaternion(joint.quaternion).negate().add(pad);
}

// The glove is cut away at the first knuckles. Model the two bare
// fingertips around the same contact in the plane of the folded paper.
function glove(b: Sculpt, a: Arm, skin: string, nail: string) {
  const d = a.side, size = a.palmScale ?? 1;
  b.place([0, 0, 0], [0, 0, 0], () => {
    b.surface(.113, .31, () => {
      b.loft(hide, [
        [-.081, 0, 0], [-.073, .026, .039], [-.063, .033, .046], [-.049, .037, .048],
        [-.026, .034, .043], [-.009, .031, .037], [.031, .03, .033],
      ], 19);
      band(b, cord, -.006, .036, .041, .021, 0, .005, 19);
      band(b, sand, -.015, .0364, .0416, .0033, 0, .003, 19);
      band(b, copper, -.065, .0349, .0469, .0064, 0, .0041, 19);
      b.metal(() => b.bead(gold, [d * .036, -.006, 0], [.0031, .006, .006], 8));
      for (let i = -1; i <= 1; i++) {
        const z = i * .019;
        b.bead(cord, [d * (.037 - i * i * .0034), -.051, z], [.0018, .007, .0054], 8);
        b.stroke(sand, [[d * (.032 - .002 * i * i), -.017, z, .0007],
          [d * (.036 - .003 * i * i), -.036, z, .00116],
          [d * (.037 - .003 * i * i), -.043, z, .0007]], 4, 5);
      }
    });
    b.flex(a.fingers, -.063 * size, -.111 * size, () => {
      for (let j = 0; j < 3; j++) {
        const z = .001 + .0179 * j, l = .11 - .004 * j * j;
        b.stroke(skin, [[d * .006, -.059, z * .8, .012], [d * .007, -.082, z * .91, .0114],
          [-d * .008, -l, z, .0096], [-d * .031, -l - .0003, z * .961, .0089],
          [-d * .041, -l + .011, z * .947, .0071], [-d * .043, -l + .015, z * .941, .00071]], 11, 8);
      }
    });
    b.place([-d * .046, -.086, -.033], [-tilt, 0, 0], () => {
      b.flex(a.index!, -.053 * size, -.079 * size, () => {
        b.stroke(skin, [[d * .053, .028, .015, .013], [d * .052, -.001, .017, .0117],
          [d * .035, -.023, .016, .0109], [d * .014, -.018, .0134, .0098],
          [0, 0, .0112, .0092]], 14, 10);
        b.bead(skin, [0, 0, .0111], [.011, .0111, .0107], 14);
      });
      b.flex(a.thumb, -.018 * size, -.047 * size, () => {
        b.stroke(skin, [[d * .043, .059, .006, .014], [d * .024, .036, -.009, .0149],
          [d * .011, .019, -.0144, .0132], [0, 0, -.0131, .011]], 11, 11);
        b.stroke(hide, [[d * .053, .069, .014, .017], [d * .041, .051, .004, .021],
          [d * .028, .039, -.007, .018], [d * .023, .035, -.0092, .013]], 9, 12);
        b.stroke(copper, [[d * .031, .042, -.0047, .0179],
          [d * .028, .039, -.007, .0189], [d * .026, .037, -.008, .016]], 4, 12);
        b.bead(skin, [0, 0, -.0131], [.0131, .0136, .01266], 14);
        b.bead(nail, [0, .0022, -.0246], [.0077, .009, .002], 10, -.37 * d);
        b.stroke(ivory, [[-d * .0064, -.002, -.0253, .00037], [-d * .0029, -.0051, -.0257, .00081],
          [d * .002, -.006, -.0252, .00041]], 5, 5);
      });
    });
  }, [size, size, size]);
}

const grip: Part['hand'] = (a, item, m, e) => {
  const d = a.side, size = a.palmScale ?? 1, panel = d < 0 ? e.paperL : e.paperR;
  // Slide along the leading edge, keeping the same margin on each
  // wing. Apply both hinges before solving the arm in the torso frame.
  const trace = m.touch * (.86 + .14 * d);
  aim.set(d * (.07 + .009 * trace), 0, .129 + .015 * trace).applyQuaternion(panel.quaternion).add(panel.position);
  attitude.setFromEuler(angles.set(PI / 2 + tilt, d * .535, 0, 'YXZ')).premultiply(panel.quaternion);
  angles.setFromQuaternion(attitude, 'ZYX');
  pad.set(-d * .046, -.086, -.033).multiplyScalar(size);
  grasp(a, item, [aim.x, aim.y, aim.z], [pad.x, pad.y, pad.z], [angles.x, angles.y, angles.z], [d * .091, -1, .071]);
  curl(a, .107 + .179 * trace);
  swivel(a.thumb, -.127 * trace * d);
  swivel(a.index!, .071 * trace * d);
};


// The strap passes behind the temples. Leave the rolled forelock and
// the wisps over the ears free below the padded leather eye cups.
const goggles: Part['crown'] = (b, f, s) => {
  const hair = s.skin.hair;
  for (let j = -3; j <= 3; j++) {
    const x = j * .046;
    lock(b, hair, s.shine, [[x * .73, .163, -.109, .021], [x, .236 - x * x * 4, -.056, .047],
      [x + .011, .24 - x * x * 3.71, .033, .041], [x, .171 - x * x * 3, .134, .043],
      [x * .89, .083, .201 - x * x * 2, .037], [x * .86, .039, .191 - x * x, .004]]);
  }
  lock(b, hair, s.shine, [[.093, .139, -.117, .008], [.032, .11, -.187, .028],
    [-.043, .087, -.204, .026], [-.084, .103, -.186, .018], [-.044, .121, -.177, .003]]);
  b.place([0, .122, .009], [.132, 0, .029], () => {
    b.grid(hide, 38, 12, (u, v, _i, j) => {
      const a = .844 + (tau - 1.688) * u;
      const edge = .021 * smooth(.119, 0, v) + .021 * smooth(.881, 1, v);
      return [(.219 - edge) * sin(a), .053 * (v - .5), -(.24 - edge) * cos(a),
        .76 + .23 * v, j === 2 || j === 10 ? sand : hide];
    });
    for (const d of sides) b.place([d * .204, 0, -.091], [0, -d * 1.207, 0], () => {
      b.metal(() => {
        for (const side of sides) b.box(gold, [side * .013, 0, 0], [.005, .054, .009], .0021);
        b.bead(glint, [0, 0, -.002], .0053, 7);
      });
    });
  });
  for (const d of sides) {
    for (let j = 0; j < 4; j++) {
      const a = .37 * j, x = d * cos(a), z = sin(a), y = -.073 - .047 * sin(a) - .009 * d;
      lock(b, hair, s.shine, [[x * .159, .162, z * .151, .013], [x * .181, .084, .033 + z * .162, .034],
        [x * .191, -.014, .051 + z * .159, .046], [x * .163, y, .072 + z * .138, .041],
        [x * .123, y - .018, .063 + z * .121, .021], [x * .142, y + .019, .051 + z * .146, .001]]);
      const r = .219 - j * .002;
      lock(b, hair, s.shine, [[x * .186, .09, .032 + z * .171, .005],
        [x * r, .025, .039 + z * .179, .013], [x * r, y + .023, .074 + z * .156, .014],
        [x * .181, y - .013, .108 + z * .147, .01], [x * .139, y, .089 + z * .122, .001]]);
    }
    lock(b, hair, s.shine, [[d * .121, .154, -.079, .013], [d * .167, .069, -.097, .029],
      [d * .171, .011, -.064, .021], [d * .151, -.047, -.077, .011], [d * .153, -.069, -.098, .0011]]);
    lock(b, hair, s.shine, [[d * .141, .123, -.03, .013], [d * .182, .063, -.032, .027],
      [d * .187, .023, -.048, .016], [d * .175, .039, -.063, .011], [d * .186, .055, -.051, .0011]]);
    b.bead(air, [d * .18, -.057, -.022], .0087, 8);
    f.extra(b, d < 0 ? 'hoopL' : 'hoopR', f.head, [d * .18, -.057, -.022], () => b.metal(() => {
      b.rim(gold, [0, -.016, 0], .011, .018, .0031, 17);
      b.bead(glint, [0, -.034, 0], .0043, 7);
    }));
    b.place([d * .082, .142, -.177], [.461, -d * .361, d * .061], () => {
      b.bead(cord, [0, 0, .005], [.087, .071, .033], 21);
      b.rim(hide, [0, 0, -.007], .076, .061, .0124, 29);
      b.box(hide, [d * .092, 0, .011], [.049, .044, .023]);
      b.metal(() => {
        b.rim(copper, [0, 0, -.024], .067, .054, .009, 32);
        b.rim(glint, [0, 0, -.032], .066, .052, .0021, 32);
        b.rim(night, [0, 0, -.032], .061, .048, .0031, 32);
        button(b, d * .098, 0, -.002, .009);
        for (let j = -1; j <= 1; j++) {
          const a = j * .54;
          b.bead(glint, [d * .068 * cos(a), .056 * sin(a), -.033], .0033, 7);
        }
      });
      b.surface(.321, .07, () => b.grid(lining, 31, 7, (u, v) => {
        const y = v * cos(tau * u);
        return [.063 * v * sin(tau * u), .05 * y, -.049 + .019 * v * v,
          .86 + .134 * y, y > .47 ? '#65c9bd' : y < -.28 ? night : '#187c80'];
      }, true));
      b.stroke('#c4f1d8', [[-.045, .011, -.039, .0007], [-.027, .027, -.041, .0031],
        [-.01, .031, -.043, .0011]], 8, 6);
      b.bead(ivory, [.031, -.019, -.043], .0031, 7);
    });
  }
  b.stroke(hide, [[-.026, .141, -.204, .014], [0, .152, -.222, .016], [.026, .141, -.204, .014]], 8, 9);
  b.stroke(copper, [[-.018, .135, -.22, .004], [0, .137, -.234, .006], [.018, .135, -.22, .004]], 7, 7);
};

const jacket: Part['garment'] = (b, coat) => {
  for (const d of sides) {
    const row: [number, number][] = [[.149 * d, .041], [.122 * d, .184], [.142 * d, .344], [.169 * d, .477]];
    coat.seam(night, row, .006, .009);
    coat.seam(lining, row.map(([x, y]) => [x - d * .009, y]), .0029, .011);
    coat.panel(spruce, [[.207, d * .046, d * .139], [.247, d * .041, d * .146],
      [.301, d * .039, d * .142], [.33, d * .041, d * .139]], .013);
    coat.seam(night, [[d * .037, .311], [d * .093, .285], [d * .141, .313]], .0053, .021);
    coat.stud(d * .089, .301, .0071);
    coat.seam(hide, [[d * .019, -.041], [d * .019, .071], [d * .019, .191],
      [d * .019, .341], [d * .023, .423], [d * .079, .533]], .011, .011);
  }
  for (let i = 0; i < 23; i++) {
    const y = .023 + i * .017;
    coat.seam(i % 2 ? copper : sand, [[-.009, y], [.009, y + .0034]], .0031, .014);
  }
  b.place([0, .414, coat.front(0, .414, .021)], [0, 0, .174], () => {
    b.metal(() => b.rim(gold, [0, -.018, 0], .011, .019, .0029, 19));
    b.box(copper, [0, .003, 0], [.021, .02, .009]);
  });
  b.place([.088, .388, coat.front(.088, .388, .024)], [0, -.37, .051], () => {
    b.metal(() => {
      for (const d of sides) for (let j = 0; j < 3; j++)
        b.stroke(j === 2 ? glint : gold, [[d * .008, .008 * j - .011, 0, .0054],
          [d * .026, .009 * j - .008, .001, .0044], [d * (.037 + j * .006), .012 * j - .002, .003, .00063]], 7, 6);
      b.rim(gold, [0, 0, 0], .018, .018, .0032, 17);
    });
    b.bead(wine, [0, 0, 0], [.016, .016, .006], 12);
    b.box(ivory, [0, 0, -.006], [.023, .0141, .0027], .0006);
    b.stroke(scarlet, [[-.011, .006, -.008, .001], [0, 0, -.008, .0011], [.011, .006, -.008, .001]], 5, 5);
  });
  // Fleeced collar with a small silk scarf tucked into the opening.
  b.loft(wine, [[.464, .126, .146], [.509, .142, .152], [.548, .146, .146],
    [.578, .132, .126], [.598, .112, .103], [.605, .092, .089], [.599, .071, .075]], 29);
  b.place([0, .544, -.017], [.039, 0, -.139], () => {
    band(b, scarlet, 0, .141, .15, .053, 0, .021, 32);
    for (const d of sides) band(b, ivory, .014 * d, .143, .151, .0037, 0, .006, 32);
  });
  b.grid(ivory, 72, 15, (u, v, i) => {
    const a = .294 + (tau - .588) * u, q = v * tau;
    const pile = .0027 * cos(29 * a - 3 * q) + .0023 * sin(38 * a + q);
    const edge = Math.sqrt(smooth(0, .044, u) * smooth(1, .956, u));
    const roll = (.036 * cos(q) - .021 * sin(q) + pile) * edge;
    const front = Math.max(0, cos(a)) ** 6;
    return [(.175 + roll) * sin(a), .534 + .063 * sin(q) * edge - .081 * front + pile,
      -(.144 + roll + .057 * front) * cos(a), .89 + .093 * (i % 2) + 23 * pile,
      v > .51 && v < .92 ? sand : ivory];
  });
  b.bead(scarlet, [-.042, .515, -.193], [.041, .034, .026], 14, -.37);
  b.stroke(peach, [[-.073, .498, -.202, .001], [-.044, .513, -.219, .004], [-.031, .538, -.209, .001]], 6, 5);
};

function shoulder(b: Sculpt, d: Side) {
  // A low sun and a swift sewn onto each sleeve.
  b.place([.066 * d, -.094, .028], [0, -d * 1.918, 0], () => {
    b.place([0, 0, 0], [-PI / 2, 0, 0], () => b.loft(night, [
      [-.023, .031, .031], [-.002, .043, .043], [.003, .041, .041], [.004, 0, 0],
    ], 23));
    b.rim(sand, [0, 0, -.0039], .039, .038, .0027, 23);
    b.bead(scarlet, [0, .007, -.006], [.019, .019, .0016], 14);
    for (const k of sides) {
      b.stroke(ivory, [[0, -.006, -.009, .0037], [k * .009, .001, -.009, .0046],
        [k * .021, .004, -.008, .0027], [k * .032, .002, -.007, .00043]], 8, 5, .29);
      b.stroke(lining, [[-.024, -.014 + .004 * k, -.007, .0007], [-.01, -.016 + .004 * k, -.008, .0026],
        [.011, -.013 + .004 * k, -.008, .0026], [.024, -.016 + .004 * k, -.007, .0007]], 8, 5);
    }
  });
}


export const pilot: Part = {
  name: 'Rosa Vane',
  seed: 2117,
  lamp: '#ff8d60',
  secondLamp: ['periscope', air],
  closeup: { lift: .009 },
  reachRate: 4.27,
  style: {
    scale: .983, head: [.786, .797, .791], breadth: .919, hunch: .061, seed: 7.413,
    skin: {
      base: '#a96146', flush: '#b85441', crease: '#602d31', lips: '#912d40', hair: '#382131',
      iris: '#437977', jaw: 1.043, aperture: .419, slant: -.026, arch: -.058, brow: .01,
      smile: .0021, nose: .044, noseTip: -.038, detail: true,
    },
    cut: 'fade', shine: '#c57146', outfit: 'quilt',
    wool: spruce, trim: hide, cloth: scarlet, trousers: '#30324a', leather: hide,
  },
  score: [
    [0, 'hands', .29, .56], [1.868, 'screen', .33], [4.67, 'hands', .51, .83],
    [6.16, 'window', .69], [9.982, 'road', .47], [13.442, 'neighbor', .42],
    [15.132, 'screen', .36], [18.681, 'hands', .57, .24], [21.93, 'hands', .26, .43],
    [23.042, 'window', .68, .71], [26.917, 'screen', .83], [27.92, 'hands', .52],
    [30.18, 'rest', .23], [31.55, 'hands', .49, .93], [33.39, 'hands', .91, .58],
    [34.196, 'window', .96, .27], [36.593, 'neighbor', .82], [39.4, 'screen', .61],
    [41.793, 'road', .37], [45.615, 'hands', .48, .67], [47.967, 'window', .61],
    [50.159, 'neighbor', .69, .47], [53.414, 'screen', .41], [56.234, 'road', .33],
    [58.616, 'rest', .28], [62.447, 'hands', .44, .73], [64.806, 'window', .63],
    [66.938, 'hands', .81, .53], [69.4, 'road', .51], [72.51, 'screen', .35],
    [75.63, 'hands', .51, .79], [78.697, 'window', .63], [80.442, 'hands', .73, .38],
    [82.979, 'window', .84], [86.772, 'screen', .68], [89.917, 'hands', .77, .87],
    [92.116, 'hands', .83, .53], [93.818, 'hands', .77], [95.671, 'window', .71],
    [97.11, 'hands', .61, .64], [99.732, 'screen', .57], [102.931, 'road', .61],
    [103.963, 'hands', .41, .53], [107.31, 'hands', .24], [108.19, 'hands', .51, .89],
    [110.29, 'window', .87, .48], [111.78, 'neighbor', .97], [114.2, 'hands', .92, .31],
    [116.61, 'window', .81], [119.373, 'road', .61], [120.808, 'screen', .49],
    [123.602, 'window', .41], [126.011, 'rest', .21], [129.843, 'hands', .48, .81],
    [132.205, 'road', .61, .37], [134.361, 'neighbor', .79], [135.969, 'window', .67],
    [137.735, 'screen', .51], [140.441, 'hands', .42, .39], [142.817, 'road', .31],
    [146.698, 'hands', .46, .89], [148.987, 'window', .69, .65], [151.161, 'neighbor', .89],
    [153.17, 'hands', .96], [156.61, 'window', .84], [160.2, 'screen', .63],
    [163.47, 'window', .47], [165.83, 'road', .39],
  ],
  expression(m, at) {
    const t = m.time, up = climb(t), ship = surface(t), worried = hold(t, 9.982, 13.442, 29.7, 33.8);
    const dive = hold(t, 18.681, 21.11, 22.713, 24.3) + hold(t, 27.167, 30.39, 31.392, 33.2);
    return {
      smile: .177 * up - .19 * ship - .222 * worried - .17 * dive,
      brow: .237 * up + .31 * ship - .117 * dive, lids: .24 * dive + .103 * worried,
      pitch: at === 'hands' ? -.183 - .071 * ship - .049 * dive : .091 * up - .061 * worried,
      yaw: at === 'hands' ? .083 * m.turn : 0, twist: .144 * m.turn * ship,
      lean: -.033 * dive + .043 * up, tilt: m.turn * (.083 * ship - .068 * up),
    };
  },
  crown: goggles,
  garment: jacket,
  drape(b, f) {
    f.extra(b, 'silk', f.torso, [-.042, .515, -.193], () => {
      for (const d of sides) for (const back of [false, true]) b.grid(scarlet, 6, 14, (u, v, _i, j) => {
        const fold = .007 * cos(10 * u - v) - .018 * sin(v * PI);
        return [(.036 * d - .026) * v + (u - .5) * (.027 + .024 * v),
          -(.081 + .013 * d) * v + d * .021 * (u - .5) * v,
          .009 * d + .005 + fold + .008 * v, .93 - .18 * cos(10 * u - v),
          j === 11 || j === 13 ? ivory : back ? wine : scarlet];
      }, false, !back);
    });
  },
  cuff(b, a) {
    const d = a.side;
    b.on(a.upper, () => shoulder(b, d));
    b.on(a.elbow, () => {
      band(b, cord, -.183, .063, .063, .067);
      band(b, hide, -.183, .064, .064, .043);
      for (const y of [-.197, -.17]) band(b, sand, y, .065, .065, .0041);
      button(b, d * .041, -.184, -.048, .0091);
      band(b, ivory, -.217, .061, .061, .016, 0, .007, 28);
      band(b, lining, -.129, .061, .063, .027, .004);
      band(b, gold, -.122, .062, .064, .0069, .004);
    });
  },
  glove(b, _f, a, s) {
    glove(b, a, s.skin.base, '#d58d74');
  },
  build: glider,
  animate(f, m) {
    const e = f.extras, { item, submarine, periscope } = e;
    const t = m.time, up = climb(t), covers = hatch(t), ship = surface(t);
    const angle = .983 - opening(t), sway = m.ride * m.motion;
    const gust = hold(t, 95.671, 99.732, 103.963, 107.921);
    const bank = .17 * up + .177 * ship + .139 * gust * sin(1.93 * t);
    const pitch = .143 * up - .113 * hold(t, 27.167, 30.19, 31.392, 33.6) - .091 * gust;
    m.emission = .123 + .227 * up + .31 * hold(t, 89.917, 93.818, 97.11, 100.41);
    m.secondEmission = .197 * ship;
    item.position.set(.009 * m.turn * m.ride, .262 - .081 * angle + .131 * m.lift,
      depth(m, .308, .337, .327));
    item.rotation.set(.021 + pitch * sway, m.turn * m.ride * (.093 + .054 * up),
      m.turn * bank * sway + .026 * sway * sin(t * 1.57), 'YXZ');
    e.silk.rotation.set(.067 + .091 * sway * sin(2.11 * t), -.061, -.147 + .111 * sway * sin(t * 1.37));
    for (const d of sides) {
      const k = d < 0 ? 'L' : 'R';
      e['paper' + k].rotation.set(0, d * sweep, d * angle, 'YXZ');
      e['hatch' + k].rotation.set(0, d * sweep, -d * covers * 2.891, 'YXZ');
    }
    submarine.position.y = -.016 + .029 * ship;
    periscope.position.y = .0117 + .014 * hold(t, 84.19, 86.772, 95.671, 97.11);
    periscope.rotation.y = .79 * m.motion * sin((t - 86.772) * 1.29) * hold(t, 85, 87, 95, 96.1);
    for (let j = 0; j < 12; j++) {
      const at = 89.917 + j * .31;
      const glow = .001 + .999 * hold(t, at, at + .491, 97.11 + j * .139, 97.81 + j * .139);
      e['port' + j].scale.set(glow, 1, glow);
    }
  },
  hold(f, m) {
    // Let the hoops hang down even as Rosa bends over the chart.
    for (const d of sides) {
      const hoop = d < 0 ? f.extras.hoopL : f.extras.hoopR;
      hoop.rotation.set(-.91 * f.head.rotation.x + .043 * m.motion * sin(m.time * 3.74 + d),
        d * .781, -.81 * f.head.rotation.z + d * .127, 'ZXY');
    }
  },
  hand: grip,
};
