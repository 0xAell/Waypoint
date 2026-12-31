import assert from 'node:assert/strict';
import { winter } from './winter-platform.mjs';

await winter(async (page, go) => {
  await page.keyboard.down('w');
  await go(13.43);
  await page.keyboard.up('w');
  await go(0.33);
  const inspect = () =>
    page.evaluate(() => {
      const { city: c } = waypoint,
        d = c.duty,
        w = d.foot.walk,
        a = d.voyage.performance.worlds;
      const listing = a.outing?.items;
      const sheet = a.world.site.root.getObjectByName('Post · daybook');
      return {
        slats: a.world.site.root
          .getObjectByName('December · rotating calendar')
          .material.uniforms.roll.value.toArray(),
        where: w.place,
        x: w.x,
        z: w.z,
        day: listing?.day,
        progress: listing?.flip,
        sheet: !!sheet?.visible,
        delivered: !!d.model.body.getObjectByName('Visor postcard')?.visible,
        song: c.night.frame?.number,
        bus: [d.bus.x, d.bus.z],
        eye: c.street.camera.position.toArray(),
      };
    });
  const start = await inspect();
  console.log('Start', start);
  assert.equal(start.where, 'Night Office');
  assert.ok(start.x > -30.52 && start.x < -29.7, 'The inlaid writing desk should be solid');
  assert.equal(start.day, 24);
  assert(start.slats[1] < 0, 'The untouched street follows the record');
  assert.ok(start.sheet);
  assert.equal(start.delivered, false);
  const turn = async () => {
    const [x, y] = await page.evaluate(async () => {
      const { point, entry, sill, front } = await import('/src/album/worlds/post/grounds.ts');
      const T = waypoint.THREE,
        a = point(entry, front + 5.28);
      const screen = new T.Vector3(a.x, sill + 1.425, a.z).project(waypoint.city.street.camera);
      return [((screen.x + 1) * innerWidth) / 2, ((1 - screen.y) * innerHeight) / 2];
    });
    return [x, y];
  };
  const [x, y] = await turn();
  assert.ok(x > 0 && y > 0 && x < page.viewportSize().width && y < page.viewportSize().height);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 21, y + 4, { steps: 3 });
  await page.mouse.up();
  await go(0.2);
  assert.equal((await inspect()).day, 24, 'Panning past the counter must leave the page alone');
  await page.mouse.click(...(await turn()));
  await go(0.17);
  const partial = await inspect();
  assert.ok(partial.progress > 0.02 && partial.progress < 0.92);
  assert.equal(partial.slats[1], 25, 'The first page rolls the date on the street');
  assert(partial.slats[2] > 0 && partial.slats[2] < 1, 'The slats should be turning');
  await go(0.78);
  assert.equal((await inspect()).day, 25);
  const leaves = [25];
  for (let i = 0; i < 7; i++) {
    if (i % 2 === 0) await page.keyboard.press('e');
    else await page.mouse.click(...(await turn()));
    await go(0.87);
    const state = await inspect();
    assert.equal(state.where, 'Night Office');
    assert.equal(state.song, start.song);
    assert.deepEqual(state.bus, start.bus);
    assert.ok(
      state.eye.every((q, k) => Math.abs(q - start.eye[k]) < 0.0001),
      'Turning the leaves must not move the viewer',
    );
    assert.equal(state.delivered, i >= 5, 'The last leaf sends one print to the clip and keeps it there');
    assert.equal(state.slats[1], state.day);
    leaves.push(state.day);
  }
  console.log({ leaves });
  assert.deepEqual(leaves, [25, 26, 27, 28, 29, 30, 31, 24]);
  await page.keyboard.press('b');
  await go(12.7);
  assert.ok(await page.evaluate(() => waypoint.city.duty.foot.walk.canBoard));
  assert((await inspect()).slats[1] < 0, 'The street follows the music again at the curb');
  await page.keyboard.press('e');
  await go(4.2);
  await page.keyboard.press('b');
  await go(7.35);
  const print = await page.evaluate(() => {
    const c = waypoint.city,
      d = c.duty,
      model = d.model;
    const proof = model.body.getObjectByName('Souvenir print');
    const card = proof.parent;
    const ink = proof.material.map;
    const centre = card.getWorldPosition(new waypoint.THREE.Vector3()).project(c.street.camera);
    return {
      role: d.relief.position,
      speed: d.bus.v,
      ink: ink?.name,
      shown: card.visible,
      x: ((centre.x + 1) * innerWidth) / 2,
      y: ((1 - centre.y) * innerHeight) / 2,
    };
  });
  console.log({ print });
  assert(print.shown && print.ink === 'December 31 · Night Office');
  assert.equal(print.role, 'wheel');
  const glance = () =>
    page.evaluate(() => {
      const camera = waypoint.city.street.camera;
      const card = waypoint.city.duty.model.body.getObjectByName('Visor postcard');
      const p = (x, y) => card.localToWorld(new waypoint.THREE.Vector3(x, y, 0.0015)).project(camera);
      const corners = [p(-0.087, 0.057), p(0.087, 0.057), p(0.087, -0.057), p(-0.087, -0.057)];
      const xs = corners.map(v => v.x),
        ys = corners.map(v => v.y);
      return {
        size: Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2,
        edge: Math.max(...xs.map(Math.abs), ...ys.map(Math.abs)),
        fov: camera.fov,
      };
    });
  assert.equal(print.speed, 0);
  const out = await glance();
  await page.mouse.click(print.x, print.y);
  await go(0.71);
  const near = await glance();
  assert(near.size > 0.48 && near.edge < 0.925, JSON.stringify(near));
  await page.setViewportSize({ width: 390, height: 844 });
  // The manual clock only draws on command. Wait for the new buffer
  // before projecting the corners or sampling the reduced viewport.
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  await go(0.22);
  const phone = await glance();
  assert(phone.size > 0.52 && phone.edge < 0.93, JSON.stringify(phone));
  await page.mouse.click(195, 422);
  await go(0.62);
  assert((await glance()).fov > 80);
  await page.setViewportSize({ width: 1134, height: 734 });
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  await go(0.2);
  await page.mouse.click(print.x, print.y);
  await go(0.65);
  assert((await glance()).size > 0.48, 'The reply stays in place');
  await page.keyboard.down('w');
  await go(0.65);
  await page.keyboard.up('w');
  assert((await glance()).fov > 72, 'Throttle returns the road to view');
  console.log({ out, near, phone });
});
