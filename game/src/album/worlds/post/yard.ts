import type { Builder } from '../../../core/builder';
import { Rng } from '../../../core/math';
import { halos } from '../air';
import { boulder, rod, wire } from '../forms';
import { pigment } from '../pigment';
import { type Pin, type World } from '../world';
import {
  archway,
  desk,
  entry,
  lot,
  point,
  rail,
  sentries,
  slope,
  snowAt,
  yard,
} from './grounds';
import {
  brass,
  cream,
  fir,
  forest,
  gold,
  ice,
  pearl,
  pitch,
  slate,
  warm,
} from './paint';

const sides = [-1, 1];
const onGround = (u: number, d: number, angle = 0) =>
  lot.at(d, u, 1, snowAt(u, d) - snowAt(u, 4), angle);

// Enamel octagons with a little rolled lip each side of the shade.
// A recessed post light is easier on a driver's eyes than a bright globe.
function lantern(b: Builder, l: Builder) {
  for (const [h, y, r, c] of [
    [0.123, 0.065, 0.186, forest],
    [0.05, 0.13, 0.205, brass],
    [0.125, 0.534, 0.244, forest],
    [0.033, 0.487, 0.246, gold],
  ]) {
    b.cyl(r, r, h, c, [0, y, 0], undefined, 8);
  }
  l.cyl(0.186, 0.132, 0.342, warm, [0, 0.304, 0], undefined, 8, 1.41);
  b.cyl(0.068, 0.259, 0.108, slate, [0, 0.631, 0], undefined, 8);
  b.cyl(0.066, 0.251, 0.122, ice, [0, 0.677, 0], undefined, 8);
  b.cyl(0.061, 0.065, 0.157, brass, [0, 0.733, 0], undefined, 8);
  b.ball(0.059, gold, [0, 0.837, 0], 1, 8);
  for (let j = 0; j < 8; j++) {
    const a = (j * Math.PI) / 4,
      x = Math.cos(a),
      z = Math.sin(a);
    rod(
      b,
      [x * 0.143, 0.132, z * 0.143],
      [x * 0.202, 0.48, z * 0.202],
      0.014,
      forest,
      5,
    );
  }
}

function lights(w: World) {
  const piers = sentries.map(u => onGround(u, archway));
  const iron = pigment(w, 'foil');
  w.piece(
    'Post · guiding lamps',
    piers,
    (b, l) => {
      b.box(0.292, 0.49, 0.292, forest, [0, 0.222, 0]);
      for (const [y, r, m] of [
        [0.065, 0.347, fir],
        [0.423, 0.332, brass],
        [0.51, 0.302, pitch],
        [0.614, 0.252, fir],
        [1.81, 0.213, gold],
        [1.918, 0.233, forest],
        [2.04, 0.275, brass],
      ]) {
        b.box(r, 0.07, r, m, [0, y, 0]);
      }
      b.cyl(0.085, 0.122, 1.55, forest, [0, 1.234, 0], undefined, 8);
      b.cyl(0.172, 0.073, 0.157, fir, [0, 1.978, 0], undefined, 8);
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * i) / 4;
        rod(
          b,
          [0.118 * Math.cos(a), 0.62, 0.118 * Math.sin(a)],
          [0.09 * Math.cos(a), 1.81, 0.09 * Math.sin(a)],
          0.012,
          brass,
          6,
        );
      }
      l.cyl(0.109, 0.112, 0.024, 0xffb359, [0, 0.568, 0], undefined, 8);
    },
    { far: 86, pigment: iron },
  );
  const mounts: Pin[] = w.offset(piers, 0, 2.078, 0);
  mounts.push(
    ...sides.map(s => lot.at(slope, entry + s * rail, 0.785, 1.017)),
  );
  w.piece('Post · octagonal sconces', mounts, lantern, {
    far: 108,
    pigment: iron,
  });
  const bases = w.offset(mounts, 0, 0.322, 0);
  halos(w, bases, 0xffb248, 2.64, 2.73, 0.31, undefined, 121);
  halos(w, bases, 0xffe6c8, 0.71, 1.19, 0.37, undefined, 117);
  w.glow(bases.slice(0, 2), 0xffc77a, 5.83, () => 0.37);
  w.glow(bases.slice(2), 0xffc475, 5.12, () => 0.349);
}

