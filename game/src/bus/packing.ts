import * as T from 'three';

/** Reuse exact vertices on merged Builder parts. Cylinders, swept sections
 * and repeated seats otherwise run the same vertex shader up to six times
 * per point in every pass. A small lookup table is enough since adjacent
 * triangles arrive together. A miss only costs a duplicate vertex.
 *
 * Apply before upload. Preserve the distinct normals at a folded edge,
 * paint boundaries, veneer seams and alloy tags, including after a dent is repaired. */
export function pack(g: T.BufferGeometry) {
  if (g.index) return g;
  const { position, normal, color, alloy, uv } = g.attributes;
  const countOfAttributes = 3 + Number(!!alloy) + Number(!!uv);
  if (!position || !normal || !color || (uv && uv.itemSize !== 2) ||
      Object.keys(g.attributes).length !== countOfAttributes) return g;
  const p = position.array, n = normal.array, c = color.array, a = alloy?.array;
  const tex = uv?.array;
  const same = (data: ArrayLike<number>, i: number, j: number) =>
    data[i] === data[j] && data[i + 1] === data[j + 1] && data[i + 2] === data[j + 2];
  const recent = new Uint32Array(4096);
  const index = new Uint32Array(position.count);
  let count = 0;
  for (let i = 0; i < position.count; i++) {
    const k = 3 * i;
    const slot = ((p[k] * 71983) ^ (p[k + 1] * 48563) ^ (p[k + 2] * 16759)) & 4095;
    const j = recent[slot] - 1;
    if (j >= 0 && same(p, k, 3 * j) && same(n, k, 3 * j) && same(c, k, 3 * j) && (!a || a[i] === a[j]) &&
        (!tex || (tex[2*i] === tex[2*j] && tex[2*i+1] === tex[2*j+1]))) {
      index[i] = j;
      continue;
    }
    index[i] = count;
    recent[slot] = count + 1;
    if (count !== i) {
      const t = 3 * count;
      for (let m = 0; m < 3; m++) {
        p[t + m] = p[k + m];
        n[t + m] = n[k + m];
        c[t + m] = c[k + m];
      }
      if (a) a[count] = a[i];
      if (tex) {
        tex[2*count] = tex[2*i];
        tex[2*count+1] = tex[2*i+1];
      }
    }
    count++;
  }
  for (const [name, { array, itemSize, normalized }] of Object.entries(g.attributes))
    g.setAttribute(name, new T.BufferAttribute(array.slice(0, count * itemSize), itemSize, normalized));
  g.setIndex(new T.BufferAttribute(count < 65536 ? new Uint16Array(index) : index, 1));
  return g;
}
