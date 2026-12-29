import * as T from 'three';
import { damp } from '../core/math';
import { arms, beat, inBand } from '../story/machines';
import { brass, cabinet, cream, Fitter, iron, leaf, mint, ochre, pitch, sealing, soot, tau, text } from './craft';
import { workshop, type Movement, type Tray } from './tray';

const { PI, sin, cos } = Math;
const point = (value: number) => ((value - 0.5) * 146 * PI) / 180;
const dark = '#133247';

function dial(tray: Tray, k: number) {
  const x = (k - 1) * 201,
    y = -6;
  const b = new Fitter();
  b.circle(0, 0, 2, 96, 6, pitch, 80);
  b.circle(0, 0, 5, 92, 5, ochre, 80);
  b.roll(0, 0, 7, 90, 2.3, brass);
  b.circle(0, 0, 8, 86, 5, iron, 80);
  b.panel(
    0,
    0,
    11,
    169,
    169,
    (c, w, h) => {
      const middle = w * 0.5;
      c.translate(middle, h * 0.5);
      const g = c.createRadialGradient(0, 0, 6, 0, 0, middle);
      g.addColorStop(0, '#1c3746');
      g.addColorStop(0.76, '#102940');
      g.addColorStop(1, '#061021');
      c.fillStyle = g;
      c.fillRect(-middle, -middle, w, h);
      const centre = point(arms[k]),
        span = point(0.615);
      c.save();
      c.rotate(centre);
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, middle, -PI / 2 - span, -PI / 2 + span);
      c.closePath();
      c.clip();
      c.fillStyle = '#489583';
      c.fillRect(-80, -86, 160, 80);
      c.lineWidth = 2.7;
      c.strokeStyle = '#d5ffcb';
      c.beginPath();
      for (let j = -10; j < 8; j++) {
        c.moveTo(6 * j, -89);
        c.lineTo(j * 6 + 40, 0);
      }
      c.stroke();
      c.restore();
      c.beginPath();
      c.arc(0, 0, 41, 0, tau);
      c.fillStyle = dark;
      c.fill();
      c.lineWidth = 1.36;
      c.strokeStyle = '#ab834f';
      c.stroke();
      c.font = 'bold 10px Georgia';
      c.fillStyle = '#ffdf9b';
      for (let n = 0; n < 7; n++) {
        const a = point(n / 6),
          near = Math.abs(a - centre) < span + 0.031;
        c.save();
        c.rotate(a);
        c.fillStyle = near ? dark : cream;
        c.fillText(String(n * 10), 0, -55);
        c.restore();
      }
      text(c, 'No. 0' + (k + 1), 0, 69, 11, leaf);
    },
    2.6,
    84.5,
  );
  b.roll(0, 0, 11.51, 84.5, 1.24);
  for (let n = 0; n <= 30; n++) {
    const a = point(n / 30);
    b.brass.box(
      n % 5 ? 1.26 : 2.66,
      n % 5 ? 5.7 : 12,
      1,
      Math.abs(n / 30 - arms[k]) < 0.115 ? soot : cream,
      [sin(a) * 73.3, cos(a) * 73.3, 11.9],
      [0, 0, -a],
    );
  }
  for (const j of [-1, 1]) {
    const a = point(arms[k] + j * 0.115);
    b.brass.box(2.77, 42, 1.4, leaf, [sin(a) * 62, cos(a) * 62, 12.21], [0, 0, -a]);
    b.screw(65 * j, -52, 11.93, 2.66);
  }
  b.block(0, -37, 12, 81, 27, 2, 9, brass, 1, true);
  b.block(0, 111, 6, 58, 25, 11, 9, ochre, 2, true);
  b.block(0, 111, 9, 44, 18, 12, 7, pitch, 2);
  for (let i = 0; i <= 2; i++) b.circle((i - 1) * 12, 111, 15, 5, 2, iron, 18);
  b.join(tray.stage, x, y);
  const markers = ['WAIT', 'STOP', 'SET'].map((caption, i) => {
    const s = new Fitter();
    s.panel(
      0,
      -37,
      14.23,
      77,
      23,
      (c, w, h) => {
        c.fillStyle = [pitch, '#8d312c', mint][i];
        c.fillRect(0, 0, w, h);
        text(c, caption, 38.5, 12, 15, [leaf, cream, iron][i]);
      },
      2.8,
      6,
    );
    s.light.ball(5.8, ['#873936', '#ffc673', '#43eab7'][i], [(i - 1) * 12, 111, 16], [1, 1, 0.51], 14, 1.29);
    return s.join(tray.stage, x, y);
  });
  const hand = new Fitter();
  const p = new T.Shape();
  p.moveTo(-2, -19);
  p.lineTo(-5, -9);
  p.lineTo(-6, 53);
  p.lineTo(0, 80);
  p.lineTo(6, 53);
  p.lineTo(5, -9);
  p.lineTo(2, -19);
  p.closePath();
  hand.brass.extrude(p, 2, cream, [0, 0, 0], undefined, 0.67, 3);
  hand.circle(0, 0, 3.5, 13, 4, brass);
  hand.roll(0, 0, 6, 10, 1, leaf);
  hand.screw(0, 0, 6, 6);
  const needle = hand.join(tray.stage, x, y, 15);
  const tips = [sealing, leaf, mint].map((colour, i) => {
    const tip = new Fitter();
    tip.light.box(6.5, 46, 1, colour, [0, 32, 3.03], undefined, i === 1 ? 1.67 : 1.141);
    tip.light.cone(4.57, 19, colour, [0, 64, 3.03], [0, 0, 0], 4);
    return tip.join(needle);
  });
  const selected = new Fitter();
  selected.light.torus(94, 2.45, leaf, [0, 0, 9], undefined, tau, 1.18);
  for (const d of [-1, 1]) selected.light.cone(6, 9, leaf, [d * 88, 0, 15], [0, 0, (d * PI) / 2], 4);
  const focus = selected.join(tray.stage, x, y);
  const lamp = new Fitter();
  lamp.light.torus(85, 3.2, mint, [0, 0, 13], undefined, tau, 1.38);
  const good = lamp.join(tray.stage, x, y);
  const button = tray.pad(k, 340 + x, 162 - y, 193, 192, 'Hold signal ' + (k + 1), '50%');
  let lock = false,
    angle = 0,
    last = '';
  return (t: number, count: number) => {
    const here = k === count;
    const stop = k < count;
    if (!stop) angle = point(beat(t, k));
    if (stop && !lock) angle = point(arms[k] + Math.max(-0.11, Math.min(0.11, beat(t, k) - arms[k])));
    lock = stop;
    const can = here && inBand(t, k);
    const i = stop ? 2 : here ? 1 : 0;
    markers.forEach((m, j) => (m.visible = j === i));
    needle.rotation.z = -angle;
    const label = stop ? 'Signal set' : !here ? 'Wait for signal' : can ? 'Stop now' : 'Stop at the stripes';
    if (label !== last) {
      button.setAttribute('aria-disabled', String(!here));
      button.setAttribute('aria-label', k + 1 + '. ' + label);
      last = label;
    }
    tips.forEach((m, j) => (m.visible = (stop ? 2 : can ? 1 : 0) === j));
    good.visible = stop || can;
    focus.visible = here;
  };
}

