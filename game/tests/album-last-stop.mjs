// Register a real duty, board the album from an ordinary chair and give the
// passenger a way to continue without losing their score or changing coaches.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { studio } from '../scripts/album/studio.mjs';
const out = process.env.WAYPOINT_ALBUM_EVIDENCE;
if (out) await mkdir(out, { recursive: true });
await studio(1344, 770, async (page) => {
  const shot = async (name) => out && page.screenshot({ path: out + '/' + name + '.jpg', quality: 92 });
  const step = async (seconds) =>
    page.evaluate((t) => {
      waypoint.run(t);
      waypoint.draw();
      const c = waypoint.city,
        d = c.duty;
      return [c.live, d.index, d.status, d.circuits, c.night.saloon?.looking, d.foot.sitting];
    }, seconds);
  const normal = async (front) => {
    const s = await page.evaluate(async (front) => {
      await film.board({ line: 0, sky: 2, ticket: 'local', seed: 29, at: 0.2 });
      const c = waypoint.city,
        d = c.duty;
      c.minimal = false;
      c.view = 3;
      waypoint.run(0.1);
      if (!d.relief.operating) c.act('bags');
      if (front) {
        d.foot.standing = -2.76;
        d.foot.angle = 0;
        d.foot.path = 0;
        d.foot.use('doors', waypoint.input);
      } else d.foot.window(1);
      waypoint.run(0.7);
      waypoint.draw();
      const chair = d.foot.passengerSeat;
      window.pinned = [d, d.coach, d.bus, d.time, d.seed, c.log.length, chair];
      return {
        seat: !!chair,
        z: chair?.z,
        state: [front, d.index, d.status, d.relief.position, d.foot.prompt, d.foot.path, c.live],
      };
    }, front);
    assert(s.seat, JSON.stringify(s));
    if (front) assert(s.z < -2.4, 'Use the very first chair');
    // The public ride selects records only at the jukebox. Attach the
    // same conductor to an already dispatched duty via the studio fixture.
    await page.evaluate(async () => {
      const n=waypoint.city.night;
      n.board({route:0,sky:2,role:'seat',number:119,mode:'all',from:0},true);
      await n.conductor.ready;
    });
    const active = await step(9);
    console.log('Borrowed chair', s, active);
    assert.equal(active[4], 'auto', 'Enter guided view even from a manual chair');
    assert(active[5]);
    const chairs = await page.evaluate(() => {
      const d = waypoint.city.duty,
        f = d.foot;
      return {
        unchanged: f.passengerSeat === pinned[6],
        count: d.model.seats.filter((s) => s.visitor).length,
        z: f.passengerSeat.z,
      };
    });
    assert.equal(chairs.count, 1);
    assert.equal(chairs.unchanged, !front);
    assert(chairs.z > -2.4);
    await shot(front ? 'changed-row' : 'same-row');
    assert(!(await page.locator('[data-night="stay"]').isVisible()));
  };
  await normal(false);
  await normal(true);
  const controls=page.locator('.night-rail');
  for(const action of ['menu','look','screen']){
    await controls.locator('[data-night="'+action+'"]').click({timeout:3600});
    await step(.07);
  }
  assert.equal((await step(3))[4], 'screen');
  // Use the real clock and actual bus controls, update simulation ahead of the renderer.
  const here = await page.evaluate(async () => {
    const c = waypoint.city,
      d = c.duty,
      p = c.night.conductor;
    for (let j = 0; j < 520 && !(d.index === d.stages && d.relief.atDoor(d)); j++) {
      if (p.waiting) await p.ready;
      waypoint.run(2);
    }
    if (p.waiting) await p.ready;
    waypoint.run(6);
    waypoint.draw();
    return [
      d.index,
      d.stages,
      d.status,
      d.parked,
      d.circulate,
      d === pinned[0],
      c.log.length === pinned[5],
      p.frame?.number ?? null,
    ];
  });
  console.log('Last stop', here);
  assert.equal(here[0], here[1]);
  assert.deepEqual(here.slice(2, 7), ['loading', true, false, true, true]);
  const button = page.locator('.night-rail [data-night="stay"]');
  assert(await button.isVisible(), 'Offer the next circuit');
  await shot('last-stop');
  // A late exit must take precedence over an extension.
  const exit = await page.evaluate(() => {
    const d = waypoint.city.duty;
    d.relief.exitRequested = true;
    const ok = d.stayAboard();
    d.relief.exitRequested = false;
    return ok;
  });
  assert.equal(exit, false);
  if (process.env.WAYPOINT_TERMINAL_END) {
    for (const [width, height] of [
      [1440, 900],
      [1041, 620],
      [850, 580],
      [677, 370],
      [402, 810],
      [320, 568],
    ]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))),
      );
      await step(0.1);
      const ok = await page.locator('.nr-return').evaluate((el) => {
        const r = el.getBoundingClientRect();
        return (
          r.top > 0 &&
          r.left >= 0 &&
          r.right <= innerWidth &&
          [...document.querySelectorAll('#manhattan :is(.ms-compass,.ms-utility)')].every((q) => {
            const c = q.getBoundingClientRect();
            return c.width === 0 || c.right < r.left || c.left > r.right || c.bottom < r.top;
          }) &&
          [...el.querySelectorAll('button')].every((b) => {
            const a = b.getBoundingClientRect();
            return b.contains(document.elementFromPoint(a.x + a.width / 2, a.y + a.height / 2));
          })
        );
      });
      assert(ok, 'Both choices remain reachable at ' + width);
      await shot('terminal-' + width);
    }
    await page.setViewportSize({ width: 1344, height: 770 });
    await step(0.1);
    await page.locator('.night-rail [data-night="signoff"]').click();
    await step(6);
    const ended = await page.evaluate(() => {
      const c = waypoint.city,
        d = c.duty;
      return [
        c.live,
        d.status,
        d.circuits,
        c.log.length === pinned[5] + 1,
        c.log[0]?.seed === pinned[4],
        c.night.library.log.mark?.number,
      ];
    });
    console.log('Signed off', ended);
    assert.deepEqual(ended.slice(0, 5), [false, 'finished', 0, true, true]);
    assert(ended[5] > 0);
    await shot('signed-off');
    return;
  }
  await button.click();
  const through = await page.evaluate(async () => {
    const c = waypoint.city,
      d = c.duty,
      p = c.night.conductor;
    const now = p.frame?.time;
    for (let j = 0; j < 25 && d.circuits === 0; j++) waypoint.run(0.5);
    waypoint.run(1);
    waypoint.draw();
    const card = c.log[0];
    return {
      same:
        c.live && c.duty === pinned[0] && d.coach === pinned[1] && d.bus === pinned[2] && c.night.conductor === p,
      chair: d.foot.sitting,
      live: d.circulate && d.active,
      loops: d.circuits,
      logged: c.log.length === pinned[5] + 1 && card.seed === pinned[4] && card.calls === d.stages + 1,
      saved: c.saved,
      clear: !localStorage.getItem('waypoint-relief-v1'),
      stamp: card?.calls,
      clock: now == null || p.frame?.time > now || p.rest > 0,
      first: d.index,
    };
  });
  console.log('After the turn', through);
  for (const k of ['same', 'chair', 'live', 'logged', 'clear', 'clock']) assert.equal(through[k], true, k);
  assert(!through.saved);
  assert.equal(through.loops, 1);
  assert(!(await button.isVisible()));
  await shot('second-circuit');
  const change = await step(28);
  assert(change[0] && change[3] === 1);
  console.log(
    'Passed • ordinary chair, front-row transfer, ordinary terminal, exit interlock, score and moving service',
  );
});
