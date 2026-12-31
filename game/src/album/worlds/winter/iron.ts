import type { Builder } from '../../../core/builder';
import { halos } from '../air';
import { pigment } from '../pigment';
import { rod, wire } from '../forms';
import { brass, fir, forest, gold, ice, pearl, pitch, slate, tea, warm } from '../post/paint';
import type { V, World } from '../world';
import { atGarden, radius, reach } from './veranda';

const sides = [-1, 1] as const;
export const bulbY = 5.13,
  top = 4.69;

function standard(b: Builder, l: Builder) {
  // Flared foot, octagonal stem and a gilded snow hood. The fillets
  // continue the profile of the first two lamps outside the post office.
  b.cyl(0.171, 0.193, 0.921, forest, [0, 0.452, 0], undefined, 8);
  b.cyl(0.083, 0.132, 3.86, fir, [0, 2.747, 0], undefined, 8);
  for (const [y, r, h, tint] of [
    [0.067, 0.218, 0.116, slate],
    [0.141, 0.213, 0.038, gold],
    [0.751, 0.186, 0.093, forest],
    [0.861, 0.198, 0.106, brass],
    [0.956, 0.157, 0.082, forest],
    [1.716, 0.143, 0.052, brass],
    [4.083, 0.121, 0.065, gold],
    [4.51, 0.155, 0.059, brass],
    [4.64, 0.206, 0.177, forest],
    [4.777, 0.29, 0.055, gold],
    [5.465, 0.354, 0.091, brass],
    [5.526, 0.398, 0.079, forest],
  ])
    b.cyl(r, r, h, tint, [0, y, 0], undefined, 8);
  l.cyl(0.304, 0.211, 0.648, warm, [0, bulbY, 0], undefined, 8, 2.46);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      c = Math.cos(a),
      s = Math.sin(a);
    rod(b, [0.229 * c, 4.774, 0.229 * s], [0.328 * c, 5.454, 0.328 * s], 0.018, pitch, 5);
    b.box(0.037, 1.267, 0.032, brass, [0.114 * c, 2.956, 0.114 * s]);
  }
  b.cyl(0.12, 0.461, 0.251, forest, [0, 5.663, 0], undefined, 8);
  b.cyl(0.123, 0.473, 0.267, ice, [0, 5.723, 0], undefined, 8);
  b.cyl(0.046, 0.092, 0.286, brass, [0, 5.911, 0], undefined, 8);
  b.ball(0.091, gold, [0, 6.077, 0], 1, 8);
}

function edges(b: Builder, l: Builder) {
  // There is enough open rail between the posts to see the skaters
  // from an ordinary sitting height. Leave frost on the outer edge,
  // polished wood where the spectators' hands wear it away.
  for (let side = 0; side < 4; side++) {
    const sign = side % 2 ? -1 : 1;
    const end = side >= 2;
    const extent = end ? radius : reach;
    const rim = end ? reach : radius;
    const length = 2 * extent,
      panels = end ? 6 : 10;
    const at = (u: number, h: number, d = 0): V => (end ? [sign * (rim + d), h, u] : [u, h, sign * (rim + d)]);
    const run = (y: number, h: number, thickness: number, d: number, colour: number) => {
      b.box(end ? thickness : length, h, end ? length : thickness, colour, at(0, y, d));
    };
    run(0.036, 0.274, 0.137, 0, forest);
    run(0.171, 0.038, 0.16, 0, brass);
    run(0.721, 0.049, 0.11, 0, forest);
    run(0.798, 0.098, 0.188, 0, tea);
    run(0.763, 0.018, 0.197, 0, gold);
    run(0.856, 0.025, 0.117, -0.049, side === 0 ? brass : ice);
    for (let i = 0; i < panels; i++) {
      const start = -extent + (length * i) / panels;
      const x = start + extent / panels;
      if (i) {
        const p = at(start, 0.414);
        b.box(0.139, 0.932, 0.138, fir, p);
        b.box(0.172, 0.072, 0.175, brass, at(start, 0.873));
        b.box(0.165, 0.063, 0.165, pitch, at(start, 0.93));
        b.box(0.178, 0.042, 0.177, ice, at(start, 0.987));
        b.box(0.174, 0.113, 0.17, forest, at(start, 0.217));
        if (i % 3 === 2) {
          l.box(0.168, 0.123, 0.166, pearl, at(start, 0.989), undefined, 1.68);
          b.box(0.203, 0.072, 0.2, brass, at(start, 1.083));
          b.box(0.211, 0.051, 0.21, ice, at(start, 1.139));
        }
      }
      const step = extent / panels;
      for (const s of sides) {
        b.box(end ? 0.056 : 0.043, 0.518, end ? 0.043 : 0.056, forest, at(x + s * step * 0.584, 0.45));
        const foot = x + s * step * 0.337;
        rod(b, at(foot, 0.447), at(x, 0.686), 0.024, brass, 4);
        rod(b, at(foot, 0.447), at(x, 0.208), 0.024, brass, 4);
      }
      b.box(0.042, 0.5, 0.042, fir, at(x, 0.45));
      b.box(0.086, 0.184, 0.086, gold, at(x, 0.45), [0, Math.PI * 0.25, 0.2]);
    }
  }
}

