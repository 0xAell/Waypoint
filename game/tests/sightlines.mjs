import { dry } from '../src/inside/quays.ts';
import { cast } from '../src/story/route.ts';

// Sweep the actual third-person rig. Include views from the sides of the
// shop doors, both ends of each bridge, and a moving full orbit.
export function sightlines(w) {
  const { driver: p, camera: c } = w;
  const saved = { x: p.x, y: p.y, z: p.z, view: w.view, yaw: w.yaw, pitch: w.pitch, aspect: c.aspect };
  const pt = c.position.clone(),
    eye = pt.clone(),
    dir = pt.clone(),
    previous = pt.clone();
  const stats = { frames: 0, turn: 0, closest: 50, side: 0, low: 0, high: 1, actors: 0, obstructions: 0, screens: 0 };
  const at = {},
    flags = new Set();
  function save(name, value, check, seen = true) {
    if (check) {
      stats[name] = value;
      if (seen) at[name] = [p.x, p.y, p.z, w.yaw, w.pitch, c.aspect].map((n) => +n.toFixed(2));
    }
  }
  w.set('walk');
  const test = (x, z, angle, pitch, turn = false) => {
    p.x = x;
    p.z = z;
    w.yaw = angle;
    w.pitch = pitch;
    w.frame(1 / 60, !turn);
    stats.frames++;
    eye.copy(c.position);
    const d = eye.distanceTo(pt.set(x, 0.793 + p.y, z));
    save('closest', d, d < stats.closest);
    if (turn) {
      const rate = eye.distanceTo(previous);
      save('turn', rate, rate > stats.turn);
    }
    previous.copy(eye);
    dir.set(p.x, p.y + 0.73, p.z).sub(eye);
    for (const y of [0.008, 0.73, 1.369]) {
      pt.set(x, p.y + y, z).project(c);
      const x0 = Math.abs(pt.x) * 0.5,
        y0 = 0.5 - 0.5 * pt.y;
      if (!Number.isFinite(y0 + x0)) throw Error('Non-finite orbit');
      save('side', x0, x0 > stats.side);
      save('low', y0, y0 > stats.low);
      save('high', y0, y0 < stats.high);
    }
    for (const actor of w.locals) {
      const n = actor.body.root.position,
        rel = pt.copy(n).sub(eye);
      const t = (dir.x * rel.x + dir.z * rel.z) / (dir.x ** 2 + dir.z ** 2);
      if (t < 0 || t > 1) continue;
      if (Math.hypot(eye.x + t * dir.x - n.x, eye.z + t * dir.z - n.z) > 0.356) continue;
      if (eye.y + t * dir.y > actor.h + 0.03) continue;
      stats.actors++;
      if (actor.screen.showing > 0.04) {
        stats.obstructions++;
        flags.add(actor.i);
      }
    }
    if (w.locals.some((n) => n.screen.showing <= 0.05)) stats.screens++;
  };
  for (const ratio of [16 / 9, 390 / 844]) {
    c.aspect = ratio;
    p.y = 0;
    for (const n of cast) {
      for (const gap of [0.83, 1.33, 2.51, 4.07, 5.98]) {
        for (let k = 0; k < 12; k++) {
          const yaw = (k * Math.PI) / 6,
            x = n.x - gap * Math.sin(yaw),
            z = n.z - gap * Math.cos(yaw);
          if (!dry(x, z, 3)) continue;
          for (const pitch of [-0.35, 0.034, 0.7]) test(x, z, yaw, pitch);
        }
      }
    }
    for (const [x, z] of [
      [-12.75, -7.19],
      [12.74, -21],
      [-10.817, -36.332],
      [0.41, -59.988],
      [0, -19.53],
      [5.5, -21.074],
      [10.38, -17.71],
      [-3.77, -4],
      [5.18, 6.81],
      [-0.3, 4.211],
      [11, 7.327],
    ]) {
      for (const pitch of [-0.35, 0.034, 0.7]) {
        for (let i = 0; i <= 180; i++) test(x, z, (2 * Math.PI * i) / 180, pitch, i > 0);
      }
    }
  }
  Object.assign(p, { x: saved.x, y: saved.y, z: saved.z });
  w.set(saved.view);
  w.yaw = saved.yaw;
  w.pitch = saved.pitch;
  c.aspect = saved.aspect;
  w.frame(1 / 60, true);
  return { ...stats, at, flags: [...flags] };
}
