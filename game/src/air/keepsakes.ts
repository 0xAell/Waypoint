import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { Rng } from '../core/math';
import { Landscape, type Point } from '../core/scenery';
import { brass, gold, ink, jade, milk, pool, wood } from '../inside/art';
import { handcart } from './handcart';
import { deck } from './hoist';
import { steam } from './exhaust';
import { lighthouseAngle } from './freight';

const { sin, cos, PI } = Math;
const sides = [-1, 1], tau = PI * 2;
const wine = '#922936', indigo = '#234376', leather = '#643b30', cream = '#fff3d3';
const ring: Point = [PI / 2, 0, 0];

function lathe(profile: number[][], count = 24) {
  return new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), count);
}

function stand(p: Landscape, high: number, colour: string) {
  const { b } = p;
  for (const d of sides) {
    for (const v of sides) {
      const x = d * 0.309, z = v * 0.383;
      b.block([x, high * 0.489, z], [0.069, high * 0.968, 0.068], colour, undefined, 0.426);
      for (const y of [0.032, 0.143, high - 0.208])
        b.block([x, y, z], [0.076, 0.064, 0.079], y < 0.1 ? ink : brass);
      b.rail([x, high - 0.316, z], [x, high - 0.088, z * 0.37], 0.041, colour);
    }
  }
  b.block([0, 0.184, 0], [0.656, 0.047, 0.781], wood, undefined, 0.63);
  b.block([0, high - 0.123, 0], [0.692, 0.104, 0.833], colour, undefined, 0.509);
  b.block([0, high - 0.061, 0], [0.765, 0.053, 0.912], brass, undefined, 0.715);
  b.block([0, high - 0.021, 0], [0.771, 0.042, 0.919], '#aa6038');
}

// A waxed green slate. Nina has drawn the hands on her father's clock,
// their two faces, and the rhythm she will tap out on the landing.
function slate() {
  const map = canvasTexture(512, 320, (g, w, h) => {
    const r = new Rng(4932);
    g.fillStyle = '#21464a';
    g.fillRect(0, 0, w, h);
    for (let j = 0; j < 413; j++) {
      g.fillStyle = r.pick(['#fbfde811', '#274d4916', '#0019341b']);
      g.beginPath();
      g.ellipse(r.range(0, w), r.range(0, h), r.range(0.7, 56), r.range(0.08, 4), -0.296, 0, tau);
      g.fill();
    }
    g.lineJoin = g.lineCap = 'round';
    const stroke = (dots: number[][], colour = '#fff9e7', pen = 6) => {
      g.lineWidth = pen;
      g.strokeStyle = colour;
      for (const k of [-1, 1]) {
        g.globalAlpha = k < 0 ? 0.527 : 0.794;
        g.beginPath();
        for (const [x, y] of dots) g.lineTo(x + r.range(-1.68, 1.68), y + r.range(-1.74, 1.74));
        g.stroke();
      }
    };
    const circle = (x: number, y: number, rx: number, ry: number, colour?: string) =>
      stroke(Array.from({ length: 24 }, (_, i) =>
        [x + rx * sin(i * tau / 23), y + ry * cos(i * tau / 23)]), colour);
    const peach = '#ffb27b', yellow = '#fff592';
    circle(122, 138, 91, 89, yellow);
    for (let i = 0; i < 12; i++) {
      const a = tau * i / 12;
      stroke([[122 + 71 * cos(a), 138 + 71 * sin(a)], [122 + 78 * cos(a), 138 + 78 * sin(a)]]);
    }
    stroke([[89, 86], [122, 138], [183, 111]], peach, 9);
    for (const [x, y, size] of [[302, 87, 1], [413, 122, 0.741]]) {
      circle(x, y, 48 * size, 42 * size);
      stroke([[x - 21 * size, y + 8], [x, y + 21], [x + 21 * size, y + 8]], peach);
      for (const d of sides) {
        const u = x + d * size;
        stroke([[x, y + size * 67], [u + d * 56 * size, 166]]);
        stroke([[x, 199], [u + d * 24 * size, 231]]);
        stroke([[u + d * 13, y - 7], [u + d * 13, y - 1]], yellow, 8);
      }
      stroke([[x, y + size * 43], [x, 199]]);
    }
    for (const x of [168, 216]) circle(x, 265, 8, 8, peach);
    stroke([[266, 265], [362, 266]], peach, 13);
  });
  return new T.Mesh(new T.PlaneGeometry(0.573, 0.358), new T.MeshLambertMaterial({ map }));
}

