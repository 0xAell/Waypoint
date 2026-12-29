import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { Rng } from '../core/math';
import { Paint, beam, brass, gold, half, halo, ink, iron, PI, star, type XYZ } from './art';
import { disc, inset, nearby, Panels, region, tooth, unlit, type Brush } from './panels';
import { masonry } from './shops';

const sides = [-1, 1];
const copper = '#9d6339', enamel = '#134049', deep = '#112433', stone = '#996445';
const tau = PI * 2;
let opal: T.MeshBasicMaterial | undefined;
function porcelain() {
  if (opal) return opal;
  const map = canvasTexture(640, 640, (c) => {
    const g = c.createRadialGradient(267, 251, 37, 325, 345, 343);
    g.addColorStop(0, '#ffebbc');
    g.addColorStop(0.63, '#ffc971');
    g.addColorStop(0.87, '#f2a94a');
    g.addColorStop(1, '#905835');
    c.fillStyle = g;
    c.fillRect(0, 0, 640, 640);
    c.save();
    c.translate(320, 320);
    for (const [r, weight] of [[312, 5], [275, 3], [184, 2], [173, 1]]) {
      c.strokeStyle = '#573026';
      c.lineWidth = weight;
      c.beginPath();
      c.arc(0, 0, r, 0, tau);
      c.stroke();
    }
    c.font = 'bold 68px Georgia, "Times New Roman", serif';
    c.fillStyle = '#291d28';
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    for (let j = 0; j < 60; j++) {
      c.rotate(PI / 30);
      const minor = (j + 1) % 5;
      c.fillRect(minor ? -2 : -5, -309, minor ? 4 : 10, minor ? 16 : 31);
      if (!minor) {
        c.save();
        c.translate(0, -229);
        c.rotate(-(j + 1) * PI / 30);
        c.fillText(String((j + 1) / 5), 0, 5);
        c.restore();
      }
    }
    for (let j = 0; j < 24; j++) {
      c.rotate(PI / 12);
      c.fillStyle = '#8b4c2555';
      c.beginPath();
      c.moveTo(-1.5, -23);
      c.lineTo(0, j % 2 ? -106 : -158);
      c.lineTo(2.5, -23);
      c.fill();
    }
    c.fillStyle = '#763723';
    c.font = 'bold 23px Georgia, "Times New Roman", serif';
    c.fillText('ALDERWICK', 0, -82);
    c.font = 'bold 24px "Barlow Condensed", sans-serif';
    c.fillText('13', 0, 92);
    c.restore();
    tooth(c, 640, 640, 0.289);
  });
  opal = new T.MeshBasicMaterial({ map, color: new T.Color(1.46, 1.27, 1.017) });
  return opal;
}

export function clockFace(radius: number, angle = .962) {
  const p = new Paint();
  const { b } = p;
  b.cyl(1, 0.976, 0.16, ink, [0, 0, 0], [half, 0, 0], 44);
  b.add(new T.TorusGeometry(0.971, 0.049, 6, 48), brass, [0, 0, 0.111]);
  const dial = new T.Mesh(new T.CircleGeometry(0.934, 56), porcelain());
  dial.position.z = 0.092;
  p.group.add(dial);
  const hourX=-Math.sin(angle),hourY=Math.cos(angle);
  b.box(0.042, 0.487, 0.029, ink, [hourX*.211, hourY*.211, 0.122], [0, 0, angle]);
  b.box(0.076, 0.076, 0.032, ink, [hourX*.493, hourY*.493, 0.126], [0, 0, angle - 0.785]);
  const hour = p.finish();
  const minute = new Paint();
  const tip = new T.Shape();
  tip.moveTo(-0.032, -0.171);
  tip.lineTo(-0.017, 0.612);
  tip.lineTo(-0.041, 0.667);
  tip.lineTo(0, 0.814);
  tip.lineTo(0.041, 0.667);
  tip.lineTo(0.017, 0.612);
  tip.lineTo(0.032, -0.171);
  tip.closePath();
  minute.b.extrude(tip, 0.021, '#6e2923', [0, 0, 0.145]);
  minute.b.cyl(0.071, 0.077, 0.045, ink, [0, 0, 0.171], [half, 0, 0]);
  minute.b.cyl(0.046, 0.045, 0.026, brass, [0, 0, 0.197], [half, 0, 0]);
  const hand = minute.finish();
  hour.add(hand);
  hour.scale.setScalar(radius);
  return { hour, hand };
}

