import * as T from 'three';
import { Builder, matte } from '../core/builder';
import { pack } from './packing';
import { Swing } from './swing';
import type { BusPhysics } from './physics';

import { rackHeight } from './aisle-fit';
export { rackHeight };
const brass = '#b99a65', bronze = '#754c34', leather = '#582f2c', ivory = '#e0ceb0';
const cross: [number, number, number] = [0, 0, Math.PI / 2];
const along: [number, number, number] = [Math.PI / 2, 0, 0];

/** A continuous moulding with a thicker palm rest and a flat top
 * tucked into the leather. The section follows the bends around both
 * lower corners. */
function loop() {
  const side = [
    [.013, -.116, .01], [.022, -.119, .01], [.029, -.126, .01],
    [.068, -.203, .011], [.069, -.214, .0115], [.065, -.224, .012],
    [.057, -.23, .013], [.047, -.231, .0145],
  ];
  const path = [...side, ...side.slice().reverse().map(([x,y,r]) => [-x,y,r])];
  const vertices: number[] = [], faces: number[] = [];
  const n = path.length, sides = 8;
  for (let i = 0; i < n; i++) {
    const [x, y, radius] = path[i];
    const [u, v] = path[(i + n - 1) % n], [a, b] = path[(i + 1) % n];
    const prev = Math.atan2(y - v, x - u), next = Math.atan2(b - y, a - x);
    const normal = Math.atan2(Math.sin(prev) + Math.sin(next), Math.cos(prev) + Math.cos(next)) + Math.PI / 2;
    for (let j = 0; j < sides; j++) {
      const t = Math.PI * 2 * j / sides;
      const r = radius * Math.cos(t);
      vertices.push(x + r * Math.cos(normal), y + r * Math.sin(normal), radius * Math.sin(t));
      const k = i * sides, l = ((i + 1) % n) * sides, h = (j + 1) % sides;
      faces.push(k+j, k+h, l+j, k+h, l+h, l+j);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

function handhold() {
  const b = new Builder();
  b.add(loop(), ivory);
  b.cyl(.018, .018, .034, leather, [0, 0, 0], cross, 11);
  b.box(.035, .108, .015, '#452722', [0, -.062, 0]);
  for (const d of [-1, 1]) {
    b.box(.032, .102, .006, leather, [0, -.064, d * .009]);
    b.box(.032, .038, .004, '#733b32', [0, -.089, d * .014]);
    b.box(.003, .083, .003, '#9e6a47', [d * .014, -.057, d * .012]);
    for (let j=0; j<5; j++) {
      b.box(.002, .005, .0014, '#b48a5c', [-d*.011, -.026-j*.009, d*.0123]);
    }
    b.cyl(.015, .0145, .005, brass, [d * .046, -.231, 0], cross, 10);
  }
  b.cyl(.011, .011, .036, bronze, [0, -.115, 0], cross, 9);
  b.cyl(.006, .006, .036, brass, [0, -.082, 0], along, 9);
  b.cyl(.003, .003, .038, bronze, [0, -.082, 0], along, 8);
  const g = pack(b.geometry());
  const { position, color } = g.attributes;
  // The cream phenolic handle darkens towards its suspension pin.
  for (let i=0; i<position.count; i++) {
    const y = position.getY(i);
    if (y > -.126) continue;
    const t = Math.max(0, Math.min(1, (-.126-y)/.089));
    const gain = .72 + .26*t + .03*Math.cos(80*position.getX(i));
    color.setXYZ(i,color.getX(i)*gain,color.getY(i)*gain,color.getZ(i)*gain);
  }
  return g;
}

/** Each grip swings around its own pin. A bus sees a similar load
 * along the whole rack, while the leather straps damp a little faster
 * at some seats. All the moving parts share a single instance buffer. */
export function handholds(parent: T.Group, b: Builder, pivots: [number, number][]) {
  const mesh = new T.InstancedMesh(handhold(), matte, pivots.length);
  const transform = new T.Matrix4(), turn = new T.Euler();
  mesh.name = 'Passenger hand grips';
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.receiveShadow = true;
  const dampers = pivots.map(([x, z], i) => {
    const side = Math.sign(x), from = .574 * side;
    b.cyl(.013, .013, Math.abs(x - from) + .03, '#a37e55', [(x + from + .03 * side) / 2, rackHeight, z], cross, 9);
    for (const d of [-1, 1]) b.cyl(.019, .02, .008, bronze, [x + d * .023, rackHeight, z], cross, 10);
    b.cyl(.0135, .012, .006, brass, [x + side * .032, rackHeight, z], cross, 10);
    mesh.setMatrixAt(i, transform.makeTranslation(x, rackHeight, z));
    return new Swing(54 + (i * 7) % 9, 2.06 + .17 * (i % 4), .15);
  });
  mesh.computeBoundingSphere();
  mesh.boundingSphere!.radius += .05;
  parent.add(mesh);

  let still = true;
  return (p: BusPhysics, dt: number, reduced: boolean) => {
    const across = .059 * p.gLat - p.roll - parent.rotation.z;
    const along = .059 * p.gLong + p.pitch + parent.rotation.x;
    if (still && reduced) return;
    still = reduced;
    for (let i = 0; i < pivots.length; i++) {
      const [x, z] = pivots[i], arm = dampers[i];
      arm.update(dt, across, along, reduced);
      transform.makeRotationFromEuler(turn.set(-arm.z, 0, arm.x)).setPosition(x, rackHeight, z);
      mesh.setMatrixAt(i, transform);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
}
