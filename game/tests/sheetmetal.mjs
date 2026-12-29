import assert from 'node:assert/strict';
import { createServer } from 'vite';
const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true, watch: null, ws: false, hmr: false },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
});
const load = (path) => server.ssrLoadModule('/src/' + path + '.ts');
try {
  const { streetCar, roadWheel } = await load('manhattan/sheetmetal');
  const { Rng } = await load('core/math');
  function check(g, lo, hi) {
    const p = g.attributes.position,
      n = g.attributes.normal,
      col = g.attributes.color;
    const faces = (g.index?.count ?? p.count) / 3;
    assert.ok(faces >= lo && faces <= hi, `${faces} faces outside [${lo},${hi}]`);
    for (const attr of [p, n, col]) assert.ok(attr.array.every((i) => Number.isFinite(i)));
    for (let i = 0; i < p.count; i++) {
      assert.ok(
        Math.abs(p.getZ(i)) < 2.409 && Math.abs(p.getX(i)) < 1.161 && p.getY(i) < 2.27,
        'outside fleet envelope',
      );
      assert.ok(
        Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) > 0.98,
        `singular surface ${i} at ${[p.getX(i), p.getY(i), p.getZ(i)]}`,
      );
    }
    return faces;
  }
  for (const kind of ['taxi', 'car', 'van']) {
    const build = (flag) => streetCar(new Rng(97), kind, 0, flag);
    const dense = build(true),
      flat = build(false);
    const shell = dense.b.geometry(),
      metal = flat.b.geometry();
    const lamps = dense.l.geometry(),
      broken = flat.l.geometry();
    assert.ok(shell.index && !metal.index);
    const faces = check(shell, 1300, 5500),
      lights = check(lamps, 22, 330);
    // Switching to the deformable skin must preserve registration, geometry and glazing.
    for (const [a, b] of [
      [shell, metal],
      [lamps, broken],
    ]) {
      const expanded = a.toNonIndexed();
      for (const name of Object.keys(b.attributes))
        assert.deepEqual(expanded.attributes[name].array, b.attributes[name].array, name);
    }
    const p = metal.attributes.position;
    assert.equal(flat.bumpers.length, 2);
    for (const { start, end, z } of flat.bumpers) {
      assert.ok(end - start >= 24 && start % 3 === 0 && end % 3 === 0);
      for (let i = start; i < end; i++) assert.ok(Math.abs(p.getZ(i) - z) < 0.395, 'loose trim spanned the chassis');
    }
    const sides = [-1, 1].map((k) =>
      [...p.array.keys()].filter((i) => i % 3 === 0 && p.array[i] * k > 0.87 && p.array[i + 1] < 0.72),
    );
    for (const side of sides)
      for (const hub of [-1.35, 1.35]) {
        const clear = Math.min(...side.map((i) => Math.hypot(p.array[i + 1] - 0.313, p.array[i + 2] - hub)));
        assert.ok(clear > 0.353 && clear < 0.425, `${kind} arch ${hub} clearance ${clear}`);
      }
    console.log(kind, faces, lights);
  }
  const rim = roadWheel();
  console.log('Wheel', check(rim, 230, 600));
  rim.computeBoundingBox();
  assert.ok(Math.abs(rim.boundingBox.max.y - 0.33) < 0.004 && Math.abs(rim.boundingBox.max.z - 0.33) < 0.004);
  assert.ok(rim.boundingBox.max.x < 0.138 && rim.boundingBox.min.x > -0.138);
} finally {
  await server.close();
}
