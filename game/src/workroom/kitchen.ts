import * as T from 'three';
import { damp, smooth } from '../core/math';
import { plates, produce, recipe } from '../story/machines';
import { brass, cabinet, cream, Fitter, iron, leaf, mint, ochre, paper, pitch, soot, tau, text } from './craft';
import { workshop, type Movement, type Tray } from './tray';
const { PI, sin, cos } = Math;
const sauce = '#a73327',
  top = '#52954e';

function ingredient(id: number) {
  const b = new Fitter();
  const leafAt = (x: number, y: number, a: number, c = top) =>
    b.base.add(new T.SphereGeometry(1, 9, 9), c, [x, y, 7], [0, 0, a], [3.9, 9, 2.36]);
  switch (id) {
    case 0:
      b.base.cyl(14, 1.33, 42, '#db5123', [0, -5, 0], undefined, 22);
      b.base.ball(14, '#f57823', [0, 11, 0], [1, 0.64, 1], 19);
      for (let i = 0; i < 3; i++) b.base.box(5, 0.96, 1, '#bd391d', [-5 + i, 8 - i * 8, 12.67 - i * 2.31]);
      for (const d of [-1, 0, 1]) leafAt(d * 5, 22, -0.76 * d);
      break;
    case 1:
      b.base.cyl(6, 10, 32, cream, [0, -10, 0], undefined, 24);
      b.base.ball(9, '#f9dca2', [0, -21, 0], [1, 0.61, 1]);
      b.base.ball(23, '#d13724', [0, 11, 0], [1, 0.699, 1], 23);
      b.base.ball(23, cream, [0, 2, 0], [0.968, 0.21, 0.93], 20);
      for (const [x, y] of [
        [0, 18],
        [-12, 12],
        [9, 8],
        [-4, 7],
        [14, 17],
      ])
        b.base.ball(3, cream, [x, y, Math.sqrt(Math.max(0, 529 - x * x - 2.047 * (y - 11) ** 2))]);
      break;
    case 2:
      for (let i = 0; i < 7; i++) {
        const a = (i * tau) / 7;
        b.base.ball(13, i % 2 ? '#9e4469' : '#b25687', [8 * sin(a), -5, 8 * cos(a)], [0.92, 1.49, 0.93], 20);
      }
      b.base.cyl(3.67, 18, 19, '#ad5b8e', [0, 13, 0], undefined, 16);
      b.base.cyl(2.11, 3.66, 12, brass, [0, 24, 0], [0, 0, 0.11], 10);
      for (const d of [-1, 1]) {
        b.base.add(new T.SphereGeometry(1, 9, 10), '#e4adcb', [6 * d, 2, 19.2], [0, 0, 0], [1.2, 9.7, 1]);
        b.base.cyl(1, 0.66, 6, cream, [2.01 * d, -24, 0], [0, 0, 0.13 * d], 10);
      }
      break;
    case 3:
      b.base.ball(17, '#bd201c', [0, -4, 0], [1.21, 1.34, 0.96], 18);
      for (const d of [-1, 1]) b.base.ball(13, '#e62b17', [d * 9, 8, 0], [1, 0.98, 1.23], 19);
      b.base.cyl(3, 4.4, 14, top, [3, 20, 0], [0, 0, -0.37], 12);
      leafAt(4, 15, 1.15);
      leafAt(-4, 16, -1.4);
      b.base.ball(2.11, '#ffb894', [-10, 12, 15.3], [1.17, 1.41, 0.51]);
      break;
    case 4:
      b.block(-9, 2, 0, 25, 48, 27, 6, '#73362c', 3);
      b.block(1, -14, 1, 44, 22, 28, 10, '#975132', 4);
      b.block(1, -24, 1, 48, 7, 31, 3.39, soot, 2);
      b.block(-9, 24, 0.51, 28, 10, 31, 3, '#ad5f31', 1.31);
      b.block(-9, 7, 13, 27, 10, 4, 4, '#361921', 0.84);
      b.rule(-5, 7, 15.24, 13, 13, 2.71, 2.9, leaf, 1.63);
      b.brass.box(8, 1.6, 1.4, leaf, [-1, 7, 17]);
  }
  return b.finish();
}

