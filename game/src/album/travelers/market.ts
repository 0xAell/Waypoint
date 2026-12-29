import { Vector3, type Bone } from 'three';
import { reach } from '../../company/hands';
import { smooth } from '../../core/math';
import { sides, tau, type Sculpt } from '../../passengers/sculpt';
import { band, gold, glint } from '../../passengers/tailor';
import { curl } from './acting';
import { turnback } from './needles';
import type { Part } from './part';

const { sin, cos, PI } = Math;
const raincoat = '#f1a62d', yolk = '#ffbe4b', spice = '#b65329', apron = '#15434a', sash = '#1a213c';
const lagoon = '#28958d', porcelain = '#fff2d2', melon = '#e35f66', sea = '#0c323d', aqua = '#9ef4d3';
const fur = '#261d30', black = '#191322', silver = '#58465a', cream = '#eed5ad', nose = '#e99487';
const eye = '#68f7ce', pupil = '#161120';
const rain = (t: number) => smooth(62.47, 93.53, t) * (1 - smooth(127.31, 163.51, t));
const train = (t: number) => smooth(166.31, 181.71, t);
const flash = (t: number) => smooth(103.13, 104.67, t) * (1 - smooth(105.61, 111.91, t));
const lantern = (t: number) => smooth(50.66, 60.93, t) * (1 - .67 * smooth(118.4, 128.79, t)) +
  .67 * smooth(145.11, 164.14, t);
const scratch = new Vector3();
const downward = new Vector3(0, -1, 0);

function stretch(leg: Bone, paw: Bone) {
  leg.scale.y = scratch.subVectors(paw.position, leg.position).length() / .065;
  leg.quaternion.setFromUnitVectors(downward, scratch.normalize());
}

function kitten(b: Sculpt) {
  b.loft(fur, [
    [-.046, .014, .023], [-.042, .036, .037], [-.031, .052, .044], [-.017, .059, .05],
    [.002, .058, .053], [.023, .054, .047], [.043, .042, .037], [.056, .024, .022], [.059, 0, 0],
  ], 27, (p, a, j) => {
    p[2] += .003 * cos(a * 4 + j * .16);
    p[3] = .89 + .093 * cos(a * 11);
  });
  b.bead(cream, [0, -.032, -.038], [.024, .015, .018], 13);
  b.grid(cream, 7, 11, (u, v) => {
    const x = (u - .5) * (.021 - .019 * v);
    return [x, -.018 + .032 * v, -.055 + .003 * v + .001 * cos(tau * u)];
  });
  for (const d of sides) {
    b.bead(cream, [d * .014, -.023, -.047], [.021, .014, .015], 12);
    b.stroke(black, [[0, -.026, -.059, .0006], [d * .006, -.03, -.058, .0009],
      [d * .014, -.027, -.059, .0007]], 7, 4);
    for (let i = 0; i < 4; i++) {
      const y = -.028 + .004 * i;
      b.stroke(cream, [[d * .02, y, -.06, .00071], [d * .051, y + .002, -.061, .00059],
        [d * .086, y - .016 + .009 * i, -.051, .00019]], 8, 4);
      b.bead(ink, [d * (.017 + .002 * (i % 2)), y, -.0618], .00079, 5);
    }
    b.stroke(black, [[d * .009, .007, -.051, .0016], [d * .022, .0031, -.051, .0014],
      [d * .039, .009, -.041, .0014]], 7, 4);
    for (let j = 0; j < 3; j++) {
      const y = .018 - .009 * j;
      b.stroke(silver, [[d * .039, y, -.032, .0005], [d * .052, y + .005, -.023, .0027],
        [d * .057, y + .009, -.009, .0005]], 6, 4);
    }
  }
  b.bead(nose, [0, -.015, -.06], [.009, .0061, .0057], 10);
  b.bead('#fff1cc', [-.003, -.013, -.064], .0018, 5);
  b.stroke(ink, [[0, -.019, -.061, .00094], [0, -.026, -.06, .00073]], 3, 4);
}
const ink = '#743738';

