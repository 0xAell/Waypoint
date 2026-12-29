import { shift } from './through-harness.mjs';
import { mount } from './album-soundstage.mjs';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
const dest = process.env.WAYPOINT_ALBUM_EVIDENCE;
if (dest) await mkdir(dest, { recursive: true });
await shift(async (page, url) => {
  await mount(page);
  await page.goto(url + '&night=1#songs/7', { waitUntil: 'domcontentloaded' });
  await page.locator('.night-shelf[open]').waitFor();
  await page.locator('[data-night=mode]').selectOption('tour');
  await page.locator('[data-record="7"]').click();
  await page.locator('[data-night=seat]').click();
  await page.waitForFunction(() => waypoint.city.night.conductor);
  const snap = async (name) => {
    if (dest) await page.screenshot({ path: resolve(dest, name + '.png') });
  };
  const step = async (time, move) => {
    return await page.evaluate(
      async ({ time, move }) => {
        const night = waypoint.city.night;
        const p = night.conductor;
        await p.ready;
        if (move === 'finish') p.seek(p.frame.duration - 0.2);
        if (move === 'read') night.saloon.look('screen');
        if (move === 'pause') p.pause();
        if (move === 'play') p.play();
        waypoint.run(time);
        waypoint.draw();
        return {
          n: p.frame?.number,
          preview: p.frame?.preview,
          board: p.intervalBoard,
          city: !waypoint.city.duty.voyage.landscape.substituted,
          order: p.queue.mode,
          visited: p.sleeve.visits.size,
          seat: night.saloon.seated,
          tag: night.saloon.cabinets.tv.prior.split('\t')[0],
          revision: night.saloon.cabinets.tv.texture.version,
        };
      },
      { time, move },
    );
  };
  const first = await step(25);
  assert.equal(first.n, 7);
  assert.equal(first.order, 'tour');
  assert.equal(first.seat, true);
  assert.equal(first.preview, !process.env.WAYPOINT_ALBUM_DISK);
  await step(1, 'finish');
  const board = await step(3, 'read');
  assert.equal(board.tag, 'city');
  assert.equal(board.city, true);
  assert.equal(board.board.number, 8);
  await snap('interval');
  const held = await step(2, 'pause');
  assert.equal(held.board.paused, true);
  await snap('paused');
  const same = await step(0.1);
  assert.deepEqual(held.board, same.board);
  assert.equal(held.revision, same.revision);
  await step(20, 'play');
  const handover = await step(11);
  assert.equal(handover.n, 8);
  assert.equal(handover.city, false);
  assert.equal(handover.preview, true);
  await snap('scenic');
  const after = await step(2, 'finish');
  assert.equal(after.board.number, 9);
  assert.equal(after.board.scenery, !process.env.WAYPOINT_ALBUM_DISK);
  assert.equal(after.city, true);
  await snap('next');
  await step(19);
  const third = await step(14);
  assert.equal(third.n, 9);
  assert.equal(third.preview, !process.env.WAYPOINT_ALBUM_DISK);
  assert.equal(third.seat, true);
  assert.equal(third.city, false);
  await snap('sound');
  console.log('Pass · 7 → local → 8 → local → 9, paused signs, order, seat and availability');
});
