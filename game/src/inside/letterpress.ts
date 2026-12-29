import * as T from 'three';
import { canvasTexture, type Builder } from '../core/builder';
import { ease, plate } from '../core/joinery';
import { lerp, smooth } from '../core/math';
import { pressCart } from '../story/route';
import { beam, brass, curve, gold, halo, half, ink, milk, Paint, PI, pool, sign, star, type XYZ } from './art';
import { Cutaway } from './boom';

const { sin, cos, sqrt } = Math;
const sage = '#48a590',
  ocean = '#135755',
  teal = '#0d353f',
  pine = '#032936',
  oak = '#99452a',
  mahogany = '#53242a',
  satin = '#db8235',
  red = '#b13134';
const pair = [-1, 1] as const;
const forward: XYZ = [half, 0, 0];
const tau = 2 * PI;

function spoked(b: Builder, x: number, y: number, z: number, r: number, d: number, c: string, turn = false) {
  const n = turn ? 7 : 10;
  b.torus(r * 0.933, r * 0.067, c, [x, y, z]);
  b.torus(r * 0.846, r * 0.032, brass, [x, y, z]);
  for (let i = 0; i < n; i++) {
    const a = (tau * i) / n;
    const p = (u: number): XYZ => [x + sin(a) * u * r, y + cos(a) * u * r, z];
    beam(b, p(0.12), p(0.903), r * 0.041, c, 1, 5);
    if (turn) b.cyl(0.009, 0.009, 0.023, gold, p(0.927), forward, 6);
  }
  b.cyl(r * 0.243, r * 0.29, r * 0.38, teal, [x, y, z], forward, 14);
  b.cyl(r * 0.224, r * 0.224, r * 0.051, brass, [x, y, z + d * r * 0.193], forward, 14);
  b.cyl(r * 0.103, r * 0.145, r * 0.092, gold, [x, y, z + d * r * 0.253], forward, 8);
}

