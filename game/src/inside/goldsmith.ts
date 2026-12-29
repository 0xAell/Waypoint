import * as T from 'three';
import { Builder, canvasTexture, glow, matte } from '../core/builder';
import { Rng } from '../core/math';
import { beam, curve, half, PI, type XYZ } from './art';

const { cos, sin } = Math;
export const gilt = '#db9341',
  patina = '#844528',
  edge = '#ffda87',
  petrol = '#15464c',
  burgundy = '#962c38',
  soot = '#231e2b',
  biscuit = '#ffebbc',
  river = '#228679',
  vermilion = '#e14639';
export const tau = 2 * PI;
export type Pen = CanvasRenderingContext2D;
const metal = new T.MeshPhongMaterial({ vertexColors: true, specular: '#795c45', shininess: 75 });

// All cabinet pieces are drawn at the bench in centimetres. Their XY face
// points towards +Z so an impression reads the same on a seal and on paper.
export class Bench {
  readonly brass = new Builder('indexed');
  readonly base = new Builder('indexed');
  readonly light = new Builder('indexed');
  readonly group = new T.Group();

  circle(x: number, y: number, z: number, r: number, h: number, color: string, n = 56) {
    this.brass.cyl(r, r, h, color, [x, y, z], [half, 0, 0], n);
  }
  roll(x: number, y: number, z: number, r: number, t: number, c = edge, stretch = 1) {
    this.brass.add(new T.TorusGeometry(r, t, 8, 56), c, [x, y, z], undefined, [1, stretch, 1]);
  }
  rim(z: number, r: number, t: number, c = edge) {
    this.brass.add(new T.TorusGeometry(r, t, 8, 56), c, [0, 0, z]);
  }
  ring(x: number, y: number, r: number, hole: number, z: number, h: number, c: string, trim = 0.044) {
    const p = new T.Shape();
    p.absarc(0, 0, r, 0, tau, false);
    if (hole) {
      const q = new T.Path();
      q.absarc(0, 0, hole, 0, tau, true);
      p.holes.push(q);
    }
    this.brass.extrude(p, h, c, [x, y, z - h / 2], undefined, trim, 32);
  }

  ink(w: number, h: number, pos: XYZ, draw: (c: Pen) => void, rot: XYZ = [0, 0, 0], px = 512, paper = 0) {
    const m = canvasTexture(px, Math.ceil((px * h) / w), (c, W, H) => {
      const rng = new Rng(52101);
      c.save();
      c.scale(W / 1000, H / 1000);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineJoin = c.lineCap = 'round';
      draw(c);
      c.restore();
      if (paper) {
        c.globalCompositeOperation = 'source-atop';
        c.fillStyle = '#63321d';
        c.globalAlpha = paper;
        for (let j = 0; j < W * H * 0.139; ++j) c.fillRect(rng.next() * W, rng.next() * H, 1 + rng.next(), 1);
      }
    });
    const surface = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map: m, alphaTest: 0.35 }));
    surface.position.set(...pos);
    surface.rotation.set(...rot);
    this.group.add(surface);
    return surface;
  }
  type(w: number, h: number, pos: XYZ, letters: string, color = soot, rot?: XYZ) {
    this.ink(w, h, pos, (c) => type(c, letters, 500, 560, 880, 891, color), rot, 384);
  }
  // Spring pin on the back. A turned eye receives the tapered free end.
  pin(y: number, z: number, r: number) {
    for (const s of [-1, 1]) {
      this.circle(s * r, y, z, 0.324, 0.291, patina);
      this.circle(s * r, y, z - 0.177, 0.195, 0.138, gilt);
    }
    const a = new T.TorusGeometry(0.153, 0.051, 7, 21);
    for (let i = -1; i <= 1; i++) this.brass.add(a.clone(), edge, [-r, y + i * 0.102, z - 0.415], [half, 0, 0]);
    a.dispose();
    beam(this.brass, [-r, y, z - 0.56], [r + 0.31, y, z - 0.576], 0.047, edge, 1, 9);
    curve(
      this.brass,
      [
        [r, y, z - 0.216],
        [r, y - 0.209, z - 0.421],
        [r, y, z - 0.699],
        [r, y + 0.121, z - 0.582],
      ],
      0.073,
      gilt,
    );
  }
  finish() {
    const { brass, base, light, group } = this;
    if (!base.empty) group.add(base.mesh(matte, true));
    if (!brass.empty) group.add(brass.mesh(metal, true));
    if (!light.empty) group.add(light.mesh(glow, false));
    return group;
  }
}

export function type(
  c: Pen,
  word: string,
  x: number,
  y: number,
  height: number,
  width: number,
  color = soot,
  face = 'Georgia,serif',
) {
  c.fillStyle = color;
  c.font = 'bold ' + height + 'px ' + face;
  c.fillText(word, x, y, width);
}
export function oval(c: Pen, x: number, y: number, rx: number, ry: number, color: string, rotation = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rotation, 0, tau);
  c.fillStyle = color;
  c.fill();
}
export function rule(c: Pen, x: number, y: number, w: number, h: number, r: number, color: string, t: number) {
  c.strokeStyle = color;
  c.lineWidth = t;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.stroke();
}
export function arch(c: Pen, letters: string, r: number, h: number, spread: number, bottom = false, color = soot) {
  c.save();
  c.translate(500, 500);
  const k = bottom ? -1 : 1;
  c.rotate((-k * spread) / 2);
  const a = (k * spread) / (letters.length - 1);
  for (const letter of letters) {
    type(c, letter, 0, -r * k + h * 0.07, h, Math.abs(r * a) * 0.914, color);
    c.rotate(a);
  }
  c.restore();
}
// Five and six-point cut-outs use a shallow rounded inside corner to
// catch a little glint along the line where the die got blunt.
export function medal(
  b: Builder,
  n: number,
  r: number,
  h: number,
  k: number,
  c: string,
  pos: XYZ,
  tilt = 0,
  t = 0.056,
) {
  const s = new T.Shape();
  const v = (i: number) => {
    const a = (PI * i) / n + tilt,
      len = i % 2 ? r * k : r;
    return new T.Vector2(len * sin(a), len * cos(a));
  };
  const start = v(-1).lerp(v(0), 0.5);
  s.moveTo(start.x, start.y);
  for (let i = 0; i < n * 2; i++) {
    const mid = v(i),
      w = i % 2 ? 0.084 : 0.042;
    const a = v(i).lerp(v(i - 1), w),
      b = v(i).lerp(v(i + 1), w);
    s.lineTo(a.x, a.y);
    s.quadraticCurveTo(mid.x, mid.y, b.x, b.y);
  }
  s.closePath();
  b.extrude(s, h, c, pos, undefined, t, 6);
}
export function milled(b: Builder, n: number, r: number, z: number, length: number, colour = patina, w = 0.058) {
  for (let i = 0; i < n; i++) {
    const a = (tau * i) / n;
    b.box(w, 0.12, length, colour, [sin(a) * r, cos(a) * r, z], [0, 0, -a]);
  }
}
