import * as T from 'three';
import { damp, smooth } from '../core/math';
import { flow, spin } from '../story/machines';
import { brass, cream, Fitter, leaf, ochre, paper, pitch, seat, text } from './craft';
import { workshop, type Movement, type Tray } from './tray';

const { PI, sin, cos } = Math;
const blue = '#40caff',
  shade = '#65322a',
  cobalt = '#154256';
const half = PI / 2;

// Centreline of a half-inch brass elbow. The sight strip and its little
// float follow the same curve, even where the water is coming backwards.
function pipe(straight: boolean) {
  const pts: T.Vector3[] = [];
  for (let i = 0; i <= 16; i++) {
    const a = (half * i) / 16;
    pts.push(new T.Vector3(straight ? 0 : 24 - 24 * cos(a), straight ? 24 - (48 * i) / 16 : 24 - 24 * sin(a), 0));
  }
  pts.unshift(new T.Vector3(0, 41, 0));
  pts.push(new T.Vector3(straight ? 0 : 41, straight ? -41 : 0, 0));
  return new T.CatmullRomCurve3(pts);
}

function valve(tray: Tray, i: number, x: number, y: number, curve: T.CatmullRomCurve3, straight: boolean) {
  const body = new Fitter();
  body.circle(0, 0, 0.87, 37.9, 2.4, '#865032', 40);
  body.circle(0, 0, 1.93, 35.18, 2.41, '#093241', 40);
  body.roll(0, 0, 2.88, 33.35, 0.75, '#3b766d');
  body.radial(0, 0, 3.56, 30.3, 12, 1, 4, ochre);
  body.screw(-16, -16, 4.35, 3.05);
  body.screw(16, 16, 4.35, 3.05);
  body.brass.add(new T.TubeGeometry(curve, 26, 12.27, 18), '#cb6535', [0, 0, 14.6]);
  body.base.add(new T.TubeGeometry(curve, 25, 5.62, 12), pitch, [0, 0, 24.2]);
  for (const side of [0, 1]) {
    const start = straight || side === 0;
    for (const [away, w, r, c] of [
      [31, 2, 13.2, shade],
      [36, 6.85, 14.72, brass],
      [39.62, 1.58, 14.89, leaf],
    ] as const) {
      body.brass.cyl(
        r,
        r,
        w,
        c,
        [start ? 0 : away, side === 0 ? away : straight ? -away : 0, 14.6],
        [0, 0, start ? 0 : half],
        22,
      );
    }
  }
  const turn = body.join(tray.stage, x, y);
  const paint = new Fitter();
  paint.light.add(new T.TubeGeometry(curve, 26, 4.32, 12), blue, [0, 0, 26], undefined, 1, 1.31);
  const channel = paint.join(turn);
  const d = new Fitter();
  d.light.ball(2.95, cream, [0, 0, 30], 1, 9, 1.24);
  const float = d.join(channel);
  const button = tray.pad(i, 340 + x, 162 - y, 83, 83, 'Turn joint ' + (i + 1), '30%');
  let rounds = 0,
    old = 0,
    last = '';
  const bit = straight ? 5 : 3;
  return (value: number, from: number, dt: number, reset: boolean, water: boolean, t: number) => {
    if (reset || old === 0) {
      for (rounds = 0, old = bit; old !== value && rounds < 4; rounds++) old = spin(old);
      turn.rotation.z = -rounds * half;
    }
    if (value !== old) {
      rounds++;
      old = value;
    }
    const hold = tray.press === i ? -2.61 : tray.hover === i ? 2.92 : 0;
    turn.position.z = tray.reduced ? 0 : damp(turn.position.z, hold, 24, dt);
    turn.rotation.z = tray.reduced ? -rounds * half : damp(turn.rotation.z, -rounds * half, 24, dt);
    if (Math.abs(turn.rotation.z + rounds * half) < 0.002) turn.rotation.z = -rounds * half;
    channel.visible = water;
    if (water) {
      const forward = 1 << (rounds % 4) === from;
      const u = tray.reduced ? 0.5 : (t * 1.78) % 1;
      curve.getPointAt(forward ? u : 1 - u, float.position);
    }
    const access = value + ':' + water;
    if (access !== last) {
      const ends = ['north', 'east', 'south', 'west'].filter((_, i) => value & (1 << i));
      button.setAttribute(
        'aria-label',
        'Turn joint ' + (i + 1) + ', ' + ends.join(' and ') + (water ? ', water flowing' : ''),
      );
      last = access;
    }
  };
}

