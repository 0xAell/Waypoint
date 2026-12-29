import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { Rng } from '../core/math';
import { half, PI } from '../inside/art';
import { tracks } from './rails';
import { hinge, sign, stations } from './routes';

type Ink = CanvasRenderingContext2D;
const sea = '#174f5d',
  butter = '#ffe2a4',
  dark = '#0e2835',
  green = '#518d6b',
  gold = '#e49445';
const tau = PI * 2;
const w = 11.15,
  d = 7.41;

function water(g: Ink, rng: Rng) {
  const grad = g.createLinearGradient(-4, -3, 2, 4);
  grad.addColorStop(0, '#499288');
  grad.addColorStop(0.4, sea);
  grad.addColorStop(0.83, '#27656b');
  grad.addColorStop(1, '#122f46');
  g.fillStyle = grad;
  g.fillRect(-6, -4, 12, 8);
  g.lineCap = g.lineJoin = 'round';
  // Twin scallops and flecks of shellac.
  for (let i = 0; i < 730; i++) {
    const x = rng.range(-5.62, 5.62),
      y = rng.range(-3.68, 3.68),
      r = rng.range(0.034, 0.087);
    g.strokeStyle = rng.pick(['#bff7d833', '#7ce6e942', '#08223638', '#a2f4fd33']);
    g.lineWidth = 0.014;
    g.beginPath();
    for (let j = 0; j < 2; j++) g.arc(x + r * j * 1.8, y, r, 0.447, PI - 0.447);
    g.stroke();
  }
  const hill = new Path2D();
  hill.moveTo(0, 0.44);
  hill.bezierCurveTo(-0.78, -0.64, -1.49, -0.15, -1.41, -2.38);
  hill.bezierCurveTo(-1.35, -3.56, -3.428, -3.66, -4.248, -3.32);
  hill.bezierCurveTo(-5.121, -2.951, -5.039, -0.46, -4.614, 0.935);
  hill.bezierCurveTo(-4.222, 2.228, -2.09, 2.785, -0.947, 1.61);
  hill.lineTo(1.172, 1.77);
  hill.bezierCurveTo(2.733, 2.45, 5.07, 2.65, 4.76, -0.38);
  hill.bezierCurveTo(4.642, -1.891, 4.79, -3.416, 3.555, -3.355);
  hill.bezierCurveTo(2.26, -3.22, 2.02, -2.024, 1.882, -1.62);
  hill.bezierCurveTo(1.346, -0.15, 0.66, -0.31, 0, 0.44);
  for (const [size, c] of [
    [0.96, '#85daad62'],
    [0.84, sea],
    [0.5, '#827e53'],
    [0.455, '#fdd996'],
    [0.27, '#305745'],
    [0.16, '#88a465'],
  ] as const) {
    g.strokeStyle = c;
    g.lineWidth = size;
    g.stroke(hill);
  }
  g.fillStyle = green;
  g.fill(hill);
  g.save();
  g.clip(hill);
  for (let i = 0; i < 1740; i++) {
    const x = rng.range(-5, 5),
      z = rng.range(-3.5, 2.6);
    g.fillStyle = rng.pick(['#e7ca6a31', '#13444828', '#eef3b01a', '#fea55a27']);
    g.beginPath();
    g.ellipse(x, z, rng.range(0.017, 0.146), rng.range(0.009, 0.038), 0.16, 0, tau);
    g.fill();
  }
  g.restore();
}
function shadow(g: Ink, x: number, z: number, sx: number, sz: number, a = 0.65) {
  g.save();
  g.translate(x, z);
  g.scale(sx, sz);
  g.globalAlpha = a;
  const gradient = g.createRadialGradient(0, 0, 0.06, 0, 0, 1);
  gradient.addColorStop(0, '#100f1a');
  gradient.addColorStop(0.43, '#0b131fdd');
  gradient.addColorStop(0.86, '#09182433');
  gradient.addColorStop(1, '#09182400');
  g.fillStyle = gradient;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}
