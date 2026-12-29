import * as THREE from 'three';
import { fbm, Rng, smooth } from '../core/math';
import type { Colliders } from './colliders';
import type { Route } from './route';
import { bayMask, townMask, type Terrain } from './terrain';
import { canopies, foliage } from './woodland';
import { roadsides } from './verges';
import { packStatic } from './craft';

interface Tree {
  kind: number;
  x: number;
  y: number;
  z: number;
  s: number;
  r: number;
  edge: number;
}

export interface Nature {
  group: THREE.Group;
  update(x: number, z: number, sight: number): void;
}

/** Trees are instanced in map tiles, so tiles out of view cost nothing. */
export function* buildNature(route: Route, terrain: Terrain, col: Colliders): Generator<string, Nature> {
  const group = new THREE.Group();
  const rng = new Rng(41);
  const kinds = canopies();
  yield 'branches';
  const leaves = foliage();
  const tiles = new Map<string, Tree[]>();
  const put = (kind: number, x: number, z: number, s: number, edge: number) => {
    if (terrain.height(x, z) - .15 < .6) return;
    const y = terrain.surface(x, z) - .15;
    const key = `${kind}|${Math.floor(x / 130)}|${Math.floor(z / 130)}`;
    const list = tiles.get(key) ?? [];
    list.push({ kind, x, y, z, s, edge, r: rng.range(0, 6.28) });
    tiles.set(key, list);
  };

  // Clearings for the hut and the ranger cabin.
  const hutAt = route.offset(route.stops[7], 23);
  const cabinAt = route.offset(route.stops[6] - 3, 21);
  for (let i = 0; i < 9000; i++) {
    const x = rng.range(-640, 640);
    const z = rng.range(-690, 470);
    if (townMask(x, z) > 0.03 || bayMask(x, z) > 0.03) continue;
    const forest = smooth(-210, -330, z);
    const grove = fbm(x * 0.014 + 3, z * 0.014, 3);
    if (rng.next() > Math.max(forest * 0.92, smooth(0.52, 0.66, grove) * 0.75, 0.05)) continue;
    const pr = route.project(x, z);
    const p = route.at(pr.s);
    const edge = pr.dist - p.hw - (pr.lat > 0 ? p.bay : 0);
    if (edge < 5 || pr.dist > 230) continue;
    if (Math.abs(pr.lat) < 34 && route.stops.some((s) => Math.abs(route.delta(s, pr.s)) < 21) && edge < 13) continue;
    // Keep the castle knoll, graveyard, hut clearing and crop circle open.
    if (Math.hypot(x + 395, z + 445) < 44) continue;
    if (Math.hypot(x + 458, z + 200) < 34) continue;
    if (Math.hypot(x - hutAt.x, z - hutAt.z) < 15) continue;
    if (Math.hypot(x + 300, z + 40) < 46) continue;
    if (Math.hypot(x - 402, z + 452) < 20) continue;
    if (Math.hypot(x - cabinAt.x, z - cabinAt.z) < 10) continue;
    const suburb = x < -330 && z > -60 && z < 130;
    if (suburb && edge < 26) continue;
    const kind = Math.hypot(x + 450, z + 200) < 85 && rng.chance(0.6) ? 2 : rng.next() < 0.2 + forest * 0.75 ? 0 : 1;
    const s = rng.range(0.8, 1.5) * (kind === 0 ? 1.15 : 1);
    put(kind, x, z, s, edge);
    if (edge < 16) col.post(x, z, 0.3 * s);
  }
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const tint = new THREE.Color();
  interface Bough {
    x: number;
    z: number;
    matrix: THREE.Matrix4;
    tint: THREE.Color;
  }
  yield 'clearings';
  const close = kinds.map(() => [] as Bough[]);
  const trees: THREE.InstancedMesh[] = [];
  for (const list of tiles.values()) {
    const kind = list[0].kind;
    const mesh = new THREE.InstancedMesh(kinds[kind][0], leaves, list.length);
    list.forEach((t, i) => {
      const width = t.s * rng.range(.82, 1.23);
      const height = t.s * rng.range(.82, 1.14);
      m.compose(new THREE.Vector3(t.x, t.y, t.z), q.setFromAxisAngle(up, t.r), new THREE.Vector3(width, height, width));
      mesh.setMatrixAt(i, m);
      const v = rng.range(.69, 1.23);
      const amber = kind === 1 && rng.chance(.3);
      tint.setRGB(v * (amber ? 1.75 : rng.range(.77, 1.25)), v * (amber ? .71 : 1), v * rng.range(.81, 1.15));
      mesh.setColorAt(i, tint);
      terrain.shade(t.x, t.z, width);
      if (t.edge < 110) close[kind].push({ x: t.x, z: t.z, matrix: m.clone(), tint: tint.clone() });
    });
    mesh.computeBoundingSphere();
    mesh.receiveShadow = true;
    mesh.name = 'trees';
    group.add(mesh);
    trees.push(mesh);
  }
  // Pack the fine branch tips in only three batches. Keep each tree's
  // primary whorls in the tile so silhouettes stay stable through the mist.
  const details = kinds.map((pair, i) => {
    const mesh = new THREE.InstancedMesh(pair[1], leaves, close[i].length);
    mesh.name = 'boughs';
    mesh.receiveShadow = true;
    mesh.count = 0;
    group.add(mesh);
    return mesh;
  });
  yield 'forest';
  const verge = roadsides(route, terrain);
  group.add(...verge);
  packStatic(group);
  let lastX = Infinity, lastZ = Infinity;

  const update = (x: number, z: number, sight: number) => {
    for (const t of trees) {
      const b = t.boundingSphere!;
      const distance = Math.hypot(b.center.x - x, b.center.z - z) - b.radius;
      t.visible = distance < Math.min(sight, 426);
      t.castShadow = distance < 45;
    }
    for (const v of verge) {
      const b = v.geometry.boundingSphere!;
      v.visible = Math.hypot(b.center.x - x, b.center.z - z) < 103 + b.radius;
    }
    if (Math.hypot(x - lastX, z - lastZ) < 4) return;
    lastX = x;
    lastZ = z;
    details.forEach((mesh, i) => {
      mesh.count = 0;
      for (const tree of close[i]) {
        if ((x - tree.x) ** 2 + (z - tree.z) ** 2 > 78 ** 2) continue;
        mesh.setMatrixAt(mesh.count, tree.matrix);
        mesh.setColorAt(mesh.count++, tree.tint);
      }
      mesh.visible = mesh.count > 0;
      if (!mesh.visible) return;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
      mesh.computeBoundingSphere();
    });
  };
  return { group, update };
};
