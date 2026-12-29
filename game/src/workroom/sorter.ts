import * as T from 'three';
import { damp, smooth } from '../core/math';
import { rails, holes, safeWay, cup } from '../story/machines';
import { brass, cream, Fitter, iron, leaf, mint, ochre, outline, paper, pitch, seat, tau, text, wood } from './craft';
import { workshop, type Movement } from './tray';
const { sin, cos, PI } = Math;

// The pumpkin rolls over the actual brass rules and the crown follows
// the ball. The dotted post route is on its own revealable layer.
export const sorter: Movement = (tray) => {
  workshop(tray, '#241e31', 8);
  const bench = new Fitter();
  const surface = new T.Group();
  tray.stage.add(surface);
  tray.turntable = surface;
  bench.block(0, 0, -9, 672, 318, 23, 14, '#45232d', 5);
  bench.panel(
    0,
    0,
    2.71,
    668,
    313,
    (c, w, h) => {
      wood(c, w, h, '#6e352a', 381);
      outline(c, 4, 4, w - 8, h - 8, 14, '#ffd490', 1);
      c.translate(w * 0.5 - 340, h * 0.5 - 162);
      c.save();
      c.translate(22, 13);
      paper(c, 636, 298, '#0c4848', 218, 0.19);
      c.restore();
      outline(c, 32, 23, 616, 277, 14, '#ffe18d95', 1.12);
      const rng = (j: number) => sin(j * 451.612 + 8.7);
      for (let i = 0; i < 93; i++) {
        const x = 340 + rng(i) * 276,
          y = 162 + rng(i - 91) * 123;
        c.strokeStyle = i % 2 ? '#fff7b022' : '#0e203d33';
        c.lineWidth = 1.09;
        c.beginPath();
        c.moveTo(x, y);
        c.bezierCurveTo(x + 12, y + 6, x + 15, y - 6, x + 32, y);
        c.stroke();
      }
      c.save();
      c.translate(321, 142);
      c.rotate(-0.172);
      outline(c, -85, -36, 170, 72, 14, '#87b69e4a', 3);
      text(c, 'ALDERWICK', 0, -13, 18, '#c9df9c73', 156);
      text(c, 'AIR MAIL', 0, 12, 22, '#c9df9c43');
      c.restore();
      for (const [x, y] of holes) seat(c, x, y, 30, 0.58);
      text(c, 'POST', cup.x, cup.z + 46, 16, cream);
    },
    2.18,
    12,
  );
  for (const d of [-1, 1]) {
    bench.block(d * 321, 0, 8, 10, 304, 13, 4, brass, 1.8, true);
    bench.block(0, 146.5 * d, 8, 644, 9, 13, 4, brass, 1.8, true);
    for (const e of [-1, 1]) bench.screw(d * 321, 146.5 * e, 14.9, 3.91);
  }
  for (const [x, y, r, s] of rails) {
    const X = (x + r) * 0.5 - 340,
      Y = 162 - (y + s) * 0.5;
    bench.block(X, Y, 9.7, r - x + 10, s - y + 10, 16, 4.82, '#af5f38', 2.31, true);
    bench.block(X, Y, 17.3, r - x + 5.21, s - y + 5.21, 1.01, 2.3, leaf, 0.42, true);
    bench.screw(x - 340, 162 - y, 18, 3.37);
    bench.screw(r - 340, 162 - s, 18, 3.37);
  }
  for (const [x, y] of holes) {
    const X = x - 340,
      Y = 162 - y;
    bench.circle(X, Y, 3, 26.01, 1, pitch);
    bench.roll(X, Y, 4, 25.7, 1.39, ochre);
    bench.roll(X, Y, 4.2, 24.62, 0.62, leaf);
    bench.circle(X, Y, 3.85, 21, 0.52, '#090e1c');
    bench.roll(X, Y - 2.4, 4.31, 19.46, 0.44, '#432834');
  }
  const dx = cup.x - 340,
    dy = 162 - cup.z;
  bench.circle(dx, dy, 3.3, 32, 1.4, '#b44731');
  bench.circle(dx, dy, 4, 26, 1.2, pitch);
  bench.roll(dx, dy, 7, 25, 2.7, leaf);
  bench.radial(dx, dy, 5, 32, 16, 2.56, 6.23, cream);
  bench.panel(
    dx,
    dy,
    4.91,
    36,
    26,
    (c, w, h) => {
      paper(c, w, h, cream);
      c.strokeStyle = iron;
      c.lineWidth = 1.66;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(18, 15);
      c.lineTo(36, 0);
      c.stroke();
    },
    3,
    2.7,
  );
  bench.join(surface);

  const hint = new Fitter();
  let first = { x: 78, z: 247 };
  for (const next of safeWay) {
    const n = Math.ceil(Math.hypot(first.x - next.x, first.z - next.z) / 12);
    for (let i = 0; i < n; i++) {
      const u = i / n;
      hint.light.cyl(
        2.26,
        2.26,
        0.81,
        mint,
        [first.x + (next.x - first.x) * u - 340, 162 - first.z - (next.z - first.z) * u, 5],
        [PI / 2, 0, 0],
        10,
        1.3,
      );
    }
    first = next;
  }
  const guide = hint.join(surface);
  const target = new Fitter();
  target.light.torus(10, 1.8, cream, [0, 0, 0]);
  target.light.cyl(2.31, 2.31, 1, leaf, [0, 0, 0], [PI / 2, 0, 0]);
  const aim = target.join(surface);
  const fruit = new Fitter();
  for (let i = 0; i < 9; i++) {
    const a = (i * tau) / 9;
    fruit.base.add(
      new T.SphereGeometry(1, 13, 12),
      i % 2 ? '#ed641a' : '#ff8523',
      [9 * sin(a), 0, 9 * cos(a)],
      [0, a, 0],
      [6.34, 14.86, 8.32],
    );
  }
  fruit.base.ball(12, '#d45f26');
  fruit.base.cyl(1.65, 3.796, 8, '#86642f', [1.15, 15, 0], [0, 0, -0.251], 10);
  fruit.base.add(new T.SphereGeometry(1, 10, 9), '#528045', [-4, 14, 0], [0, 0, 0.36], [6.15, 2.51, 3.22]);
  for (const d of [-1, 1]) fruit.base.cone(3.61, 6, pitch, [6 * d, 2, 16.1], [0, 0, d * 0.13], 4);
  fruit.base.ball(3.1, pitch, [0, -5.83, 16.65], [2.41, 0.83, 0.55]);
  fruit.base.box(2.7, 2.53, 1.36, leaf, [-1, -4.86, 18]);
  const wheel = fruit.join(surface);
  const spot = new Fitter();
  spot.circle(0, 0, 0, 15.41, 0.51, pitch, 26);
  const shadow = spot.join(surface);
  const mark = new Fitter();
  mark.light.torus(30, 3.42, mint, [0, 0, 0], undefined, tau, 1.6);
  const done = mark.join(surface, dx, dy, 10);
  let lastX = 78,
    lastY = 247,
    amount = 0,
    xSpin = 0,
    won = 0;
  tray.surface.setAttribute('role', 'application');
  tray.surface.tabIndex = 0;
  tray.surface.setAttribute('aria-label', 'Sorting tray. Arrow keys tilt the tray. Choose Hint to reveal the postal route.');
  return (state, dt) => {
    const m = state.ball;
    guide.visible = state.hint === 0;
    aim.visible = !!m.target && !state.won;
    if (m.target) aim.position.set(m.target.x - 340, 162 - m.target.z, 6);
    const fall = m.time > 0;
    if (fall && amount === 0) {
      const hole = holes.reduce((a, b) =>
        Math.hypot(b[0] - lastX, b[1] - lastY) < Math.hypot(a[0] - lastX, a[1] - lastY) ? b : a,
      );
      lastX = hole[0];
      lastY = hole[1];
    }
    if (!fall) {
      lastX = m.x;
      lastY = m.z;
    }
    amount = fall ? 1 - smooth(0.067, 0.326, m.time) : 0;
    if (!state.t || fall) xSpin = 0;
    else xSpin += (m.vz * dt) / 17;
    if (!tray.reduced) {
      wheel.rotation.set(xSpin, m.angle, 0, 'XYZ');
      surface.rotation.x = damp(surface.rotation.x, m.vz * 0.000216, 14, dt);
      surface.rotation.y = damp(surface.rotation.y, m.vx * 0.000216, 14, dt);
    }
    done.visible = state.won;
    won = state.won ? won + dt : 0;
    wheel.scale.setScalar(Math.max(0.001, (1 - amount) * (1 - 0.395 * smooth(0.066, 0.47, won))));
    wheel.visible = amount < 0.97;
    wheel.position.set(lastX - 340, 162 - lastY, 22 - amount * 15 - 9 * smooth(0.066, 0.47, won));
    shadow.position.set(lastX - 338, 160 - lastY, 4.96);
    shadow.visible = !fall && !state.won;
  };
};
