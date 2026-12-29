import { createServer } from 'vite';
import { budget } from './budget.mjs';
import assert from 'node:assert/strict';
import * as T from 'three';

const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
});
try {
  budget((await server.ssrLoadModule('/src/core/budget.ts')).FrameBudget);
  const { PlanarCapture } = await server.ssrLoadModule('/src/world/planarCapture.ts');
  {
    const clip = new PlanarCapture();
    const cam = new T.PerspectiveCamera(57, 1.6, 0.05, 160);
    cam.position.set(1, 1.75, 6);
    cam.lookAt(0, 0.5, 1);
    const scene = new T.Scene(),
      road = new T.Group();
    const mark = { page: 1 };
    let previous = mark,
      width = 1280,
      count = 0;
    const renderer = {
      getDrawingBufferSize: (v) => v.set(width, 720),
      getRenderTarget: () => previous,
      setRenderTarget: (t) => (previous = t),
      render: () => {
        assert.equal(road.visible, false);
        assert.notEqual(previous, mark);
        ++count;
      },
    };
    const normal = new T.Vector3(0, 1, 0),
      point = new T.Vector3();
    const expose = (t) => {
      assert.ok(clip.render(renderer, scene, cam, normal, point, 790, road, t));
      assert.ok(road.visible && previous === mark);
      return count;
    };
    assert.equal(expose(0), 1);
    const first = clip.image.clone();
    cam.position.x += 0.001;
    assert.equal(expose(0.017), 1);
    assert.ok(clip.image.equals(first));
    assert.equal(expose(0.034), 1);
    assert.equal(expose(0.05), 2);
    cam.position.z += 0.029;
    assert.equal(expose(0.06), 3);
    cam.rotation.y += 0.01;
    assert.equal(expose(0.07), 4);
    cam.setViewOffset(1600, 900, 180, 0, 1600, 900);
    assert.equal(expose(0.08), 5);
    width = 640;
    assert.equal(expose(0.09), 6);
    point.y += 0.01;
    assert.equal(expose(0.1), 7);
    assert.equal(expose(0.01), 8);
    clip.forget();
    assert.equal(expose(0.02), 9);
    cam.position.y = -0.1;
    assert.equal(clip.render(renderer, scene, cam, normal, point, 790, road, 0.023), null);
    assert.equal(count, 9);
    console.log('Street film · movement, lens shift, ride height, resize, clock and occlusion');
  }
  const { relief } = await server.ssrLoadModule('/src/core/relief.ts');
  for (const shape of [
    new T.SphereGeometry(1, 67, 53),
    new T.BoxGeometry(12, 14, 7, 50, 61),
    new T.ConeGeometry(1, 3, 99),
    new T.TorusKnotGeometry(1.8, 0.4, 51, 19),
  ]) {
    const normals = relief(shape.attributes.position.array, shape.index.array);
    shape.computeVertexNormals();
    assert.deepEqual(normals.array, shape.attributes.normal.array);
  }
  const { Builder } = await server.ssrLoadModule('/src/core/builder.ts');
  const { Rng } = await server.ssrLoadModule('/src/core/math.ts');
  const r = new Rng(1337);
  const vec = (a, b) => Array.from({ length: 3 }, () => r.range(a, b));
  // Overlay exactly the same unindexed faces after a mixed merge. Exercise
  // both index widths, taking a builder twice and flat vehicle consumers.
  {
    const compare = (first, second) => {
      if (first.index) first = first.toNonIndexed();
      if (second.index) second = second.toNonIndexed();
      for (const key of ['position', 'normal', 'color']) {
        const a = first.attributes[key].array;
        const b = second.attributes[key].array;
        assert.equal(a.length, b.length);
        for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) assert.fail(key + ' at ' + i);
      }
    };
    const indexed = new Builder('indexed');
    const flat = new Builder();
    for (const size of [3, 181, 1]) {
      for (const out of [flat, indexed]) {
        for (let i = 0; i < size; i++) {
          out.ball(.11, '#fe8f51', [i,2,.3], [.7,1.1,2.7], 23, 1.87);
          out.add(new T.IcosahedronGeometry(.29), '#3463be', [3,i,1]);
          out.cyl(.7, .2, 4, '#cc0', [0,-i,0], [.1,2.5,-.6]);
        }
      }
      const f = new Builder(), ix = new Builder('indexed');
      for (const out of [f, ix]) {
        out.box(1,.1,.3,0x123456);
        out.merge(indexed, [-1,-2,-3], .124, .743);
        out.merge(flat, [4,5,6], 1.57);
      }
      compare(f.geometry(), ix.geometry());
      const a = indexed.geometry();
      assert.ok(a.index.array instanceof (size > 3 ? Uint32Array : Uint16Array));
      assert.ok(a.attributes.position.count * 2 < a.index.count);
      compare(flat.geometry(), a);
      assert.equal(indexed.vertexCount, 0);
    }
    console.log('Interior batches · hard edges, HDR tints, mixed merges, shared vertices and wide indices');
  }
  // Compare to independent, fully expanded Three geometry. Vehicle bumper
  // offsets, UV seams and hand positions depend on vertex order and winding.
  const pieces = [];
  const b = new Builder();
  let count = 0;
  for (let i = 0; i < 260; i++) {
    const size = vec(0.0009, 1.2),
      [x, y, z] = size,
      pos = vec(-72, 72),
      rot = vec(-3, 3);
    const tint = new T.Color(...vec(0.0001, 0.981)),
      light = r.range(0.4, 6),
      seg = r.int(5, 15);
    let part,
      scale = 1,
      angles = rot;
    assert.equal(b.vertexCount, count);
    switch (i % 6) {
      case 0:
        b.box(x, y, z, tint, pos, rot, light);
        part = new T.BoxGeometry(x, y, z);
        break;
      case 1:
        scale = i % 4 === 1 ? size : z;
        angles = [0, 0, 0];
        b.ball(x, tint, pos, scale, seg, light);
        part = new T.SphereGeometry(x, seg, Math.max(6, Math.round(seg * 0.7)));
        break;
      case 2:
        b.cyl(x, x, y, tint, pos, rot, seg, light);
        part = new T.CylinderGeometry(x, x, y, seg);
        break;
      case 3:
        b.cyl(x, z, y, tint, pos, rot, seg, light);
        part = new T.CylinderGeometry(x, z, y, seg);
        break;
      case 4:
        part = new T.IcosahedronGeometry(x);
        b.add(part.clone(), tint, pos, rot, size, light);
        scale = size;
        break;
      default:
        b.cone(x, y, tint, pos, rot, seg);
        part = new T.ConeGeometry(x, y, seg);
        break;
    }
    if (part.index) part = part.toNonIndexed();
    const q = new T.Quaternion().setFromEuler(new T.Euler(...angles));
    part.applyMatrix4(
      new T.Matrix4().compose(
        new T.Vector3(...pos),
        q,
        Array.isArray(scale) ? new T.Vector3(...scale) : new T.Vector3().setScalar(scale),
      ),
    );
    pieces.push([part, tint.clone().multiplyScalar(i % 6 === 5 ? 1 : light)]);
    count += part.attributes.position.count;
  }
  const copy = new Builder();
  copy.merge(b, [1, 2, 3], 0.764, 1.193);
  assert.equal(copy.vertexCount, count);
  const source = b.geometry(),
    next = copy.geometry();
  assert.equal(b.empty, true);
  assert.equal(b.vertexCount, 0);
  const p = new T.Vector3(),
    a = new T.Vector3();
  const eq = (p, q, eps) => assert.ok(p.distanceTo(q) < eps, JSON.stringify([p, q]));
  let offset = 0;
  for (const [geo, color] of pieces) {
    const rgb = new T.Vector3(color.r, color.g, color.b);
    for (let i = 0; i < geo.attributes.position.count; i++, offset++) {
      for (const name of ['position', 'normal']) {
        a.fromBufferAttribute(source.attributes[name], offset);
        p.fromBufferAttribute(geo.attributes[name], i);
        eq(a, p, name === 'position' ? 1e-5 : 1e-6);
      }
      for (const geom of [source, next]) eq(a.fromBufferAttribute(geom.attributes.color, offset), rgb, 1e-6);
    }
  }
  source.scale(1.193, 1.193, 1.193).rotateY(0.764).translate(1, 2, 3);
  for (const name of ['position', 'normal']) {
    for (let i = 0; i < count; i++)
      eq(
        a.fromBufferAttribute(source.attributes[name], i),
        p.fromBufferAttribute(next.attributes[name], i),
        name === 'position' ? 2e-5 : 1e-6,
      );
  }
  b.box(1, 1, 1, '#fff');
  assert.equal(b.geometry().attributes.position.count, 36);
  console.log('Bodywork ·', count, 'vertices, expanded positions, normals, HDR tint, repeated transforms and reuse');
} finally {
  await server.close();
}
