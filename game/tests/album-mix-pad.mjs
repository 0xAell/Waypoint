// The new mix window sits over the album. The seat and clock are held
// until both dialogs have been dismissed. No DOM activation in this test.
import { studio } from '../scripts/album/studio.mjs';
import { connect } from './gamepad.mjs';
for (const [width, height] of [
  [1344, 756],
  [640, 384],
]) {
  await studio(width, height, async (page) => {
    await connect(page);
    await page.evaluate(async () => {
      Object.assign(window, { g: waypoint.game, j: waypoint.journey });
      await film.board({ record: 117, at: 25, seed: 4 });
      const c = waypoint.city,
        n = c.night;
      c.view = 3;
      c.showConsole();
      waypoint.run(0.15);
      sample();
      tap(10);
      seek('.night-rail [data-night=shelf]');
      tap(0);
      const mix = () => document.querySelector('dialog.night-mix[open]');
      seek('.night-shelf [data-night=mix]');
      tap(0);
      check(!c.live && mix() && waypoint.controller.panel().scope === mix(), 'Focus on mix');
      const head = n.conductor.player.time;
      tap(3);
      check(document.activeElement?.hasAttribute('data-add'), 'Y to songs');
      seek('.night-mix [data-add="119"]');
      tap(0);
      check(document.activeElement.getAttribute('aria-pressed') === 'true', 'Added first song');
      seek('.night-mix [data-add="109"]');
      tap(0);
      tap(2);
      check(document.activeElement?.dataset.mix === 'down', 'X to running order');
      tap(0);
      check(mix().querySelector('[data-pos]').dataset.song === '109', 'Move first song down');
      tap(1);
      check(!mix() && n.shelf.open && !c.live, 'Back to shelf');
      seek('.night-shelf [data-night=mix]');
      tap(0);
      check(!mix().querySelector('[data-pos]'), 'Cancel preserves original order');
      tap(3);
      seek('.night-mix [data-add="119"]');
      tap(0);
      tap(2);
      seek('.night-mix [data-mix=gap]');
      const gap = document.activeElement.value;
      tap(15);
      check(gap !== document.activeElement.value, 'Longer city break');
      seek('.night-mix [data-mix=apply]');
      tap(0);
      check(!mix() && !n.shelf.open && c.live, 'Back in passenger seat');
      check(n.conductor.queue.next === 119 && n.conductor.queue.rest() === 60, 'Order changed');
      check(n.conductor.player.time === head, 'Playhead unchanged');
      waypoint.run(0.4);
      check(
        n.frame.time > head && n.saloon.seated && n.frame.number === 117,
        'Still seated for the rest of Calendar Road',
      );
    });
    console.log(width, 'Controller · both panels, queue, reorder, cancel, spacing, apply and seat');
  });
}
