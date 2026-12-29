import { BufferAttribute, type SkinnedMesh } from 'three';
import { smooth } from '../../core/math';
import type { Figure } from '../../passengers/figure';
import { sides, tau, type Sculpt, type Point } from '../../passengers/sculpt';
import { band, glint, hand } from '../../passengers/tailor';
import { curl, depth, grasp } from './acting';
import { shawl, turnback } from './needles';
import type { Moment, Part } from './part';

const { sin, cos, PI } = Math;
const navy = '#193350', glass = '#5c9fc3', ice = '#98edf1', white = '#e2f7ff', green = '#6bba5b';
const mint = '#33d2aa', moss = '#337150', lead = '#424b60', snow = '#c9d8dc', spruce = '#183633';
const growth = (t: number) => .073 + .239 * smooth(24.19, 43.79, t) + .689 * smooth(51.61, 71.83, t);
const open = (t: number) => .531 * smooth(62.81, 74.31, t) + .461 * smooth(117.39, 133.11, t);
const frost = (t: number) => smooth(99.81, 107.79, t);

// A wash of frost runs up the backs of both gloves. Measure in the
// hand's own coordinates so every fissure follows the moving knuckles.
// Recolour just their two ranges for eight seconds. Seeks use the dry
// cloth as their source, and playback needs no special shader variant.
function winter(f: Figure, skin: SkinnedMesh) {
  const { position, skinIndex, color, finish } = skin.geometry.attributes;
  if (!(color instanceof BufferAttribute) || !(finish instanceof BufferAttribute))
    throw new Error('The gloves need their own knit and dye attributes');
  const patches = f.sleeves.map(arm => {
    const wrist = skin.skeleton.bones.indexOf(arm.wrist);
    const points = [];
    for (let i = 0; i < skinIndex.count; i++) {
      if (skinIndex.getX(i) !== wrist) continue;
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
      const grain = cos(x * 217 + z * 167 + y * 137) * sin(z * 93 - y * 69);
      const vein = 1 - Math.min(1, Math.abs(grain) * 4.1);
      const start = .119 + .599 * smooth(-.119, -.031, y) + .043 * grain;
      points.push({
        i, start, r: color.getX(i), g: color.getY(i), b: color.getZ(i),
        gloss: finish.getX(i), shine: finish.getY(i), nap: finish.getZ(i),
        red: .077 + .21 * vein, green: .371 + .29 * vein + .079 * grain, blue: .67 + .29 * vein,
      });
    }
    return points;
  });
  let previous = 0;
  return (m: Moment) => {
    const amount = frost(m.time);
    if (amount === previous) return;
    previous = amount;
    color.clearUpdateRanges();
    finish.clearUpdateRanges();
    for (const points of patches) {
      for (const p of points) {
        const k = smooth(p.start, p.start + .231, amount), l = 1 - k;
        color.setXYZ(p.i, p.r * l + p.red * k, p.g * l + p.green * k, p.b * l + p.blue * k);
        finish.setXYZ(p.i, p.gloss * l + .669 * k, p.shine * l + .191 * k, p.nap * l + .143 * k);
      }
      const first = points[0].i, count = points[points.length - 1].i - first + 1;
      color.addUpdateRange(first * 3, count * 3);
      finish.addUpdateRange(first * 3, count * 3);
    }
    color.needsUpdate = finish.needsUpdate = true;
  };
}

function shoot(b: Sculpt) {
  const stalk = (t: number): Point => {
    const u = t < .63 ? t / .63 : (t - .63) / .37, v = 1 - u;
    const cubic = (a: number, b: number, c: number, d: number) =>
      (v ** 3 * a + 3 * v * v * u * b + 3 * v * u * u * c + u ** 3 * d) * .0091;
    return [
      t < .63 ? cubic(-.13, -.39, -6.071, -1.319) : cubic(-1.319, 1.473, 3.897, 3.739),
      t < .63 ? cubic(0, 4.19, 14.19, 14.19) : cubic(14.19, 14.19, 13.913, 11.17),
      .006643 * t,
    ];
  };
  b.stroke(green, Array.from({length: 39}, (_, i) => [...stalk(i / 38), .0037 - i * .000051]), 41, 8);
  b.light(.49, () => b.stroke(mint, Array.from({length: 39}, (_, i) => {
    const [x, y, z] = stalk(i / 38);
    return [x, y, z + .0031 - i * .000041, .00061];
  }), 41, 5));
  b.bead(moss, stalk(1), [.007, .011, .007], 9);
  for (let j = 0; j < 6; j++) {
    const a = j * tau / 6;
    b.place([0, 0, 0], [0, a, 0], () => {
      for (const reverse of [false, true]) b.grid(j % 2 ? green : moss, 5, 15, (u, t) => {
        const x = 2 * u - 1, w = sin(t * PI);
        return [.011 * x * w, t * (.053 + .013 * (j % 3)) + .0061 * w,
          -.053 * t * t - .003 * w * x * x, .73 + .19 * t + .21 * cos(x * 4.76)];
      }, false, reverse);
    });
  }
}