function reservoir(tray: Tray) {
  const b = new Fitter(),
    x = -265;
  b.brass.cyl(12, 12, 54, ochre, [28, 0, 13.8], [0, 0, half], 16);
  b.light.cyl(4, 4, 55, blue, [27.5, 0, 25], [0, 0, half], 12, 1.24);
  for (const d of [-1, 1]) b.block(d * 24, -58, 6, 11, 41, 11, 3, ochre, 1, true);
  b.block(0, -76, 6.83, 80, 9, 12, 4, brass, 1.24, true);
  b.block(0, -6, 12, 72, 122, 24, 24, cobalt, 4);
  b.block(0, 44, 14, 75, 10, 23, 5, brass, 2, true);
  b.block(0, -53, 14, 75, 10, 23, 5, brass, 2, true);
  b.block(0, -5, 23, 60, 79, 9, 11, '#142337', 2.1);
  b.block(0, 63, 6, 9, 44, 8, 3, brass, 1, true);
  b.rule(0, -5, 28, 59, 80, 10, 2.2);
  b.circle(0, 87, 8, 27, 9, '#732d25');
  b.roll(0, 87, 13, 25, 3.4, brass);
  b.circle(0, 87, 13, 21.6, 4, cream);
  for (let i = -6; i <= 6; i++) {
    const a = i * 0.331;
    b.brass.box(1.27, i % 2 ? 3 : 6, 1, i < 4 ? pitch : '#be4021', [-17 * sin(a), 87 + 17 * cos(a), 16], [0, 0, a]);
  }
  b.circle(0, 87, 17.6, 3.1, 2, pitch);
  b.panel(
    0,
    -104,
    6,
    82,
    28,
    (c, w, h) => {
      paper(c, w, h, cobalt);
      text(c, 'TANK', 41, 15, 15, cream);
    },
    2.5,
    7,
  );
  b.rule(0, -104, 6.14, 82, 28, 7, 1.38);
  for (let i = 0; i < 6; i++) {
    b.brass.box(i % 2 ? 10 : 16, 1.6, 1, cream, [-19, 21 - i * 11, 31.5]);
  }
  b.join(tray.stage, x);
  const n = new Fitter();
  n.brass.box(2.4, 21, 1, '#db4330', [0, 5, 0]);
  const needle = n.join(tray.stage, x, 87, 16.8);
  const glass = new Fitter();
  glass.block(0, 25, 0, 49, 50, 1.9, 3, '#0691ca', 0.51);
  glass.light.box(46, 2.9, 1, blue, [0, 50, 1]);
  glass.light.box(2.2, 43, 0.65, '#53cdf5', [17, 25, 1.27]);
  const fill = glass.join(tray.stage, x, -39, 28.6);
  const bubbles = Array.from({ length: 5 }, (_, i) => {
    const b = new Fitter();
    b.light.torus(i % 2 ? 1.5 : 2.4, 0.44, '#87defd');
    return b.join(tray.stage, x + 4 + ((i * 13) % 12) - 6, 4, 30.9);
  });
  return (t: number, wet: number, dt: number) => {
    const wave = tray.reduced ? 0 : sin(5 * t);
    needle.rotation.z = damp(needle.rotation.z, 1.24 - wet * 0.278 + wave * 0.093, 10, dt);
    fill.scale.y = damp(fill.scale.y, 1.26 - wet * 0.061 + 0.031 * wave, 7.4, dt);
    bubbles.forEach((b, i) => (b.position.y = -32 + ((t * 0.68 + 0.303 * i) % 1) * (fill.scale.y * 50 - 13)));
  };
}