function desk(p: Paint) {
  const { b } = p;
  for (const d of pair) {
    b.cyl(0.043, 0.043, 1.005, ink, [d * 1.079, 0.326, 0], forward, 8);
    for (const z of pair) {
      b.box(0.096, 0.387, 0.091, teal, [d * 1.079, 0.491, z * 0.338]);
      spoked(b, 1.079 * d, 0.326, 0.492 * z, 0.326, z, pine);
      b.box(0.127, 0.326, 0.113, mahogany, [d * 1.44, 0.206, z * 0.346]);
      b.box(0.157, 0.044, 0.143, brass, [d * 1.44, 0.032, z * 0.346]);
    }
  }
  ease(b, 3.116, 0.1, 0.896, 0.012, oak, [0, 0.371, 0]);
  ease(b, 3.067, 0.459, 0.828, 0.021, ocean, [0, 0.605, 0]);
  for (const d of pair) {
    b.box(3.127, 0.034, 0.042, brass, [0, 0.759, 0.424 * d]);
    b.box(3.129, 0.093, 0.03, pine, [0, 0.785, 0.441 * d]);
    b.box(3.03, 0.019, 0.035, gold, [0, 0.797, 0.44 * d]);
    for (let j = 0; j < 8; j++) b.box(0.013, 0.257, 0.023, sage, [-1.41 + 0.4 * j, 0.563, d * 0.418]);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 2; j++) {
        const x = (i - 1.5) * 0.368,
          y = 0.482 + 0.149 * j;
        b.box(0.358, 0.138, 0.07, mahogany, [x, y, d * 0.432]);
        b.box(0.336, 0.119, 0.027, oak, [x, y, d * 0.474]);
        b.box(0.112, 0.055, 0.016, brass, [x, y, d * 0.494]);
        b.box(0.095, 0.026, 0.006, milk, [x, y, d * 0.503]);
        b.box(0.066, 0.008, 0.009, ink, [x, y, d * 0.505]);
        b.cyl(0.026, 0.016, 0.041, brass, [x + 0.114, y, d * 0.502], forward, 7);
      }
    const x = 1.408 * d;
    for (const dx of [-0.039, 0, 0.039]) b.box(0.01, 0.36, 0.012, brass, [x + dx, 0.62, 0.409]);
  }
  ease(b, 3.213, 0.094, 1.038, 0.023, mahogany, [0, 0.857, 0]);
  ease(b, 3.232, 0.044, 1.065, 0.014, '#bc6131', [0, 0.912, 0]);
  b.box(3.186, 0.012, 0.019, brass, [0, 0.858, 0.524]);
  for (let i = 0; i < 8; i++) b.box(3.187, 0.006, 0.002, '#814326', [0, 0.935, 0.125 * i - 0.44], [half, 0, 0]);
  // Low, weighted roof, canvas edged with scallops and a brass spine.
  for (const d of pair) {
    const x = d * 1.462;
    b.cyl(0.039, 0.056, 1.722, teal, [x, 1.73, -0.319], undefined, 10);
    for (const y of [1.01, 1.12, 2.134, 2.288, 2.389]) b.cyl(0.064, 0.064, 0.037, brass, [x, y, -0.319]);
    b.box(0.052, 0.052, 1.119, mahogany, [x, 2.267, 0.004]);
    beam(b, [x, 1.95, -0.319], [x, 2.263, 0.379], 0.022, brass);
    curve(
      b,
      [
        [x, 2.262, 0.541],
        [x, 2.293, 0.696],
        [x, 2.437, 0.646],
        [x, 2.371, 0.59],
      ],
      0.012,
      brass,
      10,
    );
    const a = new T.Shape();
    a.moveTo(-0.552, 2.248);
    a.lineTo(-0.552, 2.379);
    a.lineTo(0.005, 2.604);
    a.lineTo(0.552, 2.379);
    a.lineTo(0.552, 2.248);
    b.extrude(a, 0.052, sage, [x, 0, 0], [0, half, 0]);
    beam(b, [x, 2.294, -0.502], [x, 2.515, 0], 0.023, brass);
    beam(b, [x, 2.294, 0.502], [x, 2.515, 0], 0.023, brass);
    b.cyl(0.034, 0.034, 0.311, brass, [x, 2.61, 0]);
    b.ball(0.058, brass, [x, 2.759, 0], [0.77, 1.38, 0.77], 8);
  }
  ease(b, 3.132, 0.263, 1.101, 0.029, teal, [0, 2.351, -0.007]);
  for (let k = 0; k < 15; k++) {
    const c = k % 2 ? '#f5cc81' : '#157470',
      x = (k - 7) * 0.228;
    for (const d of pair) {
      b.box(0.229, 0.041, 0.736, c, [x, 2.49, d * 0.327], [0.35 * d, 0, 0]);
      b.cyl(0.114, 0.114, 0.026, c, [x, 2.321, d * 0.656], forward, 14);
      b.box(0.229, 0.088, 0.026, c, [x, 2.344, d * 0.656]);
    }
  }
  b.cyl(0.043, 0.043, 3.485, brass, [0, 2.621, 0], [0, 0, half], 10);
  plate(b, 2.957, 0.346, 0.037, 0.053, brass, [0, 2.079, 0.54]);
  sign(p.group, {
    text: 'Nina’s Print Shop',
    fg: '#ffe498',
    bg: '#103a42',
    pos: [0, 2.079, 0.563],
    w: 2.931,
    h: 0.325,
    light: 1.38,
  });
  for (const d of pair) {
    const x = 1.28 * d;
    star(p.l, [x, 2.085, 0.582], 0.069, gold, 2.31);
    b.cyl(0.008, 0.008, 0.314, brass, [d * 1.439, 2.268, 0.536], undefined, 6);
    // Oil lamp, milk white enamel shade and burner.
    b.torus(0.057, 0.007, brass, [x, 2.044, 0.377]);
    b.cyl(0.012, 0.012, 0.217, ink, [x, 1.922, 0.377]);
    b.cyl(0.032, 0.128, 0.082, teal, [x, 1.827, 0.377]);
    b.cyl(0.133, 0.137, 0.012, brass, [x, 1.78, 0.377]);
    p.l.ball(0.08, '#ffdb85', [x, 1.752, 0.377], [1, 1.175, 1], 9, 2.6);
    halo(p.group, [x, 1.727, 0.388], 0.864, '#ffac4c', 0.489);
  }
  pool(p.group, 0, 0, 4.241, 1.931, '#1c1020', 0.926, 0.035);
  pool(p.group, 0, 0.596, 4.8, 2.9, '#ffb859', 0.135, 0.048, true);
}

// The two wheels share an axle. The conrod is a fixed length, so at the
// low dead centre the chase kisses the paper and the bed can only move
// out during the open part of the stroke.
const hub = 1.675,
  throwRadius = 0.135,
  rod = 0.377;
