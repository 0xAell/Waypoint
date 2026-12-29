import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

export async function stationery(page, checkButtons, layouts) {
  const press = (action) =>
    page
      .locator('.stationer [data-do="layout:' + action + '"]')
      .first()
      .tap();
  const ready = () => page.waitForSelector('.stock-exports button:not(:disabled)');
  const open = async () => {
    await page.locator('[data-do="stationery"]').tap();
    await ready();
  };
  const label = (key) => page.locator('[data-for="' + key + '"] strong').innerText();
  await page.evaluate(() => browse(12));
  await page.locator('.near [data-do="interact"]').tap();
  await page.evaluate(() => r(1.8));
  await open();
  assert.equal(await label('stamp'), 'Edie');
  await checkButtons(page, '.stationer', [...layouts, [645, 505], [480, 510], [1024, 588]]);
  await press('write');
  const pen = page.locator('#pen-text');
  await pen.fill('ha\n'.repeat(22));
  assert.equal(await page.locator('.in-ink [data-keep]').last().isDisabled(), true);
  await pen.fill('');
  await pen.pressSequentially('At last I have the window seat.');
  await pen.press('Enter');
  await pen.pressSequentially('E <3 P');
  await pen.press('ArrowLeft');
  assert.deepEqual(
    await pen.evaluate((el) => [document.activeElement === el, el.selectionStart === el.value.length - 1]),
    [true, true],
    'Caret keys must edit the note without moving to another button',
  );
  assert.equal(await page.evaluate(() => j.phase), 'stationery');
  assert.equal(await page.evaluate(() => j.paused), false);
  await checkButtons(page, '.in-ink', layouts);
  await press('apply');
  await ready();
  assert.equal(
    await page.locator('.paper-proof canvas').getAttribute('aria-label'),
    'At last I have the window seat.\nE <3 P',
  );
  const folded = async (action, w, h) => {
    const [download] = await Promise.all([page.waitForEvent('download'), press(action)]);
    const file = await readFile(await download.path());
    assert.deepEqual([...file.subarray(13, 18)], [1, 1, 44, 1, 44], '300 pixels per inch');
    assert.match(download.suggestedFilename(), /^Waypoint - Alderwick.+\.jpg$/);
    const sampled = await page.evaluate(async (src) => {
      const img = new Image();
      img.src = 'data:image/jpeg;base64,' + src;
      await img.decode();
      if (img.height === 1200) return [img.width, img.height];
      // Compare at print resolution. Image and canvas use different
      // downsampling paths on some GPUs, especially for very small previews.
      const proof = document.createElement('canvas');
      proof.width = 1800;
      proof.height = 2400;
      const ctx = proof.getContext('2d', { willReadFrequently:true });
      ctx.drawImage(img, 0, 0);
      const printed = ctx.getImageData(0, 0, 1800, 2400).data;
      const set = j.stationer.sheets;
      ctx.drawImage(set[0], 0, 1200);
      ctx.translate(1800, 1200);
      ctx.scale(-1, -1);
      ctx.drawImage(set[1], 0, 0);
      const expected = ctx.getImageData(0, 0, 1800, 2400).data;
      const diff = [0, 0];
      for (let i = 0; i < printed.length; i++)
        diff[i < printed.length / 2 ? 0 : 1] += Math.abs(printed[i] - expected[i]);
      return [img.width, img.height, ...diff.map((n) => (n * 2) / printed.length)];
    }, file.toString('base64'));
    assert.deepEqual(sampled.slice(0, 2), [w, h]);
    for (const err of sampled.slice(2)) assert.ok(err < 3, 'Upside down or corrupt sheet ' + sampled);
    await download.delete();
  };
  await folded('fold', 1800, 2400);
  await folded('save', 1800, 1200);
  await press('write');
  assert.match(await pen.inputValue(), /window seat/);
  await pen.fill('discard me');
  await pen.press('Escape');
  await page.locator('dialog.in-ink').waitFor({ state: 'hidden' });
  assert.equal(await label('message'), 'Your note');
  for (const name of ['Pip', 'Dot', 'George', 'June', 'Puddle', 'Edie']) {
    await press('stamp-next');
    assert.equal(await label('stamp'), name);
  }
  await page.evaluate(() => {
    act('layout:picture-next');
    act('layout:picture-next');
    act('layout:picture-next');
    act('layout:picture-next');
    act('layout:picture-prev');
    act('layout:flip');
    act('layout:message-next');
  });
  await ready();
  assert.equal(await label('message'), 'The late bus');
  assert.match(await label('picture'), /Loose print/);
  const reads = await page.evaluate(async () => {
    const { fits } = await import('/src/story/cardstock.ts');
    const s = j.stationer;
    return [
      !!s.card.face,
      s.card.label,
      s.card.draft === undefined,
      s.side,
      fits('看'.repeat(140)),
      fits('m'.repeat(140)),
    ];
  });
  assert.deepEqual(reads, [true, await label('picture'), true, 1, true, true]);
  await press('exit');
  await page.evaluate(() => r(1.3));
  await page.locator('.shop-stop [data-do="walk"]').tap();
  await page.evaluate(() => {
    r(0.3);
    act('photos');
  });
  await open();
  await press('write');
  assert.equal(await pen.inputValue(), '', 'A private note left the desk');
  await press('cancel');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => j.phase), 'photos');
  await page.locator('.photo-album footer [data-do="walk"]').tap();
  assert.equal(await page.evaluate(() => j.phase), 'walk');
  console.log('Postcards — 6 stamps, 300 dpi, fold orientation, note editor, photo replacement, both return paths');
}
