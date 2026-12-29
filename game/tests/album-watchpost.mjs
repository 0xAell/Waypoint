import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { Box3, Matrix4, Mesh, Quaternion, Raycaster, Vector3 } from 'three';
import { createServer } from 'vite';

const vite = await createServer({
  configFile: false, appType: 'custom', logLevel: 'error',
  server: { watch: null, hmr: false, ws: false, middlewareMode: true },
  optimizeDeps: { noDiscovery: true },
});
after(() => vite.close());
const load = (file) => vite.ssrLoadModule('/src/album/worlds/' + file + '.ts');
const { World, pin, plots } = await load('world');
const { places } = await load('places');
const { watchpost } = await load('watchpost');
const streets = [25, 44, 70, 100, 102, 105, 108];
const head = 'Watchful courier', iris = head + ' · lamps';
const upper = 'Upper eyelids', lower = 'Lower eyelids';
const point = (m, x = 0, y = 0, z = 0) => new Vector3(x, y, z).applyMatrix4(m);

function visit(number, check, pins = [pin(0, 0, 0)]) {
  const w = new World(places.find((p) => p.number === number), 0);
  const disposed = new Set();
  let resources;
  try {
    const rng = JSON.stringify(w.rng);
    watchpost(w, w.assembly(w.grade(pins), 95));
    assert.equal(JSON.stringify(w.rng), rng);
    const parts = w.site.root.children.filter((m) => m.isInstancedMesh);
    const named = (name) => parts.find((m) => m.name === name);
    const pose = (name, index = 0) => {
      const m = named(name);
      assert(m?.visible && m.count > index, name);
      const tx = new Matrix4();
      m.getMatrixAt(index, tx);
      return tx;
    };
    const read = (time, { x = 0, z = 6, small = false, reduced = false } = {}) => {
      w.read({ time, duration: 200, progress: time / 200, preview: false, energy: 0.41 }, reduced);
      w.site.update({ x, z, yaw: 0 }, time, small, reduced);
    };
    resources = [...parts, ...parts.map((m) => m.geometry), ...new Set(parts.map((m) => m.material))];
    for (const item of resources) item.addEventListener('dispose', () => disposed.add(item));
    read(0);
    check({ parts, named, pose, read });
  } finally {
    w.site.dispose();
  }
  assert.equal(disposed.size, resources.length);
}

test('Seven different route signs, three coats, one small batch per articulated part', () => {
  const signs = [], coats = new Set();
  let triangleCount = 0;
  for (const n of streets) {
    visit(n, ({ parts, named }) => {
      assert(parts.length <= 7);
      const size = parts.reduce((sum, m) => sum + m.geometry.index.count / 3, 0);
      triangleCount = Math.max(size, triangleCount);
      const sign = named('Line thirteen').geometry.attributes.position.array;
      assert(!signs.some((g) => g.length === sign.length && g.every((v, i) => v === sign[i])), 'Duplicate sign ' + n);
      signs.push(sign);
      coats.add(named('Winter casing').geometry.attributes.color.getX(0));
      for (const m of parts) {
        assert(!m.material.map);
        const { position, normal } = m.geometry.attributes;
        assert(position.array.every(Number.isFinite));
        const p = new Vector3();
        for (let i = 0; i < normal.count; i++)
          assert(p.fromBufferAttribute(normal, i).length() > 0.95, 'Degenerate surface on ' + m.name);
      }
    });
  }
  assert.equal(coats.size, 3);
  assert(triangleCount < 14000);
  console.log(signs.length, 'signs, up to', triangleCount, 'triangles per post');
});