export function pressMotion(a: number) {
  const x = throwRadius * sin(a),
    y = hub - throwRadius * cos(a);
  return {
    x,
    y,
    pin: y - sqrt(rod * rod - x * x),
    angle: -Math.asin(x / rod),
    feed: 0.233 * smooth(0.414, -0.823, cos(a)),
  };
}
// Feed, strike and swing the finished card out on the delivery fingers.
// Measured from the same clock as the cut-in and its mechanical sounds.
export const strikeAt = 0.87,
  deliverAt = 1.59,
  readAt = 2.32,
  handledAt = 3.37;
const park = 2.831;
export function delivery(t: number) {
  const winding = smooth(0.022, 1.718, t);
  const slide = 0.206 * smooth(1.427, 1.914, t);
  const swing = smooth(1.775, readAt, t);
  return {
    angle: lerp(-park, park, winding),
    slide,
    tilt:
      -half +
      (half + 0.105) * swing +
      0.033 * sin((t - 2.287) * 27) * smooth(2.174, 2.32, t) * (1 - smooth(2.332, 2.593, t)),
  };
}

function carriage(p: Paint) {
  const x = 0.616,
    z = 0.073,
    { b } = p;
  const pivot = new Paint(),
    link = new Paint(),
    chase = new Paint(),
    blank = new Paint();
  ease(b, 0.978, 0.104, 0.693, 0.027, pine, [x, 0.983, z]);
  ease(b, 0.874, 0.031, 0.562, 0.006, brass, [x, 1.042, z]);
  for (const d of pair) {
    const k = x + d * 0.381;
    b.cyl(0.081, 0.09, 0.081, ocean, [k, 1.099, z], undefined, 10);
    b.cyl(0.041, 0.046, 0.612, teal, [k, 1.421, z], undefined, 12);
    for (const y of [1.109, 1.146, 1.587, 1.638]) b.cyl(0.055, 0.055, 0.018, brass, [k, y, z], undefined, 12);
    curve(
      b,
      [
        [k, 1.636, z],
        [k - d * 0.022, 1.717, z],
        [x + d * 0.229, 1.739, z],
        [x, 1.724, z],
      ],
      0.05,
      ocean,
      11,
    );
    beam(b, [k, 1.104, z - 0.12], [x + d * 0.24, 1.611, z - 0.003], 0.032, teal);
    spoked(pivot.b, 0, 0, d * 0.083, 0.234, d, ocean, true);
    chase.b.cyl(0.066, 0.066, 0.096, brass, [d * 0.381, -0.039, z], undefined, 10);
    chase.b.box(0.213, 0.059, 0.118, teal, [d * 0.318, -0.037, z]);
  }
  b.cyl(0.069, 0.069, 0.321, teal, [x, hub, z + 0.057], forward, 12);
  pivot.b.cyl(0.032, 0.032, 0.083, oak, [0, -throwRadius, 0.137], forward, 12);
  pivot.b.cyl(0.022, 0.023, 0.038, brass, [0, -throwRadius, 0.197], forward, 9);
  ease(link.b, 0.041, rod, 0.022, 0.007, satin, [0, -rod * 0.5, 0]);
  link.b.box(0.017, rod * 0.844, 0.009, mahogany, [0, -rod * 0.5, 0.012]);
  for (const y of [0, -rod]) {
    link.b.cyl(0.046, 0.046, 0.03, brass, [0, y, 0], forward, 13);
    link.b.cyl(0.025, 0.025, 0.045, teal, [0, y, 0], forward, 8);
  }
  ease(chase.b, 0.562, 0.079, 0.39, 0.022, ocean, [0, -0.031, z]);
  chase.b.cyl(0.044, 0.044, 0.257, brass, [0, 0, z + 0.183], forward, 9);
  chase.b.box(0.513, 0.027, 0.376, mahogany, [0, -0.083, z]);
  chase.b.box(0.474, 0.005, 0.31, ink, [0, -0.097, z]);
  // Prop the work on a true pivot. The grippers take the blank by
  // its leading edge. The tray only rises after it has cleared the type.
  const lead = 0.184,
    finger = new Paint();
  blank.b.box(0.594, 0.374, 0.004, parchment, [0, lead, 0]);
  finger.b.box(0.708, 0.021, 0.022, teal, [0, 1.044, z + lead]);
  for (const d of pair) {
    const dx = d * 0.315;
    b.box(0.032, 0.037, 0.821, pine, [x + dx, 1.027, 0.111]);
    b.box(0.018, 0.007, 0.818, brass, [x + dx, 1.048, 0.113]);
    finger.b.box(0.022, 0.015, 0.458, oak, [dx, 1.056, z + lead - 0.224]);
    finger.b.cyl(0.023, 0.023, 0.089, brass, [dx, 1.06, z + lead], [0, 0, half], 11);
    finger.b.cyl(0.012, 0.012, 0.019, teal, [d * 0.359, 1.06, z + lead], [0, 0, half], 9);
    blank.b.box(0.033, 0.029, 0.011, brass, [d * 0.282, 0.014, 0.006]);
    blank.b.box(0.039, 0.316, 0.012, teal, [d * 0.261, 0.147, -0.009]);
  }
  const map = new T.Texture();
  map.colorSpace = T.SRGBColorSpace;
  const proof = new T.Mesh(new T.PlaneGeometry(0.462, 0.308), new T.MeshBasicMaterial({ map }));
  proof.position.set(0, lead, 0.0026);
  proof.visible = false;
  blank.group.add(proof);
  const wheel = pivot.finish(),
    bar = link.finish(),
    foot = chase.finish(),
    paper = blank.finish(),
    car = finger.finish();
  wheel.position.set(x, hub, z + 0.175);
  p.group.add(wheel, bar, foot, paper, car);
  return (a: number, slide = 0, tilt = -half, printed = false) => {
    const m = pressMotion(a);
    wheel.rotation.z = a;
    bar.position.set(x + m.x, m.y, z + 0.338);
    bar.rotation.z = m.angle;
    foot.position.set(x, m.pin, 0);
    car.position.set(x, 0, m.feed + slide);
    paper.position.set(x, 1.06, z + lead + m.feed + slide);
    paper.rotation.x = tilt;
    if (printed && !map.image) {
      const first = document.querySelector<HTMLImageElement>('[data-school]');
      if (first?.naturalWidth) {
        map.image = first;
        map.needsUpdate = true;
      }
    }
    proof.visible = printed && !!map.image;
  };
}
const parchment = '#f3d598';