function school(p: Landscape) {
  const { b } = p, top = 0.893;
  stand(p, top, '#206259');
  // Shoulder bag, leather straps and a rolled-up exercise book.
  b.block([0, 0.374, 0.133], [0.472, 0.337, 0.237], leather, undefined, 0.613);
  b.block([0, 0.507, 0.176], [0.483, 0.159, 0.196], '#a7542e');
  for (const d of sides) {
    b.block([d * 0.138, 0.409, 0.269], [0.047, 0.354, 0.036], leather);
    b.block([d * 0.138, 0.414, 0.284], [0.061, 0.061, 0.026], brass);
    b.rail([d * 0.096, 0.578, 0.131], [d * 0.084, 0.677, 0.138], 0.021, leather);
  }
  b.block([0, 0.677, 0.138], [0.184, 0.026, 0.028], leather);
  b.column([0, 0.253, 0.324], 0.047, 0.447, milk, [0, 0, PI / 2], 12);
  const angle = -0.181, board = new Landscape();
  board.b.block([0, 0, 0], [0.603, 0.389, 0.033], ink);
  for (const d of sides) {
    board.b.block([d * 0.301, 0, 0], [0.036, 0.423, 0.048], wood);
    board.b.block([0, d * 0.194, 0], [0.604, 0.036, 0.049], '#cf8745');
    for (const v of sides) board.b.column([d * 0.299, v * 0.194, 0.023], 0.012, 0.013, brass, ring);
    b.rail([d * 0.228, top, -0.384], [d * 0.233, top + 0.481, -0.187], 0.037, wood);
    b.rail([d * 0.228, top, -0.047], [d * 0.233, top + 0.376, -0.163], 0.043, wood);
  }
  const sketch = slate();
  sketch.position.z = 0.017;
  board.root.add(sketch);
  board.root.position.set(0, top + 0.419, -0.145);
  board.root.rotation.x = angle;
  p.root.add(board.finish());
  // Three books, a ripe apple and a tin of sharpened pencils.
  for (const [i, hue] of [wine, jade, indigo].entries()) {
    p.place([-0.128 + 0.018 * sin(i), top + 0.051 * i, 0.184], 0.162 * sin(3.61 * i + 0.113), () => {
      b.block([0, 0.026, 0], [0.344, 0.041, 0.191], milk);
      for (const y of [0.004, 0.048]) b.block([0, y, 0], [0.367, 0.008, 0.213], hue);
      b.block([-0.174, 0.026, 0], [0.017, 0.052, 0.211], hue);
      b.block([0.076, 0.024, 0.099], [0.039, 0.038, 0.008], hue);
    });
  }
  const apple: Point = [-0.216, top + 0.226, 0.193];
  p.place(apple, -0.213, () => {
    b.column([0, -0.073, 0], 0.064, 0.005, '#152d4f', undefined, 13);
    b.add(lathe([[0, -0.062], [0.027, -0.074], [0.046, -0.069], [0.072, -0.032], [0.083, 0.019],
      [0.073, 0.057], [0.049, 0.077], [0.019, 0.069], [0, 0.051]], 16), '#ec3126', [0, 0, 0],
      undefined, undefined, 1, 0.341);
    b.rail([0, 0.052, 0], [0.023, 0.115, 0], 0.012, leather, 6);
    b.round([0.057, 0.112, 0.011], [0.049, 0.013, 0.021], '#668c36', [0.13, -0.12, 0.4]);
  });
  b.column([0.196, top, 0.237], 0.089, 0.005, '#864732', undefined, 15);
  b.column([0.196, top + 0.094, 0.237], 0.076, 0.189, jade, undefined, 20);
  for (const y of [0.017, 0.179]) b.column([0.196, top + y, 0.237], 0.079, 0.019, gold, undefined, 20);
  b.column([0.196, top + 0.189, 0.237], 0.067, 0.009, ink, undefined, 20);
  for (const [i, hue] of [wine, milk, indigo, '#ff7f34', jade].entries()) {
    const h = 0.299 + 0.051 * cos(i * 1.337), a = i * tau / 5;
    p.place([0.196, top + 0.041, 0.237], [0.264 * sin(a), 0, -0.262 * cos(a)], () => {
      b.column([0, h / 2, 0], 0.014, h, hue, undefined, 6);
      b.cone([0, h + 0.017, 0], 0.014, 0.034, milk);
      b.cone([0, h + 0.034, 0], 0.006, 0.012, ink);
    });
  }
}

