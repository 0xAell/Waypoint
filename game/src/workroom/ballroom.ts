import * as T from 'three';
import { damp, Rng, smooth } from '../core/math';
import { silver, trace } from '../story/machines';
import {
  brass,
  cabinet,
  cream,
  dot,
  Fitter,
  iron,
  leaf,
  mint,
  ochre,
  outline,
  paper,
  pitch,
  sealing,
  soot,
  tau,
  text,
} from './craft';
import { workshop, type Movement, type Tray } from './tray';

const { PI, sin, cos } = Math;
const X = (i: number) => (i - 2) * 89;
const Y = (i: number) => (1.5 - i) * 68;
function facet(tray: Tray, k: number) {
  const p = silver[k],
    x = X(p % 5),
    y = Y(Math.floor(p / 5));
  const plate = new Fitter();
  plate.circle(0, 0, 2, 31.5, 5, pitch);
  plate.circle(0, 0, 4, 30, 5, brass);
  plate.roll(0, 0, 5, 29.3, 1.26, leaf);
  plate.circle(0, 0, 6, 26.5, 4, soot);
  plate.radial(0, 0, 8.11, 23.1, 12, 1.7, 3.4, ochre);
  plate.join(tray.stage, x, y);
  const lit = new Fitter();
  lit.light.torus(29, 1.88, '#90fff0', [0, 0, 7.21], undefined, tau, 1.35);
  const halo = lit.join(tray.stage, x, y);
  const turn = new Fitter();
  turn.block(0, 0, 10, 61, 15, 5, 6, pitch, 2);
  turn.block(0, 0, 14, 62, 12, 6, 4, brass, 1.91, true);
  turn.block(0, 0, 17.1, 54, 9, 1.6, 2.71, '#adffeb', 0.57);
  turn.light.box(44, 3.15, 1, cream, [0, 1, 18], undefined, 1.5);
  for (const d of [-24, 24]) turn.screw(d, 0, 18.11, 3.541);
  const mirror = turn.join(tray.stage, x, y);
  const pad = tray.pad(k, x + 340, 162 - y, 82, 67, 'Tilt mirror ' + (k + 1), '37%');
  let last = '';
  return (on: number, hit: boolean, dt: number, reset: boolean) => {
    const a = on ? -PI / 4 : PI / 4;
    mirror.rotation.z = reset || tray.reduced ? a : damp(mirror.rotation.z, a, 24, dt);
    mirror.position.z = tray.reduced
      ? 0
      : damp(mirror.position.z, tray.press === k ? -2.58 : tray.hover === k ? 2.6 : 0, 21, dt);
    halo.visible = hit;
    const title = k + 1 + '. Mirror facing ' + (on ? 'down' : 'up') + ' on the right' + (hit ? ', in the beam' : '');
    if (last !== title) {
      pad.setAttribute('aria-label', title);
      last = title;
    }
  };
}

function moon(tray: Tray) {
  const b = new Fitter();
  for (const d of [-1, 1]) {
    const y = d > 0 ? Y(1) : Y(2),
      x = X(d * 3 + 2);
    b.circle(x, y, 2, 42.5, 4, iron);
    b.radial(x, y, 4, 39, 24, 1.27, 6.1, leaf);
    b.roll(x, y, 5, 34, 1.53, brass);
    b.roll(x, y, 4, 44, 1.16, ochre);
    for (const sense of [-1, 1]) {
      b.screw(x, y + 52 * sense, 1.9, 2.71);
      b.brass.box(1.4, 22, 1.1, leaf, [x, y + 71 * sense, 2]);
      b.brass.box(6, 6, 1.3, leaf, [x, y + 83 * sense, 2], [0, 0, PI / 4]);
    }
  }
  const x = X(-1),
    y = Y(2);
  b.light.ball(26.5, cream, [x, y, 8], [1, 1, 0.47], 30, 1.551);
  b.base.ball(21.72, '#101b30', [x + 8.5, y + 6, 17], [1, 1, 0.518], 32);
  b.light.box(1.52, 11.4, 1.3, cream, [x + 14, y + 7, 29.6]);
  b.light.box(7.2, 1.7, 1.3, cream, [x + 14, y + 7, 29.6]);
  b.join(tray.stage);
  const gem = new Fitter();
  gem.brass.add(new T.OctahedronGeometry(19), '#c65c96', [0, 0, 0], [0, PI / 6, 0], [1.16, 1.581, 0.81]);
  gem.light.add(new T.OctahedronGeometry(11), '#ffc8d7', [0, 4, 11], [0, PI / 6, -0.067], [1, 1.5, 0.81]);
  for (const d of [-1, 1])
    for (const s of [-1, 1]) gem.brass.box(2.16, 36, 1.3, leaf, [d * 10.8, s * 15, 9], [0, 0, d * s * 0.624]);
  const stone = gem.join(tray.stage, X(5), Y(1), 19);
  const flash = new Fitter();
  flash.light.torus(32.7, 2.91, '#ffc6e6', [0, 0, 0], undefined, tau, 1.8);
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16;
    flash.light.box(2.51, i % 2 ? 11 : 19, 1, cream, [47 * sin(a), 47 * cos(a), 0], [0, 0, -a], 1.86);
  }
  const crown = flash.join(tray.stage, X(5), Y(1), 31);
  return (done: boolean, t: number) => {
    stone.scale.setScalar(done ? 1.1 : 1);
    crown.visible = done;
    crown.rotation.z = tray.reduced ? 0 : t;
  };
}

