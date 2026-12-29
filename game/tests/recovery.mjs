import assert from 'node:assert/strict';
import { Group, Vector3 } from 'three';

export async function recovery(server) {
  const { SPECIALS } = await server.ssrLoadModule('/src/passengers/rules.ts');
  const { bench, deck, uprights } = await server.ssrLoadModule('/src/bus/saloon.ts');
  const def = SPECIALS.find((r) => r.id === 'horseman');
  const model = { cabin: new Group(), floorY: deck };
  const bus = { gLat: 0, gLong: 0 };
  const api = { model, bus, sound: () => {}, bark: () => {} };
  const aisle = bench.slice(0, 10).flatMap((z, i) => {
    const bay = i === 7 || i === 8;
    const width = i === 0 ? 0.476 : bay ? 0.378 : 0.503;
    return (i === 3 || i === 4 || bay ? [-1] : [-1, 1]).map((side) => [side * width, z]);
  });
  const seats = aisle.filter(([, z]) => z >= bench[1] && z <= bench[4]);
  assert.equal(seats.length, 6);
  const v = new Vector3(),
    origin = new Vector3(),
    prior = new Vector3();
  let samples = 0,
    turns = 0,
    closest = Infinity,
    fastest = 0,
    low = Infinity;
  for (const [x, z] of seats) {
    const b = def.figure();
    const parcel = b.extras.pumpkin,
      mesh = parcel.children.find((o) => o.isSkinnedMesh);
    const points = mesh.geometry.attributes.position;
    b.sitTarget = 1;
    b.seatSide = Math.sign(x);
    b.onboard = true;
    b.root.position.set(x, deck, z);
    model.cabin.add(b.root);
    const rule = new def.rule(api, b, def.name);
    rule.begin();
    for (const sign of [1, -1]) {
      const dt = sign === 1 ? 1 / 30 : 1 / 24;
      b.update(2, 0);
      let recovered = false,
        thrown = false;
      parcel.getWorldPosition(prior);
      for (let n = 0; n < 9 / dt; ++n) {
        const t = n * dt;
        bus.gLat = t < 0.42 ? 5.6 : t < 2.75 ? 6 * Math.sin(t * 4 + (sign === 1 ? 1.4 : 2.8)) : 0;
        bus.gLong = t < 2.85 ? sign * 4.2 : 0;
        b.swayZ = -bus.gLat * 0.024;
        b.swayX = bus.gLong * 0.017;
        b.update(dt, t);
        rule.update(dt);
        model.cabin.updateMatrixWorld(true);
        origin.setFromMatrixPosition(parcel.matrixWorld);
        fastest = Math.max(fastest, origin.distanceTo(prior) / dt);
        prior.copy(origin);
        if (parcel.parent !== model.cabin) {
          if (!thrown) continue;
          assert.equal(parcel.parent, b.torso);
          assert.equal(b.reel, 0);
          assert(t > 5.9 && t < 7.8);
          recovered = true;
          break;
        }
        thrown = true;
        const chairs = aisle.filter(([X, Z]) => Math.abs(X - origin.x) < 0.594 && Math.abs(Z - origin.z) < 0.61);
        const rails = uprights.filter(([X, Z]) => Math.abs(X - origin.x) < 0.41 && Math.abs(Z - origin.z) < 0.38);
        // Use vertices of the cap, brim, stalk and face. A bounding sphere
        // cannot tell whether the lower lobe is sitting in the carpet.
        for (let i = n % 19; i < points.count; i += 19) {
          v.fromBufferAttribute(points, i).applyMatrix4(parcel.matrixWorld);
          low = Math.min(low, v.y - deck - 0.011);
          const detail = () => JSON.stringify({ x, z, t, sign, v });
          for (const [u, w] of rails) {
            const gap = Math.hypot(u - v.x, w - v.z) - 0.017;
            if (gap <= 0) assert.fail('Pole ' + detail());
            closest = Math.min(closest, gap);
          }
          for (const [u, w] of chairs) {
            if (Math.abs(v.x - u) > 0.214) continue;
            const cushion = Math.abs(v.z - w) < 0.22 && v.y > 0.738 && v.y < 0.957;
            const back = Math.abs(v.z - w - 0.153) < 0.084 && v.y > 0.756 && v.y < 1.567;
            if (back || cushion) assert.fail('Seat ' + detail());
          }
        }
        ++samples;
      }
      assert(recovered, 'The head did not reattach');
      ++turns;
    }
    rule.on({ kind: 'crash', force: 4 });
    assert.equal(parcel.parent, model.cabin);
    rule.end();
    assert.equal(parcel.parent, b.torso);
    assert.equal(b.extras.lanyard.scale.y, 0.001);
    b.dispose();
  }
  assert(fastest < 9 && low >= 0 && low < 0.01 && closest > 0 && closest < 0.31);
  console.log(
    'Recovery',
    turns,
    'runs,',
    samples,
    'frames, peak speed',
    fastest.toFixed(2),
    'm/s, pole clearance',
    Math.round(closest * 1000),
    'mm',
  );
}