// Poster frames use one small, shared canvas for the impressions from this
// save. Decoding the large keepsake never blocks the first scene.
function dryingRack(p: Paint) {
  const { b } = p;
  ease(b, 1.251, 0.883, 0.077, 0.022, oak, [-0.692, 1.418, -0.292]);
  b.box(1.163, 0.815, 0.027, pine, [-0.692, 1.418, -0.253]);
  for (const d of pair) {
    b.box(1.202, 0.016, 0.013, brass, [-0.692, 1.417 + d * 0.408, -0.236]);
    b.box(0.018, 0.824, 0.013, brass, [-0.692 + d * 0.595, 1.417, -0.236]);
  }
  const map = canvasTexture(640, 416, () => {});
  const canvas = map.image as HTMLCanvasElement,
    ctx = canvas.getContext('2d')!;
  function poster(x: number, y: number, w: number, h: number, col: string, k: string) {
    ctx.fillStyle = '#ffdf9b';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = col;
    ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
    ctx.fillStyle = '#ffbd5a';
    ctx.beginPath();
    ctx.arc(x + 0.53 * w, y + 0.357 * h, Math.min(w * 0.32, h * 0.284), 0, tau);
    ctx.fill();
    ctx.fillStyle = '#122c3b';
    for (let i = 0; i < 7; i++)
      ctx.fillRect(x + 6 + (i * (w - 12)) / 7, y + h * (0.44 + 0.08 * sin(i * 6.957)), (w - 12) / 7, h * 0.263);
    ctx.fillStyle = '#f8dd99';
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < 2; j++)
        ctx.fillRect(x + 11 + (i * (w - 12)) / 7, y + h * (0.477 + 0.08 * sin(i * 6.957) + 0.07 * j), 5, 5);
    ctx.textAlign = 'center';
    ctx.font = 'bold ' + Math.floor(w * 0.12) + 'px Georgia,serif';
    ctx.fillText(k, x + w * 0.5, y + h * 0.89, w * 0.857);
  }
  function print(x: number, y: number, w: number, h: number, image: HTMLImageElement) {
    ctx.fillStyle = milk;
    ctx.fillRect(x, y, w, h);
    ctx.drawImage(image, x + 7, y + 7, w - 14, h - 14);
  }
  let landscape: HTMLImageElement | undefined,
    photo: HTMLImageElement | undefined,
    negative = '',
    pressed = false;
  const ink = () => {
    ctx.fillStyle = '#10393c';
    ctx.fillRect(0, 0, 640, 416);
    if (landscape) print(24, 17, 408, 272, landscape);
    else {
      poster(24, 17, 185, 272, red, 'HARBOUR');
      poster(226, 17, 206, 272, '#207b76', 'ALDERWICK');
    }
    poster(449, 17, 168, 171, '#394e71', 'LINE 13');
    if (photo) print(445, 238, 179, 112, photo);
    else poster(447, 205, 171, 186, '#a53e31', 'FERRY');
    ctx.strokeStyle = '#e0b464';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 310, 408, 81);
    ctx.font = 'bold 38px Georgia,serif';
    ctx.fillStyle = '#fde4a0';
    ctx.textAlign = 'center';
    ctx.fillText(photo ? 'FOR NELL' : 'POSTCARDS', 228, 364);
    map.needsUpdate = true;
  };
  ink();
  const sheet = new T.Mesh(
    new T.PlaneGeometry(1.142, 0.747),
    new T.MeshBasicMaterial({ map, color: new T.Color(1.27, 1.1, 0.935) }),
  );
  sheet.position.set(-0.692, 1.421, -0.23);
  p.group.add(sheet);
  for (const x of [-1.107, -0.635, -0.311]) {
    b.box(0.029, 0.09, 0.027, satin, [x, 1.769, -0.211], [0, 0, x * 0.074]);
    b.box(0.034, 0.009, 0.028, brass, [x, 1.766, -0.208]);
  }
  return (framed: boolean, proof: string) => {
    if (pressed !== framed) {
      pressed = framed;
      if (framed) {
        const plate = document.querySelector<HTMLImageElement>('[data-school]');
        if (plate) {
          plate.loading = 'eager';
          plate
            .decode()
            .then(() => {
              if (pressed) {
                landscape = plate;
                ink();
              }
            })
            .catch(() => {});
        }
      } else {
        landscape = undefined;
        ink();
      }
    }
    if (negative !== proof) {
      negative = proof;
      photo = undefined;
      ink();
      if (!proof) return;
      const pic = new Image();
      pic.src = proof;
      pic
        .decode()
        .then(() => {
          if (negative === proof) {
            photo = pic;
            ink();
          }
        })
        .catch(() => {});
    }
  };
}

