import * as T from 'three';
import { clamp } from '../core/math';

const c = new T.Vector3();
const view = new T.Matrix4();

export interface Sight {
  /** In CSS pixels, including the spare space for the mat. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Physical outline before adding the mat. */
  left: number;
  right: number;
  top: number;
  bottom: number;
  depth: number;
  visible: boolean;
}

/** A handful of extreme vertices per articulated part, skinned with the
 * same weights as the renderer. Forward motion, roll and a moving tail
 * affect both the live rangefinder and the saved exposure. */
export class Finder {
  private samples: number[];
  constructor(
    private mesh: T.SkinnedMesh,
    private tag?: T.Object3D,
  ) {
    const { position, skinIndex, skinWeight } = mesh.geometry.attributes;
    const n = mesh.skeleton.bones.length;
    const maxima = new Float32Array(n * 14).fill(-1e5);
    const hull = new Uint32Array(n * 14);
    const offer = (k: number, i: number, v: number) => {
      if (v > maxima[k]) {
        maxima[k] = v;
        hull[k] = i;
      }
    };
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        y = position.getY(i),
        z = position.getZ(i);
      const k = (skinWeight.getX(i) > 0.5 ? skinIndex.getX(i) : skinIndex.getY(i)) * 14;
      offer(k, i, x);
      offer(k + 1, i, -x);
      offer(k + 2, i, y);
      offer(k + 3, i, -y);
      offer(k + 4, i, z);
      offer(k + 5, i, -z);
      offer(k + 6, i, x + y + z);
      offer(k + 7, i, x - y + z);
      offer(k + 8, i, x + y - z);
      offer(k + 9, i, x - y - z);
      offer(k + 10, i, -x + y + z);
      offer(k + 11, i, -x - y + z);
      offer(k + 12, i, -x + y - z);
      offer(k + 13, i, -x - y - z);
    }
    this.samples = Array.from(new Set(hull));
  }
  frame(camera: T.PerspectiveCamera, width: number, height: number): Sight {
    const { mesh, tag } = this;
    let x0 = Infinity,
      y0 = Infinity,
      x1 = -Infinity,
      y1 = -Infinity;
    const take = () => {
      const x = (0.5 + 0.5 * c.x) * width,
        y = (0.5 - 0.5 * c.y) * height;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    };
    view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(mesh.matrixWorld);
    for (const i of this.samples) {
      mesh.getVertexPosition(i, c).applyMatrix4(view);
      take();
    }
    if (tag) {
      view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(tag.matrixWorld);
      for (const x of [-0.451, 0.451])
        for (const y of [-1.65, -1.12]) {
          c.set(x, y, 0).applyMatrix4(view);
          take();
        }
    }
    const w = Math.min(
      0.994 * width,
      1.58 * height,
      Math.max((x1 - x0) * 1.197, (y1 - y0) * 1.923, Math.min(height, width) * 0.307),
    );
    const h = 0.625 * w;
    const depth = -c.setFromMatrixPosition(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse).z;
    return {
      x: clamp((x0 + x1) * 0.5, 0.5 * w, width - 0.5 * w),
      y: clamp((y0 + y1) * 0.5, 0.5 * h, height - 0.5 * h),
      width: w,
      height: h,
      left: x0,
      right: x1,
      top: y0,
      bottom: y1,
      depth,
      visible: depth > 0 && x0 > 2 && x1 < width - 2 && y0 > 2 && y1 < height - 2,
    };
  }
}