const names = ['ALDERWICK', 'ARRIVALS', 'DEPARTURES', 'NIGHT TRAINS'];
function nameplate(c: Brush, index: number) {
  const title = names[index];
  const w = 768, h = 128;
  c.fillStyle = '#122e36';
  c.fillRect(0, 0, w, h);
  c.lineWidth = 2.3;
  c.strokeStyle = '#d5aa69';
  for (const k of [4, 10]) c.strokeRect(k, k, w - 2 * k, h - 2 * k);
  for (const d of sides) {
    c.save();
    c.translate(384 + d * 343, 64);
    c.scale(d, 1);
    c.fillStyle = '#c58b45';
    c.beginPath();
    c.moveTo(0, -34);
    c.lineTo(17, 0);
    c.lineTo(0, 34);
    c.lineTo(-17, 0);
    c.closePath();
    c.fill();
    disc(c, 0, 0, 9, '#142532');
    disc(c, 0, 0, 4.6, '#ffd78e');
    c.restore();
  }
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  c.font = 'bold ' + (index === 0 ? 92 : 79) + 'px Georgia, "Times New Roman", serif';
  c.fillStyle = '#6f392b';
  c.fillText(title, 385, 73, 614);
  const light = c.createLinearGradient(0, 11, 0, 112);
  light.addColorStop(0, '#fff4bd');
  light.addColorStop(1, '#fdad51');
  c.fillStyle = light;
  c.fillText(title, 384, 70, 614);
  tooth(c, w, h, 0.31);
}

function concourse(c: Brush, i: number) {
  const rng = new Rng(414 + i), frame = '#482027';
  const amber = c.createRadialGradient(232, 198, 25, 240, 253, 310);
  amber.addColorStop(0, '#ffc967');
  amber.addColorStop(0.73, '#c46132');
  amber.addColorStop(1, '#562835');
  c.fillStyle = amber;
  c.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 521; x += 37) {
    c.fillStyle = '#9c472a66';
    c.fillRect(x, 0, 5.5, 340);
    for (let j = 0; j < 4; j++) c.fillRect(x, 100 + j * 58, 37, 4.7);
  }
  c.fillStyle = frame;
  c.fillRect(0, 153, 512, 11);
  c.fillRect(0, 471, 512, 41);
  for (let j = -1; j < 6; j++) {
    c.beginPath();
    c.moveTo(91 * j, 152);
    c.lineTo(45 + 91 * j, 118);
    c.lineTo(91 * (j + 1), 152);
    c.strokeStyle = frame;
    c.lineWidth = 3.5;
    c.stroke();
  }
  for (const x of [95, 404]) {
    c.fillStyle = frame;
    c.fillRect(x, 138, 4, 98);
    const g = c.createRadialGradient(x, 248, 4, x, 244, 85);
    g.addColorStop(0, '#fff8b6');
    g.addColorStop(1, '#ffc76d00');
    c.fillStyle = g;
    c.fillRect(x - 87, 149, 174, 182);
    disc(c, x, 247, 16, '#fff2a5');
    c.fillStyle = '#6b2e1d';
    c.beginPath();
    c.ellipse(x, 243, 26, 15, 0, PI, tau);
    c.fill();
  }
  if (i % 2) {
    c.fillStyle = '#853828';
    c.fillRect(0, 281, 512, 165);
    c.fillStyle = '#522027';
    c.fillRect(0, 273, 512, 19);
    c.fillRect(0, 437, 512, 38);
    c.fillStyle = '#df9a4e';
    c.fillRect(0, 386, 512, 5);
    for (let j = -1; j < 7; j++) {
      const x = j * 94 + (i === 3 ? 31 : 12);
      c.fillStyle = '#ffca70';
      c.beginPath();
      c.roundRect(x, 301, 67, 71, 9);
      c.fill();
      c.fillStyle = frame;
      c.fillRect(x, 318, 67, 3);
      if (j % 3) {
        disc(c, x + 28, 349, 12, frame);
        c.fillStyle = frame;
        c.fillRect(x + 12, 357, 31, 15);
        c.fillRect(x + 14, 339, 34, 5);
      }
    }
  } else {
    c.fillStyle = '#4b2621';
    c.fillRect(152, 199, 208, 144);
    c.fillStyle = '#f8b855';
    c.fillRect(162, 209, 190, 23);
    for (let j = 0; j < 6; j++) {
      const y = j * 16 + 240;
      for (let k = 0; k < 15; k++) {
        c.fillStyle = rng.chance(0.86) ? '#f8bf66' : '#cc623d';
        c.fillRect(164 + k * 12.5, y, rng.range(3, 10), 9);
      }
    }
    c.fillStyle = frame;
    for (const y of [371, 383, 406]) c.fillRect(38, y, 181, 7);
    for (const x of [45, 201]) c.fillRect(x, 368, 6, 69);
  }
  for (let j = 0; j < 17; j++) {
    const x = rng.range(-4, 496), h = rng.range(21, 75), w = rng.range(25, 47);
    c.fillStyle = rng.pick(['#6a3326', '#713423', '#43212a', '#61332c']);
    c.fillRect(x, 486 - h, w, h);
    c.fillStyle = '#ae6b32';
    c.fillRect(x + 6, 486 - h, 2, h);
    c.fillRect(x + w - 8, 486 - h, 2, h);
    c.fillRect(x + w * 0.32, 482 - h, w * 0.36, 4);
  }
  for (const x of [42, i % 2 ? 276 : 339]) {
    c.fillStyle = '#42222a';
    const h = 324 + rng.int(-37, 34);
    disc(c, x, h, 17, '#42222a');
    c.fillRect(x - 23, h - 13, 46, 7);
    c.fillRect(x - 17, h - 21, 34, 9);
    c.beginPath();
    c.roundRect(x - 22, h + 13, 44, 72, 12);
    c.fill();
    for (const d of sides) c.fillRect(x + d * 9 - 6, h + 62, 12, 415 - h);
  }
  tooth(c, 512, 512, 0.27);
}

