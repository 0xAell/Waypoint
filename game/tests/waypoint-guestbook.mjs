// Direct manipulation on the first outing. No controls overlay, no cut
// and no floor marker. A manual step takes over from the walk immediately.
import assert from 'node:assert/strict';
import { winter } from './winter-platform.mjs';

await winter(async (page, go) => {
  const target = async (type = 'door') =>
    page.evaluate(async type => {
      const { point, entry, front, sill } = await import('/src/album/worlds/post/grounds.ts');
      const { THREE: T, city: c } = waypoint,
        cam = c.street.camera;
      const p = point(entry, front + (type === 'desk' ? 5.56 : 0));
      const screen = new T.Vector3(p.x, sill + 1.45, p.z).project(cam);
      const xy = [((1 + screen.x) * innerWidth) / 2, ((1 - screen.y) * innerHeight) / 2];
      const part = c.night.saloon.cabinets.buttons.hit(c.duty, cam, ...xy);
      return {
        xy,
        label: part?.visit,
      };
    }, type);
  const take = async (label = 'door') => {
    const p = await target(label);
    assert.equal(p.label, label === 'door' ? 'front door' : 'daybook');
    await page.mouse.click(...p.xy);
  };
  const locate = () =>
    page.evaluate(async () => {
      const { coords, entry } = await import('/src/album/worlds/post/grounds.ts');
      const w = waypoint.city.duty.foot.walk,
        p = coords(w);
      return {
        d: p.d,
        u: p.u - entry,
        place: w.place,
        day: w.outing?.items.day,
        home: w.returning,
        canBoard: w.canBoard,
      };
    });
  const start = await locate();
  await take();
  await go(0.88);
  const moving = await locate();
  assert(moving.d > start.d + 1.2);
  await page.keyboard.down('a');
  await go(0.19);
  await page.keyboard.up('a');
  await go(0.2);
  const stopped = await locate();
  await go(0.91);
  assert.deepEqual(await locate(), stopped);
  await take();
  const results = await page.evaluate(() => {
    const w = waypoint.city.duty.foot.walk;
    let peak = 0,
      speed = 0,
      delta = 0,
      angle = 0,
      mostOpen = 0,
      steps = 0,
      seconds = 0;
    const seen = [];
    for (let i = 0; i < 700; i++) {
      const x = w.x,
        z = w.z,
        yaw = w.yaw;
      waypoint.run(1 / 60);
      const length = Math.hypot(w.x - x, w.z - z);
      delta = Math.max(delta, Math.abs(speed - length * 60));
      speed = length * 60;
      peak = Math.max(peak, speed);
      angle = Math.max(angle, Math.abs(w.yaw - yaw) * 60);
      mostOpen = Math.max(mostOpen, w.outing.open);
      if (length > 0) {
        steps++;
        seconds = (i + 1) / 60;
      }
      if (seen.at(-1) !== w.place) seen.push(w.place);
    }
    waypoint.draw();
    return {
      steps,
      delta,
      peak,
      angle,
      mostOpen,
      seen,
      seconds,
    };
  });
  const desk = await locate();
  console.log({
    start,
    moving,
    stopped,
    desk,
    results,
  });
  assert.equal(desk.place, 'Night Office');
  assert(results.delta < 0.19, 'Walk smoothly through the leaves and stop by the counter');
  assert(Math.abs(desk.u) < 0.13 && desk.d > 22.76);
  assert(
    results.steps > 351 && results.peak < 3.15 && results.angle < 2.93 && results.mostOpen > 0.999,
  );
  assert.deepEqual(results.seen, ['Calendar Road', 'Night Office']);
  await take('desk');
  await go(1);
  assert.equal((await locate()).day, desk.day === 31 ? 24 : desk.day + 1);
  await page.evaluate(() => {
    const g = waypoint,
      w = g.city.duty.foot.walk;
    w.heading = -Math.PI / 2;
    w.tilt = -0.09;
    g.run(0.2);
    g.draw();
  });
  await take();
  await go(5.74);
  const porch = await locate();
  assert(porch.d > 16.1 && porch.d < 17.4, JSON.stringify(porch));
  await page.keyboard.press('b');
  await go(14.58);
  const home = await locate();
  assert(home.canBoard && !home.home, JSON.stringify(home));
});
