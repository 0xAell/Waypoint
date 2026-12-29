import { damp } from '../core/math';
import { tune } from '../story/machines';
import { Fitter, brass, cabinet, cream, dot, iron, leaf, ochre, outline, pitch, soot, text, wood } from './craft';
import { workshop, type Movement, type Tray } from './tray';

const { sin, PI } = Math;
const roman = ['I', 'II', 'III'];

function register(tray: Tray, location: number) {
  const b = new Fitter();
  const x = location * 49 - 73.5;
  b.circle(0, 0, 1, 17, 3, pitch);
  b.circle(0, 0, 2, 15.5, 3, ochre);
  b.roll(0, 0, 4, 15.2, 1.03);
  b.circle(0, 0, 3, 12.8, 4, soot);
  b.join(tray.stage, x, -107);
  const list = new Fitter();
  list.light.cyl(11.46, 11.46, 1.21, '#85ffdd', [0, 0, 0], [PI / 2, 0, 0], 32, 1.19);
  list.brass.box(9.3, 2, 1, iron, [0, 0, 1]);
  const flipper = list.join(tray.stage, x, -107, 6);
  return { b: b.group, flipper };
}

// Top train and separate escapement windows over three tuned keys.
function escapement(tray: Tray, x: number, s: number) {
  const set = new Fitter();
  set.block(0, 0, 1, 169, 43, 4, 15, ochre, 1.2, true);
  set.block(0, 0, 3.6, 166, 40, 3, 13, pitch, 1.33);
  set.block(0, 0, 5, 158, 36, 1.34, 11, iron, 0.6);
  set.rule(0, 0, 5.79, 159, 37, 12, 1.1);
  set.join(tray.stage, x, 102);
  const pieces: { g: Fitter['group']; n: number; angle: number; sign: number }[] = [];
  const teeth = [15, 12, 11, 13, 13, 11];
  const step = 0.935;
  let X = -(2 * teeth.reduce((a, b) => a + b, 0) - teeth[0] - teeth[teeth.length - 1]) * step * 0.5;
  let gap = 0;
  for (let j = 0; j < teeth.length; j++) {
    const a = new Fitter(),
      n = teeth[j];
    a.wheel(n, n, j % 2 ? '#bb6b38' : '#deaa5c', 4 + ((s + j) % 3));
    // Half a tooth between successive pitch circles. A wheel with an
    // odd tooth count presents a gap opposite the incoming tooth.
    const angle = (gap * PI) / n + PI * 0.5;
    gap = (gap + n + 1) % 2;
    const g = a.join(tray.stage, x + X, 102, 7.98 + (j % 2) * 0.24, angle);
    pieces.push({ g, n, angle, sign: j % 2 ? 1 : -1 });
    if (j + 1 < teeth.length) X += (n + teeth[j + 1]) * step;
  }
  const rim = new Fitter();
  for (let d = -1; d <= 1; d += 2) {
    rim.block(74 * d, 0, 13, 8, 39, 3.8, 4, '#a75632', 1, true);
    rim.screw(74 * d, 14, 15.1, 2.31);
    rim.screw(74 * d, -14, 15.1, 2.31);
  }
  rim.join(tray.stage, x, 102);
  return (spin: number) => {
    for (const { g, n, sign, angle } of pieces) g.rotation.z = angle + (spin * sign * 9) / n;
  };
}