function tepal(b: Sculpt) {
  const cut = (u: number, t: number): Point => {
    const x = (u * 2 - 1) * sin(PI * t) ** .619;
    return [.0134 * x, -.0574 * t + .0036 * x * x, .0103 * sin(PI * t) + .0052 * t - .0061 * x * x];
  };
  b.light(.37, () => {
    for (const reverse of [false, true]) b.grid(white, 13, 17, (u, v, i, j) => [
      ...cut(u, v), .737 + .216 * v + .109 * sin(u * PI),
      j >= 13 && j <= 15 && Math.abs(i - 6) <= 15 - j ? moss : white,
    ], false, reverse);
  });
  for (const k of [.217, .51, .79]) b.stroke(k === .51 ? ice : snow,
    Array.from({length: 15}, (_, i) => [...cut(k, i / 14), .00043]), 15, 4);
}

export const gardener: Part = {
  name: 'Silas Winter',
  // Keep the burst of frost above the flower in shot from the near window.
  closeup: { lift: .047 },
  seed: 1478,
  lamp: ice,
  paint: winter,
  style: {
    scale: 1.043, head: [.781, .829, .801], breadth: .973, hunch: .071, seed: 3.378,
    skin: {
      base: '#8a523a', flush: '#8d4432', crease: '#4d2922', lips: '#71332f', hair: '#81818b',
      iris: '#795e46', jaw: 1.097, aperture: .373, arch: -.171, slant: -.097, smile: .009,
      nose: .049, noseTip: -.029, mature: true, brow: .0119, detail: true,
    },
    cut: 'cropped', shine: '#e0d4c5', outfit: 'parka',
    wool: spruce, trim: navy, cloth: glass, trousers: '#352f3d', leather: '#56342d',
  },
  score: [
    [0, 'road'], [5.31, 'screen', .11], [9.71, 'window', .23], [14.31, 'hands', .41],
    [17.37, 'neighbor', .47], [19.51, 'screen', .31], [24.19, 'hands', .43],
    [27.41, 'window', .51], [31.73, 'road', .47], [36.11, 'hands', .61],
    [39.33, 'screen', .57], [43.79, 'window', .49], [48.91, 'rest', .21],
    [51.61, 'hands', .49], [55.31, 'screen', .47], [59.71, 'window', .53],
    [62.81, 'hands', .67], [65.79, 'neighbor', .71], [68.11, 'window', .81],
    [71.83, 'hands', .89], [74.31, 'screen', .71], [78.71, 'road', .57],
    [83.11, 'window', .51], [87.41, 'hands', .41], [91.31, 'rest', .21],
    [94.53, 'screen', .27], [98.71, 'hands', .49], [101.31, 'window', .57],
    [103.47, 'hands', .71], [105.77, 'neighbor', .76], [107.79, 'window', .69],
    [111.31, 'road', .49], [114.11, 'screen', .57], [117.39, 'hands', .67],
    [121.11, 'window', .81], [125.79, 'neighbor', .83], [128.31, 'hands', .87],
    [131.09, 'screen', .77], [133.11, 'window', .89], [137.43, 'hands', .91],
    [141.17, 'road', .71], [145.71, 'screen', .61], [150.21, 'window', .49],
    [155.17, 'rest', .27], [158.51, 'hands', .43], [161.81, 'window', .59],
    [166.31, 'screen', .67], [171.11, 'neighbor', .79], [173.37, 'hands', .81],
    [176.39, 'road', .61], [181.19, 'window', .53], [186.57, 'screen', .41],
    [190.91, 'hands', .37], [194.61, 'neighbor', .31], [197.31, 'window', .27],
    [201.09, 'road', .11], [205.47, 'rest'],
  ],
  expression(m, at) {
    const cold = frost(m.time), bloom = open(m.time);
    const startled = cold * (1 - smooth(107.79, 116.31, m.time));
    return {
      lean: -.019 * bloom + .037 * startled, pitch: at === 'hands' ? .103 * bloom : -.061 * startled,
      tilt: .057 * bloom, smile: .23 * bloom - .39 * startled, lids: .091 * cold, brow: .37 * startled,
    };
  },
  garment(b, m) {
    m.panel(navy, [[-.067, -.153, .153], [.147, -.137, .137], [.49, -.171, .171]]);
    for (const d of sides) {
      const row = [[.061, -.067], [.067, .071], [.071, .151], [.081, .233], [.089, .336], [.096, .411], [.101, .497]];
      m.panel(lead, row.map(([x, y]) => [y, d * (x - .029), d * (x + .029)]), .013);
      m.seam(white, row.map(([x, y]) => [d * x, y]), .0031, .019);
      m.seam(ice, row.map(([x, y]) => [d * (x + .017), y]), .0021, .019);
      for (let i = 0; i < 5; i++) {
        m.stud(d * .031, .039 + .081 * i, .0093, glass);
        m.seam(spruce, [[0, .037 + .081 * i], [d * .031, .039 + .081 * i]], .007, .017);
      }
    }
    shawl(b, [navy, lead, glass], .187);
  },
  crown(b) {
    // A short fisherman's watch cap with a line of pale purl stitches.
    b.loft(navy, [[.107, .207, .221], [.131, .211, .221], [.181, .211, .193],
      [.24, .171, .15], [.273, .093, .081], [.273, 0, 0]], 29);
    b.loft(spruce, [[.107, .149, .139], [.092, .203, .211], [.097, .217, .224],
      [.11, .22, .227], [.147, .22, .227], [.161, .213, .217], [.167, .19, .19]], 35);
    b.place([0, 0, 0], [0, 0, 0], () => {
      for (let i = 0; i < 42; i++) b.place([0, .127, 0], [0, tau * i / 42, .011], () =>
        b.stroke(i % 2 ? snow : glass, [[-.0071, .011, -.226, .0027], [0, -.006, -.227, .0031],
          [.0071, .011, -.226, .0027]], 5, 5));
    }, [.9692, 1, 1]);
  },
  glove(b, _f, a) {
    hand(b, a.side, lead, false, a.palmScale, false, a.thumb, a.fingers, undefined, a.index);
  },
  cuff(b, a) {
    turnback(b, a, spruce, glint);
    b.on(a.elbow, () => band(b, lead, -.127, .063, .063, .059));
  },
  build(b, f, item) {
    b.grid(snow, 47, 31, (u, v, i, j) => {
      const a = tau * u, r = sin(v * PI), y = -.033 * cos(v * PI);
      const crystal = sin(j * 31.117 + i * 7.79) * cos(j * 17.413 + i * 23.109);
      const rough = smooth(.009, .037, y) * (.006 + .0073 * crystal) * smooth(.001, .117, r);
      return [.073 * r * sin(a), y + rough, -.052 * r * cos(a), .81 + .17 * v + .143 * crystal,
        y > .017 && crystal > -.31 ? white : crystal < -.71 ? ice : snow];
    }, true);
    const flower = f.extra(b, 'bloom', item, [-.0071, .037, .0131], () => shoot(b));
    for (let i = 0; i < 6; i++) f.extra(b, 'tepal' + i, flower, [.03402, .101647, .006643], () => tepal(b));
    f.extra(b, 'spark', flower, [.03402, .107, .011], () => {});
    f.extra(b, 'rays', item, [0, .097, -.034], () => b.light(.93, () => {
      for (let i = 0; i < 40; i++) {
        const a = i * tau / 40, x = sin(a), y = cos(a);
        const r = .073 + .019 * sin(i * 2.739);
        b.stroke(ice, [[.051 * x, .051 * y, 0, .00041], [r * x, r * y, 0, .00065]], 3, 4);
        b.bead(white, [r * x, r * y, 0], .00141, 6);
      }
    }));
  },
  animate(f, m) {
    const { item, bloom, rays } = f.extras;
    const t = m.time, grow = growth(t), flower = open(t);
    m.emission = .113 + .239 * grow + .143 * frost(t);
    item.position.set(-.003 * m.turn * m.ride, .261 + .127 * m.lift, depth(m, .263, .331, .304));
    item.rotation.set(-.09, -.171 * m.turn * m.ride, .03 * sin(.763 * t) * m.motion);
    const facing = -.601 * m.turn * m.ride;
    bloom.rotation.set(.053 * m.motion * sin(.691 * t), facing, .041 * m.motion * sin(.47 * t));
    bloom.scale.setScalar(grow);
    for (let j = 0; j < 6; j++) {
      const petal = f.extras['tepal' + j];
      petal.rotation.set(-.117 - flower * (j % 2 ? .661 : .371) + .03 * m.motion * cos(.91 * t + j),
        tau * j / 6, .073, 'YXZ');
      petal.scale.setScalar(j % 2 ? 1 : .67);
    }
    rays.rotation.set(.017, facing, .027 * t * m.motion, 'YXZ');
    rays.scale.setScalar(Math.max(.001, flower));
  },
  hand(a, item, m) {
    const d = a.side, size = a.palmScale ?? 1;
    grasp(a, item, [d * .0573, -.0267, 0], [-d * .032 * size, -.058 * size, 0],
      [.917 + .011 * m.lift, d * .428, -d * 1.257], [d * .187, -1, .071]);
    curl(a, .283, .723, .009);
  },
};
