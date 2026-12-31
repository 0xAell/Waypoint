import * as T from 'three';
import { reflect } from '../../../elsewhere/film';
import type { World } from '../world';
import { Pencil } from './cuts';
import { skater } from './dress';
import { glow } from './lamplight';
import { Partners } from './partners';
import { origin, surfaceY } from './veranda';

export function* rink(w: World, feet: T.Vector3[]) {
  const floor = new T.Group();
  floor.name = 'December pair';
  floor.position.set(origin.x, surfaceY, origin.z);
  floor.rotation.y = Math.PI / 2;
  w.site.root.add(floor);

  // Each costume is a single skinned draw. Release its skeleton even if
  // another record is picked halfway through the preparation of this one.
  const light = glow(w);
  const inner = skater(-1);
  light(inner);
  w.site.cleanup.push(() => inner.dispose());
  floor.add(reflect(inner.root));
  yield;
  const outer = skater(1);
  light(outer);
  w.site.cleanup.push(() => outer.dispose());
  floor.add(reflect(outer.root));
  const pair = new Partners(inner, outer, feet);
  const pencil = new Pencil();
  pencil.ink.position.copy(floor.position);
  pencil.ink.rotation.copy(floor.rotation);
  w.site.root.add(pencil.ink);
  pair.pose(0, true);
  w.site.move.push(() => {
    const square = w.site.focus.distanceToSquared(floor.position);
    floor.visible = square < 82 * 82;
    if (floor.visible) pair.pose(w.t, w.reduced);
    if (square < 38 * 38 && !w.reduced) pencil.take(feet, w.t);
    else pencil.ink.visible = false;
  });
}
