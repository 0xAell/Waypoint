import type * as T from 'three';
import type { Sky } from '../world/sky';
import type { Colliders } from '../world/colliders';
import { reflect } from '../elsewhere/film';
import { parkGround } from './bank';
import { railings } from './rim';
import { lookingGlass } from './reflection';
import { parkPeople } from './people';
import { groves } from './groves';
import { skyline } from './west';
import { flotilla } from './flotilla';

export function* east(root: T.Group, sky: Sky, col: Colliders) {
  const subsurface = yield* parkGround(root, col);
  yield 'shore';
  const rail = railings(root, col);
  const yachts = flotilla(root);
  const horizon = skyline(root, sky);
  yield 'groves';
  const woods = groves(root, sky);
  const people = parkPeople(root);
  reflect(root);
  reflect(sky.group);
  // Lowest layer last. Only above-water attachments on layer 27 can
  // appear in the lake, so that the water cannot sample itself.
  const sheet = lookingGlass(root, sky);
  return {
    people,
    update(z: number, t: number, small: boolean, reduced: boolean) {
      subsurface(z, small);
      rail(z, small);
      horizon(z);
      woods(z, small);
      yachts(z, t, reduced);
      sheet.update(z, t, small, reduced);
    },
    render: sheet.render,
  };
}
