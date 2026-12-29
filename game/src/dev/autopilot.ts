import type { Controls } from '../bus/physics';
import type { Game } from '../game';
import { clamp } from '../core/math';
import { steering } from '../bus/steering';

/** A cautious test driver that can play a whole shift by itself. */
export const makeAutopilot = (opts: { accept?: boolean; sporty?: boolean } = {}) => {
  let cooldown = 0;
  return (g: Game): Controls => {
    const r = g.route;
    cooldown -= 1 / 60;
    if (g.mode === 'dialog') {
      if (cooldown < 0) {
        cooldown = 0.5;
        g.choose(opts.accept ?? true);
      }
      return { throttle: 0, brake: 1, steer: 0 };
    }
    if (g.phase === 'open') {
      if (cooldown < 0) {
        cooldown = 0.4;
        if (g['settled']()) g.toggleDoors();
      }
      return { throttle: 0, brake: 0, steer: 0 };
    }
    const stop = r.stops[g.leg % r.stops.length] - 2.2;
    const toStop = r.delta(g.s, stop);
    const v = g.bus.v;
    const steer = steering(r, g.bus, g.s, stop);
    let bend = 0;
    for (let d = 0; d < 8 + v * 2.2; d += 4) bend = Math.max(bend, Math.abs(r.at(g.s + d).curve));
    let top = Math.min(opts.sporty ? 26 : 13, Math.sqrt((opts.sporty ? 3.6 : 2.3) / Math.max(bend, 0.002)));
    r.signals.forEach((s, i) => {
      const d = r.delta(g.s, s) - 19;
      if (d > -2 && d < 60 && g.signals.state(i) !== 'green') top = Math.min(top, Math.sqrt(Math.max(0, 2 * 1.9 * d)));
    });
    for (const c of g.traffic.cars) {
      if (c.cross || c.dir < 0) continue;
      const d = r.delta(g.s, c.s) - 11;
      if (d > -3 && d < 50 && Math.abs(c.lat - g.lat) < 2.4) top = Math.min(top, Math.sqrt(Math.max(0, c.v * c.v + 2 * 1.9 * (d - 2))));
    }
    if (toStop > -3) top = Math.min(top, Math.sqrt(Math.max(0, 2 * 1.7 * (toStop - 0.4))));
    if (Math.abs(toStop) < 4.5 && g.bus.kmh < 1.4 && cooldown < 0) {
      cooldown = 0.6;
      g.toggleDoors();
    }
    const e = top - v;
    return { throttle: clamp(e * 0.8, 0, 1), brake: e < -0.25 ? clamp(-e * 0.32, 0, 1) : top < 0.4 ? 0.6 : 0, steer };
  };
};