function rails(g: Ink) {
  const line = new Path2D();
  for (const stop of stations) {
    const { points } = tracks[stop];
    line.moveTo(points[0].x, points[0].z);
    for (const p of points) line.lineTo(p.x, p.z);
  }
  for (const [size, c] of [
    [0.733, '#0b18288c'],
    [0.694, dark],
    [0.629, '#f0c97a'],
    [0.574, '#955234'],
    [0.52, '#c06a3a'],
    [0.47, '#a94031'],
    [0.417, '#773636'],
    [0.37, '#872e31'],
    [0.281, '#a33430'],
  ] as const) {
    g.lineWidth = size;
    g.strokeStyle = c;
    g.stroke(line);
  }
  // With a shared origin the four routes have different dash phases.
  // Draw the dashes only over their unique spans, one side at a time.
  g.lineWidth = 0.036;
  g.strokeStyle = '#ffdb86';
  g.setLineDash([0.165, 0.14]);
  for (const stop of stations) {
    const { points } = tracks[stop];
    const [x, z] = sign[stop];
    let mark = points;
    if (z < -0.5) mark = points.filter((p) => p.x * Math.sign(x) > 1.84 && p.z <= -0.126);
    g.beginPath();
    for (const p of mark) g.lineTo(p.x, p.z);
    g.stroke();
  }
  g.setLineDash([]);
  for (const side of [-1, 1]) {
    for (const [x, z, a] of [
      [1.76, 2.76, half * side],
      [4.783, 1.29, 0],
      [2.888, -2.006, -side * half],
    ]) {
      g.save();
      g.translate(side * x, z);
      g.rotate(a);
      g.fillStyle = '#ffcb6c';
      g.beginPath();
      g.moveTo(-0.148, -0.075);
      g.lineTo(0, 0.117);
      g.lineTo(0.148, -0.075);
      g.lineTo(0.139, -0.141);
      g.lineTo(-0.142, -0.141);
      g.fillStyle = '#9f3432';
      g.fill();
      g.lineWidth = 0.049;
      g.beginPath();
      g.moveTo(-0.112, -0.064);
      g.lineTo(0, 0.065);
      g.lineTo(0.112, -0.064);
      g.stroke();
      g.restore();
    }
  }
  for (const [x, z] of hinge) shadow(g, x + 0.055, z + 0.078, 0.876, 0.765, 0.86);
}

function ribbon(g: Ink, name: string, x: number, z: number) {
  g.save();
  g.translate(z < -1 ? Math.sign(x) * (x > 0 ? 1.815 : 1.947) : x, z < -1 ? -2.759 : z + 0.541);
  // Label in pixel-sized type first, then scale the maker's plate with it.
  g.scale(0.005, 0.005);
  g.font = 'bold 54px Fraunces, Georgia, serif';
  const wide = g.measureText(name).width * 0.5 + 27;
  for (const [o, y, c] of [
    [9, 6, dark],
    [7, 0, gold],
    [3, 0, butter],
  ] as const) {
    g.fillStyle = c;
    g.beginPath();
    g.roundRect(-wide - o, y - 33 - o, wide * 2 + o * 2, 66 + o * 2, 21);
    g.fill();
  }
  g.fillStyle = '#32182a';
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.fillText(name, 0, 15.5);
  for (const side of [-1, 1]) {
    g.beginPath();
    g.arc(side * (wide - 8), 0, 4, 0, tau);
    g.fill();
  }
  g.restore();
}
function maker(g: Ink) {
  for (let i = 0; i < 80; i++) {
    const a = (tau * i) / 80;
    const r = i % 5 ? 1.08 : 1.22;
    g.beginPath();
    g.moveTo(0.987 * Math.cos(a), -1.924 + 0.987 * Math.sin(a));
    g.lineTo(r * Math.cos(a), -1.924 + r * Math.sin(a));
    g.strokeStyle = '#fccc82';
    g.lineWidth = i % 5 ? 0.012 : 0.031;
    g.stroke();
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      for (let j = 0; j < 6 - i; j++) {
        const x = s * (1.19 + 0.113 * j + i * 0.08);
        const z = -1.96 - 0.111 * i;
        if (j === 0) g.moveTo(x, z);
        g.lineTo(x, z + 0.086 + j * 0.013);
        g.lineTo(x + s * 0.065, z);
      }
      g.lineWidth = 0.026;
      g.strokeStyle = butter;
      g.stroke();
    }
  }
  shadow(g, 0.051, -1.845, 1.19, 1.064);
  g.save();
  g.translate(0, -3.292);
  g.scale(0.005, 0.005);
  g.font = 'bold 46px "Overpass Mono", sans-serif';
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  g.fillStyle = butter;
  g.fillText('A L D E R W I C K', 0, 0);
  g.restore();
}