function paperBoat() {
  const p = new Landscape(), { b } = p;
  for (const d of sides) {
    const inside: Point = [-d * 0.086, 0.019, d * 0.032];
    const tip: Point = [d * 0.093, 0.019, d * 0.032];
    b.facet([-d * 0.053, -0.019, d * 0.022], [d * 0.052, -0.019, d * 0.022], tip, wine, 1, inside);
    b.facet([d * 0.052, -0.019, d * 0.022], [d * 0.052, -0.019, -d * 0.022], [d * 0.086, 0.019, -d * 0.032],
      wood, 1, tip);
  }
  b.block([0, 0.016, 0], [0.159, 0.009, 0.058], '#c17f49');
  b.column([-0.009, 0.095, 0], 0.004, 0.154, wood, undefined, 6);
  for (const d of sides) {
    for (const flip of sides) {
      const a: Point = [-0.009, 0.029, 0], u: Point = [-0.009, d < 0 ? 0.126 : 0.154, 0];
      const v: Point = [0.074 * d, 0.034, 0.019 * d];
      b.facet(a, flip > 0 ? v : u, flip > 0 ? u : v, d < 0 ? '#d45c36' : cream);
    }
  }
  b.block([-0.031, 0.161, 0], [0.046, 0.019, 0.005], wine, [0, 0.13, 0.147]);
  const boat = p.finish();
  boat.name = 'Ship in the tea';
  return boat;
}

function tea(p: Landscape) {
  const { b } = p, top = 1.167;
  stand(p, top, '#225767');
  const china = '#fff2c3';
  const cup = -0.084, offset = 0.237;
  p.place([cup, top, offset], 0, () => {
    b.column([0, 0, 0], 0.169, 0.005, '#804229', undefined, 24);
    b.add(lathe([[0, 0], [0.103, 0], [0.189, 0.031], [0.203, 0.047], [0.201, 0.053],
      [0.172, 0.042], [0.112, 0.024], [0, 0.021]], 32), china, [0, 0, 0]);
    b.add(lathe([[0.197, 0.04], [0.204, 0.047], [0.201, 0.054]], 32), indigo, [0, 0, 0]);
    b.add(lathe([[0, 0.021], [0.069, 0.021], [0.079, 0.031], [0.068, 0.044],
      [0.113, 0.072], [0.138, 0.131], [0.143, 0.184], [0.129, 0.184], [0.125, 0.132],
      [0.099, 0.087], [0, 0.052]], 32), china, [0, 0, 0]);
    for (const y of [0.115, 0.163]) {
      const r = y > 0.14 ? 0.143 : 0.133;
      b.add(lathe([[r - 0.004, y - 0.009], [r + 0.004, y + 0.009]], 32), indigo, [0, 0, 0]);
    }
    b.add(new T.TorusGeometry(0.054, 0.012, 7, 20), china, [0.149, 0.119, 0]);
    b.column([0, 0.153, 0], 0.13, 0.029, '#974423', undefined, 32);
    for (let j = 0; j < 8; j++) {
      const a = j * PI / 4;
      b.round([0.131 * cos(a), 0.102, 0.131 * sin(a)], [0.008, 0.008, 0.008], indigo);
    }
  });
  // A little striped pot and its turned wooden handle.
  p.place([0.051, top, -0.169], -0.098, () => {
    b.add(lathe([[0, 0], [0.092, 0], [0.127, 0.018], [0.161, 0.078], [0.159, 0.164],
      [0.126, 0.213], [0.109, 0.243], [0, 0.241]], 24), jade, [0, 0, 0]);
    b.column([0, 0.136, 0], 0.162, 0.069, china, undefined, 24);
    b.column([0, 0.241, 0], 0.124, 0.029, brass, undefined, 24);
    b.round([0, 0.249, 0], [0.118, 0.056, 0.118], jade);
    b.round([0, 0.317, 0], [0.033, 0.037, 0.033], brass);
    b.add(new T.TorusGeometry(0.094, 0.021, 7, 23), leather, [0.183, 0.129, 0]);
    b.rail([-0.132, 0.093, 0], [-0.231, 0.164, 0], 0.097, jade, 12);
    b.rail([-0.221, 0.152, 0], [-0.284, 0.251, 0], 0.069, jade, 12);
    b.rail([-0.276, 0.236, 0], [-0.301, 0.263, 0], 0.083, brass, 12);
  });
  const boat = paperBoat(), heat = steam(0.267);
  const waterline = top + 0.168;
  boat.position.set(cup, waterline, offset);
  heat.mesh.position.set(cup - 0.054, waterline, offset - 0.051);
  p.root.add(boat, heat.mesh);
  const shimmer = pool(p.root, cup, offset, 0.208, 0.194, gold, 0, waterline + 0.001, true);
  return (t: number, arrival: number, reduced: boolean) => {
    boat.rotation.y = 0.131 + 0.279 * sin(1.636 * t);
    boat.rotation.z = 0.06 * cos(3.487 * t);
    heat.update(t);
    const swept = lighthouseAngle(arrival, reduced) - lighthouseAngle(5.126, reduced);
    shimmer.material.opacity = arrival < 4.51 ? 0 : Math.max(0, cos(swept)) ** 29 * 0.81;
  };
}

