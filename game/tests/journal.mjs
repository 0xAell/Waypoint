import assert from 'node:assert/strict';

const sizes = [
  [1500, 900],
  [1280, 720],
  [1024, 768],
  [768, 1024],
  [820, 1180],
  [390, 844],
  [360, 640],
  [320, 568],
  [852, 393],
  [620, 320],
  [700, 545],
];

// Use the real save and component. Keep the album and the currently
// inspected keepsake available in the caller by restoring the viewport.
export async function journal(page) {
  const old = page.viewportSize();
  await page.evaluate(() => {
    if (!j.active) j.enter();
    if (j.paused) j.pause(false);
    act('walk');
    act('book');
  });
  const checks = [];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    const check = await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise(requestAnimationFrame);
      const pane = document.querySelector('.book-inner');
      const r = (sel) => pane.querySelector(sel).getBoundingClientRect();
      const focus = pane.querySelector('.pages');
      const map = r('.cartography');
      const markers = [...pane.querySelectorAll('.pin:not(.you)')];
      const first = r('[data-do="go:0"].pin');
      const last = r('[data-do="go:9"].pin');
      const clipped = [...pane.querySelectorAll('nav,footer,header,.pages,.atlas,.places,.walkto')]
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.tagName + '.' + el.className + ' ' + el.scrollWidth + '/' + el.clientWidth);
      const missed = [];
      for (const el of markers) {
        if (el.disabled) continue;
        const { left, top, width, height } = el.getBoundingClientRect();
        const hit = document.elementFromPoint(left + width / 2, top + height / 2)?.closest('button');
        if (hit !== el) missed.push(el.dataset.do);
      }
      return {
        within: map.top >= focus.getBoundingClientRect().top && map.bottom <= focus.getBoundingClientRect().bottom + 1,
        clipped,
        missed,
        north: last.top < first.top,
      };
    });
    checks.push([width, height, check]);
    assert.deepEqual(
      check,
      { within: true, clipped: [], missed: [], north: true },
      'Walking plan at ' + width + ' × ' + height + ' ' + JSON.stringify(check),
    );
  }
  await page.setViewportSize(old);
  const ticket = page.locator('.places [data-do="go:1"]');
  await ticket.focus();
  assert.match(await page.locator('.outing').innerText(), /Gus Reed/);
  assert.equal(await page.locator('.cartography .person.pointed').getAttribute('data-do'), 'go:1');
  assert.ok(await page.locator('.chalk-line').evaluate((el) => el.getTotalLength() > 0));
  await page.keyboard.press('Enter');
  await page.evaluate(() => {
    r(45, () => j.phase === 'talk');
    check(j.phase === 'talk' && j.world.focus === 1, 'Route from the directory did not reach Gus');
    act('walk');
    act('book');
  });
  await page.locator('.cartography [data-do="go:0"]').tap();
  await page.evaluate(() => {
    r(45, () => j.phase === 'talk');
    check(j.phase === 'talk' && j.world.focus === 0, 'Touch route did not reach the clock surgeon');
    act('walk');
  });
  console.log('Atlas ·', checks.length, 'layouts · orientation, pin targets, focus preview, keyboard and touch routes');
}
