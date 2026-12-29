import * as THREE from 'three';
import { noise2, Rng } from '../core/math';
import type { Point } from './craft';
import type { Route } from './route';
import { townMask, type Terrain } from './terrain';
import { foliage, Sprays } from './woodland';

const grasses = ['#6e783c', '#6a854e', '#80894c', '#889452', '#9d9753', '#5f7b47', '#638059'];
const bracken = ['#708b59', '#586f40', '#466446', '#426752', '#527855', '#5a6f4a', '#836636'];
const stones = ['#797670', '#858a88', '#596364', '#606460'];
const moss = ['#638057', '#69794b', '#567653', '#4b633e'];

function tuft(b: Sprays, rng: Rng, x: number, y: number, z: number, h: number, c: string) {
  const size = h * .14;
  for (let i = 0; i < 7; i++) {
    const a = i * 2.41, r = h * rng.range(.36, 1.24);
    const u = Math.cos(a), v = Math.sin(a);
    const root: Point = [x + u * r * .42, y, z + v * r * .42];
    const edge: Point = [root[0] - v * size, y, root[2] + u * size];
    const tip: Point = [x + u * r, y + h * rng.range(.61, 1.38), z + v * r];
    b.leaf(root, edge, tip, c, rng.range(.82, 1.23));
  }
}

function fern(b: Sprays, rng: Rng, x: number, y: number, z: number, h: number, c: string) {
  const root: Point = [x, y, z];
  for (let j = 0; j < 7; j++) {
    const a = 2.4 * j + h, u = Math.cos(a), v = Math.sin(a);
    const r = rng.range(.57, 1.16) * h;
    const top = rng.range(.57, 1.24) * h;
    const edge = (k: number, dy: number, s: number): Point =>
      [x + r * (u * k - v * s), y + dy * top, z + r * (v * k + u * s)];
    const joint = edge(.61, 1, 0);
    const tip = edge(1.23, .74, 0);
    for (const side of [-1, 1]) {
      const lobe = edge(.63, .87, side * .18);
      b.leaf(root, edge(.3, .52, side * .19), joint, c, .84);
      b.leaf(root, joint, lobe, c, .91);
      b.leaf(joint, lobe, tip, c, side > 0 ? 1.2 : .87);
    }
  }
}

function flowers(b: Sprays, rng: Rng, x: number, y: number, z: number, h: number) {
  const flower = rng.pick(['#b58964', '#b4ac97', '#b99a49', '#c4a479', '#c4be97']);
  for (let i = 0; i < 6; i++) {
    const a = rng.range(0, Math.PI * 2), u = Math.cos(a), v = Math.sin(a);
    const cx = x + rng.range(.11, .44) * u, cz = z + rng.range(.14, .35) * v;
    const t = y + h * rng.range(.77, 1.1);
    const p: Point = [cx, t, cz];
    b.leaf([cx, y, cz], [cx + v * .026, y, cz - u * .026], p, '#869451');
    const w = rng.range(.03, .07);
    b.leaf([cx - w, t + w / 3, cz], [cx, t + w, cz + w], [cx + w, t + .015, cz], flower);
    b.leaf([cx - w, t + w / 3, cz], [cx, t + w / 2, cz - w], [cx + w, t + .015, cz], flower, .78);
  }
}

// Leaning slabs of slate and cushions of moss. Tint the embedded faces
// dark at ground level to keep the edges anchored even in low graphics mode.
function outcrop(b: Sprays, x: number, y: number, z: number, size: number, c: string, rock: boolean, a: number) {
  const rim: Point[] = [], top: Point[] = [];
  const h = size * (rock ? .82 : 1.17);
  for (let i = 0; i < 6; i++) {
    const angle = a + i * Math.PI / 3;
    const u = Math.cos(angle) * size * (i === 1 ? 1.44 : 1.18), v = Math.sin(angle) * size;
    rim.push([x + u, y + h * .31, z + v * .89]);
    const taper = rock ? .71 : .53;
    top.push([x + size * .14 + u * taper, y + h * (.88 + Math.sin(i * 1.7) * .18), z + v * taper]);
  }
  const base: Point = [x, y - h * .73, z], peak: Point = [x, y + h * 1.19, z];
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6;
    b.leaf(base, rim[i], rim[j], c, .36);
    b.leaf(rim[i], top[i], top[j], c, .82);
    b.leaf(rim[i], rim[j], top[j], c, .69);
    b.leaf(top[i], peak, top[j], c, 1.12);
  }
}

/** Broken grass and heather clumps follow patches of soil. Scatter only
 * on the country shoulders. Keep the bays, signals and driving surface clear. */