function bowls(p: Landscape) {
  const { b } = p, top = 0.937;
  p.place([0, 0, 0], 0, () => handcart(p, '#274365'), 0.676);
  for (const d of sides) {
    for (const v of sides) b.column([d * 0.353, 0.778, v * 0.589], 0.024, 0.241, brass);
    b.block([0, 0.394, d * 0.231], [0.453, 0.141, 0.394], milk, undefined, 0.418, 0.596);
    b.block([0, 0.397, d * 0.231], [0.077, 0.148, 0.407], wine);
  }
  b.block([0, top - 0.046, 0], [0.769, 0.067, 1.277], indigo, undefined, 0.427);
  b.block([0, top - 0.014, 0], [0.773, 0.026, 1.281], brass);
  b.block([0, top - 0.002, 0], [0.726, 0.005, 1.242], wine);
  // A heavy foot and concave inside share a 33 mm stacking pitch.
  const bowl = lathe([[0, 0], [0.045, 0], [0.054, 0.005], [0.054, 0.011], [0.068, 0.021],
    [0.092, 0.061], [0.101, 0.074], [0.106, 0.08], [0.106, 0.087], [0.108, 0.091],
    [0.096, 0.091], [0.093, 0.074], [0.074, 0.043], [0.057, 0.033], [0, 0.033]], 20);
  const stripe = lathe([[0.106, 0.079], [0.109, 0.089], [0.106, 0.092]], 20);
  for (const [x, z, n] of [[-0.16, 0.412, 4], [0.125, 0.411, 4], [-0.028, 0.09, 5]]) {
    b.column([x, top, z], 0.084, 0.005, '#681c26', undefined, 14);
    for (let j = 0; j < n; j++) {
      const at: Point = [x, top + 0.033 * j, z];
      b.add(bowl, cream, at, undefined, undefined, 1, 0.482);
      b.add(stripe, j % 2 ? jade : indigo, at);
    }
  }
  b.column([0.196, top + 0.123, -0.107], 0.088, 0.246, jade, undefined, 16);
  b.column([0.196, top + 0.234, -0.107], 0.092, 0.027, brass, undefined, 16);
  for (const d of sides) {
    b.rail([0.196, top + 0.139, -0.107], [0.196 + d * 0.132, top + 0.502, -0.112], 0.027, wood, 7);
    b.round([0.196 + d * 0.141, top + 0.536, -0.112], [0.062, 0.093, 0.029],
      d > 0 ? '#d0c2c6' : wood, [0.228, d * 0.341, -d * 0.352]);
  }
}

export function keepsakes(course: number) {
  const p = new Landscape();
  const update = course === 0 ? school(p) : course === 1 ? tea(p) : bowls(p);
  const root = p.finish();
  root.position.set(0.907, deck, -7.224);
  root.rotation.y = course === 2 ? -0.091 : -0.196;
  root.name = ['Nina’s slate', 'Tea at Saltwind', 'Thirteen bowls'][course];
  return { root, update };
}
