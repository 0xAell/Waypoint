import * as THREE from 'three';
import { clamp01, fbm, lerp, Rng, smooth } from '../core/math';
import type { Route } from './route';

const MIN_X = -760;
const MIN_Z = -800;
const SIZE_X = 1500;
const SIZE_Z = 1440;
const CELL = 6;
const NX = Math.round(SIZE_X / CELL) + 1;
const NZ = Math.round(SIZE_Z / CELL) + 1;

export const WATER_Y = 0;

/** 1 inside the bay on the east side of the map. */
export const bayMask = (x: number, z: number) => {
  const wobble = (fbm(x * 0.012 + 40, z * 0.012, 3) - 0.5) * 60;
  const inner = smooth(232, 290, x + wobble) * smooth(-322, -290, z + wobble * 0.3) * (1 - smooth(76, 98, z));
  const outer = smooth(425, 480, x + wobble);
  return Math.max(inner, outer);
};
/** 1 in the flat built-up district. */
export const townMask = (x: number, z: number) =>
  smooth(-520, -470, x) * (1 - smooth(395, 430, x)) * smooth(60, 100, z) * (1 - smooth(470, 540, z));

// Neutral flecks of lichen and short, directional grass strokes. A data
// texture lets the terrain also be built in headless simulation tests.
function groundCover() {
  const size = 256;
  const rng = new Rng(4134);
  const grain = new Uint8Array(size * size * 4);
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const k = (row * size + col) * 4;
      // Mirrored low frequency noise has a seamless edge. The brush strokes
      // below wrap independently to avoid a visible repeat in the foreground.
      const x = Math.abs(size / 2 - col) / 54;
      const y = Math.abs(size / 2 - row) / 41;
      const n = Math.floor(127 + 134 * fbm(x, y, 4) + rng.range(-20, 20));
      grain[k] = grain[k + 1] = grain[k + 2] = Math.min(255, n);
      grain[k + 3] = 255;
    }
  }
  for (let i = 0; i < 6100; i++) {
    const x = rng.int(0, size - 1), y = rng.int(0, size - 1);
    const height = rng.range(1, 6), lean = rng.range(-.82, .44);
    const ink = rng.chance(.31) ? -62 : 41;
    for (let j = 0; j < height; j++) {
      const k = (((y + j) % size) * size + (size + x + Math.round(lean * j)) % size) * 4;
      const v = Math.round(clamp01((grain[k + 1] + ink * (1 - j / height)) / 255) * 255);
      grain[k] = grain[k + 1] = v;
      grain[k + 2] = Math.min(255, v * .94 + 12);
    }
  }
  const map = new THREE.DataTexture(grain, size, size);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(SIZE_X / 8.1, SIZE_Z / 8.1);
  map.generateMipmaps = true;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

export class Terrain {
  readonly mesh = new THREE.Group();
  private tiles: THREE.Mesh[] = [];
  private h = new Float32Array(NX * NZ);
  private tones = new Float32Array(NX * NZ * 3);