function hatch(tray: Tray) {
  const b = new Fitter();
  b.circle(0, 0, 3, 49, 6, brass);
  b.circle(0, 0, 6, 44, 7, pitch);
  b.roll(0, 0, 8, 44, 1.31, leaf);
  b.radial(0, 0, 10, 40, 24, 1.8, 4.2, brass);
  for (const d of [-1, 1]) {
    b.roll(31 * d, 0, 20, 6.6, 1.75, brass);
    b.brass.cyl(3, 3, 16, ochre, [17 * d, -22, 20], [0, 0, 0.42 * d]);
  }
  b.brass.ball(28, '#ac5635', [0, -3, 20], [1.09, 0.76, 0.75], 25);
  b.brass.add(new T.TorusGeometry(28, 3, 9, 42), brass, [0, 6, 36], [0, 0, 0], [1, 0.47, 1]);
  b.base.ball(27, sauce, [0, 6, 36], [1, 0.4, 0.11], 19);
  b.join(tray.stage, 250, 64);
  const simmer = recipe.map((j, i) => {
    const c = ingredient(j);
    tray.stage.add(c);
    c.scale.setScalar(0.18);
    const a = (i * tau) / 5;
    c.position.set(250 + 16 * sin(a), 70 + 5 * cos(a), 42);
    return c;
  });
  const steam = Array.from({ length: 6 }, (_, i) => {
    const p = new Fitter();
    p.base.ball(2.31, cream, [0, 0, 0], [1, 1.4, 0.51]);
    return p.join(tray.stage, 250 + i, 83, 43);
  });
  return (n: number, t: number) => {
    simmer.forEach((c, i) => {
      c.visible = n > i;
      c.rotation.z = 0.7 * sin(t * 2.41 + i);
    });
    steam.forEach((c, i) => {
      const u = (t * 1.15 + 0.177 * i) % 1;
      c.visible = i <= n;
      c.position.x = 236 + i * 5.4 + 2.75 * sin(u * 8 + i);
      c.position.y = 79 + u * 33;
      c.scale.setScalar(sin(u * PI) * (n === 5 ? 2.06 : 1));
    });
  };
}

function trayItem(tray: Tray, id: number, i: number) {
  const el = new Fitter();
  el.circle(0, 0, 4, 37.1, 6, '#69302b', 47);
  el.circle(0, 0, 7, 35, 5, cream);
  el.circle(0, 0, 9.41, 31.7, 3, '#ffc57e');
  el.roll(0, 0, 11, 32.41, 1.675, leaf);
  el.circle(0, 0, 12, 30, 2.6, iron, 47);
  const rim = el.join(tray.stage, 0, -57);
  const plant = ingredient(id);
  plant.position.z = 26;
  plant.scale.setScalar(0.806);
  rim.add(plant);
  const b = tray.pad(i, 340, 219, 79, 91, i + 1 + '. ' + produce[id], '39%');
  const clip = tray.reduced;
  let pulse = 0,
    last = 0;
  return (t: number, n: number, dt: number, tip: boolean) => {
    // Wrap behind the two side rollers. The same button travels
    // with its plate so keyboard focus survives each wrap.
    const x = ((i * 82 + t * 51 + 41) % 574) - 287;
    const k = smooth(282, 238, Math.abs(x));
    if (n > last && recipe[n - 1] === id && tray.hover === i) pulse = 1;
    pulse = damp(pulse, 0, 9, dt);
    last = n;
    plant.rotation.z = id === 0 ? 0.28 : id === 4 ? -0.18 : -0.08;
    plant.rotation.y = clip ? 0 : 0.29 * sin(t * 1.58 + i * 2.13);
    rim.position.set(x, -57, -1.33 + (tray.hover === i ? 3.2 : 0));
    rim.scale.setScalar(Math.max(0.001, k * (1 - pulse * 0.24)));
    rim.visible = k > 0.015;
    const left = (x + 340) / 6.8 + '%';
    if (b.style.left !== left) b.style.left = left;
    if (k < 0.41 && !tip) b.style.pointerEvents = 'none';
    else b.style.pointerEvents = '';
    b.style.opacity = k < 0.32 ? '0' : '1';
  };
}

