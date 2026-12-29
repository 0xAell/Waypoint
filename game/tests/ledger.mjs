import assert from 'node:assert/strict';

// This is a new run in the disposable browser context. Test each item at the
// centre of its actual button, including short landscape viewports that only
// show a small slice of the page at a time.
export async function ledger(page, prepare, url, layouts) {
  const old = page.viewportSize();
  await page.evaluate(() => localStorage.clear());
  await prepare(page, url);
  await page.evaluate(() => {
    act('walk');
    act('book');
    act('tab:1');
  });
  assert.equal(await page.locator('.kept-item:enabled').count(), 3);
  assert.equal(await page.locator('.file-jump').count(), 5);
  assert.ok(
    await page
      .locator('#file-stamps')
      .innerText()
      .then((s) => s.includes('0 / 3')),
  );
  await page.locator('[data-do="tab:2"]').tap();
  assert.equal(await page.locator('.fare-slip button').count(), 3);
  assert.equal(await page.locator('.fare-slip.unissued').count(), 6);

  const exercise = async (label, required) => {
    let hit = 0;
    for (const [width, height] of layouts) {
      await page.setViewportSize({ width, height });
      const result = await page.evaluate(async () => {
        const tested = [];
        const errors = [];
        await document.fonts.ready;
        for (const tab of [1, 2]) {
          act('tab:' + tab);
          const pane = document.querySelector('.pages');
          await new Promise(requestAnimationFrame);
          if (pane.scrollWidth > pane.clientWidth + 1) errors.push('Overlong page ' + tab);
          for (const button of pane.querySelectorAll('button:not(:disabled)')) {
            if (button.hidden || !button.getClientRects().length) continue;
            button.scrollIntoView({ block: 'center', behavior: 'instant' });
            const { x, y, width, height } = button.getBoundingClientRect();
            if (document.elementFromPoint(x + width / 2, y + height / 2)?.closest('button') !== button)
              errors.push('Missed ' + button.dataset.do);
            if (button.scrollWidth > button.clientWidth + 2) errors.push('Overflow ' + button.dataset.do);
            tested.push(button.dataset.do);
          }
        }
        return { errors, tested };
      });
      assert.deepEqual(result.errors, [], label + ' layout ' + width + '×' + height + ' ' + result.errors.join(', '));
      assert.deepEqual(
        required.filter((code) => !result.tested.includes(code)),
        [],
        label + ' missing controls at ' + width + '×' + height,
      );
      hit += result.tested.length;
    }
    return hit;
  };
  const basics = [
    'leaf:stamps',
    'leaf:gifts',
    'leaf:photos',
    'leaf:uniform',
    'leaf:futures',
    'leaf:top',
    'tab:0',
    'printer',
  ];
  const early = await exercise('New book', [...basics, 'go:0', 'go:1', 'go:2', 'note:0', 'note:1', 'note:2']);
  await page.evaluate(() => {
    for (let i = 0; i < 3; i++) {
      for (let n = i * 3; n < i * 3 + 3; n++) j.pass.complete(n);
      j.pass.repack(i, 3);
      j.arrive(3);
    }
    j.pass.complete(9);
    for (let i = 0; i < 3; i++) j.pass.deliver(i, 11 + i);
    for (let i = 0; i < 9; i++) j.pass.notes.add(i);
    j.pass.ending('land');
    act('book');
    act('tab:1');
  });
  assert.equal(await page.locator('.uniform-tray .earned').count(), 2);
  assert.equal(await page.locator('.elected').count(), 1);
  assert.equal(await page.locator('.display-piece').count(), 10);
  assert.equal(await page.locator('.letter-tray .posted').count(), 3);
  assert.equal(await page.locator('.kept-item:enabled').count(), 10);
  const artworks = await page.evaluate(async () => {
    const src = getComputedStyle(document.querySelector('.display-piece')).backgroundImage;
    const image = new Image();
    image.src = src.slice(5, -2);
    await image.decode();
    const offsets = new Set(
      [...document.querySelectorAll('.display-piece')].map((n) => getComputedStyle(n).backgroundPosition),
    );
    return [image.width, image.height, offsets.size];
  });
  assert.deepEqual(artworks, [1280, 512, 10]);
  const late = await exercise('Completed book', [
    ...basics,
    'leaf:mail',
    'repeat:0',
    'repeat:1',
    'repeat:2',
    ...Array.from({ length: 10 }, (_, i) => 'gift:' + i),
    'photos',
    'go:5',
    'air',
    'flight:0',
    'flight:1',
    'flight:2',
    'go:9',
  ]);
  assert.equal(await page.locator('.fare-slip.found').count(), 9);
  await page.locator('[data-do="tab:1"]').tap();
  for (const key of ['gifts', 'photos', 'mail', 'uniform', 'futures', 'stamps']) {
    await page.locator('[data-do="leaf:' + key + '"]').tap();
    assert.equal(await page.evaluate(() => document.activeElement.id), 'file-' + key);
    assert.ok(
      await page.locator('#file-' + key).evaluate((el) => {
        const frame = el.closest('.pages').getBoundingClientRect();
        const rect = el.getBoundingClientRect();
        return rect.top >= frame.top - 1 && rect.bottom <= frame.bottom + 1;
      }),
    );
  }
  await page.locator('[data-do="leaf:top"]').tap();
  assert.equal(await page.evaluate(() => document.querySelector('.pages').scrollTop), 0);
  await page.locator('[data-do="gift:9"]').tap();
  assert.equal(await page.evaluate(() => j.pocket?.index), 9);
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.activeElement.dataset.do), 'gift:9');
  await page.setViewportSize(old);
  console.log(
    'Journal ·',
    early + late,
    'active targets ·',
    layouts.length,
    'sizes · route stamps, tickets, illustrated gifts, letters and focus return',
  );
}
