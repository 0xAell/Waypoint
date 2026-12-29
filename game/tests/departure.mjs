import { channel } from '../src/air/dispatch.ts';
import { Finder } from '../src/inside/finder.ts';

// Measure the air lane against extremal skin vertices including the
// fins and tail. The chase lens trails up to 23 m behind the animal.
// Check that as well as the sight line to the pilot under full helm.
export function departure(air) {
  const { camera: c, flight: f, hero, pilot, rider, dispatch } = air,
    old = c.aspect;
  const mesh = hero.body.mesh,
    points = new Finder(mesh).samples;
  const p = c.position.clone(),
    q = p.clone(),
    a = p.clone();
  const out = { steps: 0, body: 100, eye: 100, line: 100, cast: 0, y: 0 };
  // Nearest approach to the half-plane bounding each pier. Tires extend
  // about a quarter metre inboard. Include a margin for braces and trim.
  const margin = (p) => Math.max(-p.z - 4.98, channel - 0.301 - Math.abs(p.x));
  for (const [aspect, seat, reduced] of [
    [16 / 9, false, false],
    [0.456, false, false],
    [4 / 3, true, false],
    [0.46, false, true],
  ]) {
    c.aspect = aspect;
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        air.reset(i, false);
        air.firstPerson = seat;
        const actor = dispatch.senders[i];
        const input = { right: side, up: side, boost: i === 1 };
        if (!i) input.target = { x: side * 19, y: side * 12.6 };
        while (f.s < 37) {
          f.step(1 / 30, input);
          air.update(f.t, reduced);
          out.steps++;
          out.eye = Math.min(out.eye, margin(c.position));
          rider.head.getWorldPosition(p);
          for (let k = 0; k <= 20; k++) {
            a.lerpVectors(c.position, p, k * 0.05);
            out.line = Math.min(out.line, margin(a));
          }
          if (f.s < 13.4) {
            pilot.updateMatrixWorld(true);
            for (const idx of points) {
              mesh.getVertexPosition(idx, q).applyMatrix4(mesh.matrixWorld);
              out.body = Math.min(out.body, margin(q));
            }
          }
          if (!seat && !reduced && f.t <= 0.733) {
            actor.head.getWorldPosition(a).project(c);
            out.cast = Math.max(out.cast, Math.abs(a.x));
            out.y = Math.max(out.y, Math.abs(a.y));
          }
        }
      }
    }
  }
  air.reset(0, false);
  c.aspect = old;
  air.update(0, false);
  return out;
}
