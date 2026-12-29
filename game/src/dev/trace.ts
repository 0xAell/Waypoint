import type { Game } from '../game';
import type { Hud } from '../ui/hud';

/** Records toasts, speech and collisions so a test shift can be read afterwards. */
export const trace = (g: Game, h: Hud) => {
  const log: string[] = [];
  const at = () => `${g.shift.toFixed(0)}s L${g.leg} `;
  const toast = h.toast.bind(h);
  h.toast = (x, k) => {
    log.push(`${at()}[${k ?? 'info'}] ${x}`);
    toast(x, k);
  };
  const say = h.say.bind(h);
  h.say = (a, b, c) => {
    log.push(`${at()}${a}: ${b}`);
    say(a, b, c);
  };
  const strike = g.bus.strike.bind(g.bus);
  g.bus.strike = (hit, other) => {
    const event = strike(hit, other);
    if (event) log.push(`   HIT ${event.surface} s=${g.s.toFixed(0)} lat=${g.lat.toFixed(1)} kmh=${g.bus.kmh.toFixed(0)} impact=${event.severity.toFixed(1)} lz=${event.lz.toFixed(2)}`);
    return event;
  };
  return log;
};
