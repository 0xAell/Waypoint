// Walk from the first stop without moving the camera or placing the player
// in the garden. The back of the bench must be as useful as the front.
import assert from 'node:assert/strict';
import { winter } from './winter-platform.mjs';

await winter(async (page, go) => {
  const at = () =>
    page.evaluate(async () => {
      const c = waypoint.city,
        w = c.duty.foot.walk;
      const { coords, point } = await import('/src/album/worlds/post/grounds.ts');
      const { deck } = await import('/src/album/worlds/winter/veranda.ts');
      const p = point(-9.2, 7.83),
        cam = c.street.camera;
      const pos = new waypoint.THREE.Vector3(p.x, deck + 0.77, p.z).project(cam);
      const xy = [(1 + pos.x) * innerWidth * 0.5, (1 - pos.y) * innerHeight * 0.5];
      return {
        ...coords(w),
        yaw: w.yaw,
        eye: cam.position.y - deck,
        seated: w.rest?.settled,
        door: w.canBoard,
        xy,
        label: c.night.saloon.cabinets.buttons.hit(c.duty, cam, ...xy)?.visit,
      };
    });
  const walk = async (key, t) => {
    await page.keyboard.down(key);
    await go(t);
    await page.keyboard.up(key);
  };
  const origin = await at();
  assert(origin.door);
  // Leave room for the lamp at the kerb.
  await walk('w', 0.76);
  await walk('a', (origin.u + 9.2) / 1.98);
  const waiting = await at();
  assert(Math.abs(waiting.u + 9.2) < 0.22);
  assert.equal(waiting.label, 'rink bench');
  await page.mouse.click(...waiting.xy);
  await go(0.62);
  assert((await at()).d > waiting.d + 0.43);
  await walk('d', 0.16);
  const halted = await at();
  await go(0.62);
  assert(Math.abs((await at()).d - halted.d) < 0.01, 'A manual step always wins');
  await page.mouse.click(...(await at()).xy);
  const trip = await page.evaluate(async () => {
    const w = waypoint.city.duty.foot.walk;
    const { coords } = await import('/src/album/worlds/post/grounds.ts');
    let clearance = 0,
      speed = 0,
      turn = 0,
      bump = 0;
    for (let i = 0; i < 570; i++) {
      const { x, y, z, yaw } = w;
      waypoint.run(1 / 60);
      const { u, d } = coords(w);
      if (Math.abs(d - 7.83) < 0.3) clearance = Math.max(clearance, Math.abs(u + 9.2));
      speed = Math.max(speed, Math.hypot(x - w.x, z - w.z) * 60);
      turn = Math.max(turn, 60 * Math.abs(Math.atan2(Math.sin(yaw - w.yaw), Math.cos(yaw - w.yaw))));
      bump = Math.max(bump, Math.abs(w.y - y));
      if (w.rest?.settled) break;
    }
    return { clearance, speed, turn, bump };
  });
  await go(0.85);
  const sat = await at();
  assert.ok(sat.seated && Math.sin(sat.yaw) > 0.988 && sat.eye > 1.1 && sat.eye < 1.3, JSON.stringify(sat));
  assert(
    trip.clearance > 1.66 && trip.speed < 3.19 && trip.turn < 4.83 && trip.bump < 0.016,
    JSON.stringify(trip),
  );
  await page.keyboard.press('b');
  await go(21);
  const end = await at();
  assert(!end.seated && end.door, 'The same path brings us back to the waiting coach');
  const edges = await page.evaluate(async () => {
    const { BladeSound } = await import('/src/voyage/blades.ts');
    const sample = 48000,
      context = new OfflineAudioContext(2, 3 * sample, sample);
    const f = new BladeSound(context, context.destination);
    const cue = (time, pan, weight = 1) =>
      context.suspend(time).then(() => {
        if (pan == null) f.skim(undefined);
        else f.skim({ pan, amount: 0.91, pressure: 0.82 }, weight);
        return context.resume();
      });
    const steps = [cue(0.25, -0.85), cue(0.81, 0.85), cue(1.39, 0.85, 0.23), cue(1.93, null), cue(2.61, null)];
    const wave = await context.startRendering();
    await Promise.all(steps);
    const energy = (channel, time) => {
      const q = wave.getChannelData(channel);
      let v = 0;
      const n = sample * 0.22;
      for (let i = 0; i < n; i++) v += q[Math.round(sample * time) + i] ** 2;
      return Math.sqrt(v / n);
    };
    return {
      left: energy(0, 0.48),
      off: energy(1, 0.48),
      right: energy(1, 1.04),
      speech: energy(1, 1.6),
      zero: energy(1, 2.72),
      live: f.live,
    };
  });
  assert(edges.left > 0.001 && edges.left < 0.01 && edges.off < edges.left * 0.25, JSON.stringify(edges));
  assert(edges.right > edges.off * 3 && edges.speech < edges.right * 0.29);
  assert(!edges.live && edges.zero < 1e-6);
  console.log({ edges, trip, seatHeight: sat.eye, door: end.door });
});