function typeCase(p: Paint) {
  const { b } = p;
  // Stacks catch a slightly different light on every other leaf.
  for (let i = 0; i < 8; i++) {
    b.box(
      0.372,
      0.011,
      0.243,
      i % 2 ? parchment : '#e0b978',
      [-0.974, 0.946 + i * 0.012, 0.117],
      [0, 0.02 + 0.036 * sin(i), 0],
    );
  }
  b.box(0.311, 0.003, 0.188, red, [-0.977, 1.037, 0.117]);
  for (let k = 0; k < 5; k++) {
    const a = (k * 2 * PI) / 5;
    b.box(0.007, 0.002, 0.054, gold, [-0.977 + 0.021 * sin(a), 1.039, 0.117 + 0.021 * cos(a)], [0, a, 0]);
  }
  const pigments = ['#ecad40', red, '#0e3568', '#0d694a'];
  for (let i = 0; i < 4; i++) {
    const x = -0.68 + 0.151 * i;
    b.cyl(0.061, 0.054, 0.117, mahogany, [x, 0.993, -0.003], undefined, 11);
    b.cyl(0.064, 0.064, 0.069, parchment, [x, 0.995, -0.003], undefined, 11);
    b.cyl(0.062, 0.062, 0.009, brass, [x, 1.052, -0.003]);
    b.cyl(0.054, 0.054, 0.008, pigments[i], [x, 1.055, -0.003]);
    b.box(0.053, 0.054, 0.006, pigments[i], [x, 0.994, 0.061]);
  }
  b.box(0.679, 0.058, 0.268, mahogany, [-0.402, 0.962, 0.316]);
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < 8; i++) {
      const x = -0.684 + i * 0.08,
        z = 0.251 + 0.107 * k;
      const high = 1.009 + 0.014 * cos(k * 8 + i);
      b.box(0.066, 0.066, 0.087, oak, [x, high - 0.034, z]);
      b.box(0.06, 0.007, 0.08, ink, [x, high, z]);
      for (const d of pair)
        b.box(0.01, 0.004, 0.052, brass, [x + d * 0.014, high + 0.004, z], [0, d * sin(i * 4.21 + k) * 0.596, 0]);
    }
  for (const x of [-1.361, 1.292]) {
    b.cyl(0.109, 0.089, 0.196, teal, [x, 1.031, -0.077], undefined, 10);
    for (const y of [0.978, 1.115]) b.cyl(0.112, 0.111, 0.017, brass, [x, y, -0.077], undefined, 10);
    for (let i = 0; i < 6; i++) {
      const a = i * 4.816;
      const v: XYZ = [x + 0.131 * sin(a), 1.311 + 0.037 * sin(2 * i), -0.077 + 0.139 * cos(a)];
      beam(b, [x, 1.008, -0.077], v, 0.012, i % 2 ? red : gold);
      b.ball(0.022, pigments[i % 4], v, [1, 2.117, 1], 7);
    }
  }
  // A rubber brayer with brass bearings, left on the ink slab.
  b.box(0.312, 0.026, 0.29, mahogany, [1.311, 0.951, 0.237]);
  b.box(0.283, 0.009, 0.26, pine, [1.311, 0.969, 0.237]);
  b.cyl(0.056, 0.056, 0.218, '#242739', [1.311, 1.026, 0.163], [0, 0, half], 16);
  for (const d of pair) {
    const x = 1.311 + d * 0.117;
    b.cyl(0.023, 0.023, 0.022, brass, [x, 1.026, 0.163], [0, 0, half], 11);
    beam(b, [x, 1.026, 0.163], [x, 1.017, 0.273], 0.009, satin);
    beam(b, [x, 1.017, 0.273], [1.311, 1.017, 0.273], 0.009, satin);
  }
  b.cyl(0.022, 0.029, 0.19, red, [1.311, 0.982, 0.367], [half - 0.3, 0, 0], 10);
  b.cyl(0.024, 0.024, 0.022, brass, [1.311, 1.009, 0.282], [half - 0.3, 0, 0], 10);
}