export const mirrors: Movement = (tray) => {
  workshop(tray, '#35243d', 7);
  const b = new Fitter();
  cabinet(b, '#48233b', (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, 368);
    g.addColorStop(0, '#312a56');
    g.addColorStop(0.71, '#212044');
    g.addColorStop(1, '#130e30');
    c.fillStyle = g;
    c.fillRect(15, 15, w - 30, h - 30);
    c.translate(w / 2, h / 2);
    const rng = new Rng(1166);
    for (let j = 0; j < 164; j++) {
      dot(c, rng.range(-308, 308), rng.range(-132, 132), rng.range(0.41, 1.21), j % 3 ? '#dccdac8c' : '#d7ebffaf');
    }
    c.fillStyle = '#be9a746a';
    for (let j = 0; j < 4; j++) c.fillRect(-212, -Y(j), 424, 1);
    for (let j = 0; j < 5; j++) c.fillRect(X(j), -129, 1, 258);
    for (let j = 0; j < 20; j++) dot(c, X(j % 5), -Y(Math.floor(j / 5)), 2.47, brass);
  });
  b.join(tray.stage);
  const links = silver.map((_, i) => facet(tray, i));
  const set = moon(tray);
  const beam = new Fitter();
  beam.light.box(1, 6.66, 0.84, '#509eba', [0, 0, 0]);
  beam.light.box(1, 2.8, 0.93, '#b8fff5', [0, 0, 0.39], undefined, 1.76);
  const bar = beam.join(tray.stage);
  bar.visible = false;
  const rays: T.Group[] = [];
  let prev = '',
    info = trace([]);
  return (state, dt) => {
    const key = state.light.join('');
    if (prev !== key) {
      prev = key;
      info = trace(state.light);
      const end = info.path.length - 1;
      for (let j = 0; j < end; j++) {
        let element = rays[j];
        if (!element) {
          element = bar.clone();
          rays.push(element);
          tray.stage.add(element);
        }
        const [a, b] = info.path[j],
          [c, d] = info.path[j + 1];
        const x = X(a) + (j ? 0 : 14),
          y = Y(b);
        const stop = j + 1 === end && !info.done;
        const r =
          stop && c === 5 ? X(4) + 41 : stop && c === -1 ? X(0) - 41 : X(c) - (j + 1 === end && info.done ? 17 : 0);
        const s = Math.min(137, Math.max(-137, Y(d)));
        element.position.set((x + r) * 0.5, (y + s) * 0.5, 11.6);
        element.rotation.z = Math.atan2(s - y, r - x);
        element.scale.x = Math.hypot(r - x, s - y) + 0.41;
      }
      rays.forEach((g, i) => (g.visible = i < end));
    }
    links.forEach((move, i) => move(state.light[i], info.lit.has(i), dt, state.t === 0));
    set(info.done, state.t);
  };
};

