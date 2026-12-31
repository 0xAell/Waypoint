import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(
  async page => {
    const step = t =>
      page.evaluate(t => {
        waypoint.run(t);
        waypoint.draw();
      }, t);
    await step(0.03);
    await page.locator('.wp-play').click();
    await page.evaluate(() => waypoint.city.night.conductor.ready);
    await step(0.62);
    await page.keyboard.press('b');
    await step(9.32);
    await page.keyboard.down('s');
    await step(3.27);
    await page.keyboard.up('s');
    await step(0.29);
    assert(await page.evaluate(() => Math.abs(waypoint.city.duty.bus.v) < 0.1), 'The coach is stationary');
    const view = () =>
      page.evaluate(() => {
        const { city: c, THREE: T, input: i } = waypoint,
          s = c.street;
        const glass = c.duty.model.body.getObjectByName('Aisle mirror');
        if (!glass || !glass.visible || !glass.parent.visible) return null;
        const at = (x, y) => glass.localToWorld(new T.Vector3(x, y, 0)).project(s.camera);
        const center = at(0, 0),
          cx = ((center.x + 1) * innerWidth) / 2,
          cy = ((1 - center.y) * innerHeight) / 2;
        return {
          cx,
          cy,
          inside: Math.max(Math.abs(center.x), Math.abs(center.y)) < 0.985,
          width: (at(0.206, 0).x - at(-0.206, 0).x) * 0.5,
          height: (at(0, 0.055).y - at(0, -0.055).y) * 0.5,
          bottom: (1 - at(0, -0.075).y) / 2,
          fov: s.camera.fov,
          tilt: glass.getWorldQuaternion(new T.Quaternion()).toArray(),
          look: [i.lookX, i.lookY],
          live: !!glass.material.map?.isRenderTargetTexture,
          role: c.duty.relief.position,
          desk: s.console.busy,
        };
      });
    const first = await view();
    assert(first?.live, 'Live reflection in the driver’s visor');
    const delta = await page.evaluate(() => {
      const { renderer: R, city: c, THREE: T } = waypoint,
        m = c.duty.model;
      const v = c.street.visor,
        rt = v.texture;
      if (!rt || rt.width > 1024 || rt.height > 384) throw Error('Missing or unbounded mirror texture');
      const sample = () => {
        const pixels = new Uint8Array(rt.width * rt.height * 4);
        R.readRenderTargetPixels(rt, 0, 0, rt.width, rt.height, pixels);
        return pixels;
      };
      const passengers = c.duty.coach.people
        .filter(p => p.rider.state === 'seated')
        .map(p => p.rider.fig.root);
      if (!passengers.length) throw Error('Empty coach');
      const changed = (a, b) => {
        let count = 0;
        for (let i = 0; i < a.length; i += 4)
          if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 28)
            count++;
        return count;
      };
      const take = () => {
        v.expire();
        v.render(R, c.street.district.scene, c.street.camera, false);
      };
      take();
      const a = sample(),
        shown = passengers.map(p => p.visible);
      passengers.forEach(p => (p.visible = false));
      const before = R.getRenderTarget();
      const old = R.getClearColor(new T.Color()).getHex();
      take();
      const b = sample();
      passengers.forEach((p, i) => (p.visible = shown[i]));
      take();
      const healthy = R.getRenderTarget() === before && old === R.getClearColor(new T.Color()).getHex();
      return [rt.width, rt.height, changed(a, b), changed(a, sample()), healthy, m.root.visible];
    });
    assert(
      delta[2] > 100 && delta[2] > delta[3] * 2 && delta[4] && delta[5],
      'Mirror must actually see the on-board riders and restore renderer state ' + delta,
    );
    console.log('Passenger pixels', delta);
    const tap = v => page.touchscreen.tap(v.cx, v.cy);
    const pose = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a.reduce((s, x, i) => s + x * b[i], 0))));
    for (const [w, h] of [
      [1392, 815],
      [390, 844],
      [844, 390],
      [1650, 700],
    ]) {
      await page.setViewportSize({ width: w, height: h });
      await step(0.18);
      const start = await view();
      assert(
        start?.inside && start.bottom < 0.22,
        `Mirror blocks road or clipped ${w} (${JSON.stringify(start)})`,
      );
      if (w === 1392) {
        await page.mouse.move(start.cx, start.cy);
        const hand = () => page.evaluate(() => waypoint.renderer.domElement.style.cursor);
        assert.equal(await hand(), 'grab', 'show how to tilt the mirror before you touch it');
        await page.mouse.move(w * 0.51, h * 0.43);
        assert.equal(await hand(), '', 'no hand left in the road');
      }
      await tap(start);
      await step(0.64);
      const close = await view();
      assert(
        close.width > start.width * 1.24 && close.width < 0.97 && close.inside,
        'Lean in from ' + w + ': ' + JSON.stringify(close),
      );
      assert(close.role === 'wheel' && !close.desk);
      await tap(close);
      await step(0.72);
      const out = await view();
      assert(Math.abs(out.fov - start.fov) < 0.07);
      console.log(
        w,
        h,
        'width',
        start.width.toFixed(3),
        close.width.toFixed(3),
        'bottom',
        start.bottom.toFixed(3),
      );
    }
    await page.setViewportSize({ width: 1366, height: 768 });
    await step(0.25);
    const drag = async (dx, dy, cancel = false) => {
      const v = await view();
      await page.mouse.move(v.cx, v.cy);
      await page.mouse.down();
      await page.mouse.move(v.cx + dx, v.cy + dy, { steps: 9 });
      await step(0.23);
      if (cancel)
        await page.evaluate(() =>
          waypoint.renderer.domElement.dispatchEvent(
            new PointerEvent('pointercancel', { pointerId: 1, bubbles: true }),
          ),
        );
      await page.mouse.up();
      await step(0.5);
      return await view();
    };
    const initial = await view(),
      turned = await drag(122, 61);
    const angle = pose(initial.tilt, turned.tilt);
    assert(angle > 0.037 && angle < 0.29, 'Physical limits on the ball joint ' + angle);
    assert.deepEqual(initial.look, turned.look);
    assert.equal(initial.fov, turned.fov);
    const reset = await drag(-102, 24, true);
    assert(pose(reset.tilt, turned.tilt) < 0.004, 'An interrupted adjustment restores its starting angle');
    await tap(reset);
    await step(0.46);
    await page.keyboard.down('w');
    await step(2.78);
    const road = await view();
    assert(Math.abs(road.fov - initial.fov) < 0.05, 'Pulling away brings the road back into full view');
    await tap(road);
    await step(0.5);
    assert(Math.abs((await view()).fov - initial.fov) < 0.05, 'Keep the road in sight at speed');
    await page.keyboard.up('w');
    await page.keyboard.press('b');
    await step(1.4);
    assert(await page.evaluate(() => waypoint.city.duty.relief.operating));
  },
  { hasTouch: true },
  false,
  false,
);