function key(tray: Tray, k: number, x: number) {
  const lever = new Fitter(),
    bracket = new Fitter(),
    halo = new Fitter();
  const w = [144, 135, 127][k];
  const timber = ['#994627', '#a26137', '#7a3330'][k];
  bracket.circle(0, 0, 2, 82, 5, '#57262a', 64);
  bracket.circle(0, 0, 4, 78.3, 5, pitch, 64);
  bracket.roll(0, 0, 6.24, 78.8, 1, brass);
  bracket.circle(0, 0, 6, 73, 4, '#0e2f35', 64);
  bracket.radial(0, 0, 8.23, 67.3, 60, 1.31, 5.1, ochre);
  bracket.radial(0, 0, 8.69, 64.91, 12, 2.4, 9.94, cream);
  bracket.roll(0, 0, 7.98, 56.7, 1, '#855138');
  bracket.circle(0, 0, 8.2, 46.6, 1, iron, 52);
  for (const d of [-1, 1]) {
    bracket.block(48 * d, 0, 12, 12, 77, 9, 5, '#5b2831', 2);
    bracket.block(48 * d, 0, 15, 7.4, 71, 8, 3.21, brass, 1, true);
    bracket.screw(48 * d, 32, 19, 2.44);
    bracket.screw(48 * d, -32, 19, 2.44);
  }
  bracket.join(tray.stage, x, 0);
  // The lit scale and raised markers are both visible in reduced motion.
  halo.light.torus(73, 3.6, '#76ffe4', [0, 0, 9.2], undefined, PI * 2, 1.32);
  for (const d of [-1, 1]) {
    for (let i = -1; i < 2; i++) {
      const a = (i * PI) / 14;
      halo.light.box(3, 11, 1, '#ffe39a', [65 * sin(a), 65 * d * Math.cos(a), 9.21], [0, 0, -a * d]);
    }
  }
  const arc = halo.join(tray.stage, x, 0);
  lever.block(0, 0, 0, w, 52, 14, 11, '#4a201d', 4);
  lever.block(0, 0, 5.128, w, 51, 12, 9, timber, 3);
  lever.block(0, 0, 3.15, w + 1.3, 52, 3.25, 11, brass, 1, true);
  lever.panel(
    0,
    0,
    11.31,
    w - 4,
    47,
    (c, W, H) => {
      wood(c, W, H, timber, 87 + 13 * k);
      outline(c, 2.87, 2.24, W - 5.74, H - 4.48, 6, '#ffe5a383', 0.79);
      for (const d of [-1, 1]) {
        const x = W / 2 + 38 * d;
        dot(c, x, 23, 3.6, '#40251b');
        dot(c, x - 0.7, 22, 3.11, '#cc894c');
        dot(c, x, 22, 1.9, pitch);
      }
      text(c, roman[k], W / 2 + 0.4, 26.5, 29, pitch);
      text(c, roman[k], W / 2, 25, 29, cream);
    },
    3.39,
    8.5,
  );
  for (const d of [-1, 1]) {
    lever.screw(d * (w / 2 - 13), 0, 11.72, 4.41);
    lever.brass.cyl(2.8, 2.8, 32, brass, [d * (w * 0.5 - 22.5), 0, 11.19], undefined, 14);
  }
  const board = lever.join(tray.stage, x, 0, 20);
  const b = tray.pad(k, x + 340, 162, 170, 172, 'Wooden key ' + roman[k] + ', press ' + (k + 1), '50%');
  const gear = escapement(tray, x, k);
  let z = 20,
    angle = 0,
    delay = 0,
    last = false;
  return (active: boolean, ready: boolean, dt: number, win: boolean) => {
    if (active && !last) delay = 1;
    last = active;
    delay = damp(delay, 0, 8.2, dt);
    const hit = active || (tray.press === k && ready);
    arc.visible = hit || win;
    const hover = ready && tray.hover === k;
    z = tray.reduced ? 20 : damp(z, hit ? 12 : 20 + Number(hover) * 4, hit ? 30 : 16, dt);
    board.position.z = z;
    board.rotation.x = tray.reduced ? 0 : (z - 20) * 0.014;
    angle += dt * (delay * 2.86 + (tray.reduced ? 0 : 0.19));
    gear(angle);
    const enabled = ready ? 'false' : 'true';
    if (b.getAttribute('aria-disabled') !== enabled) b.setAttribute('aria-disabled', enabled);
  };
}

export const clocks: Movement = (tray) => {
  workshop(tray, '#173438', 0);
  const b = new Fitter();
  cabinet(b, '#703525', (c, w, h) => {
    const mid = w / 2,
      y = h / 2;
    c.save();
    c.translate(mid, y);
    for (let x = -1; x < 2; x++) {
      const X = x * 198;
      dot(c, X, 1, 88, pitch);
      dot(c, X, 1, 86.6, '#ba703a');
      dot(c, X, 1, 85.4, '#512528');
      for (const d of [-1, 1]) outline(c, X + 77 * d - 4, -89, 8, 170, 4, '#d9995879', 0.85);
    }
    for (const d of [-1, 1]) {
      const X = d * 206;
      outline(c, X - 84, 89, 168, 38, 16, '#ffdc9799', 1);
      outline(c, X - 81, 92, 162, 32, 14, '#3b1726aa', 1);
      if (d < 0) text(c, 'T O C K    &    C O', X, 110, 14.8, cream, 134);
      else {
        dot(c, X - 39, 108, 6, leaf);
        dot(c, X - 11, 108, 6, leaf);
        c.fillStyle = leaf;
        c.beginPath();
        c.roundRect(X + 10, 102.4, 36, 11, 5);
        c.fill();
      }
    }
    c.restore();
  });
  for (const x of [-296, -99, 99, 296])
    for (const d of [-1, 1]) {
      b.block(x, 38 * d, 1.7, 8, 76, 4, 3, brass, 1, true);
      b.screw(x, 68 * d, 4, 3);
    }
  b.block(0, -107, 1, 210, 53, 5, 22, '#49202a', 1);
  b.rule(0, -107, 4, 200, 45, 20, 2.71, brass);
  b.block(0, -107, 4, 195, 43, 3, 18, iron, 1.31);
  b.join(tray.stage);
  const keys = [key(tray, 0, -198), key(tray, 1, 0), key(tray, 2, 198)];
  const pins = Array.from({ length: 4 }, (_, i) => register(tray, i));
  return (state, dt) => {
    const n = tune[state.count].length;
    for (let i = 0; i < 3; i++)
      keys[i](state.mark === i, !state.playing && !state.again && !state.won, dt, state.won);
    for (let i = 0; i < 4; i++) {
      const { b, flipper } = pins[i];
      b.visible = i < n;
      b.position.z = 4;
      b.position.x = flipper.position.x = 49 * (i - (n - 1) / 2);
      flipper.position.z = 9.77;
      const bright = i < state.entered.length;
      flipper.position.y = -107 + (state.won && !tray.reduced ? 2.98 * sin(tray.clock * 13 - i) : 0);
      flipper.visible = i < n && bright;
      flipper.rotation.y = tray.reduced ? 0 : damp(flipper.rotation.y, bright ? 0 : PI * 0.5, 16.04, dt);
    }
  };
};
