import * as T from 'three';

/** Area-weighted normals for packed, indexed surfaces. Accumulate once
 * in adjacency order before the sculptor overrides the seams. Retains the
 * same orientation and single-precision sums as computeVertexNormals. */
export function relief(position: Float32Array, order: ArrayLike<number>) {
  const out = new Float32Array(position.length);
  for (let i = 0; i < order.length; i += 3) {
    const a = 3 * order[i],
      b = 3 * order[i + 1],
      c = 3 * order[i + 2];
    const x = position[c] - position[b],
      y = position[c + 1] - position[b + 1],
      z = position[c + 2] - position[b + 2];
    const p = position[a] - position[b],
      q = position[a + 1] - position[b + 1],
      r = position[a + 2] - position[b + 2];
    const nx = y * r - z * q,
      ny = z * p - x * r,
      nz = x * q - y * p;
    out[a] += nx;
    out[a + 1] += ny;
    out[a + 2] += nz;
    out[b] += nx;
    out[b + 1] += ny;
    out[b + 2] += nz;
    out[c] += nx;
    out[c + 1] += ny;
    out[c + 2] += nz;
  }
  for (let i = 0; i < out.length; i += 3) {
    const x = out[i],
      y = out[i + 1],
      z = out[i + 2];
    const gain = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
    out[i] *= gain;
    out[i + 1] *= gain;
    out[i + 2] *= gain;
  }
  return new T.BufferAttribute(out, 3);
}
