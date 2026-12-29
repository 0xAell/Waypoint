// The book is a native dialog on top of the album, sometimes a pause on
// top of a driving shift. Back should always close exactly one layer.
import { studio } from '../scripts/album/studio.mjs';
import { connect } from './gamepad.mjs';
await studio(1100, 700, async (page) => {
  await connect(page);
  await page.evaluate(async () => {
    Object.assign(window, { g: waypoint.game, j: waypoint.journey });
    await film.board({ record: 117, at: 25 });
    const c = waypoint.city,
      n = c.night,
      sheet = () => document.querySelector('.night-shelf[open]'),
      book = () => document.querySelector('.night-tickets[open]');
    n.open();
    sample();
    check(sheet() && !c.live, 'Should pause on album');
    const time = n.conductor.player.time;
    const button = (k) => sheet().querySelector('[data-night="' + k + '"]');
    button('tickets').focus();
    tap(0);
    check(book() && !c.live, 'A opens ticket book');
    check(waypoint.controller.panel().scope === book(), 'Controller points to the wrong sheet');
    document.activeElement.blur();
    check(waypoint.controller.panel().scope === book(), 'Controller reached the album under an unfocused book');
    seek('[data-punch="119"]');
    tap(0);
    check(book().querySelector('[data-punch="119"]').ariaCurrent === 'true', 'Controller can choose a journey');
    seek('[data-stub="chart"]');
    tap(0);
    check(book() && !book().querySelector('.nt-folio').hidden, 'Controller reached the star chart');
    seek('[data-stopset="3"]');
    tap(0);
    check(book().querySelector('[data-punch="41"]').ariaCurrent === 'true', 'Pick next uncollected ticket');
    seek('[data-stub="chart"]');
    tap(0);
    tap(1);
    check(book()?.querySelector('.nt-folio').hidden && !c.live, 'B folds chart');
    tap(1);
    check(sheet() && !book() && !c.live, 'B backs up to album');
    button('more').focus();
    tap(0);
    check(!sheet().querySelector('.ns-files').hidden, 'A opens local records');
    tap(1);
    check(sheet() && sheet().querySelector('.ns-files').hidden, 'B backs up to shelf');
    check(Math.abs(n.conductor.player.time - time) < 0.025, 'Reading started the recording');
    tap(1);
    check(!book() && !sheet() && c.live, 'B continues the shift');
    waypoint.run(0.2);
    check(n.conductor.player.time > time + 0.1, 'Clock stays paused');
  });
  console.log('Gamepad returned from book, files, paused album and resumed recording');
});
