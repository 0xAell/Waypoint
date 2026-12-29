import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { type Paint, beam, brass, iron, milk, PI, type XYZ } from '../inside/art';
import { smooth } from '../core/math';

const { sin, cos, pow } = Math;
// Loosely inflated silk panels scallop between their longitudinal
// tapes. Shorten the gores at the crown and draw the lower half down
// toward the metal skirt, keeping room for the vent and burner.
function panel(u: number, v: number, n: number): XYZ {
  const a = u * PI * 2;
  const q = v * PI;
  const r =
    (0.988 + 0.053 * sin(q * 0.89)) *
    sin(q) *
    (0.93 + 0.069 * pow(0.5 - 0.5 * cos(a * n), 0.493)) *
    (1 + 0.128 * cos(q));
  return [r * sin(a), 1.126 * cos(q) - 0.267 * pow(v, 4), r * cos(a)];
}

const swatches = new Map<string, T.CanvasTexture>();
function livery(main: string, shadow: string, bright: string, n: number, coastal: boolean) {
  const key = [main, shadow, bright, n, coastal].join('');
  if (swatches.has(key)) return swatches.get(key)!;
  const map = canvasTexture(1024, 512, (c, w, h) => {
    const step = w / n;
    for (let i = 0; i < n; i++) {
      const x = i * step;
      c.fillStyle = i % 2 ? main : shadow;
      c.fillRect(x, 0, step + 1, h);
      c.fillStyle = i % 2 ? bright : milk;
      c.beginPath();
      c.moveTo(x, 83);
      c.lineTo(x + step, 83);
      c.lineTo(x + step, 117);
      c.quadraticCurveTo(x + step * 0.5, 163, x, 117);
      c.closePath();
      c.fill();
      c.fillStyle = bright;
      c.fillRect(x, 83, step + 1, 8);
      c.beginPath();
      c.moveTo(x, 320);
      c.lineTo(x + step * 0.5, 357);
      c.lineTo(x + step, 320);
      c.lineTo(x + step, 342);
      c.lineTo(x + step * 0.5, 374);
      c.lineTo(x, 342);
      c.closePath();
      c.fill();
      c.fillStyle = milk;
      if (coastal && i % 2) {
        c.beginPath();
        c.ellipse(x + step * 0.5, 240, step * 0.27, 29, 0, 0, PI * 2);
        c.fill();
        c.fillStyle = main;
        c.beginPath();
        c.ellipse(x + step * 0.5, 240, step * 0.14, 18, 0, 0, PI * 2);
        c.fill();
      }
    }
    if (!coastal) {
      c.fillStyle = milk;
      c.fillRect(0, 205, w, 54);
      c.fillStyle = bright;
      c.fillRect(0, 191, w, 7);
      c.fillRect(0, 266, w, 7);
      for (let i = 0; i < n; i++) {
        const x = i * step;
        c.fillStyle = shadow;
        c.beginPath();
        c.moveTo(x + step * 0.5, 213);
        c.lineTo(x + step * 0.686, 232);
        c.lineTo(x + step * 0.5, 251);
        c.lineTo(x + step * 0.314, 232);
        c.closePath();
        c.fill();
      }
    }
    for (let i = 0; i < n; i++) {
      const x = i * step;
      c.fillStyle = 'rgba(53,28,41,.4)';
      c.fillRect(x, 0, 5, h);
      c.fillStyle = '#fbd182';
      c.fillRect(x, 0, 2, h);
      c.fillStyle = 'rgba(236,191,136,.45)';
      for (let y = 0; y < h; y += 7) c.fillRect(x + 5, y, 1, 4);
    }
    c.fillStyle = shadow;
    c.fillRect(0, 0, w, 66);
    c.fillRect(0, 401, w, 110);
    c.fillStyle = bright;
    c.fillRect(0, 67, w, 6);
    c.fillRect(0, 398, w, 8);
    c.fillRect(0, 419, w, 9);
  });
  map.wrapS = T.RepeatWrapping;
  swatches.set(key, map);
  return map;
}

export function silk(p: Paint, y: number, s: number, colours: [string, string, string], large = false, far = false) {
  const n = large ? 16 : 12,
    k = far ? 2 : large ? 5 : 4;
  const g = new T.PlaneGeometry(1, 1, n * k, far ? 12 : large ? 42 : 23);
  const a = g.getAttribute('position'),
    uv = g.getAttribute('uv');
  const vtx = new Float32Array(a.count * 3);
  for (let i = 0; i < a.count; i++) {
    const u = uv.getX(i),
      v = 1 - uv.getY(i);
    const [x, h, z] = panel(u, 0.063 + v * 0.843, n);
    a.setXYZ(i, x, h, z);
    const m = 1.05 - 0.38 * smooth(0.5, 1, v);
    vtx[3 * i] = m;
    vtx[3 * i + 1] = m * (1 - v * 0.085);
    vtx[3 * i + 2] = m * (1 - v * 0.055);
  }
  g.setAttribute('color', new T.BufferAttribute(vtx, 3));
  g.computeVertexNormals();
  const mat = new T.MeshLambertMaterial({
    map: livery(...colours, n, large),
    vertexColors: true,
    emissive: colours[0],
    emissiveIntensity: 0.187,
  });
  const canopy = new T.Mesh(g, mat);
  canopy.scale.setScalar(s);
  canopy.position.y = y;
  p.group.add(canopy);
  const high = y + 1.1 * s,
    low = y - 1.25 * s;
  if (far) {
    p.b.cyl(0.214 * s, 0.199 * s, 0.065 * s, iron, [0, high, 0], undefined, 7);
    p.b.cyl(0.239 * s, 0.146 * s, 0.208 * s, colours[1], [0, low - 0.044 * s, 0], undefined, 7);
    return canopy;
  }
  p.b.cyl(0.161 * s, 0.227 * s, 0.063 * s, iron, [0, high, 0], undefined, 16);
  p.b.cyl(0.133 * s, 0.17 * s, 0.036 * s, brass, [0, high + 0.045 * s, 0]);
  p.b.cyl(0.254 * s, 0.177 * s, 0.113 * s, colours[1], [0, low, 0], undefined, 16);
  for (let i = 0; i < 4; i++) {
    const a = (i + 0.5) * PI * 0.5;
    const x = sin(a),
      z = cos(a);
    beam(
      p.b,
      [x * 0.294 * s, low + 0.127 * s, z * 0.294 * s],
      [x * 0.155 * s, low - 0.141 * s, z * 0.155 * s],
      0.015 * s,
      '#81513f',
    );
  }
  p.b.cyl(0.179 * s, 0.173 * s, 0.063 * s, brass, [0, low - 0.129 * s, 0]);
  return canopy;
}
