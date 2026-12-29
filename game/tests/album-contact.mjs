// Use the ordinary viewfinder on a running album, through actual input.
// The album title belongs on the photograph, while the cab's route number
// and the simulation's clock remain a real Manhattan duty.
import { studio } from '../scripts/album/studio.mjs';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
const out = process.env.WAYPOINT_ALBUM_EVIDENCE;
if (out) await mkdir(out, { recursive: true });
await studio(1376, 860, async (page) => {
  const freeze = () =>
    page.evaluate(() => {
      const c = waypoint.city;
      return [c.duty.time, c.duty.s, c.night.frame.time, c.night.frame.number, c.night.saloon.looking];
    });
  const camera = (key) =>
    page
      .locator('[data-city="' + key + '"]:visible')
      .first()
      .click({ timeout: 3800 });
  const night = (key) =>
    page
      .locator('[data-night="' + key + '"]:visible')
      .first()
      .click({ timeout: 3800 });
  const snap = (name) =>
    out ? page.screenshot({ path: join(out, name + '.jpg'), type: 'jpeg', quality: 93 }) : null;
  const print = async (key, name) => {
    const transfer = page.waitForEvent('download', { timeout: 8000 });
    await camera(key);
    const file = await transfer;
    assert.match(file.suggestedFilename(), /\.jpg$/);
    if (out) await file.saveAs(join(out, name + '.jpg'));
  };
  for (const [i, [width, height, record, seat, view]] of [
    [1376, 860, 119, true, 'screen'],
    [820, 1024, 117, true, 'film'],
    [1376, 774, 5, false, 'wheel'],
    [390, 844, 2, true, 'window'],
    [844, 390, 94, true, 'window'],
  ].entries()) {
    await page.setViewportSize({ width, height });
    const origin = await page.evaluate(
      async ({ record, seat, view }) => {
        await film.board({ record, ride: seat, at: 16.8, sky: 2, line: 0, seed: 4 });
        const c = waypoint.city;
        c.minimal = false;
        c.view = 0;
        if (seat) c.night.command(view);
        waypoint.run(1.5);
        waypoint.draw();
        return { name: c.night.frame.destination, route: c.duty.line.code };
      },
      { record, seat, view },
    );
    const start = await freeze();
    await snap('01-' + record);
    if (i < 2) await page.keyboard.press('Slash');
    else {
      await night('scope');
      await night('shutter');
    }
    await page.waitForSelector('.tc-finder', { timeout: 5000 });
    const place = await page.locator('.tc-where span').textContent();
    await page.evaluate(() => {
      waypoint.run(5);
      waypoint.draw();
    });
    await snap('02-' + record);
    assert.equal(place, origin.name);
    assert.deepEqual(await freeze(), start);
    assert.equal(await page.locator('.night-rail:visible').count(), 0);
    await camera('expose');
    await page.waitForFunction((n) => waypoint.city.album.frames.length === n, i + 1, { timeout: 6500 });
    const ticket = await page.evaluate(() => {
      const { subject, record, at, detail, route } = waypoint.city.album.frames[0];
      return { subject, record, at, detail, route };
    });
    assert.equal(ticket.subject, origin.name);
    assert.equal(ticket.route, origin.route);
    assert.equal(ticket.record, record);
    assert.equal(ticket.at, Math.floor(start[2]));
    await camera('roll');
    await camera('print-0');
    await snap('03-' + record);
    await print('postcard', '04-' + record);
    await print('original', '05-' + record);
    await camera('roll');
    if (i === 4) await print('contact', '06-sheet');
    await page.keyboard.press('Slash');
    assert.equal(await page.evaluate(() => waypoint.city.live), true);
    assert.deepEqual(await freeze(), start);
    await page.evaluate(() => {
      waypoint.run(0.52);
      waypoint.draw();
    });
    assert((await freeze())[2] > start[2] + 0.42, 'record did not resume');
    console.log(record, width, height, 'saved postcard and clean view', ticket.detail);
  }
});
