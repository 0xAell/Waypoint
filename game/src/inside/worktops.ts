import * as T from 'three';
import { Rng } from '../core/math';
import { canvasTexture, type Builder } from '../core/builder';
import { Paint, beam, brass, gold, half, jade, ink, milk, PI, rust, wood, type XYZ } from './art';
import { Panels, inset, nearby, region, tooth, unlit, type Brush } from './panels';
import { paintFor } from './shops';

const oak = '#a25c39',
  pine = '#cd834d',
  white = '#ffebc9',
  plum = '#512739',
  black = '#321c22';
const sides = [-1, 1];

// The first two columns give the stock's offset and scale on a common
// 93 cm high worktop. Keep mugs and books at hand scale even with Pip
// standing on the ground, eye level with the counter drawers.
const fittings = new Map<number, [number, number, string]>([
  [0, [0.03, 0.826, 'Please keep your slip']],
  [1, [-0.709, 0.633, 'Midnight loaves']],
  [2, [-0.767, 0.596, 'Tea for two']],
  [6, [0, 0.767, 'Late edition']],
  [9, [0, 0.825, 'Bought & sold']],
  [12, [0, 1, 'From Alderwick']],
  [13, [-0.68, 0.672, 'Arrivals']],
  [14, [-0.72, 0.589, 'Sold out']],
  [17, [0, 0.544, 'Seconds welcome']],
  [19, [0, 0.789, 'Last collection']],
  [21, [0, 0.789, 'Found']],
]);
const keys = [...fittings.keys()];

/** Broad contact patches on the varnished counter. Printed in the same
 * sheet as the little brass-framed signs, so no extra translucent planes. */
function varnish(c: Brush, index: number) {
  const rand = new Rng(index * 731 + 4);
  const light = c.createLinearGradient(0, 0, 0, 100);
  light.addColorStop(0, '#492126');
  light.addColorStop(0.34, '#985132');
  light.addColorStop(0.8, '#b46536');
  light.addColorStop(1, '#7d3e2e');
  c.fillStyle = light;
  c.fillRect(0, 0, 512, 100);
  for (let i = 0; i < 213; i++) {
    c.fillStyle = i % 2 ? '#4715163c' : '#ffc7692a';
    c.fillRect(rand.range(-71, 490), rand.range(0, 100), rand.range(9, 111), rand.range(0.36, 1.84));
  }
  function shade(x: number, z: number, width: number, depth: number, strength = 1) {
    c.save();
    c.translate(256 + 140 * x, 50 + 135 * (z - 0.206));
    c.scale(141 * width, 139 * depth);
    c.globalAlpha = strength;
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, '#250f19eb');
    g.addColorStop(0.492, '#260e1ca5');
    g.addColorStop(1, '#36131a00');
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  for (const d of sides) {
    shade(1.71 * d, 0.079, 0.22, 0.616);
    if (index === 0) {
      shade(d * 0.547, 0.19, 0.245, 0.247);
      shade(d * 1.123, 0.208, 0.246, 0.273);
    }
    if (index === 6 || index === 12) {
      shade(d * (index === 6 ? 0.766 : 0.89), 0.184, 0.584, 0.305);
      shade(d * 1.471, 0.189, 0.187, 0.156);
    }
    if (index === 17) {
      shade(d * 1.459, 0.199, 0.306, 0.223);
      shade(d * 0.86, 0.228, 0.383, 0.361);
    }
    if (index === 19 || index === 21) {
      shade(d * 1.444, 0.139, 0.269, 0.24);
      shade(d * 0.947, 0.234, 0.343, 0.303);
      shade(d * 0.474, 0.241, 0.321, 0.318);
    }
  }
  if (index === 1) {
    shade(-0.628, 0.194, 1.153, 0.473);
    shade(0.607, 0.251, 0.513, 0.317);
    shade(1.413, 0.204, 0.286, 0.192);
  } else if (index === 2) {
    shade(-0.769, 0.195, 0.733, 0.396);
    shade(0.369, 0.276, 0.516, 0.366);
    shade(1.202, 0.202, 0.31, 0.269);
  } else if (index === 9) {
    shade(-0.47, 0.223, 1, 0.316);
    shade(0.677, 0.202, 0.328, 0.293);
    for (const x of [-1.46, 1.429]) shade(x, 0.25, 0.348, 0.326);
  } else if (index === 13) {
    shade(-0.814, 0.211, 0.803, 0.363);
    shade(0.061, 0.234, 0.342, 0.261);
    shade(1.41, 0.182, 0.301, 0.237);
  } else if (index === 14) {
    shade(-0.718, 0.148, 0.773, 0.359);
    shade(1.299, 0.133, 0.247, 0.226);
  }
  shade(0, 0.217, index === 17 ? 0.414 : 0.696, 0.264, 0.84);
}

