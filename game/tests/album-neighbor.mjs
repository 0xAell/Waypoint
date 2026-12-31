// Directly verify that the player can share a bench, face the passenger,
// follow the handheld prop, return to the TV, then stand without a restart.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { shift } from './through-harness.mjs';
import { mount } from './album-soundstage.mjs';
const folder = process.env.WAYPOINT_ALBUM_EVIDENCE;
if (folder) await mkdir(folder, { recursive: true });
const cast = { 1: 42, 5: 50, 68: 50, 75: 41, 101: 191, 117: 109, 119: 20, 98: 105.14, 105: 93.61, 109: 95.61 };
for (const s of process.argv.slice(2)) {
  const [n, at] = s.split(':').map(Number);
  cast[n] = at;
}
const errors = [];
await shift(async (page, url) => {
  await mount(page);
  await page.goto(url + '&visitor=1', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.waypoint);
  const failures = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const shot = async (n, kind) => {
    if (!folder) return;
    await page.screenshot({
      path: resolve(folder, String(n).padStart(3, '0') + '-' + kind + '.png'),
      animations: 'disabled',
    });
  };
  for (const [number, target] of Object.entries(cast)) {
    const name = await page.evaluate(
      async ({ n, target }) => {
        const { city: c, run, draw } = waypoint;
        if (c.active) c.quit();
        if (c.night.shelf.open) c.night.shelf.hide();
        c.night.board({ route: 0, sky: 2, role: 'seat', mode: 'once', number: n, from: 0 });
        const night = c.night;
        await night.conductor.ready;
        run(23);
        night.conductor.seek(target - 1.82);
        run(0.2);
        draw();
        return night.saloon.neighbor?.name ?? '';
      },
      { n: Number(number), target },
    );
    if (!name) {
      failures.push([number, 'seatmate']);
      await shot(number, 'seat');
      continue;
    }
    // Normal play leaves the words on the TV. Opt in to additional
    // subtitles for the portrait and the close-up being measured here.
    if (!await page.evaluate(()=>waypoint.city.night.rail.extraLyrics)) {
      assert(await page.locator('.nr-copy').isHidden(),'Floating lyrics off by default');
      for(const key of ['menu','scope','lines'])await page.locator('[data-night="'+key+'"]').click({timeout:3000});
    }
    const look = async (key, duration) => {
      const action = page.locator('[data-night="' + key + '"]');
      const look=page.locator('[data-night="look"]');
      if(!await look.isVisible())await page.locator('[data-night="menu"]').click();
      if(!await action.isVisible())await look.click({timeout:3000});
      await action.click({timeout:3000});
      return page.evaluate(
        ({ duration }) => {
          const { city: c, run, draw } = waypoint;
          const n = c.night,
            d = c.duty,
            g = n.saloon.neighbor,
            foot = d.foot;
          const start = n.frame.time;
          let max = 0,
            lens = 0;
          for (let i = 0; i < duration * 60; i++) {
            const yaw = foot.yaw,
              tilt = foot.pitch,
              fov = foot.passengerFov(73);
            run(1 / 60);
            max = Math.max(max, Math.hypot(foot.yaw - yaw, foot.pitch - tilt));
            lens = Math.max(lens, Math.abs(fov - foot.passengerFov(73)));
          }
          draw();
          const screen = (o) =>
            o.getWorldPosition(o.position.clone()).project(c.street.camera).toArray().slice(0, 2);
          const line = document.querySelector('.nr-copy');
          return {
            face: screen(g.face),
            prop: screen(g.item),
            clock: n.frame.time - start,
            who: n.saloon.looking,
            max,
            lens,
            off: line.hidden === !!n.frame.cue,
          };
        },
        { duration },
      );
    };
    const person = await look('guest', 2.37);
    await shot(number, 'guest');
    const object = await look('guest', 1.67);
    await shot(number, 'detail');
    for (const pose of [person, object]) {
      if (pose.max > 0.061 || pose.lens > 3 || pose.off || !Number.isFinite(pose.lens))
        failures.push([number, 'motion', pose]);
    }
    if (
      person.who !== 'guest' ||
      object.who !== 'detail' ||
      Math.abs(person.clock - 2.37) > 0.032 ||
      Math.abs(object.clock - 1.67) > 0.032
    )
      failures.push([number, 'playback', person.who, object.who]);
    if (
      person.face.some((x) => !Number.isFinite(x) || Math.abs(x) > 0.72) ||
      object.prop.some((x) => !Number.isFinite(x) || Math.abs(x) > 0.55)
    )
      failures.push([number, 'projection', person.face, object.prop]);
    const tv = await look('screen', 2.7);
    assert.equal(tv.who, 'screen');
    const turned = await look('guest', 2.4);
    assert.equal(turned.who, 'guest');
    const state = await page.evaluate(() => {
      const { city: c, run, draw } = waypoint,
        p = c.night.conductor;
      p.seek(p.frame.duration - 0.6);
      run(1.7);
      draw();
      return {
        seated: c.night.saloon.seated,
        inTown: p.inTown,
        time: c.night.frame?.time,
        look: c.night.saloon.looking,
      };
    });
    if (!state.seated || !state.inTown) failures.push([number, 'ending', state]);
    console.log(
      number,
      name,
      person.face.map((x) => x.toFixed(3)),
      object.prop.map((x) => x.toFixed(3)),
      'max turn',
      Math.max(person.max, object.max, tv.max).toFixed(4),
      'lens',
      Math.max(person.lens, object.lens, tv.lens).toFixed(3),
      state.look,
    );
  }
  console.log('Findings', JSON.stringify(failures));
  if (!process.env.WAYPOINT_OBSERVE) assert.deepEqual(failures, []);
  assert.deepEqual(errors, []);
});
