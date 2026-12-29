// The installed in-game director, independent of the short film's lenses.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { studio } from '../scripts/album/studio.mjs';
const out = process.env.WAYPOINT_ALBUM_EVIDENCE;
if (out) await mkdir(out, { recursive: true });
await studio(928, 522, async (page) => {
  const boarded = await page.evaluate(() => film.board({ record: 119, seed: 4, sky: 2, at: 86.48 }));
  assert.ok(boarded.t < 80.38 && boarded.t > 80.2);
  await page.evaluate(() => waypoint.city.night.command('film'));
  const track = [];
  for (let section = 0; section < 10; section++) {
    const sample = await page.evaluate((section) => {
      const { city: c, THREE: T, run } = waypoint,
        saloon = c.night.saloon;
      const observed = [],
        camera = c.street.camera;
      for (let i = 0; i < 51; i++) {
        run(1 / 60);
        const t = c.night.frame.time;
        if (t < 80.39 || t >= 88.64) continue;
        waypoint.draw();
        const shot = saloon.film.shotName;
        if (shot !== 'flight')
          throw Error('Lost the egret ' + JSON.stringify({ shot, t, x: c.duty.bus.x, z: c.duty.bus.z }));
        const target = saloon.film.flight.at;
        const aim = target.clone().project(camera);
        if (Math.abs(aim.x) > 0.57 || Math.abs(aim.y) > 0.54 || aim.z >= 1 || aim.z <= -1)
          throw Error('Lost focus ' + aim.toArray());
        observed.push([t, ...camera.position.toArray(), ...camera.quaternion.toArray(), ...target.toArray()]);
      }
      return { observed, photo: film.take({}, 0, 'image/webp', 0.94) };
    }, section);
    if (out) await writeFile(out + '/flight-' + section + '.webp', Buffer.from(sample.photo, 'base64'));
    track.push(...sample.observed);
  }
  const stats = { frames: track.length, turn: 0, travel: 0, acceleration: 0 };
  let prev = null;
  for (let i = 1; i < track.length; i++) {
    const a = track[i - 1],
      b = track[i];
    const v = b.slice(1, 4).map((x, i) => x - a[i + 1]);
    const angle = 2 * Math.acos(Math.min(1, Math.abs(a.slice(4, 8).reduce((sum, x, i) => sum + x * b[i + 4], 0))));
    stats.turn = Math.max(stats.turn, angle);
    stats.travel = Math.max(stats.travel, Math.hypot(...v));
    if (prev) stats.acceleration = Math.max(stats.acceleration, Math.hypot(...v.map((v, i) => v - prev[i])));
    prev = v;
  }
  if (out) await writeFile(out + '/flight.json', JSON.stringify(track));
  console.log(stats);
  assert.ok(stats.frames >= 494 && stats.turn < 0.04 && stats.travel < 0.26 && stats.acceleration < 0.01);
  const status = await page.evaluate(() => {
    const n = waypoint.city.night;
    n.command('window');
    waypoint.run(0.1);
    waypoint.draw();
    return [n.saloon.film.shotName ?? null, n.saloon.looking, !!n.saloon.film.flight.birds];
  });
  assert.deepEqual(status, [null, 'window', false]);
});