function palisade(w: World) {
  const pins: Pin[] = [];
  const divisions = 11;
  const l = 3.46,
    total = yard.end - l;
  for (const u of [yard.left, yard.right]) {
    for (let i = 0; i < divisions; i++)
      pins.push(
        onGround(u, l + (total * (i + 0.5)) / divisions, Math.PI * 0.5),
      );
  }
  for (let i = 0; i < 6; i++)
    pins.push(
      onGround(
        yard.left + ((i + 0.5) * (yard.right - yard.left)) / 6,
        yard.end,
      ),
    );
  w.grade(pins);
  w.piece(
    'Post · winter fence',
    pins,
    b => {
      const length = 2.523;
      for (const y of [0.218, 0.669, 0.901]) {
        b.box(length, 0.081, 0.081, forest, [0, y, 0]);
        if (y > 0.88)
          b.box(length, 0.079, 0.113, ice, [0, y + 0.076, 0]);
      }
      for (let i = -4; i <= 4; i++) {
        const x = (length * i) / 9;
        b.box(0.059, 0.934, 0.058, fir, [x, 0.438, 0]);
        if (i % 2 === 0)
          b.box(
            0.114,
            0.105,
            0.092,
            brass,
            [x, 0.562, 0],
            [0, 0, Math.PI / 4],
          );
      }
      for (const s of sides) {
        const x = s * 1.246;
        b.box(0.142, 1.129, 0.144, forest, [x, 0.46, 0]);
        b.box(0.174, 0.054, 0.174, brass, [x, 0.976, 0]);
        b.ball(1, ice, [x, 1.047, 0], [0.131, 0.102, 0.131], 6);
      }
    },
    { far: 83, cast: false },
  );
}

function drifts(w: World) {
  // Keep scraps of pushed snow, needles and scrub on the far side of
  // the ironwork. The depth of the tracks remains true on this side.
  const rng = new Rng(6121);
  const pieces: Pin[] = [];
  for (const s of sides)
    for (let j = 0; j < 9; j++) {
      const d = 4.7 + 3.2 * j + rng.range(-0.6, 0.6);
      pieces.push(
        lot.at(
          d,
          desk + 8.73 * s,
          [rng.range(0.77, 1.27), rng.range(0.69, 1.37), 0.82],
          -0.08,
          Math.PI / 2 + rng.range(-0.16, 0.16),
        ),
      );
    }
  for (let i = 0; i < 5; i++)
    pieces.push(
      lot.at(
        32.55,
        1.2 + 3.18 * i,
        [1.08, rng.range(0.7, 1.3), 0.96],
        -0.11,
      ),
    );
  w.piece(
    'Post · wind shadows',
    pieces,
    b => {
      boulder(b, ice, [0, -0.129, 0], [2.22, 0.67, 1.41], 243, 13);
      boulder(
        b,
        ice,
        [-1.34, -0.143, -0.125],
        [1.2, 0.83, 1.11],
        951,
        9,
      );
      boulder(
        b,
        ice,
        [0.56, -0.093, 0.24],
        [0.868, 0.41, 0.946],
        721,
        9,
      );
    },
    { far: 126, pigment: pigment(w, 'snow'), cast: false },
  );
}

export function yardLights(w: World) {
  const p = point(desk, 0);
  w.brush.winterStop.value.set(
    p.x,
    p.z,
    entry - desk,
    yard.right - desk,
  );
  lights(w);
  palisade(w);
  drifts(w);
  w.piece(
    'Post · entrance string',
    [onGround(entry, archway)],
    (b, l) => {
      const a = 2.12;
      wire(b, [-a, 2.728, 0], [a, 2.614, 0], 0.012, pitch, 0.349, 24);
      for (let i = -7; i <= 7; i++) {
        const t = i / 8;
        const y = 2.671 - 0.057 * t - 0.349 * (1 - t * t);
        b.cyl(
          0.021,
          0.018,
          0.096,
          fir,
          [a * t, y - 0.035, 0],
          undefined,
          6,
        );
        l.ball(
          0.034,
          i % 5 ? pearl : cream,
          [a * t, y - 0.096, 0],
          [1, 1.45, 1],
          7,
          1.14,
        );
      }
    },
    { far: 77, cast: false },
  );
}