const services = ['NO SERVICE', 'HARBOUR', 'PINEWOOD', 'CENTRAL', 'ON TIME'];
function departures(c: Brush, i: number) {
  const word = services[i];
  c.fillStyle = '#161d24';
  c.fillRect(0, 0, 512, 94);
  c.font = '700 66px "Barlow Condensed", sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (let j = 0; j < word.length; j++) {
    const x = 256 + (j - (word.length - 1) * 0.5) * 47;
    c.fillStyle = '#28353d';
    c.fillRect(x - 22, 7, 44, 76);
    c.fillStyle = '#ffdd94';
    c.fillText(word[j], x, 47, 41);
    c.fillStyle = '#101722be';
    c.fillRect(x - 22, 45, 44, 2);
  }
}

function gilt() {
  const map = canvasTexture(1792, 1024, (c) => {
    for (let j = 0; j < 4; j++) {
      inset(c, (j % 2) * 512, Math.floor(j / 2) * 512, 512, 512, () => concourse(c, j));
      inset(c, 1024, j * 128, 768, 128, () => nameplate(c, j));
    }
    services.forEach((_, i) => inset(c, 1024, 516 + i * 100, 512, 94, () => departures(c, i)));
  });
  return unlit(map);
}

function arch(p: Paint, x: number, y: number, z: number, r: number, width: number, tint: string) {
  p.b.add(new T.TorusGeometry(r, width, 6, 24, PI), tint, [x, y, z]);
}

