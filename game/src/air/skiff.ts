import * as T from 'three';
import { lerp } from '../core/math';
import { Scenery, type Point } from '../core/scenery';
import { seaLevel, mooring, type Landing } from './survey';

const colours = ['#166969', '#b82b24', '#144267'];
const cream = '#ffe7ad', wood = '#ad673d', honey = '#eaac62', tar = '#262434';
const sides = [-1, 1], segments = 7;

// A shallow, flared hull. The last three courses turn over the gunwale
// and down to the floorboards; their inside faces catch the sky light.
function dinghy(group: T.Group, paint: string) {
  const b = new Scenery(), count = 18;
  const stripes = [tar, '#773129', paint, cream, paint, honey, wood, '#754337'];
  const section = (u: number, d: number) => {
    const h = 0.584 + 0.271 * u ** 4;
    const width = 0.92 - 0.691 * u * u - 0.173 * u ** 3;
    const point = (x: number, y: number, z: number): Point => [2.61 * u * x, y, d * z * width];
    return [
      point(0.807, -0.411, 0.448), point(0.892, -0.122, 0.761),
      point(0.94, 0.116, 0.872), point(0.998, h - 0.219, 0.974),
      point(1, h - 0.158, 0.981), point(1, h, 1),
      point(0.984, h, 0.892), point(0.947, h - 0.198, 0.823),
      point(0.894, 0.217, 0.784),
    ];
  };
  const across = ([x, h, z]: Point): Point => [x, h, -z];
  for (const d of sides) {
    const face = (a: Point, q: Point, c: Point, p: Point, colour: string, light = 1) =>
      d > 0 ? b.facet(a, q, c, colour, light, p) : b.facet(q, a, p, colour, light, c);
    for (let j = 0; j < count; j++) {
      const a = section(j * 2 / count - 1, d), q = section((j + 1) * 2 / count - 1, d);
      for (const [k, colour] of stripes.entries()) face(a[k], q[k], q[k + 1], a[k + 1], colour);
      if (d > 0) face(across(a[8]), a[8], q[8], across(q[8]), wood, j % 2 ? 0.487 : 0.608);
    }
    const end = section(d, 1);
    for (const [k, colour] of stripes.entries()) face(end[k], across(end[k]), across(end[k + 1]), end[k + 1], colour);
    // The rope passes through an eye at each end, above the sheer.
    b.block([d * 2.462, 0.707, 0], [0.231, 0.115, d > 0 ? 0.226 : 0.764], wood);
    b.block([d * 2.493, 0.781, 0], [0.198, 0.265, 0.13], tar);
    b.block([d * 2.493, 0.891, 0], [0.271, 0.093, 0.154], honey);
  }
  for (const x of [-1.426, 0, 1.426]) {
    const width = section(x / 2.51, 1)[7][2];
    b.block([x, 0.413, 0], [0.328, 0.098, width * 2.03], honey);
  }
  for (const d of sides) {
    const z = 0.322 * d;
    b.rail([-1.62, 0.51, z], [1.298, 0.51, z], 0.081, cream, 6);
    b.block([1.467, 0.509, z], [0.559, 0.091, 0.203], paint);
  }
  b.block([-0.73, 0.413, 0], [0.601, 0.398, 0.464], wood, undefined, 0.454);
  b.block([-0.73, 0.621, 0], [0.626, 0.061, 0.503], honey);
  b.block([-0.73, 0.443, 0], [0.132, 0.447, 0.51], cream);
  const mesh = b.finish(group)!;
  mesh.name = 'Rowboat';
  return mesh;
}

// Both moorings share one small buffer. Only the inboard ends move.
function hawsers(group: T.Group, hull: T.Mesh) {
  const g = new T.BufferGeometry(), stride = (segments + 1) * 4;
  const positions = new T.BufferAttribute(new Float32Array(2 * stride * 3), 3);
  const indices = [];
  for (const start of [0, stride]) {
    for (let i = 0; i < segments; i++) {
      for (let j = 0; j < 4; j++) {
        const a = start + 4 * i + j, q = start + 4 * i + ((j + 1) % 4);
        indices.push(a, q, q + 4, q + 4, a + 4, a);
      }
    }
  }
  g.setAttribute('position', positions);
  g.setIndex(indices);
  g.boundingSphere = new T.Sphere(new T.Vector3(0, 1.3, 2.11), 4);
  const mesh = new T.Mesh(g, new T.MeshBasicMaterial({ color: '#cc9655' }));
  mesh.name = 'Moorings';
  group.add(mesh);
  const eye = new T.Vector3();
  const ring = [[0.047, 0], [0, 0.047], [-0.047, 0], [0, -0.047]];
  return () => {
    for (const [line, d] of sides.entries()) {
      eye.set(d * 2.493, 0.833, 0).applyMatrix4(hull.matrix);
      const tension = 0.849 - 1.15 * (eye.z - mooring.berth);
      for (let i = 0; i <= segments; i++) {
        const u = i / segments;
        const x = lerp(d * mooring.post, eye.x, u);
        const y = lerp(mooring.hook, eye.y, u) - tension * u * (1 - u);
        const z = lerp(mooring.edge, eye.z, u);
        for (let j = 0; j < 4; j++) positions.setXYZ(line * stride + i * 4 + j, x + ring[j][0], y + ring[j][1], z);
      }
    }
    positions.needsUpdate = true;
  };
}

export function skiff(landing: Landing, index: number) {
  const root = new T.Group();
  root.name = 'Cottage landing';
  root.position.set(landing.x, seaLevel, landing.z);
  root.rotation.y = landing.yaw;
  const hull = dinghy(root, colours[index % colours.length]);
  const rig = hawsers(root, hull);
  const update = (s: number, time: number) => {
    root.visible = Math.abs(landing.z + s) < 334;
    if (!root.visible) return;
    const t = time + index * 7.116;
    hull.position.set(0.104 * Math.sin(0.421 * t), 0.059 * Math.cos(t * 1.27),
      mooring.berth + 0.071 * Math.sin(1.09 * t));
    hull.rotation.set(0.092 * Math.sin(1.76 * t), 0.038 * Math.cos(0.417 * t), 0.043 * Math.cos(1.231 * t));
    hull.updateMatrix();
    rig();
  };
  update(-landing.z, 0);
  return { root, update };
}
