import * as T from 'three';

/** Keep each seam, cuff and hinge on its own patch. Distant actors can
 * skip intermediate samples from a patch, without welding the eyelids or
 * drawing a triangle from one joint to another. Every vertex and weight
 * remains in a single buffer for silhouettes, portraits and shadows. */
const patterns = new WeakMap<T.BufferGeometry, number[]>();

export function registerCloth(g: T.BufferGeometry, patches: number[]) {
  if (g.getAttribute('position').count > 2400 && patches.length) patterns.set(g, patches);
}

type Sample = { mesh: T.SkinnedMesh; full: number; distance: number };

// A straight panel costs two rows, a curved fold keeps its original crease.
// Only remove a cross section if the projected change will be subpixel
// at the switch point. The panel's two end rows are always kept.
function bridge(vertices: ArrayLike<number>, first: number, stride: number) {
  let a = 3 * first,
    b = a + 3 * stride,
    c = b + 3 * stride;
  for (let i = 0; i < 3 * stride; i++, a++, b++, c++) {
    if (Math.abs(vertices[a] + vertices[c] - 2 * vertices[b]) > 0.016) return false;
  }
  return true;
}
function dress(mesh: T.SkinnedMesh, views = false): Sample | undefined {
  const g = mesh.geometry,
    info = patterns.get(g),
    full = g.index?.count;
  if (!info || !full || !mesh.boundingSphere || g.drawRange.start || g.drawRange.count !== Infinity) return;
  const vertices = g.attributes.position.array;
  const array = g.index!.array;
  const small: number[] = [];
  for (let p = 0; p < info.length; p += 4) {
    const start = info[p],
      cols = info[p + 1],
      rows = info[p + 2],
      flags = info[p + 3];
    const loop = flags & 1,
      reverse = flags & 2;
    const stride = cols + 1 - loop;
    // Keep cardinal points on circular profiles. Preserve corners in
    // rectangular pieces, including both sides of any split seam.
    const half = cols % 2 === 0 && cols >= (loop ? 10 : 6);
    const step = half ? 2 : 1;
    for (let row = 0; row < rows;) {
      const base = start + stride * row;
      const next = row + 1 < rows && rows > 3 && bridge(vertices, base, stride) ? 2 : 1;
      const rise = stride * next;
      for (let i = 0; i < cols; i += step) {
        const a = base + i,
          b = i + step === stride ? base : a + step;
        if (reverse) small.push(a, b, a + rise, b, b + rise, a + rise);
        else small.push(a, a + rise, b, b, a + rise, b + rise);
      }
      row += next;
    }
  }
  patterns.delete(g);
  if (small.length >= full * 0.83) return;
  const far = views ? outline(info) : [];
  const size = full + small.length + far.length;
  const indices = array instanceof Uint16Array ? new Uint16Array(size) : new Uint32Array(size);
  indices.set(array);
  indices.set(small, full);
  if (views) indices.set(far, full + small.length);
  g.setIndex(new T.BufferAttribute(indices, 1));
  g.setDrawRange(0, full);
  if (views) lenses(mesh, full, small.length, far.length);
  return { mesh, full, distance: small.length };
}

export class CastDetail {
  private rows: Sample[] = [];
  private centre = new T.Vector3();
  constructor(scene: T.Object3D) {
    scene.traverse((node) => {
      // Street companies already carry individually tailored, packed LODs.
      if (!(node instanceof T.SkinnedMesh) || node.parent instanceof T.LOD) return;
      const row = dress(node);
      if (row) this.rows.push(row);
    });
  }
  frame(camera: T.PerspectiveCamera, height: number, print = false) {
    const focal = 0.5 * height * camera.projectionMatrix.elements[5];
    for (const { mesh, full, distance } of this.rows) {
      const geo = mesh.geometry;
      let distant = false;
      if (!print) {
        mesh.updateWorldMatrix(true, false);
        this.centre.copy(mesh.boundingSphere!.center).applyMatrix4(mesh.matrixWorld);
        const scale = mesh.matrixWorld.getMaxScaleOnAxis();
        // Hysteresis avoids changing detail every time a character breathes.
        const px = geo.drawRange.start ? 74 : 62;
        const threshold = (mesh.boundingSphere!.radius + Math.max(7.2, focal / px)) * scale;
        distant = this.centre.distanceToSquared(camera.position) > threshold * threshold;
      }
      if (distant !== Boolean(geo.drawRange.start)) geo.setDrawRange(distant ? full : 0, distant ? distance : full);
    }
  }
}

// A street passenger can be filmed by several cameras in one frame.
// Re-use the full rig, colour patches and weights. A rear-view image or a
// shadow needs all the seams but far fewer samples around each curve.
function outline(info: number[]) {
  const out: number[] = [];
  for (let p = 0; p < info.length; p += 4) {
    const start = info[p],
      cols = info[p + 1],
      rows = info[p + 2],
      flags = info[p + 3];
    const loop = flags & 1,
      reverse = flags & 2,
      stride = cols + 1 - loop;
    const across = cols <= 4 ? cols : Math.max(4, Math.ceil(cols / 3));
    const down = rows < 3 ? rows : Math.max(2, Math.ceil(rows / 2.7));
    for (let j = 0; j < down; j++) {
      const r = Math.round((j * rows) / down),
        end = Math.round(((j + 1) * rows) / down);
      const base = start + r * stride,
        delta = (end - r) * stride;
      for (let i = 0; i < across; i++) {
        const a = base + Math.round((i * cols) / across);
        const b = base + (i + 1 === across && loop ? 0 : Math.round(((i + 1) * cols) / across));
        if (reverse) out.push(a, b, a + delta, b, b + delta, a + delta);
        else out.push(a, a + delta, b, b, a + delta, b + delta);
      }
    }
  }
  return out;
}
const position = new T.Vector3(),
  eye = new T.Vector3();
function lenses(mesh: T.SkinnedMesh, full: number, middle: number, far: number) {
  const g = mesh.geometry;
  g.userData.fullCount = full;
  const near = () => g.setDrawRange(0, full);
  const distant = () => g.setDrawRange(full + middle, far);
  mesh.onBeforeShadow = distant;
  mesh.onAfterShadow = near;
  mesh.onBeforeRender = (renderer, _scene, camera) => {
    if (camera.layers.mask === 2) {
      distant();
      return;
    }
    position.copy(mesh.boundingSphere!.center).applyMatrix4(mesh.matrixWorld);
    eye.setFromMatrixPosition(camera.matrixWorld);
    const surface = renderer.getRenderTarget();
    const height = surface?.height ?? renderer.domElement.height;
    const focal = height * 0.5 * camera.projectionMatrix.elements[5];
    // The full head is reserved for close passengers. Size thresholds are
    // projected pixels per metre so photo mode also benefits from detail.
    const dist = Math.max(0.01, eye.distanceTo(position) - 0.64);
    const size = (focal * mesh.matrixWorld.getMaxScaleOnAxis()) / dist;
    if (size < 65) distant();
    else if (size < 153) g.setDrawRange(full, middle);
    else near();
  };
  mesh.onAfterRender = near;
}
export function dressFare(root: T.Object3D) {
  root.traverse((o) => {
    if (o instanceof T.SkinnedMesh) dress(o, true);
  });
}
