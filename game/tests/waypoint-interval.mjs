// A lost window focus in the long aisle must never snap a player to
// the wheel, restart a record or swap in the storybook passenger.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(
  async page => {
    const frame = seconds =>
      page.evaluate(t => {
        waypoint.run(t);
        waypoint.draw();
      }, seconds);
    await frame(0.05);
    await page.locator('.wp-play').click();
    await page.evaluate(() => waypoint.city.night.conductor.ready);
    await frame(0.7);
    await page.keyboard.down('w');
    await frame(4);
    await page.keyboard.up('w');
    await frame(0.5);
    const state = () =>
      page.evaluate(() => {
        const { city, journey } = waypoint;
        return {
          aisle: !!journey.arcade,
          paused: journey.paused,
          track: city.night.frame?.number,
          role: city.duty.relief.position,
          d: journey.arcade?.trail.metres,
        };
      });
    const before = await state();
    assert(before.aisle && before.track);
    await page.evaluate(() => dispatchEvent(new Event('blur')));
    const card = page.locator('.tea-break:visible');
    await card.waitFor();
    const paused = await state();
    const text = await card.innerText();
    const url = await card.locator('img').getAttribute('src');
    assert(paused.aisle && paused.paused && paused.d === before.d);
    await card.locator('img').evaluate(photo => photo.decode());
    assert.equal(await card.locator('figcaption b').textContent(), 'A2');
    assert.equal(await card.locator('figcaption span').textContent(), 'Calendar Road');
    const screen = page.viewportSize();
    for (const [width, height] of [
      [530, 375],
      [390, 844],
      [844, 390],
      [340, 665],
      [1275, 786],
    ]) {
      await page.setViewportSize({ width, height });
      await frame(0.02);
      const fits = await card.evaluate(pane => {
        const code = pane.querySelector('figcaption b');
        const range = new Range();
        range.selectNodeContents(code);
        return (
          range.getClientRects().length === 1 &&
          pane.scrollWidth <= pane.clientWidth + 1 &&
          [...pane.querySelectorAll('button')].every(b => {
            const r = b.getBoundingClientRect();
            return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth;
          })
        );
      });
      assert(fits, 'Keep the jukebox code and all controls in view at ' + width + '×' + height);
    }
    await page.setViewportSize(screen);
    const again = card.locator('[data-do=resume]');
    assert(await again.evaluate(n => n === document.activeElement));
    await again.click();
    await frame(0.1);
    assert.equal((await state()).track, before.track);
    await page.evaluate(() => dispatchEvent(new Event('blur')));
    await card.waitFor();
    await card.locator('[data-do=back-cab]').click();
    await frame(0.15);
    const leaving = await state();
    console.log('Before, paused, leaving', before, paused, leaving, text, url?.slice(-36));
    assert(
      leaving.aisle && !leaving.paused && Math.abs(before.d - leaving.d) < 1,
      'Back to cab must walk the player around the bend',
    );
    assert.equal(leaving.track, before.track);
    assert.doesNotMatch(text, /Stop 01|Gifts, tickets/i);
    assert.equal(url, './Views/' + String(before.track).padStart(3, '0') + '.webp');
    await page.evaluate(() => {
      waypoint.run(42, () => !waypoint.journey.arcade && waypoint.city.duty.relief.position === 'wheel');
      waypoint.draw();
    });
    const cab = await state();
    assert.equal(cab.role, 'wheel');
    assert(!cab.aisle);
    assert.equal(cab.track, before.track);
    console.log('Window focus, matching destination photo, walking return and one unbroken recording.');
  },
  {},
  false,
  false,
);