let letters: T.MeshBasicMaterial | undefined;
function tickets() {
  return (letters ??= unlit(
    canvasTexture(1024, 1152, (c) => {
      keys.forEach((n, i) => inset(c, (i % 2) * 512, Math.floor(i / 2) * 192 + 88, 512, 100, () => varnish(c, n)));
      keys.forEach((n, i) =>
        inset(c, (i % 2) * 512, Math.floor(i / 2) * 192, 512, 84, () => {
          const [, shadow, , line] = paintFor(n);
          c.fillStyle = shadow;
          c.fillRect(0, 0, 512, 84);
          c.strokeStyle = line;
          c.lineWidth = 2.5;
          c.strokeRect(8, 8, 496, 68);
          c.fillStyle = line;
          for (const x of [27, 485]) {
            c.beginPath();
            c.arc(x, 42, 4, 0, 2 * PI);
            c.fill();
          }
          c.textBaseline = 'middle';
          c.textAlign = 'center';
          c.font = 'italic bold 51px Georgia, serif';
          c.fillText(fittings.get(n)![2], 256, 44, 407);
          tooth(c, 512, 84, 0.17);
        }),
      );
    }),
  ));
}

const height = 0.278;
function dresser(top: Paint, fine: Paint, index: number) {
  const b = top.b,
    f = fine.b;
  const [paint, shadow, , gilt] = paintFor(index);
  b.box(3.554, 0.237, 0.64, shadow, [0, 0.121, 0.186]);
  b.box(3.582, 0.029, 0.677, oak, [0, 0.016, 0.189]);
  for (let i = -2; i <= 2; i++) {
    const x = 0.706 * i;
    b.box(0.673, 0.197, 0.04, paint, [x, 0.138, 0.507]);
    f.box(0.608, 0.136, 0.011, shadow, [x, 0.138, 0.528]);
    f.box(0.584, 0.117, 0.012, paint, [x, 0.14, 0.535]);
    if (i !== 0) {
      for (const d of sides) f.cyl(0.026, 0.025, 0.053, gilt, [x + 0.078 * d, 0.14, 0.56], [half, 0, 0], 8);
      f.box(0.176, 0.03, 0.031, brass, [x, 0.14, 0.588]);
    }
  }
  b.box(3.609, 0.044, 0.725, oak, [0, height - 0.022, 0.206]);
  b.box(3.606, 0.012, 0.013, brass, [0, height - 0.031, 0.57]);
  b.box(0.706, 0.145, 0.046, brass, [0, 0.134, 0.545]);
  const trim = new Panels(),
    k = keys.indexOf(index),
    u = (k % 2) * 512,
    v = Math.floor(k / 2) * 192;
  trim.front(0, 0.134, 0.569, 0.683, 0.123, white, region(u + 3, v + 2, 506, 80, 1024, 1152), 1.19);
  trim.floor(0, height + 0.0019, 0.206, 3.598, 0.716, '#fee3c7', region(u + 2, v + 90, 508, 96, 1024, 1152));
  trim.hang(fine.group, tickets());
  // Slats behind the posts in the two corners of the recess.
  for (const s of sides) {
    const x = s * 1.719;
    b.box(0.149, 1.268, 0.267, shadow, [x, 0.902, -0.026]);
    f.box(0.038, 1.147, 0.071, paint, [x - s * 0.034, 0.916, 0.096]);
    for (const y of [0.297, 0.497, 1.39, 1.507]) f.box(0.169, 0.026, 0.269, brass, [x, y, -0.024]);
  }
}

function jar(b: Builder, x: number, z: number, h: number, c: string, y = height) {
  const r = Math.min(h * 0.361, 0.093);
  b.cyl(r * 0.94, r, h * 0.93, c, [x, y + 0.46 * h, z], undefined, 9);
  b.cyl(r, r * 1.01, h * 0.355, white, [x, y + 0.47 * h, z], undefined, 9);
  b.cyl(1.04 * r, 1.09 * r, 0.034, brass, [x, y + 0.916 * h, z], undefined, 9);
  b.cyl(r * 0.837, r * 0.92, 0.022, c, [x, y + 0.916 * h + 0.026, z], undefined, 9);
  b.box(0.67 * r, 0.065 * h, 0.016, rust, [x, y + 0.491 * h, z + r]);
  b.box(0.48 * r, 0.036 * h, 0.016, pine, [x, y + 0.406 * h, z + r]);
}