test('At 25 mph the head follows the coach on both sides of both avenues without breaking the neck or curb limits', () => {
  const lanes = plots.filter((lot) => lot.i === 74);
  assert.equal(lanes.length, 4);
  for (const lot of lanes) {
    const site = lot.at(4.41, 12);
    visit(25, ({ parts, read, pose }) => {
      const inv = site.matrix.clone().invert();
      const local = (name) => pose(name).premultiply(inv);
      const bounds = parts.map((m) => new Box3().setFromBufferAttribute(m.geometry.attributes.position));
      let previous;
      for (let frame = 0; frame <= 600; frame++) {
        const time = frame / 60, along = (time - 5) * 11.176;
        read(time, point(site.matrix, along, 0, 6));
        const skull = local(head), rot = new Quaternion().setFromRotationMatrix(skull).normalize();
        if (previous) assert(previous.angleTo(rot) < 0.04, 'Head snapped');
        previous = rot;
        if (Math.abs(along) < 20) {
          const forward = new Vector3(0, 0, 1).applyQuaternion(rot);
          assert(forward.dot(new Vector3(along, 0, 6).normalize()) > 0.985, 'Lost sight of coach');
        }
        assert(point(skull).distanceTo(point(local('Winter casing'), 0, 0.61, 0.025)) < 0.0005);
        assert.deepEqual(skull.elements, local(iris).elements);
        for (const id of [upper, lower])
          assert(point(skull, 0, 0, 0.166).distanceTo(point(local(id))) < 0.0005);
        if (frame % 10 === 0) {
          for (const [i, m] of parts.entries()) {
            const { min, max } = bounds[i].clone().applyMatrix4(local(m.name));
            assert(min.x > -0.75 && max.x < 0.75 && min.z > -0.5 && max.z < 0.5, m.name);
            assert(min.y > -0.02 && max.y < 2.77, m.name);
          }
        }
      }
    }, [site]);
  }
});

test('The lids sweep across both irises and hide even the highlights during the single and double blinks', () => {
  visit(44, ({ read, pose, named }) => {
    const eyes = [head, iris, upper, lower].map((name) => {
      const part = named(name);
      const m = new Mesh(part.geometry, part.material);
      m.name = name;
      return m;
    });
    const visible = (time, reduced = false) => {
      read(time, { x: 6, z: 8, reduced });
      for (const m of eyes) m.matrixWorld.copy(pose(m.name));
      const tx = pose(head);
      const direction = new Vector3(0, 0, -1).transformDirection(tx);
      let uncovered = 0;
      for (const s of [-1, 1]) {
        const probes = [[-0.015, 0.019], [0.021, -0.014]];
        // Probe between tessellation seams around the amber ring.
        for (let i = 0; i < 12; i++) {
          const a = (i + 0.413) * Math.PI / 6;
          probes.push([0.046 * Math.cos(a), 0.046 * Math.sin(a)]);
        }
        for (const [x, y] of probes) {
          const ray = new Raycaster(point(tx, s * 0.091 + x, y, 0.59), direction);
          const hit = ray.intersectObjects(eyes, false)[0]?.object.name;
          if (hit === iris) uncovered++;
          else assert(hit === upper || hit === lower, 'Eye blocked by ' + hit);
        }
      }
      return uncovered;
    };
    for (const t of [0, 1.49, 1.84, 5.51, 5.96]) assert.equal(visible(t), 28);
    for (const t of [1.67, 5.28, 5.74, 10.37]) assert.equal(visible(t), 0);
    const partial = visible(1.61);
    assert(partial > 0 && partial < 28);
    assert.equal(visible(1.67, true), 28);
  });
});

test('Neighbouring couriers blink independently even when the first leaves the batch', () => {
  visit(70, ({ read, pose, parts }) => {
    const opening = (i) => {
      const rotation = (name) => new Quaternion().setFromRotationMatrix(pose(name, i)).normalize();
      return rotation(upper).angleTo(rotation(lower));
    };
    read(1.67);
    assert(parts.every((m) => m.count === 2));
    assert(opening(0) < 0.001);
    assert(opening(1) > 2);
    read(1.67, { x: 99 });
    assert(parts.every((m) => m.count === 1));
    assert.equal(point(pose('Line thirteen')).x, 20);
    assert(opening(0) > 2);
  }, [pin(0, 0, 0), pin(20, 0, 0)]);
});

test('A seek reproduces the exact pose, reduced motion holds it and small screens cull the whole post', () => {
  visit(108, ({ parts, read, pose }) => {
    const state = (time, opts) => {
      read(time, opts);
      return parts.flatMap((m) => pose(m.name).elements);
    };
    const mark = state(1.61);
    assert.notDeepEqual(mark, state(6.91));
    assert.deepEqual(state(1.61), mark);
    assert.deepEqual(state(0, { reduced: true }), state(23, { reduced: true, x: 20, small: true }));
    for (const small of [false, true]) {
      const edge = small ? 95 * 0.69 : 95;
      read(5, { small, z: edge - 0.1 });
      assert(parts.every((m) => m.visible && m.count === 1));
      read(5, { small, z: edge + 0.1 });
      assert(parts.every((m) => !m.visible && m.count === 0));
    }
    assert.deepEqual(state(1.61), mark);
  });
  visit(25, ({ parts }) => assert.equal(parts.length, 0), []);
});
