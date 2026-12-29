import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { Rng } from '../core/math';
import { painted } from '../core/pigment';

/** One herringbone repeat with a raised pair of glints on each stitch.
 * Knitted at the scale of Pip's coat, then filtered with the other fabrics. */
const stocking = (g: CanvasRenderingContext2D, w: number, h: number) => {
  const rng = new Rng(303);
  const rows = 32,
    columns = 8;
  const line = g.createLinearGradient(0, h, 0, 0);
  for (const [at, col] of [
    [0, '#63212b'],
    [0.16, '#8d232e'],
    [0.28, '#cc3026'],
    [0.55, '#d9372d'],
    [0.66, '#ae2732'],
    [0.71, '#96202b'],
    [0.78, '#ce352c'],
    [0.9, '#9c2428'],
    [1, '#761c29'],
  ] as const)
    line.addColorStop(at, col);
  g.fillStyle = line;
  g.fillRect(0, 0, w, h);
  g.scale(w / columns, h / rows);
  for (let y = 0; y < rows; y++) {
    const stripe = rows - y;
    if (stripe === 10 || stripe === 13 || stripe === 24) {
      g.fillStyle = stripe === 10 ? '#ffbb61' : stripe === 13 ? '#f07939' : '#ef6634';
      g.fillRect(0, y, columns, 1);
    }
    for (let x = 0; x < columns; x++)
      for (const s of [-1, 1]) {
        const p = x + 0.5 + 0.21 * s;
        g.fillStyle = rng.chance(0.5) ? '#430d201e' : '#5b111d24';
        g.beginPath();
        g.ellipse(p, y + 0.48, 0.218, 0.61, 0.332 * s, 0, 2 * Math.PI);
        g.fill();
        g.fillStyle = rng.chance(0.56) ? '#ffefbd37' : '#ffd69318';
        g.beginPath();
        g.ellipse(p - 0.036 * s, y + 0.419, 0.124, 0.492, 0.335 * s, 0, 2 * Math.PI);
        g.fill();
      }
  }
};

let wool: T.Mesh | undefined;

/** Wrap the red scarf in two folds with one continuous edge. The dip at
 * the front is level with the lapels and the turned edge covers the neck
 * when Pip stretches to greet a passenger. */
export function collar() {
  if (wool) return wool.clone();
  const positions: number[] = [],
    uv: number[] = [],
    ix: number[] = [];
  // side radius, depth, height and pitch of each loop, in millimetres
  const profile = [
    [132, 130, 625, -8],
    [216, 205, 615, -12],
    [281, 266, 612, -16],
    [305, 284, 620, -17],
    [315, 297, 634, -18],
    [318, 302, 657, -19],
    [317, 301, 679, -19],
    [307, 295, 695, -17],
    [292, 281, 699, -15],
    [296, 282, 713, -3],
    [291, 277, 731, 4],
    [273, 253, 744, 5],
    [231, 215, 754, 6],
    [178, 170, 756, 9],
    [136, 120, 755, 12],
    [117, 110, 714, 6],
    [132, 130, 625, -8],
  ];
  const n = 72;
  for (let k = 0; k < profile.length; k++) {
    const [rx, rz, h, drift] = profile[k];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * 2 * Math.PI,
        x = Math.sin(a),
        z = Math.cos(a);
      const wobble = 1.25 * Math.cos(7 * a + 0.4 * k) + 0.75 * Math.cos(13 * a);
      positions.push(
        x * (rx + wobble) * 0.001,
        (h + drift * x + 8 * z + 1.9 * Math.sin(2 * a)) * 0.001,
        z * (rz + wobble) * 0.001,
      );
      uv.push((i * 26) / n, k / (profile.length - 1));
      const from = i + k * (n + 1);
      if (k && i) ix.push(from - n - 2, from - n - 1, from, from - n - 2, from, from - 1);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(ix);
  geometry.computeVertexNormals();
  // The knit meets beneath the knot at the back.
  const norm = geometry.attributes.normal;
  for (let i = 0; i < norm.count; i += n + 1) {
    const a = new T.Vector3().fromBufferAttribute(norm, i);
    const b = new T.Vector3().fromBufferAttribute(norm, i + n);
    a.add(b).normalize();
    norm.setXYZ(i, a.x, a.y, a.z);
    norm.setXYZ(i + n, a.x, a.y, a.z);
  }
  const map = canvasTexture(128, 512, stocking);
  map.wrapS = T.RepeatWrapping;
  const m = new T.MeshLambertMaterial({ map });
  painted(m);
  wool = new T.Mesh(geometry, m);
  wool.name = 'Pip · winter wool';
  wool.castShadow = wool.receiveShadow = true;
  return wool.clone();
}