function ear(b: Sculpt, d: number) {
  b.loft(fur, [[-.008, .022, .017], [.007, .024, .019, .003, d * .002],
    [.027, .017, .013, .009, d * .01], [.048, .007, .007, .015, d * .02],
    [.054, 0, 0, .019, d * .023]], 14);
  b.grid(nose, 5, 9, (u, v) => {
    const r = .016 * (1 - v);
    return [d * (.001 + .019 * v) + r * (2 * u - 1), .002 + .042 * v,
      -.019 + .021 * v + .009 * (u - .5) ** 2, .82 + .21 * sin(PI * v)];
  });
  for (let i = 0; i < 6; i++) b.stroke(i % 3 === 0 ? cream : silver, [
    [d * -.011, .001 + .002 * i, -.017, .0015], [d * (.009 - i * .003), .004 + i * .004, -.018, .00031]], 4, 4);
}

function carrier(b: Sculpt) {
  b.loft(apron, [[-.067, .01, .013], [-.065, .083, .059], [-.051, .103, .073],
    [.035, .109, .074], [.057, .112, .078], [.059, .105, .069], [.031, .096, .062]], 31);
  b.grid(lagoon, 48, 11, (u, v, i, j) => {
    const a = tau * u;
    const r = .972 + .055 * v + .007 * cos(6 * a + 2 * v);
    return [.108 * r * sin(a), -.055 + .105 * v, -.075 * r * cos(a), .78 + .24 * v,
      i % 12 < 2 ? sash : j === 2 || j === 8 ? glint : i % 2 || j % 3 ? apron : lagoon];
  }, true);
  band(b, sash, -.058, .101, .073, .009, 0, .005, 23);
  band(b, yolk, .053, .112, .079, .011, 0, .004, 29);
  // The loaf of towel turns over the lip and supports the two front paws.
  b.bead(porcelain, [0, .046, 0], [.107, .024, .077], 23);
  for (const d of sides) {
    b.bead('#f4c48c', [d * .074, .057, -.018], [.033, .018, .049], 12);
    b.stroke(sea, [[d * .071, .059, -.058, .005], [d * .062, -.027, -.077, .007],
      [d * .011, -.033, -.081, .008]], 12, 6);
    b.bead(gold, [d * .065, .011, -.069], [.0067, .0078, .0056], 7);
  }
  b.bead(melon, [0, -.032, -.081], [.029, .013, .008], 11);
  b.bead(melon, [-.028, -.032, -.081], [.014, .016, .005], 9);
  b.bead(porcelain, [.015, -.029, -.088], .0048, 6);
  b.bead(ink, [.015, -.029, -.091], .0027, 5);
}

function bowl(b: Sculpt) {
  b.bead(porcelain, [0, 0, 0], [.044, .032, .006], 11);
  b.box(apron, [0, .023, -.003], [.096, .047, .013]);
  b.stroke(melon, [[-.044, .003, -.011, .0041], [0, -.001, -.013, .004],
    [.044, .003, -.011, .0041]], 6, 4);
  for (let i = 0; i < 3; i++) {
    const x = -.018 + i * .018;
    b.stroke(aqua, [[x, .011, -.013, .0019], [x - .004, .026, -.013, .0028],
      [x + .003, .039, -.013, .0011]], 7, 4);
  }
}

