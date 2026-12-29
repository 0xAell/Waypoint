import * as T from 'three';
import { Builder, canvasTexture } from '../core/builder';
import { Rng } from '../core/math';

export type Point = [number, number, number];
type Brush = CanvasRenderingContext2D;

/** Static meshes share full-precision positions. Compact the other
 * attributes once, before their first upload. Preserve subtle dark shades
 * in linear colour, and keep HDR lanterns in their original float range. */
export function packStatic(root: T.Object3D) {
  root.traverse(object => {
    if (!(object instanceof T.Mesh)) return;
    const g = object.geometry;
    const { normal, color } = g.attributes;
    if (normal?.itemSize === 3 && normal.count > 640 && normal.array instanceof Float32Array) {
      const src = normal.array;
      const dst = new Int8Array(src.length);
      for (let i = 0; i < src.length; i++) dst[i] = Math.round(src[i] * 127);
      g.setAttribute('normal', new T.BufferAttribute(dst, 3, true));
    }
    if (color?.itemSize === 3 && color.count > 640 && color.array instanceof Float32Array) {
      const src = color.array;
      for (let i = 0; i < src.length; i++) if (src[i] > 1 || src[i] < 0) return;
      const dst = new Uint16Array(src.length);
      for (let i = 0; i < src.length; i++) dst[i] = Math.round(src[i] * 65535);
      g.setAttribute('color', new T.BufferAttribute(dst, 3, true));
    }
  });
}

/** A rail between any two fixings, in the same local space as the rest of the prop. */
export function rail(b: Builder, a: Point, z: Point, size: number, color: string, round = false) {
  const start = new T.Vector3(...a), delta = new T.Vector3(...z).sub(start);
  const length = delta.length();
  const piece = round ? new T.CylinderGeometry(size / 2, size / 2, length, 6, 1, true) : new T.BoxGeometry(size, length, size);
  piece.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize()));
  start.addScaledVector(delta, length / 2);
  b.add(piece, color, [start.x, start.y, start.z]);
}

export function grain(g: Brush, amount: number, seed: number) {
  const random = new Rng(seed);
  const img = g.getImageData(0, 0, g.canvas.width, g.canvas.height);
  const data = img.data;
  for (let i = 0; i < data.length; i += 4) {
    const delta = random.range(-amount, amount);
    data[i] += delta;
    data[i+1] += delta;
    data[i+2] += delta;
  }
  g.putImageData(img, 0, 0);
}

/** Wash of lamplight or a soft contact shadow. */
export function wash(g: Brush, x: number, y: number, rx: number, ry: number, ink: string) {
  g.save();
  g.translate(x, y);
  g.scale(rx, ry);
  const fill = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  fill.addColorStop(0, ink);
  fill.addColorStop(1, ink.slice(0, 7) + '00');
  g.fillStyle = fill;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}

/** Running bond with a thin recessed mortar bed. One repeat spans four metres. */
export function brickwork() {
  const map = canvasTexture(512, 512, (g, w, h) => {
    const rng = new Rng(32019);
    g.fillStyle = '#ac9c85';
    g.fillRect(0, 0, w, h);
    for (let j = 0; j < 40; j++) {
      const y = j * h / 40;
      for (let i = -1; i < 16; i++) {
        const x = (i + (j % 2) / 2) * w / 16;
        g.fillStyle = rng.pick(['#994e35','#884632','#9f533a','#a15d45','#834234','#9c5945','#774134','#935441']);
        g.fillRect(x + .5, y + .8, w / 16 - 1, h / 40 - 1.3);
        g.fillStyle = '#230e16a1';
        g.fillRect(x, y, w / 16, 1.5);
        g.fillStyle = '#ffc08e56';
        g.fillRect(x + 2, y + 1.5, rng.range(9, 29), .7);
      }
    }
    for (let k = 0; k < 1800; k++) {
      g.fillStyle = rng.pick(['#3b243316','#75473512','#f5a86e14']);
      g.fillRect(rng.range(0,w),rng.range(0,h),rng.range(1,23),rng.range(5,82));
    }
    grain(g, 10, 9277);
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}

/** Local box projection keeps courses aligned across reveals and pier returns. */
export function masonry(parts: Builder, stone: T.Material) {
  const wall = parts.geometry();
  const { position, normal } = wall.attributes;
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i++) {
    uv[2 * i] = (Math.abs(normal.getX(i)) > .6 ? position.getZ(i) : position.getX(i)) / 4;
    uv[2 * i + 1] = (Math.abs(normal.getY(i)) > .6 ? position.getZ(i) : position.getY(i)) / 4;
  }
  wall.setAttribute('uv', new T.BufferAttribute(uv, 2));
  const mesh = new T.Mesh(wall, stone);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** Keep tiny mouldings and lettering out of distant views. The origin is in
 * local coordinates so adjoining parts cross the threshold together. */
export function nearby(range: number, ...pieces: T.Object3D[]) {
  const close = new T.Group();
  close.add(...pieces);
  const levels = new T.LOD();
  levels.addLevel(close, 0);
  levels.addLevel(new T.Object3D(), range, .09);
  return levels;
}

export function roundHead(radius: number, spring: number) {
  const shape = new T.Shape();
  shape.moveTo(-radius, 0);
  shape.lineTo(radius, 0);
  shape.lineTo(radius, spring);
  shape.absarc(0, spring, radius, 0, Math.PI, false);
  shape.closePath();
  return shape;
}

/** Warm local bounce on timber and enamel beneath a row of lamps. A
 * small diffuse term preserves surface colour without extra point lights. */
export function amberBounce(amount: number, map?: T.Texture) {
  const material = new T.MeshLambertMaterial({ vertexColors: !map, map: map ?? null });
  material.onBeforeCompile = shader => {
    shader.uniforms.uBounce = { value: amount };
    shader.fragmentShader = 'uniform float uBounce;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
      outgoingLight += diffuseColor.rgb * vec3(1.,.64,.315) * uBounce;
      #include <opaque_fragment>
    `);
  };
  material.customProgramCacheKey = () => 'waypoint-warm-diffuse';
  return material;
}
