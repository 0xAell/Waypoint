import * as T from 'three';
import { Rng } from '../core/math';
import { Paint, sign } from '../inside/art';
import { gallery } from '../inside/arcade';
import { aisleX, bendStart, harbourEnd } from '../inside/layout';
import { sundries } from '../inside/pantry';
import { landing } from './landing';
import { arcadeX, depth } from './entrance';

// A real seven-metre continuation of the saloon. The fittings and ceiling
// follow exactly the same curved section as the market's lending counter.
export function buildBend() {
  const p = new Paint();
  gallery(p);
  sundries(p, new Rng(43837), true);
  const b = p.b;
  const x = aisleX(bendStart);
  const gold = '#c49655', dark = '#352224', wood = '#663627';
  // A solid rebate all around the old coach body. The first rail,
  // floor and crown run beyond the last rib into the body reveal.
  for (const dir of [-1, 1]) {
    const edge = x + dir * 1.249;
    b.box(.33, 2.45, .12, dark, [edge, 1.202, bendStart - .044]);
    b.box(.288, 2.37, .132, wood, [edge, 1.168, bendStart - .058]);
    for (const off of [-.107, .107]) b.box(.012, 2.274, .138, gold, [edge + off, 1.139, bendStart - .059]);
    // Extend the sill into the recessed left well.
    if (dir < 0) b.box(.693, .06, 1.77, dark, [x - 1.75, -.031, bendStart - 1.084]);
  }
  b.box(2.87, .38, .126, wood, [x, 2.312, bendStart - .044]);
  b.box(2.37, .028, .143, gold, [x, 2.13, bendStart - .048]);
  // A backed fascia and a matching line of fine brass reveal the edge of
  // the covered deck without placing any sign in the player's eye line.
  const end = landing();
  end.position.z = harbourEnd;
  p.group.add(end);
  b.box(2.85, .778, .074, dark, [0, 2.641, harbourEnd + .036]);
  b.box(2.78, .462, .08, wood, [0, 2.493, harbourEnd + .049]);
  b.box(2.65, .017, .09, gold, [0, 2.28, harbourEnd + .063]);
  sign(p.group, {
    text: 'LANTERN  ARCADE', w: 1.32, h: .213, pos: [0, 2.459, harbourEnd + .093],
    bg: '#162e32', fg: '#f6deaf', light: 1.144,
  });
  const group = p.finish();
  group.name = 'The Long Aisle · record alcove, night teas & lending desk';
  group.position.set(arcadeX, 0, -depth);
  const carriage = new T.Group();
  carriage.add(group);
  return carriage;
}
