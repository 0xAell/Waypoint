import * as THREE from 'three';
import { Builder, glow, matte } from '../core/builder';
import { Rng } from '../core/math';
import type { Box, Colliders } from './colliders';
import { facadeTextures } from './windows';
import { shopTextures, SHOP_COUNT, SHOP_ROWS } from './shops';
import { cottageFloor, frontGardens } from './gardens';
import { Architecture } from './architecture';
import { packStatic } from './craft';
import { pavedRanges } from './road';
import type { Route } from './route';
import { bayMask, townMask, type Terrain } from './terrain';

const BAY_W = 2.6;
const FLOOR_H = 3.1;
const SHOP_H = 3.7;

/** Textured wall quads, merged into one mesh. */
class Quads {
  pos: number[] = [];
  nor: number[] = [];
  uv: number[] = [];
  col: number[] = [];
  private c = new THREE.Color();
  /** A wall from a to b (seen from outside, left to right). */
  wall(ax: number, az: number, bx: number, bz: number, y0: number, y1: number, u0: number, v0: number, u1: number, v1: number, color: string) {
    const l = Math.hypot(bx - ax, bz - az);
    const nx = -(bz - az) / l;
    const nz = (bx - ax) / l;
    this.c.set(color);
    const v: [number, number, number, number, number][] = [
      [ax, y0, az, u0, v0],
      [bx, y0, bz, u1, v0],
      [bx, y1, bz, u1, v1],
      [ax, y0, az, u0, v0],
      [bx, y1, bz, u1, v1],
      [ax, y1, az, u0, v1],
    ];
    for (const [x, y, z, a, b] of v) {
      this.pos.push(x, y, z);
      this.nor.push(nx, 0, nz);
      this.uv.push(a, b);
      this.col.push(this.c.r, this.c.g, this.c.b);
    }
  }
  mesh(mat: THREE.Material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    const m = new THREE.Mesh(g, mat);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

const WALLS = ['#c9a48a','#bd7d62','#8cb0a6','#ddbf93','#8d9fa9','#a95c4c','#e2d4b1','#859e94','#a67a7b','#b6876e'];
const ROOFS = ['#4a3b3d', '#3d444e', '#5b3a30', '#40423f'];

export interface TownResult {
  group: THREE.Group;
  /** Called with 0..1 as the night fades. */
  update(night: number, x: number, z: number): void;
}

export function* buildTown(route: Route, terrain: Terrain, col: Colliders, reserved: Box[]): Generator<string, TownResult> {
  const group = new THREE.Group();
  const rng = new Rng(2024);
  const trim = new Architecture();
  const facade = facadeTextures();
  yield 'windows';
  const shop = shopTextures();
  yield 'shops';
  const facadeMat = new THREE.MeshLambertMaterial({ map: facade.map, emissiveMap: facade.emissive, emissive: '#ffffff', emissiveIntensity: 1.1, vertexColors: true });
  const shopMat = new THREE.MeshStandardMaterial({ map: shop.map, emissiveMap: shop.emissive, emissive: '#ffffff', emissiveIntensity: 1.3, vertexColors: true, roughness: 0.6 });
  const upper = new Quads();
  const ground = new Quads();
  const roofs = new Map<number,Builder>();
  const blocks: THREE.Mesh[] = [];
  const lamps = new Builder();
  const homes: { plot: Box; floor: number; paint: string }[] = [];

  for (const r of reserved) col.add(r);

  // Side streets at each junction.
  const streetMat = new THREE.MeshStandardMaterial({ color: '#35373d', roughness: 0.7 });
  const signalKeep: Box[] = [];
  for (const s of route.signals) {
    const p = route.at(s);
    const len = 92;
    const yaw = Math.atan2(-p.tx, -p.tz);
    const m = new THREE.Mesh(new THREE.BoxGeometry(len * 2, 0.5, 9), streetMat);
    m.position.set(p.x, p.y - 0.255, p.z);
    m.rotation.y = yaw;
    m.receiveShadow = true;
    group.add(m);
    const box: Box = { x: p.x, z: p.z, hx: len, hz: 7.5, yaw };
    signalKeep.push(box);
  }

  const clear = (b: Box, margin: number) => {
    // No part of the plot may reach the road or its pavement.
    const c = Math.cos(b.yaw);
    const s = Math.sin(b.yaw);
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        const lx = (i / 2) * b.hx;
        const lz = (j / 2) * b.hz;
        const x = b.x + lx * c + lz * s;
        const z = b.z - lx * s + lz * c;
        const pr = route.project(x, z, 40);
        if (pr.dist < 40) {
          const p = route.at(pr.s);
          if (Math.abs(pr.lat) < p.hw + (pr.lat > 0 ? p.bay : 0) + margin) return false;
        }
        if (bayMask(x, z) > 0.05) return false;
      }
    const probe = new Set<Box>([...signalKeep]);
    for (const k of probe) {
      const dx = b.x - k.x;
      const dz = b.z - k.z;
      const kc = Math.cos(k.yaw);
      const ks = Math.sin(k.yaw);
      const lx = dx * kc - dz * ks;
      const lz = dx * ks + dz * kc;
      const rel = b.yaw - k.yaw;
      const ex = b.hx * Math.abs(Math.cos(rel)) + b.hz * Math.abs(Math.sin(rel));
      const ez = b.hx * Math.abs(Math.sin(rel)) + b.hz * Math.abs(Math.cos(rel));
      if (Math.abs(lx) < k.hx + ex && Math.abs(lz) < k.hz + ez) return false;
    }
    return !col.overlaps(b, 0.15);
  };

  const frontages: { x: number; z: number; shop: number }[] = [];
  // A different tenant on either side of a junction. Draw from an independent
  // sequence so the original street plan and every collision box stay fixed.
  const tenant = (roll: number, x: number, z: number) => {
    const nearby = frontages.filter(p => Math.abs(x-p.x) + Math.abs(z-p.z) < 78);
    let shop = (roll + frontages.length * 7) % SHOP_COUNT;
    for (let k=0;k<SHOP_COUNT && nearby.some(p=>p.shop===shop);k++) shop = (shop+7)%SHOP_COUNT;
    frontages.push({ x,z,shop });
    return shop;
  };

  /** Front of the building faces local +Z, which is turned towards the road. */
  const building = (b: Box, floors: number, style: 'row' | 'tower' | 'house') => {
    const y = style === 'row' ? route.at(route.project(b.x,b.z).s).y + .145
      : style === 'house' ? cottageFloor(b, terrain) : terrain.height(b.x,b.z)-.1;
    const c = Math.cos(b.yaw);
    const s = Math.sin(b.yaw);
    const P = (lx: number, lz: number): [number, number] => [b.x + lx * c + lz * s, b.z - lx * s + lz * c];
    const color = rng.pick(WALLS);
    const base = style === 'house' ? 0 : SHOP_H;
    const top = y + base + floors * FLOOR_H;
    const shops: number[] = [];
    const w = b.hx;
    const d = b.hz;
    const corners: [[number, number], [number, number], number][] = [
      [P(-w, d), P(w, d), w * 2],
      [P(w, d), P(w, -d), d * 2],
      [P(w, -d), P(-w, -d), w * 2],
      [P(-w, -d), P(-w, d), d * 2],
    ];
    corners.forEach(([a, e, len], i) => {
      const bays = Math.max(1, Math.round(len / BAY_W));
      const u = rng.int(0, 7);
      const v = rng.int(0, 7);
      upper.wall(a[0], a[1], e[0], e[1], y + base, top, u / 8, v / 8, (u + bays) / 8, (v + floors) / 8, color);
      if (style === 'house') return;
      const n = Math.max(1, Math.round(len / 6.2));
      for (let k = 0; k < n; k++) {
        const x0 = a[0] + (e[0] - a[0]) * k / n, z0 = a[1] + (e[1] - a[1]) * k / n;
        const x1 = a[0] + (e[0] - a[0]) * (k+1) / n, z1 = a[1] + (e[1] - a[1]) * (k+1) / n;
        const roll = i===0 || style==='tower' ? rng.int(0,15) : u+k;
        const front = style==='row' && i===0;
        const id = front ? tenant(roll,(x0+x1)*.5,(z0+z1)*.5) : SHOP_COUNT + roll%4;
        const U = (id % 4) / 4;
        const V = 1 - Math.floor(id / 4) / SHOP_ROWS;
        if (!front) {
          ground.wall(x0,z0,x1,z1,y,y+base,U,V-1/SHOP_ROWS,U+.25,V,'#ffffff');
          continue;
        }
        shops.push(id);
        // Recess the goods and doorway behind the transom, cill and jambs.
        // Bake the depth into the existing shared street mesh.
        const cut = .305 / SHOP_ROWS;
        const ledge = y + base * .695;
        const dx = s * .197, dz = c * .197;
        ground.wall(x0-dx,z0-dz,x1-dx,z1-dz,y,ledge,U,V-1/SHOP_ROWS,U+.25,V-cut,'#ffffff');
        ground.wall(x0,z0,x1,z1,ledge,y+base,U,V-cut,U+.25,V,'#ffffff');
      }
    });
    if (style !== 'tower') trim.decorate(b,y,floors,base,shops);

    const part = new Builder();
    if (style === 'row') {
      // A stone step meets the pavement, even at the ends of a lay-by.
      part.box(w*2+.02,1,d*2+.05,'#575451',[0,y-top-.5,0]);
      part.box(w*2,.21,.86,'#999087',[0,y-top-.09,d+.164]);
    }
    const roof = rng.pick(ROOFS);
    if (style === 'row' || style === 'house') {
      const rise = style === 'house' ? 3.2 : rng.range(2.6, 4.6);
      const tri = new THREE.Shape();
      const o = 0.45;
      tri.moveTo(-d - o, 0);
      tri.lineTo(d + o, 0);
      tri.lineTo(0, rise);
      part.extrude(tri, w * 2 + 0.3, roof, [-w - 0.15, 0, 0], [0, Math.PI / 2, 0]);
      const chimney = rng.range(-w+1,w-1);
      part.box(w*2+.31,.17,.23,'#5f5651',[0,rise,0]);
      part.box(.93,rise*.9,.94,'#804f40',[chimney,rise*.75,-d*.35]);
      part.box(1.04,.19,1.04,'#b39e82',[chimney,rise*1.2,-d*.35]);
      for(const side of [-1,1]) part.cyl(.132,.17,.42,'#995e46',[chimney+side*.25,rise*1.2+.27,-d*.35],undefined,6);
      if (style === 'row') {
        part.box(w * 2 + 0.3, 0.35, 0.5, '#d8cfbd', [0, -0.1, d + 0.1]);
        part.box(w * 2 + 0.1, 0.28, 0.5, '#cfc6b3', [0, base - (top - y), d + 0.14]);
        // Dormer windows
        for (let k = -1; k <= 1; k += 2) {
          if (rng.chance(0.35)) continue;
          part.box(1.5, 1.6, 1.8, color, [k * w * 0.45, 1.05, d * 0.55]);
          part.box(1.8, 0.2, 2.2, roof, [k * w * 0.45, 1.95, d * 0.55]);
          part.box(1.27,1.32,.16,'#59483d',[k*w*.45,1.17,d*.55+.842]);
          part.box(.91,1.08,.087,'#1b3444',[k*w*.45,1.14,d*.55+.886]);
          part.box(.052,1.16,.042,'#6d594b',[k*w*.45,1.12,d*.55+.989]);
          part.box(.91,.055,.046,'#6d594b',[k*w*.45,1.29,d*.55+.989]);
          if (rng.chance(0.6)) {
            const q = P(k * w * 0.45, d * 0.55 + 0.93);
            lamps.box(0.8, 1, 0.06, '#ffc070', [q[0], top + 1.1, q[1]], [0, b.yaw, 0], 1.3);
          }
        }
      } else {
        homes.push({ plot: b, floor: y, paint: rng.pick(['#7a2f2a', '#2b4a5a', '#3c5a35']) });
      }
    } else {
      part.box(w * 2 + 0.4, 0.9, d * 2 + 0.4, '#77716a', [0, 0.35, 0]);
      part.box(w * 0.7, 2.4, d * 0.6, '#5d5a58', [w * 0.2, 1.9, 0]);
      if (rng.chance(0.4)) {
        // Rooftop water tank
        part.cyl(1.5, 1.5, 2.6, '#6e4f38', [-w * 0.45, 3.6, 0], [0, 0, 0], 10);
        part.cone(1.7, 1.1, '#443a38', [-w * 0.45, 5.4, 0], [0, 0, 0], 10);
        for (const q of [-1, 1]) part.box(0.16, 2, 0.16, '#443a38', [-w * 0.45 + q, 1.6, q * 0.6]);
      }
    }
    const key = Math.floor(b.x / 118)*1024 + Math.floor(b.z/118);
    let block=roofs.get(key);
    if(!block)roofs.set(key,block=new Builder());
    block.merge(part,[b.x,top,b.z],b.yaw);
    col.add(b);
  };

  // Frontages: walk each pavement and place what fits.
  const suburb = pavedRanges(route)[1];
  for (const [a, e] of pavedRanges(route)) {
    const isSuburb = a === suburb[0];
    for (const side of [1, -1]) {
      yield 'pavement';
      let s = a + 4;
      while (s < e - 6) {
        const w = isSuburb ? rng.range(4.4, 5.6) : rng.range(5.2, 8.4);
        const d = isSuburb ? rng.range(4, 5) : rng.range(5, 6.5);
        const mid = s + w;
        const p = route.at(mid);
        const setback = p.hw + (side > 0 ? p.bay : 0) + 3.8 + (isSuburb ? 6 : 0.2);
        const q = route.offset(mid, side * (setback + d));
        const box: Box = { x: q.x, z: q.z, hx: w, hz: d, yaw: q.yaw + (side > 0 ? -Math.PI / 2 : Math.PI / 2) };
        if (townMask(q.x, q.z) < 0.5 && !isSuburb) {
          s += 6;
          continue;
        }
        if (clear(box, isSuburb ? 6 : 3.7)) {
          building(box, isSuburb ? 2 : rng.int(2, 4), isSuburb ? 'house' : 'row');
          s += w * 2 + (isSuburb ? rng.range(5, 10) : rng.chance(0.15) ? 4 : 0.3);
        } else s += 2;
      }
    }
  }
  yield 'frontages';
  // A taller second row for the skyline.
  for (let i = 0; i < 900; i++) {
    const x = rng.range(-360, 330);
    const z = rng.range(92, 420);
    const pr = route.project(x, z);
    if (pr.dist < 24 || pr.dist > 120) continue;
    const box: Box = { x, z, hx: rng.range(6, 10), hz: rng.range(6, 9), yaw: rng.pick([0, Math.PI / 2, 0.04]) };
    if (townMask(x, z) > 0.98 && clear(box, 6)) building(box, rng.int(4, 9), 'tower');
  }

  trim.addTo(group);
  if (homes.length) group.add(frontGardens(route, terrain, homes, suburb));
  const a = upper.mesh(facadeMat);
  const b = ground.mesh(shopMat);
  group.add(a,b,lamps.mesh(glow,false));
  for (const parts of roofs.values()) {
    const mesh = parts.mesh(matte);
    mesh.geometry.computeBoundingSphere();
    blocks.push(mesh);
    group.add(mesh);
  }
  roofs.clear();
  yield 'skyline';
  packStatic(group);
  return {
    group,
    update: (n, x, z) => {
      trim.update(x, z);
      for (const block of blocks) {
        const { center, radius } = block.geometry.boundingSphere!;
        const d = Math.hypot(center.x - x,center.z - z) - radius;
        block.visible = d < 385;
        block.castShadow = d < 49;
      }
      facadeMat.emissiveIntensity = .15 + .73 * n;
      shopMat.emissiveIntensity = .21 + .58 * n;
    },
  };
};