function wing(p: Paint, fine: Paint, panes: Panels, bricks: Panels, s: number, i: number) {
  const { b, l } = p;
  const x = s * (7.311 + i * 5.4);
  const col = i ? '#684339' : '#a3503a';
  const atlasIndex = (s < 0 ? 0 : 2) + i;
  b.box(5.44, 9.084, 5.19, col, [x, 4.521, -2.571]);
  bricks.front(x, 4.513, 0.027, 5.428, 9.061, col, [0, 0, 1.81, 3.018]);
  b.box(4.684, 3.838, 0.206, deep, [x, 2.576, 0.141]);
  b.cyl(2.347, 2.347, 0.212, deep, [x, 4.473, 0.124], [half, 0, 0], 28);
  // The upper arc of each window is cut out of the same painting as
  // the panes below. Both reveal the coach and luggage behind the ribs.
  const u = (atlasIndex % 2) * 512, v = Math.floor(atlasIndex / 2) * 512;
  panes.front(x, 2.696, 0.266, 4.296, 3.572, '#ffebca', region(u + 2, v + 189, 508, 321, 1792, 1024), 1.319);
  for (let j = 0; j < 18; j++) {
    const a = j * PI / 18, end = (j + 1) * PI / 18;
    const l = Math.cos(end) * 2.143, r = Math.cos(a) * 2.143;
    const h = Math.sin((a + end) * 0.5) * 2.149;
    panes.front(x + (r + l) * 0.5, 4.471 + h / 2, 0.267, r - l + 0.002, h + 0.014, '#ffe5af',
      region(u + 256 + l * 118, v + 189 - h * 86.2, (r - l) * 118, h * 86.2, 1792, 1024), 1.334);
  }
  b.box(4.611, 0.131, 0.155, deep, [x, 4.48, 0.319]);
  b.box(4.611, 0.058, 0.143, copper, [x, 4.454, 0.347]);
  for (let j = -3; j <= 3; j++) {
    const dx = j * 0.546;
    b.box(0.066, 3.57, 0.111, enamel, [x + dx, 2.698, 0.314]);
    if (!(j % 2)) fine.b.box(0.019, 3.54, 0.033, brass, [x + dx, 2.698, 0.379]);
    const a = j * PI / 8;
    beam(b, [x, 4.472, 0.327], [x + 2.207 * Math.sin(a), 4.471 + 2.189 * Math.cos(a), 0.327], 0.046, iron, 1, 5);
  }
  for (const y of [0.88, 1.528, 3.63]) b.box(4.549, 0.079, 0.116, ink, [x, y, 0.349]);
  arch(p, x, 4.48, 0.352, 2.224, 0.136, copper);
  arch(p, x, 4.48, 0.337, 1.016, 0.059, iron);
  b.cyl(0.29, 0.286, 0.163, brass, [x, 4.481, 0.385], [half, 0, 0], 12);
  b.box(5.38, 0.889, 0.752, '#19434a', [x, 0.411, 0.344]);
  b.box(5.484, 0.131, 0.933, stone, [x, 0.856, 0.427]);
  for (const d of sides) {
    const u = x + d * 2.387;
    b.box(0.276, 6.781, 0.409, enamel, [u, 3.369, 0.296]);
    b.box(0.031, 5.481, 0.109, copper, [u, 3.601, 0.516]);
    for (const y of [0.18, 0.891, 3.58, 4.481, 6.793]) b.box(0.409, 0.137, 0.631, copper, [u, y, 0.285]);
    for (let j = 0; j < 4; j++) {
      const a = (j + 0.516) * PI / 8;
      fine.b.box(0.186, 0.186, 0.033, '#ab8364', [x + d * 2.217 * Math.cos(a), 4.481 + 2.217 * Math.sin(a), 0.489], [0, 0, -d * a]);
    }
    for (const y of [0.41, 0.554]) fine.b.box(1.917, 0.042, 0.089, stone, [x + d * 1.012, y, 0.752]);
  }
  b.box(5.357, 0.232, 1.181, ink, [x, 7.039, 0.418]);
  b.box(5.352, 0.079, 1.307, copper, [x, 7.174, 0.461]);
  b.box(4.793, 1.006, 0.288, enamel, [x, 7.804, 0.158]);
  const title = i ? 3 : s < 0 ? 1 : 2;
  panes.front(x, 7.822, 0.31, 4.682, 0.806, '#ffebce', region(1026, title * 128 + 2, 764, 124, 1792, 1024), 1.243);
  b.box(5.49, 0.234, 5.91, ink, [x, 9.02, -2.09]);
  b.box(5.47, 0.109, 5.783, copper, [x, 9.226, -2.08]);
  b.cone(3.857, 4.372, i ? '#334356' : '#2b5d5c', [x, 11.411, -2.124], [0, PI / 4, 0], 4);
  b.cyl(0.061, 0.124, 1.022, brass, [x, 13.832, -2.114], undefined, 7);
  l.add(new T.IcosahedronGeometry(0.117), gold, [x, 14.416, -2.114], undefined, 1, 1.633);

  // Smaller station fittings stay under the arcade and well behind the
  // playable line, including the ledge below the departing coaches.
  for (let j = -1; j <= 1; j++) {
    const xx = x + j * 1.293;
    if (!i) {
      const h = j ? 0.67 : 0.85;
      fine.b.box(1.152, h, 0.556, j ? '#783828' : '#26454c', [xx, h / 2 + 0.082, 1.261]);
      for (const a of sides) {
        fine.b.box(0.072, h + 0.021, 0.588, '#d39252', [xx + a * 0.364, h / 2 + 0.077, 1.262]);
        fine.b.box(1.177, 0.041, 0.576, '#523736', [xx, (a === 1 ? h : 0) + 0.083, 1.263]);
        fine.b.box(0.156, 0.154, 0.567, brass, [xx + a * 0.502, h + 0.011, 1.264]);
        fine.b.box(0.263, 0.173, 0.244, ink, [xx + a * 0.426, 0.082, 1.262]);
      }
      fine.b.add(new T.TorusGeometry(0.162, 0.037, 5, 11, PI), copper, [xx, h + 0.083, 1.234]);
      fine.b.box(0.224, 0.117, 0.053, '#ebcb94', [xx + 0.196, h * 0.614, 1.558], [0, 0, j * 0.186 - 0.104]);
    } else {
      fine.b.box(1.113, 2.111, 0.547, '#23474a', [xx, 1.056, 1.079]);
      for (let k = 0; k < 6; k++) {
        const y = 0.242 + k * 0.321;
        fine.b.box(1.012, 0.278, 0.093, k % 2 ? '#573730' : '#72392b', [xx, y, 1.394]);
        fine.b.box(0.256, 0.096, 0.074, brass, [xx, y, 1.441]);
        fine.b.box(0.153, 0.034, 0.027, ink, [xx, y, 1.491]);
      }
    }
  }
}

