import assert from 'node:assert/strict';
import { Matrix4, Raycaster, Vector3 } from 'three';
import { createServer } from 'vite';
import { coatProbe, skinProbe } from './album-traveler-depth.mjs';

// Use the passenger as fitted for a duty, including the coat fold, seat
// sharing, the four independent contact patches on each hand and the IK.
const server = await createServer({
  configFile: false, logLevel: 'error', appType: 'custom', optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
});
try {
  const { coffee } = await server.ssrLoadModule('/src/album/travelers/coffee.ts');
  const { traveler } = await server.ssrLoadModule('/src/album/travelers/cast.ts');
  const { SeatPose } = await server.ssrLoadModule('/src/bus/seatPose.ts');
  const { bench, deck } = await server.ssrLoadModule('/src/bus/saloon.ts');
  const { fig, acting, light } = traveler(coffee);
  const mesh = fig.root.getObjectByProperty('isSkinnedMesh', true);
  const { skinIndex, skinWeight } = mesh.geometry.attributes, { bones } = mesh.skeleton;
  const local = new Matrix4(), probe = new Vector3(), camera = new Raycaster();
  const { affected, tip } = skinProbe(mesh, probe);
  const { boardL, boardR, heartL, heartR, cupL, cupR, latteL, latteR, item } = fig.extras;
  const boards = [boardL, boardR], hearts = [heartL, heartR], cups = [cupL, cupR];
  const hands = fig.sleeves.map(a => affected(a.wrist));
  const points = hearts.map(h => affected(h));
  let samples = 0, ticks = 0, worstGrip = 0;
  for (const side of [-1, 1]) {
    const seat = { x: .503 * side, y: deck, z: bench[4], taken: true };
    const window = { ...seat, x: .944 * side, visitor: true, taken: false };
    const duty = { model: { seats: [seat, window, { ...seat, z: bench[3] }] } };
    const rider = { seat, fig, state: 'seated' };
    fig.root.position.set(seat.x, deck, seat.z);
    fig.onboard = fig.focus = true;
    fig.sit = fig.sitTarget = 1;
    fig.seatSide = side;
    fig.seatPose = new SeatPose();
    const eye = new Vector3(window.x, 1.747, seat.z - .108);
    function pose(time, reduced = false, frames = 72) {
      fig.reduced = reduced;
      for (let i = 0; i < frames; i++) {
        acting.prepare(duty, rider, time, .57, 1 / 24, reduced);
        fig.seatPose.follow(fig, seat, 1 / 24);
        fig.update(1 / 24, time);
      }
      fig.root.updateMatrixWorld(true);
      light.step(acting.moment);
    }
    pose(0);
    const clearance = coatProbe(fig, mesh, affected, tip);

    function inspect(time, reduced = false) {
      pose(time, reduced);
      for (const [i, arm] of fig.sleeves.entries()) {
        const board = boards[i], cup = cups[i], heart = hearts[i];
        assert.equal(cup.parent, board);
        assert.equal(heart.parent, board);
        assert.ok(clearance(board) > .003, 'the wood clears the apron at ' + time);
        assert.ok(-probe.set(0, -1, 0).applyQuaternion(arm.wrist.quaternion).y > .275);
        assert.ok(probe.set(0, 1, 0).transformDirection(cup.matrixWorld).y > .994,
          'keep the coffee level during the offer at ' + time);
        local.copy(board.matrixWorld).invert();
        const contact = new Map([arm.wrist, arm.thumb, arm.index, arm.fingers].map(b => [b, Infinity]));
        for (const v of hands[i]) {
          const { x, y, z } = tip(v).applyMatrix4(local);
          const edge = Math.hypot(x, z);
          const gap = Math.max(-arm.side * x, edge - .093, Math.abs(y) - .018, (edge - y - .105) * .707,
            (edge + .8 * y - .1034) * .781);
          const joint = skinWeight.getY(v) > .12 ? bones[skinIndex.getY(v)] : arm.wrist;
          contact.set(joint, Math.min(contact.get(joint), gap));
        }
        for (const gap of contact.values()) {
          worstGrip = Math.max(worstGrip, Math.abs(gap));
          assert.ok(Math.abs(gap) < .003, 'finger contact ' + gap + ' at ' + time);
        }
        assert.ok(points[i].length > 0);
        for (const v of points[i]) {
          const p = tip(v).applyMatrix4(local);
          assert.ok(p.y > .0175 && p.x * arm.side > -.00015, 'each half stays on its own board at ' + time);
        }
      }
      const [left, right] = boards.map(board => board.getWorldPosition(new Vector3()));
      const seam = left.distanceTo(right);
      assert.ok(item.getWorldPosition(probe).distanceTo(left.clone().lerp(right, .5)) < .001,
        'the camera follows the two hands together');
      assert.ok(Math.abs(heartL.rotation.x - heartR.rotation.x) < 1e-5);
      samples++;
      return { seam, offer: side * (right.y - left.y), angle: heartL.rotation.x, lift: item.position.y };
    }

    // Cast through the whole posed mesh. A good centreline can still
    // leave one half of the heart hidden behind a sleeve or coffee cup.
    function visible(part, at) {
      camera.set(eye, part.localToWorld(at).sub(eye).normalize());
      const hit = camera.intersectObject(mesh, false)[0];
      assert.ok(hit && bones[skinIndex.getX(hit.face.a)] === part,
        'visible from seat ' + window.x + ' ' + Object.keys(fig.extras).find(k => fig.extras[k] === part));
    }
    function breakfast(time) {
      const pose = inspect(time);
      visible(heartL, new Vector3(-.013, .036, 0));
      visible(heartR, new Vector3(.013, .036, 0));
      visible(latteL, new Vector3());
      visible(latteR, new Vector3());
      return pose;
    }

    const give = inspect(14.8);
    inspect(35);
    const pressure = Math.abs(fig.sleeves[0].thumb.rotation.z);
    const joined = breakfast(38);
    assert.ok(pressure - Math.abs(fig.sleeves[0].thumb.rotation.z) > .13, 'the thumb releases the catch');
    const indecision = inspect(80.15), apart = inspect(83.9), again = breakfast(92);
    const interval = inspect(125), second = inspect(152.7), last = breakfast(165.7);
    const end = inspect(219), soft = inspect(14.8, true), replay = inspect(38);
    for (const pose of [give, second]) assert.ok(pose.seam > .072 && pose.offer > .053,
      'the window side gets the first cup');
    assert.ok(soft.offer < give.offer * .55 && soft.lift < give.lift);
    assert.ok(indecision.seam > .014 && apart.seam - indecision.seam > .025);
    for (const pose of [joined, again, last, end]) {
      assert.ok(pose.seam < .001 && pose.angle > interval.angle + .48,
        'the last refrain leaves both halves together');
    }
    assert.ok(Math.abs(replay.angle - joined.angle) < 1e-5 && Math.abs(replay.seam - joined.seam) < .0001,
      'a backward seek restores the heart');

    // Follow both ends of each diameter, including the approach and
    // departure, rather than just sampling when the two halves touch.
    pose(0);
    let previous = heartL.rotation.x, rises = 0;
    const left = new Vector3(), right = new Vector3();
    for (let frame = 1; frame <= 220.793 * 24; frame++) {
      const t = frame / 24;
      pose(t, false, 1);
      local.copy(item.matrixWorld).invert();
      const pitch = heartL.rotation.x;
      assert.ok(Math.abs(pitch - previous) * 24 < 2, 'no jump at the hinge at ' + t);
      if (previous < -1.1 && pitch >= -1.1) rises++;
      previous = pitch;
      for (const z of [-.087, .087]) {
        left.set(0, 0, z).applyMatrix4(boardL.matrixWorld).applyMatrix4(local);
        right.set(0, 0, z).applyMatrix4(boardR.matrixWorld).applyMatrix4(local);
        assert.ok(left.x < 0 && right.x > 0, 'the edges never cross at ' + t);
        if (pitch > -1.51) assert.ok(left.distanceTo(right) < .001, 'the catch waits for both boards at ' + t);
      }
      ticks++;
    }
    assert.equal(rises, 3, 'one lift per refrain, including the held last one');
    rider.state = 'boarding';
    fig.sit = fig.sitTarget = 0;
    fig.pace = 1.36;
    pose(14.8);
    assert.ok(boardL.getWorldPosition(left).distanceTo(boardR.getWorldPosition(right)) < .001 && heartL.rotation.x < -1.38,
      'both boards travel flat and together on the step');
    fig.pace = 0;
  }
  console.log(coffee.name, samples, 'breakfast poses,', ticks, 'motion samples, maximum finger gap',
    (1000 * worstGrip).toFixed(2), 'mm');
  light.dispose();
  fig.dispose();
} finally {
  await server.close();
}
