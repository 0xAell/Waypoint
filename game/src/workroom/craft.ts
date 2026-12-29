import * as T from 'three';
import { roundedRect, canvasTexture } from '../core/builder';
import { Rng } from '../core/math';
import { plate } from '../core/joinery';
import { Bench, type Pen, tau } from '../inside/goldsmith';

export { type Pen, tau };
export const pitch = '#201724',
  leaf = '#ffc56e',
  ochre = '#bb713c',
  brass = '#dc9b52',
  cream = '#ffecbf',
  plum = '#4d2c39',
  enamel = '#144352',
  mint = '#7beac7',
  iron = '#233344',
  mahogany = '#833e27',
  soot = '#16212b',
  jade = '#207669',
  sealing = '#bf373b',
  plumage = '#155764';
const { sin, cos, PI } = Math;
type Illustration = (c: Pen, w: number, h: number) => void;

// The case and its operating parts are a 680 × 324 drawing. Local part
// coordinates are Y-up. A drawing on the face has a top-left origin.
export class Fitter extends Bench {
  block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r: number,
    colour: string,
    lip = 1.7,
    metal = false,
  ) {
    plate(metal ? this.brass : this.base, w, h, d, r, colour, [x, y, z], undefined, lip);
  }
  rule(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    r: number,
    thickness: number,
    colour = leaf,
    depth = 0.71,
  ) {
    const out = roundedRect(-w / 2, -h / 2, w, h, r) as T.Shape;
    const t = thickness;
    out.holes.push(roundedRect(t - w / 2, t - h / 2, w - 2 * t, h - 2 * t, Math.max(0.1, r - t), new T.Path()));
    this.brass.extrude(out, depth, colour, [x, y, z], undefined, 0.086, 5);
  }
  panel(x: number, y: number, z: number, w: number, h: number, draw: Illustration, scale = 1.8, radius = 0) {
    const map = canvasTexture(Math.ceil(w * scale), Math.ceil(h * scale), (c, W, H) => {
      c.scale(W / w, H / h);
      c.lineCap = c.lineJoin = 'round';
      c.textBaseline = 'middle';
      c.textAlign = 'center';
      if (radius) {
        c.beginPath();
        c.roundRect(0, 0, w, h, radius);
        c.clip();
      }
      draw(c, w, h);
    });
    const piece = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map, alphaTest: 0.29 }));
    piece.position.set(x, y, z);
    piece.receiveShadow = true;
    this.group.add(piece);
    return piece;
  }
  screw(x: number, y: number, z: number, r = 3, rot = (x * 53 + y * 7) % PI) {
    this.circle(x, y, z, r * 1.11, 1.3, plum, 18);
    this.circle(x, y, z + 0.62, r, 1.5, brass, 22);
    this.brass.box(r * 1.41, r * 0.312, 0.31, pitch, [x, y, z + 1.403], [0, 0, rot]);
    this.brass.box(
      r * 1.28,
      0.29,
      0.305,
      cream,
      [x + r * 0.163 * sin(rot), y - r * 0.163 * cos(rot), z + 1.409],
      [0, 0, rot],
    );
  }
  radial(
    x: number,
    y: number,
    z: number,
    r: number,
    n: number,
    w: number,
    h: number,
    colour: string,
    offset = 0,
    depth = 0.66,
  ) {
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n + offset;
      this.brass.box(w, h, depth, colour, [x - r * sin(a), y + r * cos(a), z], [0, 0, a]);
    }
  }
  // A wheel with a relieved face, spokes and a bearing, rather than a
  // stack of flat discs. The tooth count sets the pitch and the ratio.
  wheel(r: number, n: number, c = ochre, spokes = 5) {
    const path = new T.Shape();
    for (let i = 0; i < n; i++) {
      for (const [d, scale] of [
        [0, 0.839],
        [0.17, 0.857],
        [0.257, 0.978],
        [0.363, 1],
        [0.638, 1],
        [0.743, 0.978],
        [0.829, 0.857],
      ]) {
        const a = ((i + d) * tau) / n;
        path[i || d ? 'lineTo' : 'moveTo'](sin(a) * r * scale, cos(a) * r * scale);
      }
    }
    path.closePath();
    const hole = new T.Path();
    hole.absarc(0, 0, r * 0.666, 0, tau, true);
    path.holes.push(hole);
    this.brass.extrude(path, 2.69, c, [0, 0, -1.346], undefined, 0.234, 12);
    this.roll(0, 0, 1.05, r * 0.733, 0.559, brass);
    for (let i = 0; i < spokes; i++) {
      const a = (tau * i) / spokes;
      this.brass.box(r * 0.131, r * 0.596, 2.43, c, [-r * 0.42 * sin(a), r * 0.42 * cos(a), 0], [0, 0, a]);
    }
    this.circle(0, 0, 0, r * 0.235, 4, brass, 22);
    this.circle(0, 0, 1, r * 0.161, 4.1, pitch, 16);
    this.screw(0, 0, 3, r * 0.099);
  }
  join(parent: T.Object3D, x = 0, y = 0, z = 0, a = 0) {
    const obj = this.finish();
    obj.position.set(x, y, z);
    obj.rotation.z = a;
    parent.add(obj);
    return obj;
  }
}