/** The last row of the arcade turns the corner into the waiting hall.
 * The warm clerestory is recessed behind the rain pipes and lintels. */
function returnWall(p: Paint, fine: Paint, bricks: Panels, panes: Panels, s: number) {
  const { b } = p, x = s * 14.52;
  b.box(4.94, 9.036, 4.318, '#753c33', [x + s * 2.47, 4.483, 2.084]);
  const face = (sheet: Panels, y: number, w: number, h: number, depth: number, tint: string,
    uv: [number, number, number, number]) => {
    const at = (d: number, top: number): XYZ => [x - s * depth, y + top * h / 2, 2.358 + d * s * w / 2];
    sheet.quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), tint, uv);
  };
  face(bricks, 4.479, 4.184, 8.978, 0.005, '#a24b37', [0, 0, 1.45, 3.1]);
  b.box(0.713, 0.876, 4.318, enamel, [x - s * 0.278, 0.411, 2.113]);
  b.box(0.882, 0.098, 4.318, copper, [x - s * 0.351, 0.872, 2.113]);
  b.box(0.173, 4.852, 2.482, deep, [x - s * 0.084, 3.389, 2.358]);
  face(panes, 3.393, 2.221, 4.568, 0.178, '#f4c183', region(52, 106, 284, 398, 1792, 1024));
  for (const dz of [-1.137, -0.526, 0, 0.526, 1.137])
    b.box(0.111, 4.596, 0.063, enamel, [x - s * 0.207, 3.393, 2.358 + dz]);
  for (const y of [1.079, 1.637, 3.814, 4.212, 5.706])
    b.box(0.137, 0.092, 2.342, iron, [x - s * 0.229, y, 2.358]);
  for (const z of [0.823, 3.889]) {
    b.cyl(0.117, 0.132, 8.776, enamel, [x - s * 0.196, 4.422, z], undefined, 8);
    for (const y of [0.862, 1.701, 3.819, 5.761, 7.391, 8.781])
      fine.b.cyl(0.167, 0.163, 0.089, copper, [x - s * 0.196, y, z], undefined, 8);
  }
  b.box(0.826, 0.164, 4.342, ink, [x - s * 0.324, 7.045, 2.131]);
  b.box(5.782, 0.179, 4.418, iron, [x + s * 2.353, 8.985, 2.131]);
}