// The Hermit's last device is made from the emblems at the ticket stops.
// Their places are deliberately different from the order of the journey.
function emblem(k: number) {
  const b = new Fitter();
  if (k === 0) {
    b.circle(0, 0, 8, 48, 12, brass);
    b.roll(0, 0, 14, 45, 3, leaf);
    b.circle(0, 0, 14, 42, 3, cream);
    b.radial(0, 0, 16.1, 37, 60, 0.87, 3.25, ochre);
    b.radial(0, 0, 16.3, 35, 12, 2.73, 7, iron);
    for (const [a, l] of [
      [-1.131, 18],
      [2.084, 28],
    ])
      b.brass.box(3.92, l, 1.6, iron, [(sin(a) * l) / 2, (cos(a) * l) / 2, 18], [0, 0, -a]);
    b.screw(0, 0, 19, 3.24);
    for (const side of [-1, 1]) {
      b.brass.box(6.7, 16, 5, brass, [side * 24, -43, 6], [0, 0, side * 0.44]);
    }
  } else if (k === 1) {
    b.block(0, 1, 4, 64, 78, 11, 6, ochre, 3, true);
    b.block(0, 0, 11, 54, 64, 12, 4, '#d46b2b', 2);
    b.light.box(39, 61, 3, leaf, [0, 0, 19], undefined, 1.81);
    b.light.ball(14, cream, [0, -11, 21], [0.74, 1.19, 0.33], 18, 1.73);
    b.brass.add(new T.ConeGeometry(49, 27, 4), '#1c7560', [0, 46, 8], [0, 0, 0], [1, 0.95, 0.67]);
    b.block(0, -39, 7, 78, 11, 25, 4, brass, 2, true);
    for (const d of [-1, 1]) b.brass.cyl(2.21, 2.21, 67, brass, [d * 19, 0, 23]);
    b.brass.ball(6, leaf, [0, 59, 7]);
  } else {
    b.block(0, 0, 5, 75, 101, 6, 8, ochre, 1.72);
    b.panel(
      0,
      0,
      8.32,
      73,
      99,
      (c, w, h) => {
        paper(c, w, h, '#f1bd79', 13, 0.341);
        outline(c, 4, 4, w - 8, h - 8, 6, iron, 1.4);
        text(c, 'LINE 13', w / 2, 17, 9, iron);
        text(c, '13', w / 2, 44, 41, sealing);
        c.setLineDash([2, 2]);
        outline(c, 0, 69, w, h, 1, iron, 1);
        text(c, 'SINGLE', w / 2, 82, 11.2, iron);
      },
      3.76,
      8,
    );
    b.circle(-25, 59 - 52, 8.48, 4.36, 0.44, pitch);
    b.circle(25, 43, 8.48, 4.36, 0.44, pitch);
  }
  return b;
}
export const stamps: Movement = (tray) => {
  workshop(tray, '#133035', 9);
  const b = new Fitter();
  cabinet(b, '#763124', (c, w, h) => {
    c.translate(w / 2, h / 2);
    text(c, 'A L D E R W I C K      •      1 3', 0, -117, 14, leaf);
    for (const d of [-1, 1]) {
      c.fillStyle = leaf;
      c.fillRect(d * 202 - 84, -117, 168, 1.33);
      dot(c, d * 113, -117, 2.33, cream);
    }
  });
  const buttons = [1, 2, 0].map((k, i) => {
    const x = (i - 1) * 199,
      y = 4;
    const name = ['Clock', 'Lamp', 'Ticket'][k];
    b.circle(x, y, 1, 90, 5, soot);
    b.roll(x, y, 4, 88, 2, brass);
    b.roll(x, y, 2.7, 78, 0.91, leaf);
    b.circle(x, y, 6, 73, 8, ['#0e4148', '#702739', '#163044'][k]);
    b.radial(x, y, 6.1, 82, 36, 1.37, 6.09, brass);
    b.panel(
      x,
      -111,
      6,
      139,
      34,
      (c, w, h) => {
        paper(c, w, h, iron);
        text(c, name, w / 2, h / 2 + 1, 20, cream);
      },
      2.466,
      9,
    );
    b.rule(x, -111, 6.37, 139, 34, 8, 1.47);
    const s = new Fitter();
    s.light.torus(78, 3.01, mint, [0, 0, 11], undefined, tau, 1.378);
    s.panel(
      54,
      52,
      31,
      38,
      38,
      (c, w, h) => {
        c.fillStyle = mint;
        c.fillRect(0, 0, w, h);
        text(c, String(1 + k), 19, 21, 26, iron);
      },
      3.45,
      19,
    );
    const frame = s.join(tray.stage, x, y);
    const model = emblem(k).join(tray.stage, x, y, 12, k === 2 ? 0.14 : 0);
    const pad = tray.pad(k, x + 340, 166, 188, 229, i + 1 + '. ' + name);
    return (picked: boolean, t: number, dt: number) => {
      const f = tray.hover === k || tray.press === k;
      const z = tray.press === k ? 9 : picked ? 15 : f ? 19 : 10;
      model.position.z = tray.reduced ? 10 : damp(model.position.z, z, 16.53, dt);
      model.rotation.y = tray.reduced ? 0 : sin(t * 2.3 + i) * 0.153 * smooth(0, 5, model.position.z - 10);
      frame.visible = picked;
      if (pad.getAttribute('aria-pressed') !== String(picked)) pad.setAttribute('aria-pressed', String(picked));
    };
  });
  b.join(tray.stage);
  return (s, dt) => buttons.forEach((run, i) => run(s.entered.includes([1, 2, 0][i]), s.t, dt));
};