function pot(p: Paint, x: number, z: number, colour: string) {
  const b = p.b;
  b.lathe(
    [
      [0.067, 0],
      [0.084, 0.159],
      [0.101, 0.183],
      [0.101, 0.211],
      [0.091, 0.217],
      [0.087, 0.186],
    ],
    colour,
    [x, height, z],
    undefined,
    11,
  );
  b.cyl(0.088, 0.079, 0.008, black, [x, height + 0.19, z], undefined, 10);
  b.cyl(0.091, 0.088, 0.026, milk, [x, height + 0.123, z], undefined, 11);
  for (let i = 0; i < 5; i++) {
    const a = 2.4 * i;
    const x1 = x + 0.135 * Math.cos(a),
      y = height + 0.468 - 0.134 * Math.sin(i * 3.12 + 1.4),
      z1 = z + 0.107 * Math.sin(a);
    beam(b, [x, height + 0.18, z], [x1, y, z1], 0.006, '#527742');
    b.add(
      new T.OctahedronGeometry(0.043),
      '#678440',
      [(x + x1) * 0.5, height + 0.287, (z + z1) * 0.5],
      [0, a, 0.67],
      [1, 0.533, 1.51],
    );
    for (let k = 0; k < 5; k++) {
      const phi = 1.2566 * k;
      b.ball(0.026, i % 2 ? '#da492d' : '#ffe4a7', [x1 + 0.029 * Math.cos(phi), y + 0.027 * Math.sin(phi), z1], 1, 4);
    }
    p.l.ball(0.021, gold, [x1, y, z1 + 0.021], 1, 5, 0.74);
  }
}

function china(b: Builder, x: number, z: number, shade: string, y = height) {
  b.cyl(0.137, 0.112, 0.018, shade, [x, y + 0.009, z], undefined, 11);
  b.cyl(0.124, 0.113, 0.014, milk, [x, y + 0.022, z], undefined, 11);
  b.lathe(
    [
      [0.046, 0],
      [0.062, 0.021],
      [0.079, 0.084],
      [0.081, 0.109],
      [0.073, 0.112],
      [0.067, 0.046],
    ],
    shade,
    [x, y + 0.026, z],
    undefined,
    11,
  );
  b.cyl(0.081, 0.079, 0.012, gold, [x, y + 0.117, z], undefined, 11);
  b.cyl(0.073, 0.073, 0.011, '#773623', [x, y + 0.118, z], undefined, 11);
  b.add(new T.TorusGeometry(0.032, 0.01, 5, 9), shade, [x + 0.085, y + 0.085, z]);
}

function pastry(p: Paint, x: number, z: number) {
  const b = p.b;
  b.cyl(0.092, 0.159, 0.056, brass, [x, height + 0.028, z]);
  b.cyl(0.013, 0.023, 0.648, brass, [x, height + 0.358, z], undefined, 8);
  for (let level = 0; level < 3; level++) {
    const y = height + 0.134 + 0.213 * level;
    const r = 0.285 - 0.048 * level;
    b.cyl(r, r - 0.044, 0.036, jade, [x, y - 0.019, z], undefined, 13);
    b.cyl(r + 0.004, r, 0.014, brass, [x, y - 0.003, z], undefined, 13);
    b.cyl(r - 0.016, r - 0.014, 0.012, milk, [x, y + 0.006, z], undefined, 13);
    const n = 6 - level;
    for (let k = 0; k < n; k++) {
      const a = (k * PI * 2) / n + 0.483 * level;
      const u = x + Math.cos(a) * (r - 0.103),
        v = z + Math.sin(a) * (r - 0.103);
      b.cyl(0.066, 0.051, 0.057, level === 0 ? oak : '#d9914b', [u, y + 0.043, v], undefined, 7);
      b.ball(0.073, level === 1 ? '#ec996e' : white, [u, y + 0.071, v], [1, 0.573, 1], 6);
      b.ball(0.021, k % 2 ? rust : plum, [u, y + 0.117, v], 1, 5);
    }
  }
  b.add(new T.TorusGeometry(0.061, 0.011, 5, 9), brass, [x, height + 0.706, z]);
}

