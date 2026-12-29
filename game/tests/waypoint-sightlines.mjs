import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { Vector3 } from 'three';
import { createServer } from 'vite';

const app = await createServer({
  configFile: false, appType: 'custom', logLevel: 'error',
  server: { watch: null, hmr: false, ws: false, middlewareMode: true },
  optimizeDeps: { noDiscovery: true },
});
after(() => app.close());
const { followEye } = await app.ssrLoadModule('/src/borough/follow.ts');
const { services, alignment, FIFTH, latitude, width } = await app.ssrLoadModule('/src/manhattan/line.ts');

function orbit(route, s, sign, reach, lean, { height = 8.1, gap = 1.68, heading = 0, pitch = 0, steps = 90 } = {}) {
  const p = route.at(s), shift = sign * (p.hw - gap);
  const bus = {
    x: p.x - shift * p.tz, z: p.z + shift * p.tx,
    fx: p.tx * Math.cos(heading) - p.tz * Math.sin(heading),
    fz: p.tz * Math.cos(heading) + p.tx * Math.sin(heading),
  };
  const eye = new Vector3(), start = new Vector3();
  let corrections = 0, untouched = 0, prevX, prevZ;
  for (let n = -steps; n <= steps; n++) {
    // Pans around a banked coach don't lie in a horizontal plane.
    const yaw = n * Math.PI / steps;
    const across = reach * Math.sin(yaw) * Math.cos(lean) - height * Math.sin(lean);
    const upright = height * Math.cos(lean) + reach * Math.sin(yaw) * Math.sin(lean);
    const along = reach * Math.cos(yaw) * Math.cos(pitch) + upright * Math.sin(pitch);
    eye.set(bus.x - along * bus.fx - across * bus.fz, upright * Math.cos(pitch) - reach * Math.cos(yaw) * Math.sin(pitch),
      bus.z - along * bus.fz + across * bus.fx);
    start.copy(eye);
    followEye(eye, { route, s, bus }, yaw, reach, height);
    const dx = eye.x - bus.x, dz = eye.z - bus.z;
    assert.ok(Math.abs(Math.hypot(dx, dz) - Math.hypot(across, along)) < 1e-6);
    assert.equal(eye.y, start.y);
    if (Math.abs(yaw) > 1.12) {
      assert.ok(eye.equals(start));
      untouched++;
    } else if (!eye.equals(start)) corrections++;
    if (n > -steps) {
      // Signed angle between successive rays keeps the ±π seam in the test.
      const turn = Math.atan2(dx * prevZ - dz * prevX, dx * prevX + dz * prevZ);
      if (!(turn > 0 && turn < 5 * Math.PI / steps)) {
        assert.fail(`s=${s} side=${sign} reach=${reach} lean=${lean} heading=${heading} yaw=${yaw} turned ${turn}`);
      }
    }
    prevX = dx;
    prevZ = dz;
  }
  return { corrections, untouched };
}

for (const line of services) {
  const route = alignment(line);
  test(line.code + ' · banked orbits keep their length and turn continuously at both kerbs', () => {
    let corrections = 0, untouched = 0;
    for (let s = 23; s < route.length; s += 31) {
      for (const sign of [-1, 1]) for (const reach of [14, 19]) for (const lean of [-.115, .12]) {
        const result = orbit(route, s, sign, reach, lean);
        corrections += result.corrections;
        untouched += result.untouched;
      }
    }
    assert.ok(corrections > 0 && untouched > 0);
  });
}

test('tight turns · easing out of a kerb correction never reverses a drag', () => {
  const long = alignment(services.find(line => line.code === '13L'));
  const mile = alignment(services.find(line => line.code === '13M'));
  // A tall, rolled chase view used to go backwards for three steps at this bend.
  for (const s of [3153.5, 3154, 3154.5, 3158]) {
    orbit(long, s, 1, 19, -.115, { steps: 720 });
  }
  orbit(mile, 1396, 1, 19, -.12, { height: 9.7, gap: 1.49, heading: -.55, pitch: .02, steps: 720 });
  orbit(long, 3172.2, -1, 17, -.003, { height: 9, gap: -.15, heading: .54, pitch: .026, steps: 720 });
  orbit(mile, 1.5, 1, 18.66, .12, { height: 10.4, gap: 3.4, heading: -2.63, pitch: .02, steps: 720 });
});

test('Fifth Avenue · normal and raised follow views clear the pole and its overhanging light', () => {
  const route = alignment(services.find(line => line.code === '13M'));
  // The central lamp of the block at E 86th uses the same survey offsets as streetscape().
  const lampZ = (latitude(87) + width(87) + latitude(86) - width(86)) / 2 + 3;
  const reach = 14, yaw = .24, gap = 1.55, along = Math.cos(yaw) * reach;
  const across = Math.sin(yaw) * reach, fraction = (gap + .73) / across;
  const busZ = lampZ + along * fraction - 1.9 * (1 - fraction);
  const s = route.project(FIFTH, busZ).s;
  const p = route.at(s), lampX = FIFTH - p.hw - .73;
  const bus = { x: p.x - p.hw + gap, z: busZ, fx: p.tx, fz: p.tz };
  for (const height of [6.27, 8.82]) {
    const eye = new Vector3(bus.x - across, height, bus.z - along);
    // With an uncorrected boom, the line of sight passes through the lamp column.
    assert.ok(Math.abs(bus.x + fraction * (eye.x - bus.x) - lampX) < 1e-6);
    assert.ok(Math.abs(bus.z + 1.9 - fraction * (along + 1.9) - lampZ) < 1e-6);
    followEye(eye, { route, s, bus }, yaw, reach, height);
    assert.ok(eye.x - lampX > (height > 8 ? 3.28 : 1.25));
  }
});
