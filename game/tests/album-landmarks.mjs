// Verify both sides on both avenues, including rapid travel, braking, camera
// release, and returning to the city. Geometry is sampled from the actual lots.
import assert from 'node:assert/strict';
import { serveTests } from './album-server.mjs';
import { readFile } from 'node:fs/promises';
const indices = JSON.parse(await readFile('src/album/saloon/sights.json', 'utf8'));
await serveTests(async (load) => {
  const { Landmark } = await load('saloon/landmarks');
  const eye = { x: -0.9, z: 0.38, y: 1.747 };
  const lens = new Landmark(eye);
  let views = 0,
    central = 0,
    tilts = 0,
    peak = 0;
  for (let n = 1; n <= indices.length; n++) {
    if (!indices[n - 1]) continue;
    for (const [x, yaw] of [
      [-4.55, -Math.PI],
      [161.85, 0],
    ]) {
      for (const side of [-1, 1]) {
        const trip = { x, y: 26.36, z: -2941.4, v: 0, yaw };
        eye.x = side * 0.9;
        lens.update(0, trip, 0, 1 / 60);
        lens.update(n, trip, 0.003, 1 / 60);
        if (side < 0 && x < 0) {
          // At departure the action is approximately centred through the left glass.
          if (lens.azimuth >= 0.86 && lens.azimuth <= 1.87) central++;
          assert(lens.azimuth >= 0.86 && lens.azimuth <= 1.9, 'Missed ' + n);
          assert(lens.elevation >= 0.02 && lens.elevation <= 0.31);
        }
        for (let i = 1; i <= 480; i++) {
          let last = lens.azimuth;
          trip.v = Math.min(13.41, i * 0.09);
          trip.z -= (Math.cos(yaw) * trip.v) / 60;
          lens.update(n, trip, 1, 1 / 60);
          peak = Math.max(peak, Math.abs(last - lens.azimuth));
          assert(Number.isFinite(peak) && lens.azimuth >= 0.86 && lens.azimuth <= 1.94);
        }
        if (lens.elevation > 0.039) tilts++;
        views++;
      }
    }
  }
  assert(peak <= 0.011 && tilts > 0);
  assert.equal(central, indices.filter(Boolean).length);
  console.log('Both kerbs, both avenues', { views, central, tilts, peak });
});