export const signals: Movement = (tray) => {
  workshop(tray, '#352c38', 3);
  const b = new Fitter();
  cabinet(b, '#183745', (c, w, h) => {
    c.translate(w / 2, h / 2);
    for (let j = -1; j <= 1; j++) {
      for (const d of [-1, 1]) {
        c.fillStyle = leaf;
        c.fillRect(j * 201 + 67 * d - 21, -105, 42, 1.8);
      }
    }
    text(c, 'L A N T E R N    •    W A T C H', 0, 121, 13, leaf);
  });
  b.join(tray.stage);
  const instruments = [0, 1, 2].map((i) => dial(tray, i));
  return (state) => instruments.forEach((fn) => fn(state.t, state.count));
};

function light(tray: Tray, k: number) {
  const x = ((k % 3) - 1) * 102,
    y = (1 - Math.floor(k / 3)) * 91;
  const holder = new Fitter();
  holder.circle(0, 0, 2, 43, 6, pitch, 48);
  holder.circle(0, 0, 5, 39.8, 4, brass);
  holder.roll(0, 0, 6, 38, 1.38, leaf);
  holder.circle(0, 0, 7, 36, 4, soot);
  holder.radial(0, 0, 9.9, 32, 20, 1.65, 4.6, brass);
  holder.circle(0, 0, 9, 29, 3, ochre);
  holder.screw(-33.6, 0, 8.5, 2.43);
  holder.screw(33.6, 0, 8.5, 2.43);
  holder.join(tray.stage, x, y);
  const lamp = new Fitter();
  lamp.base.ball(25, '#163141', [0, 0, 5], [1, 1, 0.715], 28);
  lamp.roll(0, 0, 6, 25, 2.36, leaf);
  const loop = new T.CatmullRomCurve3(
    [
      [-6, -16],
      [-9, 6],
      [-6, 11],
      [-3, 4],
      [0, 11],
      [3, 4],
      [6, 11],
      [9, 6],
      [6, -16],
    ].map(([x, y]) => new T.Vector3(x, y, 23 - 0.0175 * (x * x + y * y))),
  );
  lamp.brass.add(new T.TubeGeometry(loop, 48, 1.32, 8), brass);
  lamp.base.ball(5, '#abc4c6', [-12.4, 13.2, 17.55], [1.034, 0.5, 0.354], 12);
  const shell = lamp.join(tray.stage, x, y, 8);
  const fire = new Fitter();
  fire.light.ball(23, '#ffc35d', [0, 0, 9], [1.046, 1.046, 0.679], 28, 1.346);
  fire.light.add(new T.TubeGeometry(loop, 48, 2, 8), cream, [0, 0, 1], undefined, 1, 2.43);
  fire.light.torus(36, 1.65, leaf, [0, 0, 3], undefined, tau, 1.412);
  for (let a = 0; a < 12; a++) {
    const turn = (a * tau) / 12;
    fire.light.box(2, 6.75, 0.91, '#ffe98c', [31 * sin(turn), 31 * cos(turn), 4], [0, 0, -turn], 1.59);
  }
  const bulb = fire.join(shell);
  const glow = new Fitter();
  const halo = glow.panel(
    0,
    0,
    28,
    112,
    112,
    (c, w, h) => {
      const g = c.createRadialGradient(56, 56, 9, 56, 56, 56);
      g.addColorStop(0, '#ffde6d98');
      g.addColorStop(0.69, '#ffab382d');
      g.addColorStop(1, '#ffad4100');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    },
    1,
  );
  halo.material.transparent = true;
  halo.material.blending = T.AdditiveBlending;
  halo.material.alphaTest = 0;
  halo.material.depthWrite = false;
  const haze = glow.join(shell);
  const pad = tray.pad(k, x + 340, 162 - y, 98, 90, 'Lamp ' + (k + 1), '42%');
  let last = -1,
    spring = 0;
  return (on: boolean, t: number, dt: number) => {
    if (+on !== last) {
      pad.setAttribute('aria-pressed', String(on));
      spring = t ? 1 : 0;
      last = +on;
    }
    bulb.visible = haze.visible = on;
    const d = tray.press === k ? -4.51 : tray.hover === k ? 2.95 : 0;
    spring = damp(spring, 0, 14, dt);
    shell.position.z = tray.reduced ? 8 : damp(shell.position.z, 8 + d - spring * 6, 24, dt);
    halo.material.opacity = tray.reduced ? 0.63 : Math.min(1, 0.737 + sin(3.13 * t + k) * 0.043 + 0.31 * spring);
  };
}

