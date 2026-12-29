import { Box3 } from 'three';
import { sailing } from '../src/air/convoy.ts';

// Measure the built scenery, including the parts outside the nominal
// terrain radius. Use all altitudes so fog and wind never hide a hit.
export function geography(air) {
  const env = air.landscape;
  const bounds = (g) => new Box3().setFromObject(g, true);
  const off = (b) => Math.min(Math.abs(b.max.x), Math.abs(b.min.x));
  const path = { x: 0, y: 0, z: 0 };
  const stats = { lanes: Infinity, outer: 0, traffic: Infinity, trains: Infinity, turn: 0, steps: 0 };
  for (let i = 0; i < 3; i++) {
    env.choose(i);
    env.update(1.672, 504);
    env.root.updateMatrixWorld(true);
    for (const m of [env.rail.root, ...env.sites.map((k) => k.shape)])
      stats.lanes = Math.min(stats.lanes, off(bounds(m)));
    for (const { m } of env.traffic) {
      const start = m.rotation.z;
      const b = new Box3();
      for (let k = -3; k <= 3; k++) {
        m.rotation.z = (0.073 * k) / 3;
        m.updateMatrixWorld(true);
        b.union(bounds(m));
      }
      m.rotation.z = start;
      stats.outer = Math.max(stats.outer, Math.abs(b.min.x), Math.abs(b.max.x));
      const x = off(b),
        side = m.position.x > 0 ? 1 : 0;
      for (let s = -b.max.z - 8.9; s <= -b.min.z + 8.9; s += 0.125) {
        sailing(s, side, i, path);
        stats.traffic = Math.min(stats.traffic, x - Math.abs(path.x) - (side ? 4.684 : 7.637));
        stats.steps++;
      }
    }
  }
  const { rail } = env;
  rail.advance(0);
  let last = rail.train.position.x;
  for (let k = 1; k <= 34 * 60; k++) {
    rail.advance(k / 60);
    const x = rail.train.position.x;
    stats.trains = Math.min(stats.trains, 90.114 - 10 - Math.abs(x));
    stats.turn = Math.max(stats.turn, Math.abs(x - last) * 60);
    last = x;
  }
  env.choose(air.flight.course);
  env.update(air.flight.t, air.flight.s);
  return stats;
}
