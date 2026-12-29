// The living-room route. Use the same Pad.sample, binding and DOM as
// gameplay. No commands or element.click() calls to advance the case.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { studio } from '../scripts/album/studio.mjs';
import { connect } from './gamepad.mjs';
const out = process.env.WAYPOINT_ALBUM_EVIDENCE;
if (out) await mkdir(out, { recursive: true });
await studio(1344, 756, async (page) => {
  await connect(page);
  const print = async (key) => {
    if (out) await page.screenshot({ path: out + '/' + key + '.jpg', quality: 91 });
  };
  await page.evaluate(async () => {
    await film.board({ record: 117, at: 25, seed: 4 });
    const c = waypoint.city;
    c.view = 3;
    c.showConsole();
    Object.assign(window, {
      g: waypoint.game,
      j: waypoint.journey,
      n: c.night,
      c,
      where: () => document.activeElement.dataset.night,
    });
    waypoint.run(0.13);
    c.night.rail.seenMove = -1e6;
    waypoint.run(0.13);
    check(c.night.rail.node.classList.contains('nr-dim'), 'Rail should be sleeping');
    sample();
    tap(10);
    check(
      !c.night.rail.node.classList.contains('nr-dim') && where() === 'auto',
      'Click the left stick to reveal the viewing controls',
    );
  });
  await print('lift');
  await page.evaluate(() => {
    tap(15);
    tap(15);
    check(where() === 'screen', 'D-pad should reach TV');
    tap(0);
    waypoint.run(0.16);
    check(n.saloon.looking === 'screen' && n.saloon.seated, 'Watch TV without standing');
    seek('.night-rail [data-night="window"]');
    tap(0);
    waypoint.run(0.15);
    check(n.saloon.looking === 'window', 'Look outside');
    seek('.night-rail [data-night="guest"]');
    tap(0);
    waypoint.run(0.15);
    check(n.saloon.looking === 'guest', 'See the guest');
    tap(0);
    waypoint.run(0.15);
    check(n.saloon.looking === 'detail', 'Look closer');
    seek('.night-rail [data-night="scope"]');
    tap(0);
    waypoint.run(0.16);
    check(document.activeElement.matches('.nr-listen input'), 'Focus the live scrubber');
    const t = n.frame.time;
    tap(15);
    waypoint.run(0.13);
    check(n.frame.time >= t + 4.89 && n.frame.time < t + 5.4 && !n.conductor.paused, 'Step five seconds');
    tap(14);
    waypoint.run(0.13);
    check(n.frame.time >= t && n.frame.time < t + 0.6, 'Return five seconds');
    seek('.night-rail [data-night="levels"]');
    tap(0);
    check(document.activeElement?.dataset?.levelRide === 'song', 'A opens the two listening faders');
    const when = n.frame.time;
    tap(14);
    tap(14);
    check(document.activeElement.value === '90', 'Lower recording');
    tap(13);
    tap(15);
    check(
      document.activeElement.dataset.levelRide === 'street' && document.activeElement.value === '25',
      'Bring up street',
    );
    tap(1);
    check(where() === 'levels' && n.rail.extra, 'Back keeps open the main transport');
    tap(0);
    check(document.activeElement.value === '90', 'Keep edited level');
    seek('.night-rail [data-night="neutral"]');
    tap(0);
    check(document.querySelector('[data-level-ride="song"]').value === '100', 'Restore listening settings');
    tap(1);
    waypoint.run(0.17);
    check(
      n.frame.time > when && n.frame.time < when + 0.5 && !n.conductor.paused,
      'No pause or seek from balance controls',
    );
    seek('.night-rail [data-night="book"]');
    tap(0);
    check(where() === 'sing', 'Songbook starts on transport');
    tap(0);
    waypoint.run(0.12);
    check(n.conductor.paused, 'Hold from songbook');
    tap(12);
    check(where() === 'verse', 'Up finds the English line');
    const index = Number(document.activeElement.dataset.line);
    tap(13);
    check(Number(document.activeElement.dataset.line) === index + 1, 'Browse without seeking');
    tap(0);
    waypoint.run(0.11);
    check(
      n.conductor.paused && n.frame.cue?.text === document.activeElement.querySelector('.nb-words').textContent,
      'A selects that line',
    );
    tap(1);
    check(where() === 'book' && n.rail.extra, 'Back restores transport');
    seek('.night-rail [data-night="book"]');
    tap(0);
    tap(0);
    waypoint.run(0.12);
    check(!n.conductor.paused, 'Resume in the songbook');
    tap(1);
    seek('.night-rail [data-night="lines"]');
    tap(0);
    waypoint.run(0.14);
    check(document.activeElement.getAttribute('aria-pressed') === 'true', 'Set captions to always visible');
    tap(1);
    check(where() === 'scope' && !n.rail.extra, 'Back closes playback controls only');
    seek('.night-rail [data-night="play"]');
    tap(0);
    waypoint.run(0.13);
    check(n.conductor.paused, 'Hold the record');
    tap(0);
    waypoint.run(0.13);
    check(!n.conductor.paused, 'Continue');
    seek('.night-rail [data-night="shelf"]');
    tap(0);
    check(n.shelf.open && !c.live, 'Pick a record');
    tap(2);
    check(document.activeElement.dataset.record === '117', 'X focuses the selected song');
    tap(3);
    check(where() === 'set', 'Y focuses the set selector');
    tap(15);
    check(document.activeElement.value === '0', 'D-pad right moves from the whole album to first set');
    tap(14);
    check(document.activeElement.value === '-1', 'D-pad left returns to all');
    tap(2);
    tap(2);
    check(where() === 'seat', 'X moves from the selected title to a seat');
    tap(4);
    tap(4);
    check(where() === 'mode', 'Choose order');
    const before = document.activeElement.value;
    tap(15);
    check(before !== document.activeElement.value, 'Controller can change order');
  });
  await print('choose');
  await page.evaluate(() => {
    tap(1);
    waypoint.run(0.08);
    check(
      c.live && n.saloon.seated && !n.rail.node.contains(document.activeElement),
      'Back to an unobstructed window',
    );
    tap(10);
    seek('.night-rail [data-night="walk"]');
    tap(0);
    waypoint.run(0.14);
    check(n.returnWalk.active && !n.rail.node.contains(document.activeElement), 'Start walking');
    waypoint.run(8);
    check(!waypoint.input.onFoot, 'At the wheel');
    tap(10);
    check(where() === 'shelf', 'From wheel, start on the record');
    const index = c.duty.index;
    sample({ 6: 0.91, 7: 0.11 }, [0.58, 0, 0, 0]);
    check(waypoint.input.stick.back > 0.8 && waypoint.input.stick.steer < -0.26, 'Pedal and steering stay live');
    sample();
    tap(1);
    check(
      !waypoint.input.onFoot && c.duty.index === index && !n.rail.node.contains(document.activeElement),
      'Exit focus without leaving the wheel',
    );
    tap(1);
    waypoint.run(0.21);
    check(waypoint.input.onFoot, 'B without focus still stands');
    tap(10);
    check(where() === 'switch', 'Standing focus starts at Window');
    tap(0);
    waypoint.run(7);
    check(n.saloon.seated, 'Choose a seat');
  });
  await print('seated');
  await page.keyboard.press('Tab');
  assert.ok(
    await page.evaluate(() => n.rail.node.contains(document.activeElement)),
    'Tab reaches the passenger controls',
  );
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await page.evaluate(() => waypoint.run(0.1));
  assert.equal(await page.evaluate(() => n.saloon.looking), 'film');
  await page.keyboard.press('Escape');
  assert.ok(
    await page.evaluate(() => c.live && n.saloon.seated && !n.rail.node.contains(document.activeElement)),
    'Escape releases focus, stays on the bus',
  );
  await page.keyboard.press('Shift+KeyB');
  await page.evaluate(() => waypoint.run(0.3));
  assert.ok(await page.evaluate(() => n.returnWalk.active));
  await page.keyboard.press('KeyB');
  assert.ok(await page.evaluate(() => c.duty.relief.position === 'wheel' && !n.returnWalk.active));
  console.log('Remote, clock, playback controls, guest, ticket selector, steering, aisle and keyboard passed');
});