function gauge(tray: Tray, d: number) {
  const b = new Fitter(),
    x = 226 * d;
  b.block(0, 0, 2, 109, 230, 6, 46, ochre, 2, true);
  b.block(0, 0, 5, 101, 222, 4, 42, pitch, 1.2);
  b.block(0, 0, 8, 94, 212, 3, 40, '#132c3c', 1);
  b.rule(0, 0, 10, 84, 201, 36, 1.04);
  b.circle(0, 34, 11, 35, 2, ochre);
  b.circle(0, 34, 12, 32, 2, iron);
  b.roll(0, 34, 13.5, 33.3, 0.9, leaf);
  b.panel(
    0,
    34,
    13.71,
    60,
    60,
    (c, w, h) => {
      c.fillStyle = cream;
      c.fillRect(0, 0, w, h);
      c.translate(w / 2, h / 2);
      for (let n = 0; n < 10; n++) {
        const a = (n / 9 - 0.5) * 3.704;
        c.save();
        c.rotate(a);
        c.fillStyle = n === 9 ? sealing : iron;
        c.fillRect(-0.94, -27, 1.88, 6);
        c.restore();
      }
      text(c, d < 0 ? 'IN' : 'OUT', 0, 13, 9.3, iron);
    },
    3.1,
    30,
  );
  for (let j = -1; j <= 1; j++) {
    b.block(j * 12, -42, 11.21, 6.4, 49, 3.7, 2.4, '#933f32', 1);
    b.block(j * 12, -42, 14.11, 1.6, 44, 3, 0.8, '#e09543', 0.7);
  }
  for (let j = -5; j <= 5; j++) {
    b.brass.box(38, 2.01, 2, brass, [0, -42 + j * 4.12, 16]);
  }
  b.screw(0, 81, 12, 4);
  b.screw(0, -82, 12, 4);
  b.join(tray.stage, x, 0);
  const n = new Fitter();
  n.brass.box(2.41, 24, 1.21, sealing, [0, 9, 0]);
  n.screw(0, 0, 1, 3);
  const needle = n.join(tray.stage, x, 34, 16.41);
  return (lights: number, dt: number) => {
    const u = (0.5 - (d < 0 ? 9 : lights) / 9) * 3.704;
    needle.rotation.z = tray.reduced ? u : damp(needle.rotation.z, u, 9, dt);
  };
}
export const switchboard: Movement = (tray) => {
  workshop(tray, '#23344c', 4);
  const b = new Fitter();
  cabinet(b, '#773a29', (c, w, h) => {
    c.translate(w / 2, h / 2);
    for (let i = 0; i < 3; i++) {
      c.fillStyle = pitch;
      c.fillRect(-100, (i - 1) * 91 - 6, 200, 12);
      c.fillRect((i - 1) * 102 - 6, -91, 12, 182);
    }
  });
  for (let i = -1; i <= 1; i++) {
    b.brass.cyl(4, 4, 181, brass, [102 * i, 0, 1]);
    b.brass.cyl(4, 4, 390, brass, [0, 91 * i, 1], [0, 0, PI / 2]);
  }
  b.join(tray.stage);
  const left = gauge(tray, -1),
    right = gauge(tray, 1),
    grid = Array.from({ length: 9 }, (_, i) => light(tray, i));
  return (s, dt) => {
    let n = 0;
    grid.forEach((set, i) => {
      const on = !!(s.lamps & (1 << i));
      if (on) n++;
      set(on, s.t, dt);
    });
    left(n, dt);
    right(n, dt);
  };
};
