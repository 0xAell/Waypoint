import { shift } from './through-harness.mjs';
await shift(async (page) => {
  await page.evaluate(() => {
    const ok = (v, msg) => {
      if (!v) throw Error(msg);
    };
    const { city: c, run, draw } = waypoint;
    c.start(0, 0, 7, undefined, false, 'tide');
    const d = c.duty;
    c.act('bags');
    run(110, () => d.voyage.age > 27 && d.bus.v > 6.5);
    c.act('bags');
    c.view = 1;
    run(0.12);
    draw();
    const wall = d.district.scene.getObjectByName('Surge gates');
    ok(wall && wall.count >= 20 && wall.count <= 160, 'No barriers on water edge');
    const clear = d.sightlines;
    ok(clear && clear.range >= 8, 'near signals still cover the following camera');
    c.view = 0;
    draw();
    ok(clear.range === 0, 'never hide equipment in the cab');
    c.view = 2;
    run(0.1);
    draw();
    ok(clear.range > 0 && clear.range < 4, 'close-up clearance too aggressive');
    c.act('bags');
    run(0.25);
    draw();
    ok(clear.range === 0, 'symbols missing from aisle');
    c.act('exit');
    run(10);
    draw();
    ok(!wall.parent && !d.district.scene.getObjectByName('Surge gates'), 'residual barriers');
    c.act('home');
    ok(clear.disposed, 'orphan shader overrides');
  });
  console.log('Per-camera sightlines, rising kerbs and service teardown passed');
});