/** Three trays of apples, with one in Morrow's hand.
 * The suspended pan hangs from two points on a cast iron arm. */
function scales(b: Builder) {
  const x = 0.661,
    z = 0.219;
  b.cyl(0.162, 0.207, 0.057, ink, [x, height + 0.03, z], undefined, 9);
  b.cyl(0.092, 0.151, 0.11, brass, [x, height + 0.097, z], undefined, 9);
  b.cyl(0.024, 0.047, 0.5, ink, [x, height + 0.377, z], undefined, 9);
  b.box(0.834, 0.028, 0.042, brass, [x, height + 0.547, z], [0, 0, -0.071]);
  b.cyl(0.096, 0.096, 0.072, brass, [x, height + 0.607, z], [half, 0, 0], 13);
  b.cyl(0.081, 0.081, 0.012, white, [x, height + 0.607, z + 0.041], [half, 0, 0], 13);
  b.box(0.011, 0.07, 0.01, ink, [x + 0.017, height + 0.629, z + 0.052], [0, 0, -0.637]);
  for (const d of sides) {
    const u = x + 0.337 * d,
      y = height + 0.216 - 0.024 * d;
    for (const s of sides) beam(b, [u, y + 0.33, z], [u + s * 0.119, y, z], 0.005, brass);
    b.cyl(0.143, 0.085, 0.054, '#d17c43', [u, y - 0.014, z], undefined, 10);
    if (d < 0) {
      b.cyl(0.04, 0.062, 0.073, brass, [u, y + 0.044, z]);
      b.cyl(0.019, 0.022, 0.043, brass, [u, y + 0.095, z]);
      b.cyl(0.031, 0.031, 0.016, gold, [u, y + 0.122, z]);
    } else b.ball(0.074, rust, [u, y + 0.073, z], 1, 7);
  }
  for (let l = 0; l < 3; l++) {
    const cx = -0.861 + l * 0.397;
    b.box(0.387, 0.121, 0.337, wood, [cx, height + 0.061, 0.229]);
    for (const row of [0, 1]) {
      b.box(0.381, 0.056, 0.014, pine, [cx, height + 0.035 + 0.069 * row, 0.403]);
      for (const dir of sides) {
        const u = cx + dir * 0.081,
          v = 0.226 + row * 0.137 - 0.062;
        b.ball(0.078, ['#ae3829', '#da7134', '#b5b444'][l], [u, height + 0.132, v], 1, 7);
        b.box(0.012, 0.056, 0.012, wood, [u, height + 0.223, v], [0, 0, 0.28 * dir]);
      }
    }
  }
}

function table(b: Builder, x: number, z: number, colour: string, w: number) {
  b.box(w, 0.008, 0.491, colour, [x, height + 0.007, z]);
  for (let i = -1; i <= 1; i += 2)
    for (let j = 0; j < 2; j++) {
      b.box(0.018, 0.003, 0.488, milk, [x + i * (0.5 * w - 0.058 - j * 0.042), height + 0.013, z]);
    }
}

function board(p: Paint, x: number, z: number) {
  const b = p.b;
  b.box(0.665, 0.043, 0.327, oak, [x, height + 0.022, z], [0, 0.101, 0]);
  b.box(0.623, 0.004, 0.292, pine, [x, height + 0.045, z], [0, 0.101, 0]);
  // Handles catch the light; a trail of flour on the end of the board.
  b.cyl(0.028, 0.028, 0.607, wood, [x, height + 0.111, z], [0, 0.236, half], 8);
  b.cyl(0.066, 0.066, 0.384, '#f3bc69', [x, height + 0.111, z], [0, 0.236, half], 11);
  for (const d of sides)
    b.cyl(0.064, 0.066, 0.014, brass, [x + 0.17 * d, height + 0.111, z - 0.043 * d], [0, 0.236, half], 10);
  for (let i = 0; i < 12; i++)
    b.cyl(
      0.008 + (i % 3) * 0.004,
      0.017,
      0.003,
      '#fff3c9',
      [x + Math.sin(i * 1.61) * 0.094 + 0.176, height + 0.049, z + 0.071 + 0.048 * Math.cos(i * 2.4)],
      undefined,
      6,
    );
}