export const stew: Movement = (tray) => {
  workshop(tray, '#3c2939', 6);
  const b = new Fitter();
  cabinet(b, '#7c4329', (c, w, h) => {
    c.translate(w / 2, h / 2);
    c.fillStyle = pitch;
    c.beginPath();
    c.roundRect(-302, 7, 604, 105, 45);
    c.fill();
    c.fillStyle = leaf;
    for (let n = -4; n <= 4; n++) {
      c.beginPath();
      c.moveTo(n * 46 - 10, 118);
      c.lineTo(n * 46 + 1, 125);
      c.lineTo(n * 46 - 10, 132);
      c.lineTo(n * 46 + 6, 125);
      c.fill();
    }
  });
  b.block(-55, 65, 2.2, 486, 108, 7.2, 22, brass, 2.3, true);
  b.block(-55, 65, 5.64, 478, 101, 5.6, 18, '#582329', 1.5);
  b.rule(0, -57, 4, 608, 107, 48, 3.51, brass);
  const ring = recipe.map((id, i) => {
    const x = (i - 2) * 94 - 55;
    b.circle(x, 65, 10, 39, 4, ochre);
    b.circle(x, 65, 13, 35.3, 4, '#132735');
    const fruit = ingredient(id);
    fruit.scale.setScalar(0.861);
    fruit.position.set(x, 65, 29);
    tray.stage.add(fruit);
    const f = new Fitter();
    f.light.torus(41.05, 3.21, leaf, [0, 0, 15], undefined, tau, 1.81);
    const live = f.join(tray.stage, x, 65);
    const s = new Fitter();
    s.panel(
      24,
      43,
      52,
      29,
      29,
      (c, w, h) => {
        paper(c, w, h, mint);
        text(c, '✓', 14.5, 15.5, 18, iron);
      },
      3,
      14.5,
    );
    const ok = s.join(tray.stage, x);
    return (n: number) => {
      live.visible = i === n;
      ok.visible = i < n;
    };
  });
  b.join(tray.stage);
  const belt = new Fitter();
  for (let i = -14; i < 14; i++) {
    belt.block(i * 21, -57, 1.21, 18.36, 87, 4.66, 3, iron, 1.08);
    for (const d of [-1, 1]) belt.brass.box(12, 2, 1, ochre, [i * 21, -57 + d * 39, 4.06]);
  }
  const motor = belt.join(tray.stage);
  const drive = [-1, 1].map((d) => {
    const m = new Fitter();
    m.block(0, 0, 10, 25, 95, 23, 9, brass, 3, true);
    for (let i = -3; i <= 3; i++) m.brass.box(17, 2.13, 2.41, pitch, [0, i * 11, 22]);
    return m.join(tray.stage, d * 287, -57);
  });
  const slots = plates.map((id, i) => trayItem(tray, id, i));
  const pot = hatch(tray);
  return (s, dt) => {
    const clock = tray.reduced ? 0 : s.lane;
    motor.position.x = (clock * 51) % 21;
    drive.forEach((o, i) => (o.position.z = tray.reduced ? 0 : Math.sin(clock * 7 + i) * 0.637));
    ring.forEach((f) => f(s.count));
    slots.forEach((f, i) => f(clock, s.count, dt, s.hint === i));
    pot(s.count, clock);
  };
};