// Project just the permanent castings into the print. The passenger's
// lap is much smaller than a single shadow texel of the surrounding town.
function shade(g: Ink, body: T.Group) {
  const cv = document.createElement('canvas');
  cv.width = 902;
  cv.height = 602;
  const c = cv.getContext('2d',{willReadFrequently:true})!;
  c.translate(cv.width / 2, cv.height / 2);
  c.scale(cv.width / w, cv.height / d);
  const v = new T.Vector3();
  body.updateMatrixWorld(true);
  body.traverse((node) => {
    if (!(node instanceof T.Mesh)) return;
    const p = node.geometry.getAttribute('position');
    const shadow = new Path2D();
    const x = [0, 0, 0],
      z = [0, 0, 0];
    for (let i = 0; i < p.count; i += 3) {
      for (let j = 0; j < 3; j++) {
        v.fromBufferAttribute(p, j + i).applyMatrix4(node.matrixWorld);
        x[j] = v.x + v.y * 0.43;
        z[j] = v.z + v.y * 0.319;
      }
      if ((x[1] - x[0]) * (z[2] - z[0]) - (x[2] - x[0]) * (z[1] - z[0]) >= 0) continue;
      // Fill closes each subpath. Closing eleven thousand contours
      // one by one can force a scan of the entire growing path.
      shadow.moveTo(x[0], z[0]);
      shadow.lineTo(x[1], z[1]);
      shadow.lineTo(x[2], z[2]);
    }
    c.fillStyle = '#141130';
    c.fill(shadow);
  });
  g.save();
  g.globalAlpha = 0.32;
  g.drawImage(cv, -w / 2, -d / 2, w, d);
  g.globalAlpha = 0.11;
  for (let i = 0; i < 3; i++) g.drawImage(cv, -w / 2 + 0.032 * sinus(i), -d / 2 + 0.032 * sinus(i + 2), w, d);
  g.restore();
}
const sinus = (u: number) => Math.sin((u * tau) / 3);
export function lithograph(body: T.Group) {
  const map = canvasTexture(1672, 1112, (g, cw, ch) => {
    const rng = new Rng(4756);
    g.translate(cw * 0.5, ch * 0.5);
    g.scale(cw / w, ch / d);
    const border = new Path2D();
    border.roundRect(-w * 0.5, -d * 0.5, w, d, 0.483);
    g.clip(border);
    water(g, rng);
    maker(g);
    for (const side of [1, -1]) {
      for (let i = 0; i < 25; i++) {
        const y = -3.15 + 0.268 * i;
        g.beginPath();
        g.arc(5.332 * side, y, 0.022, 0, tau);
        g.fillStyle = butter;
        g.fill();
      }
      for (const x of [1.844, 2.477, 3.055, 3.681, 4.086]) shadow(g, x * side + 0.05, 1.731, 0.554, 0.429);
    }
    rails(g);
    shade(g, body);
    for (const stop of stations) {
      const [x, z] = sign[stop];
      shadow(g, x + 0.085, z - 0.797, 0.794, 0.599);
      ribbon(g, stop, x, z);
    }
    g.save();
    g.scale(0.005, 0.005);
    g.font = 'bold 41px "Overpass Mono", monospace';
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.fillStyle = butter;
    for (const x of [-1, 1]) {
      g.fillText(x < 0 ? '•  O W L   L I N E  •' : '•  N °   0 1 3  •', x * 532, 677);
    }
    g.restore();
    g.lineWidth = 0.093;
    g.strokeStyle = butter;
    g.stroke(border);
    const frame = new Path2D();
    frame.roundRect(-w * 0.5 + 0.097, -d * 0.5 + 0.096, w - 0.194, d - 0.192, 0.406);
    g.lineWidth = 0.02;
    g.stroke(frame);
    // Uneven ink and a few fine scuffs on the enamel.
    for (let i = 0; i < 15200; i++) {
      g.fillStyle = rng.chance(0.6) ? '#dec59b32' : '#071e2f2f';
      g.fillRect(rng.range(-5.6, 5.6), rng.range(-3.7, 3.7), rng.range(0.003, 0.022), rng.range(0.003, 0.018));
    }
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map, alphaTest: 0.5 }));
  mesh.rotation.x = -half;
  mesh.position.y = 0.007;
  return mesh;
}