export function roadsides(route: Route, terrain: Terrain) {
  const rng = new Rng(3452);
  const result: THREE.Mesh[] = [];
  const material = foliage();
  const gardenStart = route.project(-396, -20).s;
  for (let start = 0; start < route.length; start += 82) {
    const sprays = new Sprays();
    let planted = false;
    for (let s = start; s < Math.min(route.length, start + 82); s += 1.13) {
      if (route.onBridge(s, 14) || route.signals.some(k => Math.abs(route.delta(k, s)) < 10)) continue;
      const p = route.at(s);
      if (s >= gardenStart - 2) continue;
      if (townMask(p.x, p.z) > .02) continue;
      for (const side of [-1, 1]) {
        if (side > 0 && route.stops.some(k => Math.abs(route.delta(k, s)) < 21)) continue;
        const sideWidth = p.hw + (side > 0 ? p.bay : 0);
        const soil = noise2(s * .08, side + 2);
        for (let row = 0; row < 3; row++) {
          if (rng.next() > soil * .75 + .29) continue;
          const over = row === 0 ? rng.range(.58, 2.23) : row === 1 ? rng.range(2.4, 5.4) : rng.range(5.7, 12.6);
          const at = route.offset(s + rng.range(-.48, .48), side * (sideWidth + over));
          const { x, z } = at;
          const y = Math.max(terrain.surface(x, z), at.y + .009 - over * .18) - .06;
          if (y < .12) continue;
          planted = true;
          const h = row === 0 ? rng.range(.16, .36) : rng.range(.28, .65);
          tuft(sprays, rng, x, y, z, h, rng.pick(grasses));
          if (rng.chance(.58)) tuft(sprays, rng, x + .21, y, z - .13, h * .8, rng.pick(grasses));
          if (row === 0) {
            if (rng.chance(.16)) flowers(sprays, rng, x, y, z, h * 1.35);
            continue;
          }
          if (rng.chance(.6)) fern(sprays, rng, x, y, z, h, rng.pick(bracken));
          if (!rng.chance(.25)) continue;
          const isRock = rng.chance(.46);
          const r = rng.range(.16, row === 1 ? .44 : .96);
          const c = isRock ? stones : moss;
          // Several offset bodies tuck into the same bank, with the first
          // buried deep enough to meet the sloping earth along its full edge.
          for (let k = 0; k < 3; k++) {
            const scale = r * (1 - k * .23);
            const dx = r * k * .68, dz = dx * rng.range(-1, 1);
            outcrop(sprays, x + dx, y, z + dz, scale, rng.pick(c), isRock, rng.range(0, 6));
          }
          if (isRock) fern(sprays, rng, x + r, y, z - r * .7, h * .87, rng.pick(bracken));
        }
      }
    }
    if (planted) {
      const mesh = new THREE.Mesh(sprays.geometry(), material);
      mesh.name = 'verge';
      mesh.geometry.computeBoundingSphere();
      mesh.receiveShadow = true;
      result.push(mesh);
    }
  }
  // The paved bays interrupt the verge. Plant behind the paving, leaving
  // the ranger's front walk, cemetery gate and view into the chapel clear.
  for (const stop of [6, 7, 9]) {
    const s = route.stops[stop];
    const edge = route.at(s).hw + route.at(s).bay;
    const bed = new Sprays();
    for (let j = 0; j < 154; j++) {
      const along = rng.range(-19, 19);
      const front = j < 69;
      const over = front ? rng.range(4.15, 6.89) : rng.range(7, 17);
      if (stop === 6 && (Math.abs(along + 5) < 1.18 || (over > 9.47 && Math.abs(along + 3) < 3.9))) continue;
      if (stop === 9 && Math.abs(along) < 2.2) continue;
      const { x, z } = route.offset(s + along, edge + over);
      const y = terrain.surface(x, z) - .042;
      const h = rng.range(.187, front ? .49 : .683);
      tuft(bed, rng, x, y, z, h, rng.pick(grasses));
      if (j % 3 === 0) fern(bed, rng, x, y, z, h * 1.3, rng.pick(bracken));
      if (j % 7 === 0) flowers(bed, rng, x, y, z, h * 1.27);
      if (stop === 9 || j % 4 !== 0) continue;
      const large = over > 9 && Math.abs(along) > 5;
      const bySteps = stop === 6 && Math.abs(along + 3) < 5.91;
      const size = rng.range(.193, large && !bySteps ? 1.14 : .486);
      outcrop(bed, x, y, z, size, rng.pick(moss), false, j);
      if (large) outcrop(bed, x + size, y - .12, z, size * .86, rng.pick(stones), true, j * .61);
    }
    const mesh = new THREE.Mesh(bed.geometry(), material);
    mesh.name = 'clearing';
    mesh.geometry.computeBoundingSphere();
    mesh.receiveShadow = true;
    result.push(mesh);
  }
  // Riprap along the two causeways is sunk into the existing contour.
  // Leave the paved promenade and the guard rail line clear.
  for (const [from, to] of [[5, 94], [-310, -255]]) {
    const bank = new Sprays();
    for (let row = from; row < to; row += 1.42) {
      for (let col = 331; col < 417; col += 1.44) {
        const x = col + rng.range(-.69, .69), z = row + rng.range(-.69, .69);
        const distance = Math.abs(x - 375);
        if (distance < (z > 63 ? 14.2 : 11.35)) continue;
        const h = terrain.surface(x, z);
        if (h < -.71 || h > 6.8) continue;
        if (h < .784) {
          const stone = rng.range(.69, 1.91);
          outcrop(bank, x, h - stone * .531, z, stone, rng.pick(stones), true, rng.next() * 6);
          continue;
        }
        const patch = noise2(x * .118 + .51, z * .11);
        if (rng.next() > patch * .874) continue;
        const size = rng.range(.27, .77);
        tuft(bank, rng, x, h - .091, z, size, rng.pick(grasses));
        if (patch > .46 && distance > 12.3 && rng.chance(.59)) {
          outcrop(bank, x, h - .21, z, size * 1.82, rng.pick(stones), true, rng.next() * 6);
        } else if (rng.chance(.37)) {
          fern(bank, rng, x, h - .071, z, size, rng.pick(bracken));
        }
      }
    }
    const mesh = new THREE.Mesh(bank.geometry(), material);
    mesh.name = 'shore';
    mesh.geometry.computeBoundingSphere();
    mesh.receiveShadow = true;
    result.push(mesh);
  }
  return result;
}
