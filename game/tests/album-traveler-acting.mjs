import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
import { install } from './album-traveler-fixture.mjs';

await shift(async page => {
  await page.locator('.city-start').click();
  await install(page);
  const motion = await page.evaluate(() => {
    const { d, frame, advance } = trip(119, 4);
    const { Vector3 } = waypoint.THREE;
    const point = new Vector3();
    d.doors();
    let carried = 0, gap = 0;
    advance(23, r => r?.state === 'seated', rider => {
      if (rider?.state !== 'boarding') return;
      const { sleeves, extras } = rider.fig;
      if (!extras.item) return;
      const center = extras.item.getWorldPosition(point.clone());
      gap = Math.max(gap, Math.min(...sleeves.map(s => center.distanceTo(s.wrist.getWorldPosition(point)))));
      if (rider.fig.root.parent === d.model.cabin) carried++;
    });
    const fig = d.coach.extra.rider.fig;
    const prop = fig.extras.item;
    if (!prop || carried < 60) return { carried };
    advance(1);
    let min = Infinity, max = -Infinity, low = Infinity, high = -Infinity;
    let highEye = -Infinity, turn = 0, closest = Infinity;
    const elapsed = [];
    // The real eye position and prop joint must follow the recording after
    // a seek. The body carries on breathing, even when the music pauses.
    for (const time of [14, 20, 26, 35, 46, 60, 74, 78, 103, 166, 219]) {
      frame.time = time - 1;
      advance(1);
      const origin = fig.head.getWorldPosition(new Vector3());
      const gaze = fig.head.localToWorld(new Vector3(0, 0, -1)).sub(origin).transformDirection(
        d.model.cabin.matrixWorld.clone().invert());
      turn = Math.max(turn, Math.abs(gaze.x));
      highEye = Math.max(highEye, gaze.y);
      const p = d.model.cabin.worldToLocal(prop.getWorldPosition(new Vector3()));
      min = Math.min(min, p.y);
      max = Math.max(max, p.y);
      closest = Math.min(closest, origin.distanceTo(prop.getWorldPosition(point)));
      low = Math.min(low, gaze.y);
      high = Math.max(high, gaze.y);
      elapsed.push([time, p.y, gaze.x, gaze.y].map(v => +v.toFixed(2)));
    }
    const resources = new Set(), released = new Set();
    let glass = false;
    fig.root.traverse(node => {
      if (!node.isMesh) return;
      if (node.material.transparent && !node.material.depthWrite) glass = true;
      resources.add(node.geometry);
      resources.add(node.material);
      if (node.material.map) resources.add(node.material.map);
    });
    for (const object of resources) object.addEventListener('dispose', () => released.add(object));
    const result = { carried, gap, min, max, turn, highEye, low, high, closest, elapsed, glass };
    const oldSeat = d.coach.extra.rider.seat, booth = fig.root;
    currentTrip.album.dispose();
    return { ...result, freed: released.size === resources.size, retired: !d.coach.extra && !oldSeat.taken && !booth.parent };
  });
  console.log('Physical performance', motion);
  assert.ok(motion.carried > 60 && motion.gap < .18, 'a hand stays with the lantern during the walk');
  assert.ok(motion.min >= 1.08 && motion.max - motion.min > .14 && motion.closest > .235,
    'the lantern rises off the lap without passing through the face');
  assert.ok(motion.turn > .71 && motion.highEye > .2 && motion.low < -.19,
    'the passenger looks up at the TV, out of the window and down at the light');
  assert.ok(motion.glass, 'the lantern has a transparent glass shell over the moving seed head');
  assert.ok(motion.retired && motion.freed, 'ending the session releases the isolated materials and booking');
});
