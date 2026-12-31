import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import * as T from 'three';

const app = await createServer({
  configFile: false,
  appType: 'custom',
  logLevel: 'error',
  server: { middlewareMode: true, watch: null, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true },
});
after(() => app.close());
const source = () => app.ssrLoadModule('/src/album/worlds/winter/sparks.ts');

async function garden() {
  const { winterSky } = await source();
  const root = new T.Group(),
    focus = new T.Vector3(-3, 28, -2911),
    move = [];
  const site = { root, focus, move, material: m => m };
  const w = { site, reduced: false, seconds: 0 };
  winterSky(w);
  const sample = t => {
    w.seconds = t;
    move.forEach(f => f());
    return root.children.filter(o => o.visible);
  };
  return { w, sample, root, focus };
}

test('A distant celebration over the garden, in time even on a seek', async () => {
  const { sample, w, focus } = await garden();
  let count = 0,
    calls = 0,
    events = 0;
  for (let i = 0; i <= 138 * 30; i++) {
    focus.z = -2911 + Math.min(500, (4 * i) / 30);
    const { length: n } = sample(i / 30);
    if (n) count++;
    calls = Math.max(n, calls);
    events += +!!(n && !sample(i / 30 - 0.034).length);
  }
  assert(calls >= 2 && calls <= 3, 'At most three simultaneous shells');
  assert(count / 30 >= 13 && count / 30 < 37 && events >= 4, 'Quiet time between phrases');
  const picture = t => sample(t).map(o => [o.position.toArray(), o.material.uniforms.age.value]);
  focus.z = -2911;
  const first = picture(11.4);
  assert(first.length > 0);
  assert.deepEqual(picture(22), []);
  assert.deepEqual(picture(11.4), first);
  focus.z += 114;
  assert.deepEqual(picture(11.4), first, 'The shells belong to the skyline, not the lens');
  focus.z = -2449;
  assert(sample(115.8).length > 0, 'The last printed dates get a coda');
  w.reduced = true;
  assert([11, 39.5, 78.5, 115.8, 131].every(t => sample(t).length === 0));
});

test('The small number of ribbons are three dimensional, reflected and occluded', async () => {
  const { root } = await garden();
  let total = 0;
  for (const o of root.children) {
    assert(o.isMesh && o.geometry.isInstancedBufferGeometry && o.layers.isEnabled(27));
    assert(o.material.depthTest && !o.material.depthWrite);
    assert(o.geometry.boundingSphere.radius < 100);
    const v = o.geometry.attributes.velocity;
    const box = new T.Box3().setFromBufferAttribute(v);
    assert(
      box.min.x < -8 &&
        box.max.x > 8 &&
        box.min.y < -8 &&
        box.max.y > 8 &&
        box.min.z < -8 &&
        box.max.z > 8,
    );
    assert(o.geometry.instanceCount <= 180);
    total += o.geometry.instanceCount * o.geometry.attributes.position.count;
  }
  assert(total > 100 && total < 22500);
});

test('Sound travels from the roof once, after the light and with distance', async () => {
  const { heard } = await source();
  const at = (age, dx = 0, heading = 0, previous = age - 0.017) =>
    heard(10.48 + age, 10.48 + previous, 106 - 115 + dx, -2880, heading);
  assert.equal(at(0.05), undefined);
  const first = Array.from({ length: 95 }, (_, i) => at(i / 60)).filter(Boolean);
  assert.equal(first.length, 1);
  assert(first[0].pan > 0.48 && first[0].amount > 0 && first[0].amount <= 1);
  assert.equal(at(0.4, 0, 0, 0), undefined, 'Seeking must not queue a late sound');
  const echo = Array.from({ length: 85 }, (_, i) => at(i / 60, -110, Math.PI)).filter(Boolean);
  assert.equal(echo.length, 1);
  assert(echo[0].amount < first[0].amount && echo[0].pan < -0.48);
  assert(!Array.from({ length: 150 }, (_, i) => at(i / 60, -750)).some(Boolean));
});