  constructor(private route: Route) {
    // Distance to the road is only needed close by, so rasterise it outwards from the samples.
    const near = new Float32Array(NX * NZ).fill(1e9);
    const nearY = new Float32Array(NX * NZ);
    const nearW = new Float32Array(NX * NZ);
    const reach = 78;
    const cells = Math.ceil(reach / CELL);
    route.pts.forEach((p, i) => {
      if (i % 2 || route.onBridge(i * 2, -8)) return;
      const cx = Math.round((p.x - MIN_X) / CELL);
      const cz = Math.round((p.z - MIN_Z) / CELL);
      for (let a = -cells; a <= cells; a++) {
        for (let b = -cells; b <= cells; b++) {
          const gx = cx + a;
          const gz = cz + b;
          if (gx < 0 || gz < 0 || gx >= NX || gz >= NZ) continue;
          const d = Math.hypot(MIN_X + gx * CELL - p.x, MIN_Z + gz * CELL - p.z);
          const k = gz * NX + gx;
          if (d < near[k]) {
            near[k] = d;
            nearY[k] = p.y;
            nearW[k] = p.hw + p.bay;
          }
        }
      }
    });

    for (let j = 0; j < NZ; j++) {
      for (let i = 0; i < NX; i++) {
        const x = MIN_X + i * CELL;
        const z = MIN_Z + j * CELL;
        const k = j * NX + i;
        const town = townMask(x, z);
        const north = smooth(120, -420, z);
        let y = 3 + fbm(x * 0.008, z * 0.008, 4) * lerp(9, 34, north) - lerp(2, 5, north);
        // Castle hill and a ridge of mountains beyond the northern woods.
        y += 44 * Math.exp(-((x + 395) ** 2 + (z + 445) ** 2) / 5200);
        y += smooth(-520, -720, z) * 60 * fbm(x * 0.011, z * 0.011 + 5, 4);
        y += smooth(-540, -700, x) * 46 * fbm(x * 0.01 + 9, z * 0.012, 4);
        y = lerp(y, 1.75, town);
        y = lerp(y, -9, bayMask(x, z));
        const d = near[k];
        const flat = nearW[k] + 12;
        const blend = smooth(flat, flat + lerp(46, 18, town), d);
        y = d < reach ? lerp(nearY[k] - 0.28, y, blend) : y;
        this.h[k] = y;
      }
    }

    const geo = new THREE.PlaneGeometry(SIZE_X, SIZE_Z, NX - 1, NZ - 1);
    geo.rotateX(-Math.PI / 2);
    geo.translate(MIN_X + SIZE_X / 2, 0, MIN_Z + SIZE_Z / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const col = this.tones;
    const c = new THREE.Color();
    const grass = new THREE.Color('#536847');
    const grass2 = new THREE.Color('#8b8954');
    const pine = new THREE.Color('#3d5d4c');
    const sand = new THREE.Color('#8b7f63');
    const rock = new THREE.Color('#5b5f63');
    const pave = new THREE.Color('#535758');
    for (let k = 0; k < pos.count; k++) {
      const x = pos.getX(k);
      const z = pos.getZ(k);
      const y = this.h[k];
      pos.setY(k, y);
      const n = fbm(x * 0.03, z * 0.03, 3);
      c.copy(grass).lerp(grass2, clamp01(n * 1.6 - 0.4));
      c.lerp(pine, smooth(-180, -340, z) * .79);
      c.lerp(sand, .33 * smooth(6.5, .5, near[k] - nearW[k]) * n);
      c.lerp(rock, smooth(34, 58, y));
      c.lerp(sand, 1 - smooth(0.4, 1.6, y));
      c.lerp(pave, townMask(x, z) * smooth(0.6, 1.4, y));
      c.multiplyScalar(.68 + n * .66);
      col.set([c.r, c.g, c.b], k * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    // Retain one continuous terrain and share its vertices between tiles.
    // A rear camera with a 40 m far plane only needs the nearby tiles.
    const material = new THREE.MeshLambertMaterial({ vertexColors: true, map: groundCover() });
    const tile = 40;
    const corner = new THREE.Vector3();
    for (let j = 0; j < NZ - 1; j += tile) for (let i = 0; i < NX - 1; i += tile) {
      const block = new THREE.BufferGeometry();
      for (const name of ['position', 'normal', 'color', 'uv']) block.setAttribute(name, geo.attributes[name]);
      const x1 = Math.min(i + tile, NX - 1), z1 = Math.min(j + tile, NZ - 1);
      const index: number[] = [];
      const box = new THREE.Box3();
      for (let z = j; z <= z1; z++) for (let x = i; x <= x1; x++) {
        const k = z * NX + x;
        box.expandByPoint(corner.fromBufferAttribute(pos, k));
        if (z < z1 && x < x1) index.push(k, k + NX, k + 1, k + NX, k + NX + 1, k + 1);
      }
      block.setIndex(index);
      block.boundingBox = box;
      block.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
      const m = new THREE.Mesh(block, material);
      m.receiveShadow = true;
      this.mesh.add(m);
      this.tiles.push(m);
    }
  }

  /** Paint soft shade into the shared vertices beneath the canopy. Called
   * during planting, before any tile has been sent to the renderer. */
  shade(x: number, z: number, size: number) {
    const cx = Math.round((x - MIN_X) / CELL);
    const cz = Math.round((z - MIN_Z) / CELL);
    for (let j = Math.max(0, cz - 1); j <= Math.min(cz + 1, NZ - 1); j++) {
      for (let i = Math.max(0, cx - 1); i <= Math.min(cx + 1, NX - 1); i++) {
        const d = Math.hypot(x - MIN_X - i * CELL, z - MIN_Z - j * CELL);
        const k = (j * NX + i) * 3;
        const a = smooth(3 + 3.6 * size, 0, d);
        this.tones[k] *= 1 - a * .56;
        this.tones[k + 1] *= 1 - a * .48;
        this.tones[k + 2] *= 1 - a * .34;
      }
    }
  }

  cull(x: number, z: number, sight: number) {
    for (const m of this.tiles) {
      const b = m.geometry.boundingSphere!;
      m.visible = Math.hypot(b.center.x - x, b.center.z - z) < sight + b.radius;
    }
  }

  private sample(x: number, z: number, onMesh: boolean) {
    const fx = Math.min(NX - 1.001, Math.max(0, (x - MIN_X) / CELL));
    const fz = Math.min(NZ - 1.001, Math.max(0, (z - MIN_Z) / CELL));
    const i = Math.floor(fx);
    const j = Math.floor(fz);
    const u = fx - i;
    const v = fz - j;
    const k = j * NX + i;
    if (onMesh) {
      // Match the shared diagonal in the terrain index. Foundations and
      // flagstones should sit flush even on a steep six-metre cell.
      const a = this.h[k], b = this.h[k + 1], c = this.h[k + NX], d = this.h[k + NX + 1];
      return u + v <= 1 ? a + u * (b - a) + v * (c - a) : d + (1 - u) * (c - d) + (1 - v) * (b - d);
    }
    return lerp(lerp(this.h[k], this.h[k + 1], u), lerp(this.h[k + NX], this.h[k + NX + 1], u), v);
  }

  /** Smoothed elevation for driving and the simulation. */
  height(x: number, z: number) {
    return this.sample(x, z, false);
  }

  /** Actual visible turf for grounding small details and plantings. */
  surface(x: number, z: number) {
    return this.sample(x, z, true);
  }

  /** What a wheel stands on: road, pavement or grass. */
  ground(x: number, z: number) {
    const pr = this.route.project(x, z, 40);
    if (pr.dist < 30) {
      const p = this.route.at(pr.s);
      const bridge = this.route.onBridge(pr.s, 6);
      const right = p.hw + p.bay;
      if (pr.lat > -p.hw - (bridge ? 2 : 0) && pr.lat < right + (bridge ? 2 : 0)) return p.y + 0.02;
      const over = pr.lat > 0 ? pr.lat - right : -p.hw - pr.lat;
      return lerp(p.y + 0.1, this.height(x, z), smooth(2, 6, over));
    }
    return this.height(x, z);
  }
}
