import assert from 'node:assert/strict';

export async function tickets(page, checkButtons, prepare, url, layouts) {
  const original = page.viewportSize();
  await page.evaluate(() => localStorage.clear());
  await prepare(page, url);
  await page.evaluate(async () => {
    const { clippings } = await import('/src/story/route.ts');
    const { readings } = await import('/src/story/fares.ts');
    const { lines } = await import('/src/story/lines.ts');
    const { backs } = await import('/src/story/pieces.ts');
    window.pieces = backs;
    readings.forEach((key, i) => {
      if (clippings[i].text !== lines.scraps[key][0]) throw Error('Reading and ticket diverged');
    });
    window.deck = (i) => {
      j.pass.notes.delete(i);
      j.note(i);
      if (j.phase !== 'page' || !j.pass.notes.has(i)) throw Error('Unclaimed');
    };
    deck(0);
    await document.querySelector('img[data-school]').decode();
    await document.fonts.ready;
  });
  // Every exposed control should work from its first frame, even if a
  // finger lands on the edge as the paper swings past.
  const blocked = await page.evaluate(() => {
    const slip = document.querySelector('.loose-fare');
    const controls = [...slip.querySelectorAll('.ticket-controls button')];
    const blocked = new Set();
    const inspect = () => {
      for (const a of slip.getAnimations({ subtree: true })) {
        if (!['turn-table', 'little-slip'].some((cls) => a.effect.target.classList.contains(cls))) continue;
        a.pause();
        const length = a.effect.getComputedTiming().duration;
        for (let i = 0; i <= 16; ++i) {
          a.currentTime = (length * i) / 16;
          for (const b of controls) {
            const box = b.getBoundingClientRect();
            for (const pos of [0.2, 0.5, 0.8]) {
              const hit = document.elementFromPoint(box.left + box.width / 2, box.top + pos * box.height);
              if (hit?.closest('button') !== b) blocked.add(b.dataset.do);
            }
          }
        }
        a.finish();
      }
    };
    inspect();
    act('turn-slip');
    inspect();
    act('turn-slip');
    inspect();
    return [...blocked];
  });
  assert.deepEqual(blocked, [], 'An incoming or turning ticket covered its controls');
  await checkButtons(page, '.loose-fare', layouts);
  await page.locator('.little-slip').tap();
  assert.ok((await page.locator('.face-down .slip-b').getAttribute('aria-hidden')) === 'false');
  await page.keyboard.press('f');
  assert.equal(await page.locator('.face-down').count(), 0);
  await page.keyboard.press('Enter');
  assert.ok(await page.evaluate(() => j.phase === 'walk'));
  const grid = [...layouts, [640, 580], [540, 566], [550, 453], [812, 375], [1180, 555], [380, 500], [430, 812]];
  let n = 0;
  for (const [width, height] of grid) {
    await page.setViewportSize({ width, height });
    const checks = await page.evaluate(async () => {
      const report = [];
      await new Promise(requestAnimationFrame);
      for (let i = 0; i < 9; i++) {
        deck(i);
        const paper = j.content.querySelector('.loose-fare');
        for (const a of paper.getAnimations({ subtree: true })) a.finish();
        for (const button of paper.querySelectorAll('button')) {
          const r = button.getBoundingClientRect();
          const hit = document.elementFromPoint(r.x + r.width * 0.5, r.y + r.height * 0.5);
          if (
            hit?.closest('button') !== button ||
            r.top < -0.25 ||
            r.left < -0.25 ||
            r.right > innerWidth + 0.25 ||
            r.bottom > innerHeight + 0.25
          )
            report.push([i, button.dataset.do, 'unreachable', r.toJSON()]);
        }
        const clip = paper.querySelector('.slip-a');
        const ink = paper.querySelector('.ticket-reading');
        if (
          clip.scrollHeight > clip.clientHeight + 1 ||
          ink.scrollWidth > ink.clientWidth + 1 ||
          j.content.scrollHeight > j.content.clientHeight + 1
        )
          report.push([i, 'paper overrun']);
      }
      return report.slice(0, 3);
    });
    assert.deepEqual(checks, [], width + ' × ' + height + ' ' + JSON.stringify(checks));
    n += 9;
  }
  await page.setViewportSize(original);
  const matched = await page.evaluate(() => {
    const seen = [];
    const all = document.querySelector('[data-school]');
    for (let i = 0; i < 9; i++) {
      act('book-tickets');
      act('examine:' + i);
      act('turn-slip');
      const current = document.querySelector('.face-down canvas');
      const ref = document.createElement('canvas');
      ref.width = current.width;
      ref.height = current.height;
      const w = all.naturalWidth / 3,
        h = all.naturalHeight / 3;
      ref
        .getContext('2d')
        .drawImage(all, (pieces[i] % 3) * w, Math.floor(pieces[i] / 3) * h, w, h, 0, 0, current.width, current.height);
      const ok = ref.toDataURL() === current.toDataURL();
      j.key('Escape');
      if (ok && j.phase === 'book' && document.activeElement.dataset.do === 'examine:' + i) seen.push(i);
    }
    return seen;
  });
  assert.deepEqual(matched, [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  console.log(
    'Lost tickets · ' +
      n +
      ' layout checks, three readings, nine unique backs, touch, keyboard and journal return passed.',
  );
}
