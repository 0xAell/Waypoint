import assert from 'node:assert/strict';
import { createServer } from 'vite';
const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
});
try {
  const { waterAt, along } = await server.ssrLoadModule('/src/park/chart.ts');
  const { streetLevel } = await server.ssrLoadModule('/src/borough/streets.ts');
  const { drive, runLoop, dogs } = await server.ssrLoadModule('/src/park/tracks.ts');
  const { Colliders } = await server.ssrLoadModule('/src/world/colliders.ts');
  const { addBuildings } = await server.ssrLoadModule('/src/borough/streets.ts');
  const col = new Colliders();
  addBuildings(col);
  for (const [route, name, margin] of [
    [drive, 'East Drive', 0.38],
    [runLoop, 'Track', 0.22],
  ]) {
    let count = 0,
      water = 0,
      doors = 0,
      err = 0,
      poor = 0,
      hi = 0;
    for (let s = 0; s < route.length; s += 0.46) {
      const { x, z, y, yaw } = route.at(s);
      if (x < -223 || z < -3078) continue;
      if (x > -23) throw Error('Left the park');
      if (waterAt(x, z)) water++;
      if (!along(x, z, 0.4)) poor++;
      if (col.circle(x, z, margin)) doors++;
      err = Math.max(err, Math.abs(y - streetLevel(x, z)));
      hi = Math.max(hi, Math.abs(Math.sin(route.at(s + 0.3).yaw - yaw)));
      count++;
    }
    console.log({ name, length: route.length, count, water, doors, err, poor, hi });
    assert.equal(water, 0);
    assert.equal(doors, 0);
    assert.ok(count > 1200 && err < 0.045 && hi < 0.45);
    assert.ok(poor / count < 0.035);
  }
  assert.ok(drive.length > 3000 && drive.at(490).z > drive.at(2200).z);
  for (const dog of dogs) {
    const sample = {};
    for (let t = 0; t < dog.length; t += 0.27) {
      const { x, z } = dog.read(t, sample);
      assert.equal(waterAt(x, z), null);
      assert.ok(!col.circle(x, z, 1.15));
    }
  }
  console.log(dogs.length, 'walking beats');
} finally {
  await server.close();
}