function lantern(p: Paint, x: number, y: number) {
  const { b, l } = p;
  const at = 2.166;
  b.box(0.276, 1.41, 0.194, enamel, [x, y + 0.167, 1.42]);
  b.box(0.101, 0.103, 0.887, copper, [x, y + 0.75, 1.778]);
  beam(b, [x, y + 0.37, 1.414], [x, y + 0.74, 1.922], 0.047, brass);
  b.cyl(0.055, 0.047, 0.356, brass, [x, y + 0.627, at], undefined, 6);
  b.cyl(0.121, 0.347, 0.183, copper, [x, y + 0.423, at], undefined, 8);
  l.cyl(0.272, 0.216, 0.682, '#ffc55e', [x, y, at], undefined, 8, 1.984);
  b.cyl(0.282, 0.116, 0.163, ink, [x, y - 0.412, at], undefined, 8);
  for (const s of sides) b.box(0.033, 0.71, 0.036, copper, [x + 0.189 * s, y, at + 0.173], [0, 0, -s * 0.07]);
  b.add(new T.OctahedronGeometry(0.092), brass, [x, y - 0.548, at]);
}

export function tower(scene: T.Scene) {
  const p = new Paint(), fine = new Paint();
  const { b, l, group } = p;
  const bricks = new Panels(), panes = new Panels();
  const letter = gilt();
  b.box(8.994, 15.59, 5.862, '#713835', [0, 7.769, -2.506]);
  bricks.front(0, 7.74, 0.434, 8.982, 15.579, '#9b513b', [0, 0, 3.45, 6.34]);
  b.box(8.1, 8.02, 1.16, iron, [0, 3.97, 0.517]);
  b.box(6.143, 5.11, 0.39, ink, [0, 2.556, 1.114]);
  b.cyl(3.062, 3.062, 0.334, ink, [0, 4.694, 1.116], [half, 0, 0], 36);
  arch(p, 0, 4.732, 1.506, 2.776, 0.178, brass);
  arch(p, 0, 4.732, 1.654, 2.663, 0.136, enamel);
  arch(p, 0, 4.732, 1.716, 2.508, 0.054, gold);
  // A fanlight above the folding shutters. The centre is reserved for
  // the mechanically changing destination board.
  for (let k = -8; k <= 8; k++) {
    const a = k * PI / 17;
    const at = (r: number, z: number): XYZ => [Math.sin(a) * r, 4.735 + Math.cos(a) * r, z];
    b.box(0.451, 0.291, 0.179, k % 2 ? stone : '#bf8953', at(2.988, 1.386), [0, 0, -a]);
    l.add(new T.IcosahedronGeometry(0.049), gold, at(2.666, 1.802), undefined, 1, 1.943);
    beam(b, at(0.5, 1.396), at(2.487, 1.396), 0.038, '#785436', 1, 5);
  }
  for (const s of sides) {
    b.box(0.376, 4.858, 0.281, brass, [s * 2.818, 2.379, 1.49]);
    b.box(0.242, 4.861, 0.167, enamel, [s * 2.68, 2.381, 1.653]);
    l.box(0.046, 4.722, 0.056, '#ffb352', [s * 2.503, 2.389, 1.716], undefined, 1.519);
    for (let j = 0; j < 8; j++) {
      const y = 0.279 + j * 0.587;
      b.box(0.433, 0.574, 0.457, j % 2 ? '#a26140' : '#af7447', [s * 3.132, y, 1.216]);
      fine.b.box(0.147, 0.15, 0.037, copper, [s * 3.138, y, 1.447], [0, 0, PI / 4]);
    }
    for (const x of [3.618, 4.341]) {
      b.box(0.481, 15.526, 0.671, '#67363a', [s * x, 7.718, 0.543]);
      b.box(0.232, 15.436, 0.328, enamel, [s * x, 7.735, 0.928]);
      b.box(0.039, 14.921, 0.081, copper, [s * x, 7.847, 1.123]);
      for (const y of [0.45, 4.52, 7.041, 8.444, 12.16, 15.29])
        b.box(0.613, 0.149, 0.958, stone, [s * x, y, 0.794]);
    }
    b.box(0.323, 4.21, 0.457, '#65372e', [s * 3.973, 2.145, 0.886]);
    b.box(1.81, 0.427, 0.856, deep, [s * 3.819, 0.196, 0.994]);
    b.box(1.85, 0.135, 1.138, copper, [s * 3.836, 0.469, 0.987]);
    lantern(p, s * 3.963, 3.396);
    halo(group, [s * 3.963, 3.378, 2.182], 3.388, '#ffae49', 0.369);
    for (let j = 0; j < 2; j++) wing(p, fine, panes, bricks, s, j);
    returnWall(p, fine, bricks, panes, s);
    // Copper pinnacles and openwork ventilators flank the great dial.
    const x = s * 4.019;
    b.cyl(0.658, 0.788, 0.557, copper, [x, 16.09, -0.171], undefined, 8);
    b.cyl(0.521, 0.584, 1.933, enamel, [x, 17.294, -0.171], undefined, 8);
    for (let j = 0; j < 4; j++) {
      const a = j * PI / 4 - 0.353;
      l.box(0.209, 1.279, 0.103, '#ffb74f', [x + 0.494 * Math.sin(a), 17.243, -0.171 + 0.494 * Math.cos(a)], [0, a, 0], 1.553);
    }
    b.cyl(0.796, 0.614, 0.272, brass, [x, 18.232, -0.171], undefined, 8);
    b.cone(0.812, 2.684, '#28615b', [x, 19.722, -0.171], undefined, 8);
    l.add(new T.IcosahedronGeometry(0.143), gold, [x, 21.123, -0.17], undefined, 1, 2.346);
  }
  b.box(9.436, 0.42, 6.78, ink, [0, 15.537, -2.347]);
  b.box(9.551, 0.182, 6.806, copper, [0, 15.849, -2.346]);
  b.cone(5.87, 6.205, '#27605c', [0, 18.975, -2.819], [0, PI / 4, 0], 4);
  for (let j = -4; j <= 4; j++) beam(b, [j * 1.019, 15.895, 1.349], [0, 22.136, -2.808], 0.035, copper);
  b.cyl(0.071, 0.141, 2.288, brass, [0, 22.847, -2.722], undefined, 7);
  star(l, [0, 24.11, -2.701], 0.762, gold, 2.38);
  b.add(new T.TorusGeometry(3.396, 0.196, 7, 40), iron, [0, 11.764, 0.715]);
  b.add(new T.TorusGeometry(3.526, 0.071, 7, 40), brass, [0, 11.765, 0.714]);
  const dial = clockFace(3.149);
  dial.hour.position.set(0, 11.796, 0.839);
  group.add(dial.hour);
  b.box(7.936, 1.452, 0.427, ink, [0, 7.799, 1.497]);
  panes.front(0, 7.763, 1.721, 7.683, 1.293, '#fff3e6', region(1026, 2, 764, 124, 1792, 1024), 1.22);

  // A hanging split-flap board. Keep the front of the dial in front of
  // its masonry but behind the brass lamp line.
  b.box(3.914, 0.986, 0.317, brass, [0, 5.638, 1.592]);
  b.box(3.842, 0.882, 0.224, deep, [0, 5.639, 1.673]);
  for (const d of sides) {
    b.box(0.047, 1.27, 0.061, brass, [1.362 * d, 6.566, 1.499]);
    for (let j = 0; j < 3; j++) l.box(0.148, 0.056, 0.042, gold, [1.719 * d, 5.446 + j * 0.186, 1.799], undefined, 1.382);
  }
  const boards = services.map((_, i) => {
    const slats = new Panels();
    slats.front(0, 5.654, 1.796, 3.207, 0.625, '#ffead8', region(1026, 518 + i * 100, 508, 90, 1792, 1024), 1.31);
    return slats.hang(group, letter);
  });
  panes.hang(group, letter);
  bricks.hang(group, masonry()).receiveShadow = true;
  nearby(group, fine.finish(), 37, [0, 1.523, 1.156]);
  const m = p.finish(true);
  m.position.set(0, 0, -63.65);
  m.name = 'Alderwick Station';
  scene.add(m);
  return { hand: dial.hand, boards };
}
