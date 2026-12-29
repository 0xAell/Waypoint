import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(
  async (p) => {
    const live = await p.evaluate(() => {
      const { run, draw, city: c, THREE: T } = waypoint;
      c.start(0, 0, 13, undefined, false, 'local');
      c.training = false;
      c.steering = false;
      const d = c.duty;
      Object.assign(window, { run, draw, c, d, b: d.bus });
      c.act('doors');
      run(35, () => d.parked);
      c.act('doors');
      run(3);
      draw();
      const rim = new T.Vector3(-0.174, 0.147, 0)
        .applyMatrix4(d.model.wheel.parent.matrixWorld)
        .project(c.street.camera);
      return { x: (rim.x + 1) * innerWidth * 0.5, y: (1 - rim.y) * innerHeight * 0.5 };
    });
    const cdp = await p.context().newCDPSession(p);
    const drive = await p.locator('.ms-go [data-pedal="KeyW"]').boundingBox();
    const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    const finger = { id: 1, ...live },
      thumb = { id: 2, x: drive.x + drive.width * 0.5, y: drive.y + drive.height * 0.5 };
    await touch('touchStart', finger, thumb);
    await touch('touchMove', { ...finger, x: finger.x + 112 }, thumb);
    const steer = await p.evaluate(() => {
      run(0.5);
      draw();
      return [b.steer, b.throttle, waypoint.input.lookX];
    });
    assert(steer[0] < -0.08 && steer[1] > 0.9 && steer[2] === 0, 'Finger and pedal conflict ' + steer);
    await touch('touchCancel');
    await p.evaluate(() => run(0.88));
    assert(await p.evaluate(() => !b.steer && !b.throttle));
    const safety = await p.evaluate(() => {
      c.steering = true;
      const { input } = waypoint;
      input.stick.forward = 1;
      run(4);
      input.stick.forward = 0;
      input.stick.back = 1;
      run(4);
      const atRest = [b.v, b.backing, d.clearance.reversing, d.gear.range];
      input.stick.back = 0;
      run(0.32);
      input.stick.back = 1;
      run(0.68);
      const fresh = [b.v, b.backing, d.clearance.reversing];
      return { atRest, fresh };
    });
    console.log('Two fingers, hold and separate reverse', steer, safety);
    assert.deepEqual(safety.atRest, [0, false, false, 'auto']);
    assert(safety.fresh[0] < -0.02 && safety.fresh[1] && safety.fresh[2]);
  },
  { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true },
);