export class Letterpress {
  readonly root: T.Group;
  private screen: Cutaway;
  private stroke: ReturnType<typeof carriage>;
  private updateRack: (framed: boolean, pic: string) => void;
  private angle = 1.79;
  constructor(scene: T.Scene) {
    const p = new Paint();
    desk(p);
    this.stroke = carriage(p);
    typeCase(p);
    this.updateRack = dryingRack(p);
    this.root = p.finish(true);
    this.root.name = 'Nina’s print shop';
    this.root.position.set(pressCart.x, 0, pressCart.z);
    this.root.rotation.y = -half;
    this.screen = new Cutaway(this.root);
    scene.add(this.root);
    this.stroke(this.angle);
  }
  develop(framed: boolean, pic: string) {
    this.updateRack(framed, pic);
  }
  move(dt: number, reduced: boolean, time?: number) {
    if (time !== undefined) {
      const { angle, slide, tilt } = delivery(time);
      this.angle = angle;
      this.stroke(angle, slide, tilt, time >= strikeAt);
      return;
    }
    if (!reduced) this.angle = (this.angle + dt * 2.11) % tau;
    this.stroke(this.angle);
  }
  frame(cam: T.Vector3, aim: T.Vector3, t: number, aspect: number) {
    const truck = smooth(0.27, 2.489, t),
      push = smooth(1.106, 2.77, t);
    const close = pressCart.z + 0.616;
    cam.set(pressCart.x - 1.649 + 0.231 * truck, 1.94 - 0.601 * push, close + 0.516 - 0.468 * truck);
    aim.set(
      pressCart.x - 0.183 - 0.464 * truck,
      1.356 - 0.218 * smooth(0, 0.99, t) + 0.113 * smooth(1.607, 2.487, t),
      close,
    );
    const y = lerp(40.6, 36.5, push);
    return Math.max(y, (Math.atan((Math.tan((0.5 * y * PI) / 180) * lerp(1.183, 1.59, push)) / aspect) * 360) / PI);
  }
  view(p: XYZPoint, c: T.Vector3, walk: boolean, show: boolean) {
    // A long narrow shop should leave the view clear for someone standing
    // by its counter. Cover the three sections with one shared fade.
    let amount = 1;
    if (walk) {
      for (const dz of [-1.089, 0, 1.089]) amount = Math.min(amount, this.screen.between(p, c, 2.739, 0.902, 0.41, dz));
    }
    this.screen.set(amount);
    this.root.visible = show && amount > 0.003;
  }
}
type XYZPoint = { x: number; y: number; z: number };