export function text(
  c: Pen,
  value: string,
  x: number,
  y: number,
  size: number,
  col = cream,
  w = 1000,
  face = 'Georgia,serif',
) {
  c.fillStyle = col;
  c.font = 'bold ' + size + 'px ' + face;
  c.fillText(value, x, y, w);
}

export function outline(c: Pen, x: number, y: number, w: number, h: number, r: number, ink: string, t: number) {
  c.strokeStyle = ink;
  c.lineWidth = t;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.stroke();
}
export function dot(c: Pen, x: number, y: number, r: number, ink: string) {
  c.fillStyle = ink;
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fill();
}

export function wood(c: Pen, w: number, h: number, base: string, seed = 27) {
  const rand = new Rng(seed);
  c.fillStyle = base;
  c.fillRect(0, 0, w, h);
  c.save();
  const phase = rand.next() * tau;
  for (let y = -7; y < h + 10; y += rand.range(0.38, 1.62)) {
    const a = y * 0.211,
      q = rand.next();
    const amp = rand.range(0.2, 1.9);
    const x0 = rand.range(-w * 0.764, w * 0.62),
      x1 = x0 + rand.range(0.4, 1.97) * w;
    c.strokeStyle = q > 0.494 ? '#290f18' : '#ffcc85';
    c.globalAlpha = rand.range(0.044, 0.22);
    c.lineWidth = rand.range(0.196, 1.38);
    c.beginPath();
    for (let x = x0; x < x1; x += 4.83) {
      c.lineTo(
        x,
        y +
          amp * sin(phase + x * 0.035 + a) +
          0.53 * sin(x * 0.172 + a * 1.9) +
          1.7 * cos(0.047 * y + 0.01 * x) +
          0.54 * sin(x * 0.078),
      );
    }
    c.stroke();
  }
  c.globalAlpha = 1;
  const g = c.createLinearGradient(0.2 * w, 0, 0.55 * w, h);
  g.addColorStop(0, '#ffcd8e20');
  g.addColorStop(0.43, '#fadc9908');
  g.addColorStop(1, '#2107255a');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.restore();
}

// Soft occlusion under a fastener. More contact at the rim than a shadow
// map can keep at the lowest resolutions. No bitmap sprites are needed.
export function seat(c: Pen, x: number, y: number, r: number, p = 0.8) {
  const d = c.createRadialGradient(x + 1, y + 2, r * 0.66, x + 1, y + 2, r * 1.29);
  d.addColorStop(0, '#030d15');
  d.addColorStop(0.39, '#021222ad');
  d.addColorStop(0.75, '#08152238');
  d.addColorStop(1, '#121c2300');
  c.save();
  c.globalAlpha = p;
  c.fillStyle = d;
  c.fillRect(x - r * 1.5, y - r * 1.5, r * 3, r * 3);
  c.restore();
}

export function paper(c: Pen, w: number, h: number, ink: string, seed = 6, density = 0.046) {
  c.fillStyle = ink;
  c.fillRect(0, 0, w, h);
  const r = new Rng(seed);
  c.save();
  c.globalAlpha = 0.135;
  for (let j = 0; j < w * h * density; j++) {
    c.fillStyle = j % 3 ? '#321815' : '#ffe9ad';
    c.fillRect(r.next() * w, r.next() * h, r.range(0.2, 1.23), 0.611);
  }
  c.restore();
}

// Cut wool mat and maple case with a brass inlay at both shoulders.
// The top of the working surface sits at Z=0.
export function cabinet(b: Fitter, base: string, draw: Illustration, mask = 0) {
  const W = 672,
    H = 316;
  b.block(0, 0, -17, W, H, 24, 20, '#371f24', 4);
  b.block(0, 0, -10, W - 2, H - 2, 17, 19, mahogany, 4);
  b.panel(
    0,
    0,
    -1.367,
    W - 7,
    H - 7,
    (c, w, h) => {
      wood(c, w, h, base);
      outline(c, 4, 4, w - 8, h - 8, 16, '#e5a568', 0.81);
      outline(c, 9, 9, w - 18, h - 18, 12, '#200918', 1.09);
      draw(c, w, h);
    },
    1.987,
    17,
  );
  b.rule(0, 0, -1, 643, 287, 9, 1.86);
  for (const sx of [-1, 1])
    for (const sy of [-1, 1]) {
      const x = sx * 317,
        y = sy * 139;
      if (!mask) {
        b.block(x, y, -0.329, 25, 25, 2.1, 8, brass, 0.81, true);
        b.circle(x, y, 0.8, 10.7, 1.1, ochre, 24);
        b.roll(x, y, 1.87, 8.06, 0.56, edgeColour);
      }
      b.screw(x, y, 1.34, mask ? 2.7 : 4.24);
    }
}
const edgeColour = '#ffdf9c';
