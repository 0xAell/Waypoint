import { cast, distance } from '../src/story/route.ts';
import { Bearing } from '../src/inside/bearing.ts';
import { Walker } from '../src/inside/quays.ts';
import { aisleX } from '../src/inside/layout.ts';
import { wrapAngle } from '../src/core/math.ts';

// Record the actual projected shoulder and lens motion, including the
// change in lens height where the arcade and town meet.
export function follow(w, wide = false) {
  const { driver: saved, camera: c } = w;
  const original = { yaw: w.yaw, pitch: w.pitch, view: w.view, aspect: c.aspect, driver: saved };
  const p = new Walker(() => {});
  p.stage = 3;
  w.driver = p;
  w.set('walk');
  const last = c.position.clone(),
    aim = c.quaternion.clone(),
    pt = last.clone();
  const stats = { frames: 0, arrived: 0, heading: 0, jump: 0, rate: 0, near: 100, side: 0, rise: 0, blocked: 0 };
  const at = {};
  const aisle = (z) => ({ x: aisleX(z), z });
  const paths = [
    [aisle(23), aisle(4), Math.PI],
    [aisle(8.01), aisle(15.63), 0],
    [aisle(3.7), aisle(15.63), 0],
    [{ x: 8.136, z: -59.239 }, cast[0], 0.031],
    [{ x: 10.8, z: -35.5 }, cast[1], 1.64],
    [{ x: -10.8, z: 3.746 }, cast[9], 0.847],
    [{ x: -6.73, z: -40.03 }, cast[8], -2.8],
    [{ x: 1.57, z: -20 }, cast[5], Math.PI],
    [{ x: 0, z: -56 }, aisle(15.43), 0],
    [aisle(25.36), cast[4], 0],
    [{ x: -8.56, z: 4.92 }, aisle(14), 0],
    [aisle(14.26), cast[4], Math.PI],
    [{ x: 0, z: 1.21 }, aisle(16), Math.PI],
    [{ x: 2.3, z: 2.5 }, aisle(18.5), 0.442],
  ];
  if (wide) {
    for (const point of [
      aisle(24.3),
      aisle(13.4),
      aisle(8.2),
      aisle(2.3),
      { x: 8.248, z: 6.7 },
      { x: 5.4, z: -41.5 },
      { x: -6.4, z: -59.1 },
      { x: 7.4, z: -2.2 },
    ]) {
      for (const dest of [cast[0], cast[1], cast[6], cast[9], aisle(22.1)]) {
        if (distance(point, dest) < 1.8) continue;
        for (const yaw of [0, Math.PI, 0.16, -2.894]) paths.push([point, dest, yaw]);
      }
    }
  }
  const tick = 1 / 60;
  for (const [i, [start, goal, yaw]] of paths.entries()) {
    p.reset(start);
    const radius = cast.includes(goal) ? 1.39 : 0.39;
    if (!p.go(goal, radius)) throw new Error('No path ' + i);
    const bearing = new Bearing(),
      look = { lookX: yaw, lookY: 0, dragging: false };
    bearing.follow(goal);
    w.yaw = yaw;
    w.pitch = 0;
    c.aspect = i % 2 === 0 ? 16 / 9 : 390 / 844;
    w.frame(tick, true);
    for (let f = 0; f < 1800 && p.route.length; f++) {
      last.copy(c.position);
      aim.copy(c.quaternion);
      const old = w.yaw;
      bearing.update(p, look, tick, false);
      w.yaw = look.lookX;
      w.pitch = look.lookY;
      p.update(tick, 0, 0, w.yaw, false);
      w.frame(tick, false);
      stats.frames++;
      function mark(key, k) {
        if (!isFinite(k))
          throw new Error(
            'Non-finite camera ' +
              [i, f, key, p.x, p.z, w.yaw, w.pitch, ...c.position.toArray(), ...aim.toArray(), look.lookX],
          );
        if (key === 'near' ? k < stats.near : k > stats[key]) {
          stats[key] = k;
          at[key] = [
            i,
            f,
            +p.x.toFixed(3),
            +p.z.toFixed(3),
            +w.yaw.toFixed(3),
            ...c.position.toArray().map((x) => +x.toFixed(2)),
          ];
        }
      }
      mark('heading', (Math.abs(wrapAngle(old - w.yaw)) * 180) / (Math.PI * tick));
      mark('jump', last.distanceTo(c.position));
      if (c.position.z > 7.714 && c.position.z < 8.879 && (Math.abs(c.position.x) > 1.041 || c.position.y > 2.686))
        stats.blocked++;
      mark('rate', (aim.angleTo(c.quaternion) * 180) / (Math.PI * tick));
      mark('near', pt.set(p.x, 0.956, p.z).distanceTo(c.position));
      pt.project(c);
      mark('side', Math.abs(pt.x));
      mark('rise', Math.abs(pt.y));
    }
    if (p.route.length || distance(p, goal) > radius + 0.39)
      throw new Error('Stuck ' + [i, p.x, p.z, goal.x, goal.z]);
    stats.arrived++;
  }
  Object.assign(w, { driver: original.driver, yaw: original.yaw, pitch: original.pitch });
  c.aspect = original.aspect;
  w.set(original.view);
  w.frame(tick, true);
  return { ...stats, at };
}
