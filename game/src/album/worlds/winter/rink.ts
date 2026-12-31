import * as T from 'three';
import { smooth } from '../../../core/math';
import { dressFare } from '../../../passengers/distance';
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
  dressFare(inner.root);
  w.site.cleanup.push(() => inner.dispose());
  floor.add(reflect(inner.root));
  yield;
  const outer = skater(1);
  light(outer);
  dressFare(outer.root);
  w.site.cleanup.push(() => outer.dispose());
  floor.add(reflect(outer.root));
  const pair = new Partners(inner, outer, feet);
  const pencil = new Pencil();
  pencil.ink.position.copy(floor.position);
  pencil.ink.rotation.copy(floor.rotation);
  w.site.root.add(pencil.ink);
  pair.pose(0, true);
  if (w.outing)
    w.outing.skates = listener => {
      if (!floor.visible || w.reduced) return;
      const a = inner.root.position,
        b = outer.root.position;
      const x = origin.x + (a.z + b.z) * 0.5 - listener.x;
      const z = origin.z - (a.x + b.x) * 0.5 - listener.z;
      const range = Math.hypot(x, z, 1.15);
      if (range >= 13.5) return;
      const c = Math.cos(listener.yaw),
        s = Math.sin(listener.yaw);
      const pan = (x * c - z * s) / range;
      const ahead = (-x * s - z * c) / range;
      const amount = ((0.79 + 0.21 * ahead) * smooth(13.5, 6.1, range)) / (1 + 0.033 * range * range);
      return { pan, amount, pressure: pair.pressure };
    };
  w.site.move.push(() => {
    const square = w.site.focus.distanceToSquared(floor.position);
    floor.visible = square < 82 * 82;
    if (floor.visible) pair.pose(w.t, w.reduced);
    if (square < 38 * 38 && !w.reduced) pencil.take(feet, w.t);
    else pencil.ink.visible = false;
  });
}
