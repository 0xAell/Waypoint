import assert from 'node:assert/strict';
import { winter } from './winter-platform.mjs';

// Start with the actual drop-off pose. No coordinates, mode switches,
// camera nudges or synthetic entry into the waiting room.
await winter(async (page, go) => {
  await page.evaluate(() => {
    const w = waypoint.city.duty.foot.walk;
    const cue = w.cue;
    window.heard = [];
    w.cue = (surface, strength) => {
      window.heard.push(surface);
      cue(surface, strength);
    };
  });
  const run = async (key, seconds) => {
    await page.keyboard.down(key);
    await go(seconds);
    await page.keyboard.up(key);
  };
  const status = () =>
    page.evaluate(() => {
      const { duty: d } = waypoint.city,
        w = d.foot.walk;
      return {
        x: w.x,
        z: w.z,
        y: w.y,
        place: w.place,
        facing: w.yaw,
        active: w.active,
        canBoard: w.canBoard,
        heard: window.heard.slice(),
        parked: [d.bus.x, d.bus.z],
        world: d.voyage.performance.worlds.name,
      };
    });
  const start = await status();
  assert.ok(start.active && start.world === 'Calendar Road');
  await run('w', 5.1);
  const trail = await status();
  assert.ok(
    trail.x < -15.7,
    'Keep walking off the pavement and into the snow, got x=' + trail.x,
  );
  assert.ok(trail.heard.filter(s => s === 'snow').length >= 11);
  await run('w', 5.57);
  const inside = await status();
  assert.ok(
    inside.active && inside.x < -26.1,
    'The front door should open on approach ' +
      JSON.stringify({ start, trail, inside }),
  );
  assert.equal(inside.place, 'Night Office');
  assert.ok(inside.heard.includes('wood'));
  assert.ok(inside.heard.includes('door'));
  assert.deepEqual(inside.parked, start.parked);
  await run('w', 4);
  const back = await status();
  assert.ok(
    back.x >= -31.9 && back.x < -27,
    'A solid rear wall keeps the visitor inside',
  );
  assert.equal(back.place, 'Night Office');
  assert.ok(
    back.heard.filter(s => s === 'cloth').length >= 3,
    'The boards give way to wool before the writing desk',
  );
  await page.keyboard.press('b');
  await page.evaluate(() => {
    const w = waypoint.city.duty.foot.walk;
    waypoint.run(18, () => !w.returning || !w.active);
    waypoint.draw();
  });
  const out = await status();
  console.log(
    JSON.stringify({
      path: [start, trail, inside, back, out].map(f => [f.x, f.z, f.y, f.place]),
      sounds: out.heard.join(' '),
    }),
  );
  assert.ok(
    out.active && out.canBoard,
    'Retrace a safe route through the door back to the bus',
  );
  assert.equal(out.world, start.world);
  assert.deepEqual(out.parked, start.parked);
  assert.ok(out.heard.filter(s => s === 'door').length >= 2);
  await page.keyboard.press('e');
  await go(3.1);
  assert.equal((await status()).active, false);
});
