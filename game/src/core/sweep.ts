import * as T from 'three';
import type { Builder } from './builder';

// Sections run left to right as seen from the high-Z end. Reversing that
// order turns the good side towards the underside (ceilings and canopies).
export type Section = (z: number) => [x: number, y: number, u: number, sun?: number][];
export function sweep(start: number, end: number, n: number, section: Section, repeat = 1) {
  const pos: number[] = [],
    uv: number[] = [],
    idx: number[] = [],
    color: number[] = [];
  let previous = 0,
    distance = 0;
  for (let j = 0; j <= n; j++) {
    const z = start + ((end - start) * j) / n;
    const s = section(z);
    const x = (s[0][0] + s[s.length - 1][0]) / 2;
    if (j > 0) distance += Math.hypot(x - previous, (end - start) / n);
    previous = x;
    for (let i = 0; i < s.length; i++) {
      const [xx, y, u, light = 1] = s[i];
      const k = pos.length / 3;
      pos.push(xx, y, z);
      uv.push(u, distance / repeat);
      color.push(light, light, light);
      if (i + 1 < s.length && j < n) idx.push(k, k + s.length, k + 1, k + 1, k + s.length, k + s.length + 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Beams whose profile follows the actual centre of the carriage. End caps
// are joined into the run rather than open or intersecting sections.
export function moulding(
  b: Builder,
  start: number,
  end: number,
  n: number,
  rect: (z: number) => [number, number, number, number],
  shade: string,
) {
  const surface = sweep(start, end, n, (z) => {
    const [x, y, w, h] = rect(z),
      a = x - w * 0.5,
      u = x + w * 0.5,
      k = y - h * 0.5,
      t = y + h * 0.5;
    return [
      [a, t, 0],
      [u, t, 1],
      [u, t, 0],
      [u, k, 1],
      [u, k, 0],
      [a, k, 1],
      [a, k, 0],
      [a, t, 1],
    ];
  });
  const idx: number[] = [];
  for (let i = 0; i < n; i++)
    for (let f = 0; f < 8; f += 2) {
      const k = i * 8 + f;
      idx.push(k, k + 8, k + 1, k + 1, k + 8, k + 9);
    }
  const m = n * 8;
  idx.push(0, 1, 3, 0, 3, 5, m, m + 3, m + 1, m, m + 5, m + 3);
  surface.setIndex(idx);
  surface.computeVertexNormals();
  b.add(surface, shade);
}
