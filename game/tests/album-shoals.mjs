import assert from 'node:assert/strict';
import { Matrix4, Vector3 } from 'three';
import { createServer } from 'vite';
import { skinProbe } from './album-traveler-depth.mjs';

// Run the real passenger and arm solver, with no player, recording or canvas.
const server = await createServer({
  configFile: false, logLevel: 'error', appType: 'custom', optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
});
try {
  const { traveler } = await server.ssrLoadModule('/src/album/travelers/cast.ts');
  const { shoals } = await server.ssrLoadModule('/src/album/travelers/shoals.ts');
  const { SeatPose } = await server.ssrLoadModule('/src/bus/seatPose.ts');
  const { bench, deck } = await server.ssrLoadModule('/src/bus/saloon.ts');
  const { fig, acting, light } = traveler(shoals);
  const mesh = fig.root.getObjectByProperty('isSkinnedMesh', true);
  const { bones } = mesh.skeleton, { skinIndex, skinWeight } = mesh.geometry.attributes;
  const { affected, tip } = skinProbe(mesh, new Vector3());
  const {
    item, well, gateL, gateR, keyL, keyR, drum, cord, pebble, rocker, link, minnow, tail, crest, finL, finR, wake0,
  } = fig.extras;
  const hands = fig.sleeves.map(arm => affected(arm.wrist));
  const fish = [minnow, tail, crest, finL, finR].flatMap(affected);
  const local = new Matrix4();
  const seat = { x: -.503, y: deck, z: bench[4], taken: true };
  const window = { ...seat, x: -.944, visitor: true };
  const duty = { model: { seats: [seat, window, { ...seat, z: bench[3] }] } };
  const rider = { seat, fig, state: 'seated' };
  fig.onboard = fig.focus = true;
  fig.sit = fig.sitTarget = 1;
  fig.seatPose = new SeatPose();
  const at = (time, reduced = false, steps = 1) => {
    for (let k = 0; k < steps; k++) {
      acting.prepare(duty, rider, time, .57, 1 / 30, reduced);
      fig.seatPose.follow(fig, seat, 1 / 30, 0);
      fig.update(1 / 30, time);
    }
    fig.root.updateMatrixWorld(true);
  };
  const point = (bone, x = 0, y = 0, z = 0) =>
    well.worldToLocal(bone.localToWorld(new Vector3(x, y, z)));
  // Both lift bars are rigid. The axle goes through the fish even while
  // the head is pitched up and the tail is turning the other way.
  const check = time => {
    const pivot = point(link);
    assert.ok(Math.abs(point(rocker).distanceTo(pivot) - .0625) < 1e-6);
    const pin = point(minnow).setZ(pivot.z);
    assert.ok(pin.distanceTo(point(link, .0625)) < 1e-6, 'wrist pin at ' + time);
    assert.ok(point(cord, 0, -1).distanceTo(point(pebble, 0, .008)) < 1e-6, 'tied line at ' + time);
    assert.ok(Math.abs(cord.scale.y - .023 - drum.rotation.x * .0105) < 1e-6, 'payout at ' + time);
    assert.ok(Math.abs(gateL.rotation.z + gateR.rotation.z) < 1e-6);
  };
  // Index, fingertips and palm grip the turned base. Each thumb rests
  // on its own elliptical key for the full stroke, including the return.
  let worst = 0;
  const grip = time => {
    local.copy(item.matrixWorld).invert();
    for (const [side, arm] of fig.sleeves.entries()) {
      const key = side ? keyR : keyL;
      const contact = new Map([arm.wrist, arm.index, arm.fingers, arm.thumb].map(b => [b, Infinity]));
      for (const i of hands[side]) {
        const bone = skinWeight.getY(i) > .12 ? bones[skinIndex.getY(i)] : arm.wrist;
        const p = tip(i).applyMatrix4(local);
        const r = Math.hypot(p.x, p.z);
        const base = Math.max(r - .093, Math.abs(p.y) - .018, (r - p.y - .105) * .707, (r + .8 * p.y - .1034) * .781);
        p.sub(key.position);
        const button = Math.max((Math.hypot(p.x / .007, p.z / .015) - 1) * .007, p.y, -.003 - p.y);
        const gap = bone === arm.thumb ? button : base;
        contact.set(bone, Math.min(contact.get(bone), gap));
        assert.ok(Math.min(base, button) > -.003, 'finger crosses the brass at ' + time);
      }
      for (const gap of contact.values()) {
        worst = Math.max(worst, Math.abs(gap));
        assert.ok(Math.abs(gap) < .0025, 'finger contact at ' + time + ' ' + gap);
      }
    }
  };
  for (const side of [-1, 1]) {
    fig.seatSide = side;
    seat.x = .503 * side;
    window.x = .944 * side;
    duty.model.seats[2].x = seat.x;
    fig.root.position.set(seat.x, seat.y, seat.z);
    at(0, false, 90);
    for (const [time] of shoals.score) {
      at(time + .81, false, 24);
      grip(time);
      check(time);
    }
    for (const t of [7.45, 37.6, 52.9, 120.2]) for (let i = 0; i <= 50; i++) {
      at(t + i / 30);
      grip(t + i / 30);
    }
  }
  const read = (t, reduced = false) => {
    at(t, reduced);
    check(t);
    return [gateL.rotation.z, minnow.position.y, minnow.rotation.z, tail.rotation.y,
      finL.rotation.x, drum.rotation.x, pebble.position.y, wake0.scale.x, keyL.position.y, keyR.position.y];
  };
  for (const t of [0, 58, 89, 110, 168]) {
    assert.ok(Math.abs(read(t)[0]) < .001);
    local.copy(well.matrixWorld).invert();
    for (const i of fish) {
      const y = tip(i).applyMatrix4(local).y;
      assert.ok(y > -.017 && y < .037, 'fish stowed inside the closed well at ' + t);
    }
  }
  // A shutter swings around Z. Its rear edge must stay in front of both
  // uprights throughout the swing, even halfway through opening the well.
  const inWell = bone => affected(bone).map(i => tip(i).applyMatrix4(local).clone());
  const posts = inWell(well).filter(p => Math.abs(p.x) < .05 && p.y > .044 && p.y < .113);
  const edge = Math.min(...inWell(gateL).concat(inWell(gateR)).map(p => p.z));
  assert.ok(posts.length && edge > Math.max(...posts.map(p => p.z)) + .0005);
  const moving = fish.concat(affected(rocker), affected(link));
  let clearance = Infinity;
  const first = read(39.4985), last = read(139.7985);
  for (const [time, high] of [[38.39, first], [138.69, last]]) {
    assert.ok(high[0] > Math.PI / 2 && high[1] > .109 && Math.abs(high[2]) < .01);
    assert.ok(read(time + .41)[2] > .31 && read(time + 1.81)[2] < -.31);
    assert.ok(read(time + 1.1085, true)[1] < high[1] - .025);
    assert.ok(read(time + 2.217)[1] < .046);
    const flex = reduced => {
      const turns = Array.from({ length: 40 }, (_, i) => read(time + .4 + i / 30, reduced)[3]);
      return Math.max(...turns) - Math.min(...turns);
    };
    const full = flex(false);
    assert.ok(full > .47 && flex(true) < .3 * full, 'reduced motion damps the tail beat');
    // The fork of the tail reaches the wall before the centre of the
    // fish does. Follow the actual fins across the waterline both ways.
    for (const reduced of [false, true]) for (let i = -15; i <= 52; i++) {
      at(time + i / 20, reduced);
      local.copy(well.matrixWorld).invert();
      for (const id of moving) {
        const p = tip(id).applyMatrix4(local);
        if (p.y < .043) clearance = Math.min(clearance, .064 - Math.hypot(p.x, p.z));
        assert.ok(p.y > -.017 && p.distanceTo(pebble.position) > .009);
      }
    }
  }
  assert.ok(clearance > .001, 'fish and lift clear of the wall ' + clearance);
  const ready = read(119.82), drop = read(121.05), impact = read(121.317), after = read(122.21);
  assert.ok(Math.max(ready[8] - drop[8], ready[9] - drop[9]) > .006, 'the thumb releases the drum');
  assert.ok(ready[6] > drop[6] && drop[6] > impact[6] && Math.abs(impact[6] - .045) < .0001);
  assert.ok(after[7] > .014 && after[7] > impact[7]);
  for (let i = 0; i < 500; i++) read(i * 169.018 / 500);
  assert.deepEqual(read(139.7985), last);
  assert.deepEqual(read(39.4985), first, 'rewinding restores the entire mechanism');
  at(134, false, 60);
  const before = acting.smile;
  at(139.8, false, 60);
  assert.ok(acting.smile > before + .3 && acting.raise > .45);
  console.log(shoals.name, shoals.score.length, 'cues, worst finger gap', (1000 * worst).toFixed(2),
    'mm, minimum well clearance', (1000 * clearance).toFixed(2), 'mm');
  light.dispose();
  fig.dispose();
} finally {
  await server.close();
}
