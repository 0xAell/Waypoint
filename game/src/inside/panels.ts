import * as T from 'three';
import { canvasTexture, matte } from '../core/builder';
import { Rng } from '../core/math';
import type { XYZ } from './art';

export type Brush = CanvasRenderingContext2D;
export type Region = [number, number, number, number];
export type Tint = number | string | T.Color;
const unit: Region = [0, 0, 1, 1];

/** Thin cutouts, signboards and surfaces all use the same four-corner
 * format. Only the visible faces are made. A whole display can share one
 * mesh, including angled returns, curved awnings and atlas lettering. */
export class Panels {
  private pos: number[] = [];
  private uv: number[] = [];
  private rgb: number[] = [];
  private indices: number[] = [];
  private paint = new T.Color();

  quad(a: XYZ, b: XYZ, c: XYZ, d: XYZ, tint: Tint = 0xffffff, region = unit, light = 1) {
    const i = this.pos.length / 3;
    this.pos.push(...a, ...b, ...c, ...d);
    const [u, v, w, h] = region;
    this.uv.push(u, v, u + w, v, u + w, v + h, u, v + h);
    const { r, g, b: blue } = this.paint.set(tint).multiplyScalar(light);
    for (let k = 0; k < 4; k++) this.rgb.push(r, g, blue);
    this.indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }

  front(x: number, y: number, z: number, w: number, h: number,
    color: Tint = 0xffffff, region?: Region, brightness?: number) {
    const l = x - w / 2, r = x + w / 2, bottom = y - h / 2, top = y + h / 2;
    this.quad([l, bottom, z], [r, bottom, z], [r, top, z], [l, top, z], color, region, brightness);
  }

  floor(x: number, y: number, z: number, w: number, d: number, color: Tint = 0xffffff, region?: Region) {
    const l = x - w / 2, r = x + w / 2, far = z - d / 2, near = z + d / 2;
    this.quad([l, y, near], [r, y, near], [r, y, far], [l, y, far], color, region);
  }

  get vertexCount() { return this.pos.length / 3; }

  get empty() {
    return this.pos.length === 0;
  }

  geometry() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(this.rgb, 3));
    g.setIndex(this.indices);
    g.computeVertexNormals();
    return g;
  }

  hang(parent: T.Object3D, mat: T.Material = matte, shadow = false) {
    const mesh = new T.Mesh(this.geometry(), mat);
    mesh.castShadow = mesh.receiveShadow = shadow;
    parent.add(mesh);
    return mesh;
  }
}

export const region = (x: number, y: number, w: number, h: number, sheetW: number, sheetH = sheetW): Region =>
  [x / sheetW, 1 - (y + h) / sheetH, w / sheetW, h / sheetH];

export function inset(c: Brush, x: number, y: number, w: number, h: number, draw: () => void) {
  c.save();
  c.translate(x, y);
  c.beginPath();
  c.rect(0, 0, w, h);
  c.clip();
  draw();
  c.restore();
}

/** Worn pigment and pinholes. Draw a single small repeating fleck sheet
 * rather than uploading hundreds of little scratches as geometry. */
let flecks: HTMLCanvasElement | undefined;
export function tooth(c: Brush, w: number, h: number, strength = 0.24) {
  if (!flecks) {
    const rng = new Rng(681);
    const src = document.createElement('canvas');
    src.width = src.height = 256;
    const ctx = src.getContext('2d')!;
    const data = ctx.createImageData(256, 256);
    const d = data.data;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = d[i + 1] = d[i + 2] = rng.chance(0.47) ? 255 : 0;
      d[i + 3] = rng.range(0, rng.chance(0.035) ? 255 : 79);
    }
    ctx.putImageData(data, 0, 0);
    flecks = src;
  }
  c.save();
  c.fillStyle = c.createPattern(flecks, 'repeat')!;
  c.globalAlpha = strength;
  c.fillRect(0, 0, w, h);
  c.restore();
}

export function disc(c: Brush, x: number, y: number, r: number, tint: string) {
  c.fillStyle = tint;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}

/** Brass tacks, old paint and dark heartwood. One set of local grain
 * coordinates per part, so wood on a moving prop moves with that prop. */
let oak: T.MeshLambertMaterial | undefined;
export function planks() {
  if (oak) return oak;
  const map = canvasTexture(1024, 512, (c, w, h) => {
    const rng = new Rng(102);
    c.fillStyle = '#ede5db';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 650; i++) {
      const k = i / 650;
      const y = k * h, x = rng.range(-0.14 * w, w);
      c.beginPath();
      for (let j = 0; j < 12; j++) {
        const u = x + j * 29, a = u * 0.017 + k * 74;
        c.lineTo(u, y + Math.sin(a) * 1.75 + Math.cos(u * 0.004 - k * 55) * 3.91 + rng.next() * 1.7);
      }
      c.strokeStyle = rng.chance(0.43) ? '#fff8ec' : '#6d4d3e';
      c.lineWidth = rng.range(0.45, 1.68);
      c.globalAlpha = rng.range(0.09, 0.38);
      c.stroke();
    }
    for (let j = 0; j < 11; j++) {
      const x = rng.range(53, w - 33), y = rng.range(0, h);
      for (let i = 0; i < 5; i++) {
        c.beginPath();
        c.ellipse(x - i * 0.8, y, 8.6 + i * 5.2, 2.4 + i * 1.9, -0.11, 0, Math.PI * 2);
        c.lineWidth = rng.range(0.7, 2);
        c.strokeStyle = '#502318';
        c.globalAlpha = 0.31 - i * 0.05;
        if (!i) c.fill();
        c.stroke();
      }
    }
    tooth(c, w, h, 0.51);
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  oak = new T.MeshLambertMaterial({ vertexColors: true, map });
  return oak;
}

/** Billboard inserts hold the same silhouette at long range. Leave
 * full detail out of the reflection and shadow passes beyond the quay. */
export function nearby(parent: T.Object3D, group: T.Object3D, range: number, centre: XYZ = [0, 0, 0]) {
  const lod = new T.LOD();
  lod.position.set(...centre);
  group.position.sub(lod.position);
  lod.addLevel(group, 0);
  lod.addLevel(new T.Object3D(), range, 0.12);
  parent.add(lod);
  return lod;
}

export function unlit(map: T.Texture) {
  return new T.MeshBasicMaterial({ map, vertexColors: true, alphaTest: 0.47 });
}

/** Batch identical structures in short runs along the canal. This keeps
 * the other end of the street outside the frustum in tighter shots. */
export function repetitions(parent: T.Object3D, sample: T.Group, centres: number[], size: number, name: string) {
  const move = new T.Matrix4();
  for (let i = 0; i < centres.length; i += size) {
    const n = Math.min(size, centres.length - i);
    const group = new T.Group();
    group.name = name;
    for (const part of sample.children) {
      if (!(part instanceof T.Mesh)) throw new Error('Only individual meshes can be instanced');
      const row = new T.InstancedMesh(part.geometry, part.material, n);
      row.receiveShadow = part.receiveShadow;
      row.castShadow = part.castShadow;
      part.updateMatrix();
      for (let j = 0; j < n; j++)
        row.setMatrixAt(j, move.makeTranslation(0, 0, centres[i + j]).multiply(part.matrix));
      group.add(row);
    }
    parent.add(group);
  }
}