function string(b: Builder, l: Builder, a: V, c: V, sag: number, n: number) {
  wire(b, a, c, 0.016, forest, sag, n);
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const x = a[0] + (c[0] - a[0]) * t,
      z = a[2] + (c[2] - a[2]) * t;
    const y = a[1] + (c[1] - a[1]) * t - sag * 4 * t * (1 - t);
    const tint = i % 7 === 1 ? 0xffad65 : i % 7 === 5 ? 0xffb994 : i % 3 ? warm : 0xfff5d0;
    if (i % 5 === 0) {
      b.cyl(0.066, 0.058, 0.131, slate, [x, y - 0.061, z], undefined, 6);
      l.ball(0.095, tint, [x, y - 0.181, z], [1, 1.19, 1], 6, 2.19);
    } else {
      b.box(0.045, 0.087, 0.041, brass, [x, y - 0.04, z]);
      l.cyl(0.049, 0.069, 0.127, tint, [x, y - 0.129, z], undefined, 5, 1.76);
    }
  }
}

function festoon(b: Builder, l: Builder) {
  for (const side of sides) {
    const z = radius * side,
      x = reach * side;
    string(b, l, [-reach, top, z], [reach, top, z], 1.17, 27);
    string(b, l, [x, top, -radius], [x, top, radius], 0.79, 16);
    for (const s of sides) {
      const y = top - ((4 * 1.17) / 27) * (1 - 1 / 27),
        beam = s * (reach - (2 * reach) / 27);
      rod(b, [reach * s, 3.61, z], [beam, y, z], 0.033, brass, 5);
      rod(b, [reach * s, y, z], [beam, y, z], 0.038, forest, 5);
    }
  }
  // A single high cross-wire has separate attachment eyes.
  string(b, l, [-reach, top - 0.13, radius], [reach, top - 0.13, -radius], 0.878, 31);
}

export const lighting = (w: World) => 0.71 + 0.29 * w.cue(1, 6) - 0.53 * w.cue(122, 137);

export function iron(w: World) {
  const bases = sides.flatMap(a => sides.map(b => atGarden(reach * a, 0, radius * b)));
  const lit = lighting;
  const ink = pigment(w, 'foil'),
    lamp = w.lens(lit),
    props = { pigment: ink, emission: lamp, far: 122, cast: false };
  w.piece('Garden · gaslight', bases, standard, props);
  w.piece('Garden · ice rail', [atGarden()], edges, props);
  w.piece('Garden · festoon', [atGarden()], festoon, props);
  w.piece(
    'Garden · retaining wall',
    [atGarden()],
    b => {
      b.box(reach * 2 + 0.31, 0.978, 2 * radius + 0.32, forest, [0, -0.565, 0]);
      for (let i = 0; i < 4; i++) {
        const y = -0.184 - 0.192 * i;
        b.box(reach * 2 + 0.389, 0.148, 2 * radius + 0.377, i % 2 ? 0x5a4e48 : 0x685951, [0, y, 0]);
      }
    },
    { ...props, reflect: false },
  );
  const light = w.offset(bases, 0, bulbY, 0);
  halos(w, light, warm, 3.14, 3.28, 0.37, lit, 122);
}