export const cook: Part = {
  name: 'Rui Shore',
  reachRate: 3.47,
  seed: 25209,
  lamp: '#8cead7',
  style: {
    scale: .991, head: [.771, .8, .791], breadth: .964, hunch: .064, seed: 5.682,
    skin: {
      base: '#cf8756', flush: '#cb6734', crease: '#793524', lips: '#954632', hair: '#231e2b',
      iris: '#654036', jaw: 1.031, aperture: .326, slant: .076, arch: .011, smile: .007,
      nose: .038, noseTip: -.038, brow: .0117, detail: true, mature: true, beard: .17,
    },
    cut: 'part', shine: '#675266', outfit: 'parka',
    wool: raincoat, trim: spice, cloth: apron, trousers: sash, leather: '#412933',
  },
  score: [
    [0, 'window'], [4.63, 'hands', .32, .51], [6.71, 'screen', .13], [10.28, 'hands', .66, .91],
    [13.39, 'neighbor', .72, .61], [15.34, 'window', .61], [19.31, 'screen', .22],
    [24.1, 'hands', .52, .87], [27.27, 'road', .39], [30.46, 'window', .59],
    [34.84, 'screen', .19], [38.57, 'neighbor', .63, .37], [41.13, 'road', .31],
    [44.36, 'window', .23], [48.06, 'hands', .74, .78], [50.71, 'screen', .31],
    [55.39, 'window', .67], [58.18, 'hands', .89, .92], [61.56, 'neighbor', .86, .53],
    [63.41, 'road', .62], [66.83, 'window', .33], [71.21, 'screen', .24],
    [75.42, 'hands', .62, .81], [79.79, 'window', .49], [83.63, 'screen', .14],
    [88.17, 'road', .31], [90.94, 'hands', .66, .88], [93.61, 'rest', .52, .79],
    [96.06, 'window', .41], [100.81, 'screen', .27], [103.13, 'window', .56],
    [105.63, 'hands', .71, 1], [109.57, 'neighbor', .54, .79], [111.92, 'window', .46, .51],
    [115.49, 'screen', .17], [119.33, 'rest', .06], [121.62, 'hands', .56, .57],
    [124.06, 'road', .43], [127.44, 'window', .59], [131.49, 'screen', .21],
    [135.27, 'neighbor', .53], [137.47, 'hands', .68, .46], [140.02, 'hands', .84, 1],
    [143.06, 'screen', .46, .43], [147.38, 'window', .58], [151.57, 'hands', .62, .91],
    [155.33, 'screen', .39], [159.94, 'window', .72], [164.12, 'road', .54],
    [166.32, 'window', .69], [170.04, 'hands', .86, .49], [172.31, 'screen', .52],
    [176.14, 'road', .64], [178.21, 'window', .74], [181.71, 'hands', .92, .21],
    [183.77, 'neighbor', .94], [186.11, 'window', .86], [189.91, 'screen', .51],
    [193.24, 'hands', .97, .72], [196.83, 'window', .84], [200.68, 'screen', .58],
    [204.79, 'road', .39], [207.34, 'window', .63], [211.37, 'hands', .91, .79],
    [214.52, 'neighbor', .81, .34], [216.61, 'screen', .57], [220.89, 'window', .73],
    [224.94, 'rest', .32], [226.93, 'hands', .68, 1], [230.48, 'screen', .34],
    [234.71, 'window', .56], [239.18, 'hands', .33, .91], [242.33, 'window', .27], [245.84, 'road'],
  ],
  expression(m, at) {
    const shower = rain(m.time), arc = train(m.time), startle = flash(m.time);
    return { tilt: -.048 * shower + .071 * m.touch, brow: .35 * startle,
      pitch: at === 'hands' ? .147 + .051 * m.lift : .058 * arc,
      lids: .09 * shower + .34 * startle, smile: .21 * m.touch + .17 * arc - .173 * shower };
  },
  garment(b, m) {
    m.panel(apron, [[-.073, -.154, .154], [.187, -.135, .135], [.331, -.092, .092], [.471, -.117, .117]]);
    for (const d of sides) {
      m.panel(yolk, [[.221, d * .091, d * .143], [.391, d * .109, d * .162],
        [.489, d * .077, d * .171], [.547, d * .049, d * .128]], .008);
      m.seam(spice, [[d * .091, .22], [d * .113, .39], [d * .071, .497]], .005, .019);
      m.seam(lagoon, [[d * .11, -.06], [d * .086, .187], [d * .076, .316], [d * .09, .525]], .0068, .015);
      for (let j = 0; j < 4; j++) m.stud(d * (.137 + .007 * cos(j * 2.09)), .217 + .061 * j, .0067, sash);
      for (let j = 0; j < 6; j++) {
        const x = d * (.143 + .019 * sin(j * 2.47)), y = .257 + .037 * j;
        b.bead(glint, [x, y, m.front(x, y, .017)], [.0027, .007, .0034], 6);
      }
    }
    b.place([0, .376, m.front(0, .376, .018)], [.027, 0, 0], () => bowl(b));
    b.loft(apron, [[.494, .142, .123], [.527, .163, .142], [.568, .157, .123], [.601, .114, .099],
      [.594, .079, .078]], 21);
    band(b, lagoon, .579, .15, .119, .011);
    band(b, porcelain, .591, .131, .109, .006);
  },
  cuff(b, a) {
    const d = a.side;
    turnback(b, a, apron, aqua);
    b.on(a.upper, () => {
      band(b, spice, -.156, .074, .075, .019, 0, .005, 17);
      band(b, porcelain, -.136, .075, .078, .009, 0, .004, 17);
      b.place([d * .069, -.082, .008], [0, -d * .5 * PI, .16 * d], () => bowl(b), [.81, .81, .81]);
    });
    b.on(a.elbow, () => {
      for (let i = 0; i < 7; i++) {
        const a = i * 1.26 + .413, y = -.036 - .014 * i;
        b.bead(glint, [.063 * sin(a), y, -.063 * cos(a)], [.003, .006, .003], 5);
      }
    });
  },
  crown(b) {
    b.place([0, .078, .014], [.104, 0, -.071], () => {
      b.grid(apron, 64, 8, (u, v, i, j) => {
        const a = u * tau, r = 1 + .011 * sin(9 * a + v * 2.47);
        return [.201 * r * sin(a), .056 * (v - .5), -.218 * r * cos(a),
          .87 + .13 * v, j === 1 || j === 7 || i % 4 === 0 && j === 4 ? aqua : apron];
      }, true);
      for (const d of sides) {
        b.bead(apron, [.118 + d * .017, .014 * d, .177], [.047, .026, .036], 9, d * .54);
        b.stroke(apron, [[.111, 0, .179, .02], [.142, -.067, .196, .021],
          [.143 + d * .024, -.136 - d * .027, .188, .011]], 8, 5, .33);
      }
      b.bead(porcelain, [0, 0, -.218], [.022, .022, .003], 13);
      b.bead(melon, [0, 0, -.223], [.011, .012, .002], 10);
    });
  },
  build(b, f, item) {
    kitten(b);
    for (const d of sides) f.extra(b, d < 0 ? 'earL' : 'earR', item, [d * .034, .035, 0], () => ear(b, d));
    const eyes = f.extra(b, 'eyes', item, [0, .0061, -.047], () => {
      for (const d of sides) {
        b.bead(black, [d * .023, 0, .001], [.018, .0152, .007], 16);
        b.light(.29, () => b.bead(eye, [d * .023, 0, -.0031], [.0154, .0128, .0066], 16));
      }
    });
    f.extra(b, 'pupils', eyes, [0, 0, 0], () => {
      for (const d of sides) {
        b.bead(pupil, [d * .023, 0, -.008], [.0062, .0128, .0042], 9);
        b.light(1.23, () => {
          b.bead(porcelain, [d * .023 - .0031, .0053, -.0113], .0028, 7);
          b.bead(aqua, [d * .023 + .0039, -.0068, -.0109], .0013, 6);
        });
      }
    });
    const tote = f.extra(b, 'carrier', f.torso, [0, .22, -.282], () => carrier(b));
    f.extra(b, 'bib', tote, [0, .053, 0], () => {
      b.bead(fur, [0, .023, .004], [.069, .078, .056], 18);
      b.bead(cream, [0, .034, -.031], [.041, .052, .032], 15);
    });
    for (const d of sides) {
      f.extra(b, d < 0 ? 'foreL' : 'foreR', tote, [d * .041, .1, -.026], () => {
        b.loft(fur, [[-.064, .011, .014], [-.045, .015, .016], [-.013, .02, .019], [.007, .017, .017]], 12);
        band(b, cream, -.063, .014, .015, .016, 0, .004, 12);
      });
      f.extra(b, d < 0 ? 'pawL' : 'pawR', tote, [d * .046, .072, -.07], () => {
        b.bead(cream, [0, 0, 0], [.019, .016, .024], 12);
        for (let j = -1; j <= 1; j++) {
          b.bead(cream, [j * .009, .001, -.014], [.0074, .0096, .011], 8);
          b.bead(nose, [j * .009, -.006, -.017], [.0049, .0041, .0057], 7);
        }
      });
    }
    const tail = f.extra(b, 'tailRoot', tote, [.026, .056, .056], () => {
      b.stroke(fur, [[0, 0, 0, .016], [.021, .036, .003, .016], [.046, .052, .011, .015],
        [.062, .089, .009, .014]], 13, 8);
    });
    f.extra(b, 'tailTip', tail, [.062, .089, .009], () => {
      b.stroke(fur, [[0, 0, 0, .014], [-.003, .032, 0, .014], [-.027, .046, 0, .012],
        [-.043, .041, 0, .012]], 9, 7);
      b.stroke(cream, [[-.038, .043, 0, .0122], [-.049, .034, 0, .011],
        [-.051, .023, 0, .009], [-.05, .019, 0, .001]], 7, 7);
    });
  },
  animate(f, m) {
    const { carrier, item, bib, earL, earR, foreL, foreR, pawL, pawR, eyes, pupils, tailRoot, tailTip } = f.extras;
    const t = m.time, shock = flash(t), shower = rain(t), arc = train(t);
    const lift = m.lift, pet = m.touch, step = m.motion;
    const swing = step * sin(t * 1.51);
    const flick = sin(t * 2.76) * smooth(.3, .87, sin(t * .867)) * step;
    const high = arc * (.679 + .289 * cos(.62 * t) * step);
    m.emission = .051 + .094 * lantern(t);
    carrier.position.set(-m.turn * (.011 + .016 * lift), .222 + .111 * lift, -.274 - .037 * lift + m.tuck);
    carrier.rotation.set(-.052, .151 * m.turn * m.ride, .023 * swing);
    const rise = .036 * high - .029 * shock;
    bib.position.y = .054 + .11 * rise;
    bib.rotation.y = .37 * m.turn * m.ride;
    bib.scale.y = .851 + 8 * rise + .031 * swing;
    scratch.set(-.016 * m.ride * m.turn + .004 * swing, .132 + rise + .003 * swing, -.012);
    item.position.copy(scratch.applyQuaternion(carrier.quaternion).add(carrier.position));
    item.rotation.set(.113 + .493 * high - .093 * shower - .17 * shock + .054 * swing,
      m.turn * (.44 + m.ride * (.55 + .42 * arc + .16 * sin(.47 * t) * step)),
      .051 * m.turn - .183 * pet + .063 * step * sin(t * .703));
    earL.rotation.set(-.064 - .49 * shock, -.293, .073 + .61 * shock + .139 * flick);
    earR.rotation.set(-.113 - .54 * shock, .271, -.092 - .58 * shock - .21 * pet - .198 * flick);
    const blink = smooth(.984, 1, cos(1.287 * t + 2.48 + .251 * cos(2.3 * t)));
    eyes.scale.y = Math.max(.028, (1 - blink) * (1 - .903 * shock) * (1 - .339 * pet));
    eyes.scale.z = .18 + .82 * eyes.scale.y;
    eyes.position.z = -.04 - .007 * eyes.scale.y;
    pupils.position.set(-.0017 * swing, .001 * high, 0);
    for (const d of sides) {
      const paw = d < 0 ? pawL : pawR;
      const reach = d === -m.turn ? high : 0;
      paw.position.set(d * (.046 + .023 * reach), .071 + .068 * reach + .003 * sin(2.54 * t) * pet,
        -.079 - .036 * reach);
      paw.rotation.x = .047 + .76 * reach;
    }
    foreL.position.y = foreR.position.y = .094 + .497 * rise;
    stretch(foreL, pawL);
    stretch(foreR, pawR);
    tailRoot.rotation.set(-.18 - .066 * swing, .33 + .34 * pet, -.163 - .246 * pet + .14 * swing);
    tailTip.rotation.set(-.117 * swing, .18 * swing, .258 * sin(t * 1.13) * step + .54 * arc + .26 * flick);
  },
  hand(a, item, m, { carrier }) {
    const d = a.side, size = a.palmScale ?? 1;
    const pet = d > 0 ? m.touch : 0;
    const up = smooth(.04, .87, pet), stroke = smooth(.61, .947, pet);
    const rise = item.position.y - carrier.position.y - .132;
    reach(a, carrier, [d * (.128 + .013 * sin(PI * up) - .083 * stroke), -.016 + (.137 + rise) * up, -.021 * stroke],
      [-d * .031 * size, -.054 * size, 0], [1.764 + .233 * m.lift + .631 * up, d * .29, d * .134], .081);
    curl(a, .52 - .301 * up, .389 - .35 * up, .136);
  },
};
