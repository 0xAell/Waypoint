import { Matrix4 } from 'three';

// The first joint identifies the whole glove, even when the second
// weight bends a finger. Read the resulting position in world space
// into the caller's reusable point.
export function skinProbe(mesh, point) {
  const { bones } = mesh.skeleton, indices = mesh.geometry.attributes.skinIndex;
  const affected = bone => {
    const result = [];
    for (let i = 0; i < indices.count; i++) if (bones[indices.getX(i)] === bone) result.push(i);
    return result;
  };
  const tip = i => mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld);
  return { affected, tip };
}

// Rasterize the foremost surface for measuring a skinned mesh against
// another object. All inputs are in metres in the frame of the object.
export function depthMap() {
  const scale = 500, width = 256, height = 600;
  const map = new Float32Array(width * height);
  const sample = p => ({ x: p.x * scale + width / 2, y: p.y * scale, z: p.z });
  function add(count, vertex) {
    for (let i = 0; i < count; i += 3) {
      const a = vertex(i), b = vertex(i + 1), c = vertex(i + 2);
      if (!a || !b || !c) continue;
      const bx = b.x - a.x, by = b.y - a.y, cx = c.x - a.x, cy = c.y - a.y;
      const det = bx * cy - by * cx;
      if (Math.abs(det) < 1e-9) continue;
      const x1 = Math.ceil(Math.min(a.x, b.x, c.x)), x2 = Math.max(a.x, b.x, c.x);
      const y1 = Math.ceil(Math.min(a.y, b.y, c.y)), y2 = Math.max(a.y, b.y, c.y);
      for (let x = x1; x <= x2; x++) for (let y = y1; y <= y2; y++) {
        const u = ((x - a.x) * cy - (y - a.y) * cx) / det;
        const v = ((y - a.y) * bx - (x - a.x) * by) / det;
        if (u < 0 || v < 0 || u + v > 1) continue;
        if (x < 0 || x >= width || y < 0 || y >= height) continue;
        const at = x + width * y;
        map[at] = Math.max(map[at], a.z * (1 - u - v) + u * b.z + v * c.z);
      }
    }
  }
  const depth = (x, y) => {
    if (Math.abs(x) > .23 || y < 0 || y > 1.18) return 0;
    const at = Math.floor(x * scale + width / 2) + width * Math.floor(y * scale);
    return Math.max(map[at], map[at + 1], map[at + width], map[at + width + 1]);
  };
  return { add, sample, depth };
}

// Freeze a depth map in the jacket's frame, so leaning and turning in
// the seat cannot make a hand appear closer to the breast than it is.
export function coatProbe(fig, mesh, affected, tip) {
  fig.root.updateMatrixWorld(true);
  const { add, sample, depth } = depthMap();
  const local = new Matrix4().copy(fig.torso.matrixWorld).invert();
  const points = [];
  for (const i of affected(fig.torso)) {
    const p = tip(i).applyMatrix4(local);
    p.z *= -1;
    points[i] = sample(p);
  }
  const triangle = mesh.geometry.index.array;
  add(triangle.length, i => points[triangle[i]]);
  const indices = new Map();
  return bone => {
    local.copy(fig.torso.matrixWorld).invert();
    if (!indices.has(bone)) indices.set(bone, affected(bone));
    let gap = Infinity;
    for (const i of indices.get(bone)) {
      const p = tip(i).applyMatrix4(local);
      const front = depth(p.x, p.y);
      if (front) gap = Math.min(gap, -p.z - front);
    }
    return gap;
  };
}