function post(b: Builder, x: number, z: number) {
  for (const dir of sides) {
    const u = x + 0.23 * dir;
    for (let j = 0; j < 5; j++) {
      const y = height + 0.009 + j * 0.018;
      b.box(0.385, 0.017, 0.247, j % 2 ? white : '#eed4a0', [u, y, z], [0, 0.123 * Math.sin(j), 0]);
      if (j === 4) {
        b.box(0.068, 0.004, 0.061, dir > 0 ? jade : rust, [u + 0.146, y + 0.01, z - 0.071]);
        b.box(0.127, 0.003, 0.011, ink, [u - 0.017, y + 0.01, z + 0.015]);
      }
    }
    b.box(0.022, 0.096, 0.261, rust, [u - 0.093, height + 0.048, z]);
  }
}

function things(p: Paint, i: number) {
  const b = p.b;
  switch (i) {
    case 0:
      post(b, 0.024, 0.201);
      jar(b, 1.497, 0.14, 0.226, ink);
      break;
    case 1:
      board(p, 0.604, 0.243);
      jar(b, 1.314, 0.197, 0.29, jade);
      jar(b, 1.526, 0.207, 0.418, plum);
      break;
    case 2:
      b.cyl(0.146, 0.111, 0.026, milk, [-0.169, height + 0.017, 0.251], undefined, 13);
      b.cyl(0.142, 0.142, 0.01, '#dcbe80', [-0.169, height + 0.03, 0.251], undefined, 13);
      b.cyl(0.121, 0.127, 0.012, white, [-0.169, height + 0.041, 0.251], undefined, 13);
      table(b, 0.413, 0.262, rust, 0.827);
      china(b, 0.228, 0.301, white, height + 0.013);
      china(b, 0.573, 0.183, jade, height + 0.013);
      pastry(p, 1.214, 0.21);
      break;
    case 6:
    case 12:
      jar(b, -1.466, 0.2, 0.199, i === 6 ? ink : jade);
      if (i === 12) post(b, 0, 0.27);
      for (const s of sides) {
        const u = 1.478 + s * 0.062;
        beam(b, [1.464, height + 0.181, 0.206], [u, height + 0.451, 0.243], 0.013, oak);
        b.cyl(0.016, 0.016, 0.056, milk, [u, height + 0.453, 0.243], undefined, 6);
      }
      jar(b, 1.47, 0.204, 0.226, ink);
      break;
    case 9:
      scales(b);
      break;
    case 13:
      post(b, 0.764, 0.216);
      for (let k = 0; k < 6; k++)
        b.add(
          new T.TorusGeometry(0.135, 0.017, 5, 13),
          k === 2 ? rust : pine,
          [1.429, height + 0.018 + k * 0.035, 0.214],
          [half, 0, 0],
        );
      break;
    case 14:
      pot(p, 1.313, 0.163, milk);
      post(b, 0.319, 0.247);
      break;
    case 17:
      for (const s of sides) {
        table(b, 0.864 * s, 0.23, s > 0 ? ink : jade, 0.585);
        china(b, 0.853 * s, 0.218, s > 0 ? milk : rust, height + 0.013);
        jar(b, 1.379 * s, 0.195, 0.183, s > 0 ? ink : rust);
        jar(b, 1.536 * s, 0.203, 0.233, milk);
      }
      break;
    case 19:
    case 21:
      post(b, 0, 0.345);
      for (let k = 0; k < 2; k++) jar(b, 1.379 + 0.158 * k, 0.126, 0.193 + 0.116 * k, k ? ink : wood);
      pot(p, -1.418, 0.123, i === 19 ? rust : jade);
      break;
  }
}

/** Reuse the stock at a human scale. Merge its still pieces directly
 * into the woodwork. Animated parts keep their pivots and timing. */
export function furnish(stock: Paint, index: number) {
  const fitting = fittings.get(index);
  if (!fitting) return stock;
  const [x, scale] = fitting;
  const top = new Paint(),
    fine = new Paint();
  dresser(top, fine, index);
  things(fine, index);
  const pos: XYZ = [x, height, 0.173];
  if (!stock.b.empty) top.b.merge(stock.b, pos, 0, scale);
  if (!stock.l.empty) top.l.merge(stock.l, pos, 0, scale);
  if (stock.group.children.length) {
    stock.group.position.set(...pos);
    stock.group.scale.setScalar(scale);
    top.group.add(stock.group);
  }
  nearby(top.group, fine.finish(), 12.79, [0, 0.53, 0.23]);
  return top;
}