function bakery(tray: Tray) {
  const b = new Fitter(),
    x = 265;
  b.brass.cyl(12, 12, 52, ochre, [-29, 0, 13.8], [0, 0, half], 16);
  b.block(0, -14, 7.1, 75, 109, 22, 5, '#9e3830', 2.1);
  b.block(0, -70, 12, 85, 11, 24, 5, brass, 1.84, true);
  b.block(18, 64, 6, 14, 41, 11, 1.89, shade);
  b.block(18, 83, 8, 18, 6, 14, 2, '#af5940');
  b.panel(
    0,
    -13,
    18.4,
    74,
    100,
    (c, w, h) => {
      paper(c, w, h, '#c65d38');
      c.strokeStyle = '#ffd69790';
      c.lineWidth = 1.16;
      for (let i = 0; i < 11; i++) {
        c.beginPath();
        c.moveTo(0, i * 10);
        c.lineTo(w, i * 10);
        for (let j = 0; j < 5; j++) {
          const x = j * 19 + (i % 2) * 9.5;
          c.moveTo(x, 10 * i);
          c.lineTo(x, 10 * i + 10);
        }
        c.stroke();
      }
    },
    2,
  );
  b.block(0, -25, 20, 57, 62, 7, 19, '#351728', 1.3);
  b.block(0, -46, 26, 57, 14, 7, 3, shade, 2);
  b.rule(0, -25, 23.61, 55, 61, 18, 2.26, brass);
  for (let i = -4; i <= 4; i++) {
    const c = i % 2 ? cream : '#be3630';
    b.block(i * 9.86, 23, 23, 9.79, 30, 12, 3.35, c);
    b.base.cyl(4.85, 4.85, 9.5, c, [i * 9.86, 10, 24.1], [half, 0, 0], 18);
  }
  for (const d of [-1, 1]) {
    b.brass.box(58, 9, 13, '#4c312c', [22 * d, 54, 16], [0, 0, -d * 0.54]);
    b.brass.box(58, 2.5, 14, brass, [22 * d, 55, 16], [0, 0, -d * 0.54]);
  }
  b.block(0, 42, 7, 67, 24, 14, 4, '#efaf50');
  b.panel(
    0,
    -104,
    6,
    88,
    28,
    (c, w, h) => {
      paper(c, w, h, '#692630');
      text(c, 'BAKERY', 44, 15, 14.3, cream, 76);
    },
    2.4,
    7,
  );
  b.rule(0, -104, 6.24, 88, 28, 7, 1.2);
  b.join(tray.stage, x);
  const f = new Fitter();
  f.block(0, -24, 24, 49, 51, 2, 17, '#db4918', 0.7);
  f.light.ball(18, '#ffb342', [0, -22, 26], [1.13, 1.03, 0.17], 20, 1.7);
  f.light.cyl(4, 4, 20, blue, [-45, 0, 25], [0, 0, half], 12, 1.24);
  const fire = f.join(tray.stage, x);
  const pastry = new Fitter();
  pastry.base.ball(19, '#d17928', [0, 6, 1], [1.18, 0.74, 0.51], 24);
  pastry.base.ball(17, '#f6ab48', [-1, 9, 2], [1.136, 0.66, 0.514], 20);
  for (let i = -1; i < 2; i++)
    pastry.base.add(new T.CapsuleGeometry(1.56, 6.08, 4, 10), cream, [i * 8, 13, 9], [0, 0.26 * i, -0.41]);
  const bread = pastry.join(tray.stage, x, -37, 28);
  const puffs = Array.from({ length: 5 }, () => {
    const p = new Fitter();
    p.base.ball(4.4, '#ecd4a7', [0, 0, 0], 1, 11);
    return p.join(tray.stage, x + 18, 86, 8.5);
  });
  let oven = 0;
  return (on: boolean, dt: number) => {
    oven = on ? oven + dt : 0;
    bread.visible = fire.visible = on;
    const h = tray.reduced ? 1 : smooth(0.037, 0.497, oven);
    bread.scale.set(1, 0.23 + 0.77 * h, 1);
    puffs.forEach((p, i) => {
      const u = tray.reduced ? i * 0.2 : (oven * 0.95 + i * 0.2) % 1;
      p.visible = on;
      p.position.y = 86 + u * 44;
      p.position.x = x + 18 - 12 * u + sin(8 * u) * 3.26;
      p.scale.setScalar(sin(u * PI) * 1.58);
    });
  };
}

export const mains: Movement = (tray) => {
  workshop(tray, '#193449', 1);
  const b = new Fitter();
  b.block(0, 0, -15, 672, 314, 27, 14, '#5e3225', 4);
  b.block(0, 0, -7, 666, 308, 12, 12, brass, 3, true);
  b.panel(
    0,
    0,
    -0.76,
    656,
    298,
    (c, w, h) => {
      paper(c, w, h, '#16555c', 51, 0.22);
      for (const d of [-1, 1]) seat(c, w / 2 + d * 265, h / 2, 66, 0.55);
      for (let i = 0; i < 15; i++)
        seat(c, w / 2 + ((i % 5) - 2) * 84, h / 2 + (Math.floor(i / 5) - 1) * 84, 39, 0.86);
    },
    1.7,
    11,
  );
  b.rule(0, 0, 0, 646, 289, 9, 1.5);
  b.rule(0, 0, 0.36, 434, 266, 6, 2.19, brass);
  for (const x of [-313, 313]) for (const y of [-136, 136]) b.screw(x, y, 0.96, 4);
  b.join(tray.stage);
  const s = pipe(true),
    e = pipe(false);
  const group = Array.from({ length: 15 }, (_, i) => {
    const tube = i === 1 || i === 6;
    return valve(tray, i, ((i % 5) - 2) * 84, (1 - Math.floor(i / 5)) * 84, tube ? s : e, tube);
  });
  const dial = reservoir(tray),
    loaf = bakery(tray);
  let old = '',
    wet = new Set<number>(),
    done = false;
  const route = new Array(15).fill(0);
  return (state, dt) => {
    const key = state.joints.join('/');
    if (key !== old) {
      old = key;
      ({ wet, done } = flow(state.joints));
      let prev = 4;
      for (const i of wet) {
        route[i] = i === 5 ? 8 : prev === i + 5 ? 4 : prev === i - 5 ? 1 : prev === i + 1 ? 2 : 8;
        prev = i;
      }
    }
    const t = tray.reduced ? 0 : state.t;
    group.forEach((set, i) => set(state.joints[i], route[i], dt, state.t === 0, wet.has(i), t));
    dial(t, wet.size, dt);
    loaf(done, dt);
  };
};
