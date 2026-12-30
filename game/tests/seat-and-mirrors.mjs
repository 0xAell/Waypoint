import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  await p.evaluate(() => {
    waypoint.city.start(0, 0, 2688, undefined, false, 'local');
    waypoint.run(0.3);
    waypoint.draw();
  });
  const press = (key) =>
    p
      .locator('[data-city="' + key + '"]:visible')
      .first()
      .click({ timeout: 3500 });
  const snapshots = () =>
    p.evaluate(() => {
      const { city: c, run, draw } = waypoint;
      draw();
      const m = c.street.model,
        cam = c.street.camera;
      const eye = m.body.worldToLocal(cam.position.clone());
      return {
        rim: Array.from({ length: 24 }, (_, i) => {
          const angle = (i * Math.PI) / 12;
          const marker = new waypoint.THREE.Vector3(0.248 * Math.cos(angle), 0.248 * Math.sin(angle), 0)
            .applyMatrix4(m.controls.wheel.parent.matrixWorld)
            .project(cam);
          return Math.max(Math.abs(marker.x), Math.abs(marker.y));
        }),
        time: c.duty.time,
        page: c.page,
        cam: [eye.x, eye.y, eye.z],
        fov: cam.fov,
        look: cam.quaternion.toArray(),
        left: m.finish.wing.camera.quaternion.toArray(),
        right: m.finish.curb.camera.quaternion.toArray(),
        glass: [m.finish.wing.glass.visible, m.finish.curb.glass.visible],
      };
    });
  const set = async (axis, val) =>
    p.locator('[data-stance="' + axis + '"]').evaluate((el, v) => {
      el.value = v;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }, val);
  const open = async () => {
    await p.keyboard.press('p');
    await press('controls');
    await press('stance');
  };
  const start = await snapshots();
  console.log('Default cab edge', Math.max(...start.rim));
  assert(Math.max(...start.rim) < 1, 'Offer a full wheel out of the box');
  await open();
  await press('stance-road');
  const neutral = await snapshots();
  assert.equal(neutral.fov, 76);
  assert(Math.abs(start.cam[2] - neutral.cam[2] - 0.11) < 1e-6);
  assert.equal(start.fov, 83);
  await press('stance-wide');
  assert.deepEqual((await snapshots()).cam, start.cam);
  await press('stance-road');
  await set('height', 11);
  await set('depth', -8);
  await set('field', -14);
  await set('aim', 2);
  const updated = await snapshots();
  assert.equal(updated.page, 'stance');
  assert.equal(updated.time, start.time);
  assert(
    Math.abs(updated.cam[1] - neutral.cam[1] - 0.11) < 1e-6 &&
      Math.abs(updated.cam[2] - neutral.cam[2] + 0.08) < 1e-6,
  );
  assert.equal(updated.fov, neutral.fov - 14);
  assert.notDeepEqual(updated.look, neutral.look);
  await press('stance-left');
  const l = await snapshots();
  assert(l.glass[0]);
  await set('roadUp', 3);
  await set('roadOut', 3);
  const ll = await snapshots();
  assert.notDeepEqual(l.left, ll.left);
  assert.deepEqual(l.right, ll.right);
  await press('stance-right');
  const r = await snapshots();
  assert(r.glass[1]);
  await p.locator('[data-stance=curbOut]').focus();
  await p.keyboard.press('ArrowRight');
  const rr = await snapshots();
  assert.notDeepEqual(r.right, rr.right);
  assert.deepEqual(r.left, rr.left);
  await press('stance-apply');
  const settled = await snapshots();
  assert.deepEqual(updated.cam, settled.cam);
  assert.equal(settled.time, start.time);
  assert.equal(settled.page, 'driving');
  await open();
  await press('stance-zero');
  const zero = await snapshots();
  assert.deepEqual(zero.cam, start.cam);
  await p.keyboard.press('Escape');
  await press('resume');
  assert.deepEqual((await snapshots()).cam, updated.cam);
  // Observe the first frame of a rotation before the game's regular
  // resize listeners run. Chromium can expose new dimensions to a draw
  // before delivering that event, particularly on rapid rotations.
  await p.addInitScript(() => {
    window.rotationFrame = new Promise((resolve) => {
      window.addEventListener('resize', function firstLandscape() {
        if (innerWidth !== 844 || innerHeight !== 390) return;
        const field = document.querySelector('[data-stance=field]');
        if (!field) return;
        window.removeEventListener('resize', firstLandscape, true);
        waypoint.draw();
        resolve({
          rendered: Math.round(waypoint.city.street.camera.fov),
          label: field.closest('label').querySelector('output').value,
          announced: field.getAttribute('aria-valuetext'),
        });
      }, true);
    });
  });
  await p.reload();
  await p.waitForFunction(() => window.waypoint);
  await p.evaluate(() => {
    waypoint.city.start(0, 0, 2688, undefined, false, 'local');
    waypoint.run(0.3);
  });
  assert.deepEqual((await snapshots()).cam, updated.cam);
  await p.setViewportSize({ width: 390, height: 844 });
  await open();
  const checkLens = async () => {
    const angle = (await snapshots()).fov;
    assert.equal(
      await p
        .locator('[data-stance=field]')
        .evaluate((slider) => slider.closest('label').querySelector('output').value),
      Math.round(angle) + '°',
      'Seat dial must match the rendered camera',
    );
  };
  await checkLens();
  await p.setViewportSize({ width: 844, height: 390 });
  const firstFrame = await p.evaluate(() => window.rotationFrame);
  assert.deepEqual(firstFrame, { rendered: 62, label: '62°', announced: '62°' });
  await checkLens();
  await p.setViewportSize({ width: 390, height: 844 });
  await checkLens();
  await press('stance-right');
  assert((await snapshots()).glass[1]);
  await press('stance-zero');
  await press('stance-apply');
  assert.deepEqual((await snapshots()).cam, start.cam);
  console.log('Calibrated cab, both mirror projections, keyboard, storage, cancel and phone reset');
});
