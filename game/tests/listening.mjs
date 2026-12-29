import assert from 'node:assert/strict';

// The page uses quietPage and Chromium mute. Exercise the real recordings,
// the fully muted route and the caption-only fallback without a speaker.
export async function listening(page, prepare, url, layouts) {
  await page.evaluate(() => localStorage.clear());
  await prepare(page, url);
  const open = async () => {
    await page.evaluate(() => {
      act('walk');
      act('book');
      act('tab:1');
    });
    assert.equal(await page.locator('[data-do="records"]').count(), 1, 'No way to replay missed dialogue');
    await page.locator('[data-do="records"]').tap();
  };
  const press = (key) => page.locator('[data-do="record:' + key + '"]').tap();
  const desk = page.locator('.gramophone');
  const recent = desk.locator('.record-text');
  await page.evaluate(() => {
    j.speak('nell', 'seats', false);
    j.speak('professor', 'hello', false);
    j.speak('nell', 'wool', false);
    j.speak('professor', 'memory', false);
    j.speak('professor', 'memory', false);
  });
  await open();
  assert.equal(
    await recent.innerText(),
    'When the flood came, I stopped every clock in town. My daughter was still at school.',
  );
  assert.equal(await desk.locator('.record-line').filter({ hasText: 'I stopped every clock' }).count(), 1);
  assert.equal(await desk.locator('.record-line').filter({ hasText: 'Her knock!' }).count(), 0);
  assert.equal(await desk.locator('[data-do="record:play"]').isDisabled(), true);
  await press('filter');
  assert.equal(await desk.locator('.record-line').count(), 2);
  assert.equal(await desk.locator('.record-line[aria-current] i').innerText(), '01');
  await press('older');
  assert.equal(await desk.locator('.record-line[aria-current] i').innerText(), '02');
  assert.match(await recent.innerText(), /I used to mend clocks/);
  await press('filter');
  await press('newer');
  assert.match(await recent.innerText(), /stitched into the corner/);
  const before = await page.evaluate(() => JSON.stringify(j.pass.snapshot()));
  await page.keyboard.press('m');
  await press('play');
  await page.waitForFunction(() => waypoint.game.audio.reels?.elapsed('nell', 'wool') > 0.05);
  await page.waitForFunction(() => document.querySelector('.record-fill')?.getBoundingClientRect().width > 1);
  await page.keyboard.press('p');
  assert.ok(await page.evaluate(() => j.paused));
  await page.keyboard.press('p');
  await press('older');
  assert.equal(await page.evaluate(() => j.sound.reels.elapsed('nell', 'wool')), undefined);
  await press('play');
  await page.waitForFunction(() => waypoint.game.audio.reels?.elapsed('professor', 'hello') > 0.05);
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => j.sound.speaking), false);
  assert.equal(await page.evaluate(() => document.activeElement?.dataset.do), 'records');
  assert.equal(await page.evaluate(() => JSON.stringify(j.pass.snapshot())), before);
  await page.keyboard.press('m');
  const sanitised = await page.evaluate(() => {
    const story = j.pass.snapshot();
    const load = (data) => new j.pass.constructor(data);
    const fresh = load({ version: 1 });
    const dirty = load({
      ...story,
      records: [
        'professor.memory',
        'professor.memory',
        '../sound',
        '__proto__.x',
        'constructor.constructor',
        null,
        '<img>',
        'nell.__proto__',
      ],
    });
    return [fresh.snapshot().records, dirty.snapshot().records, load(story).snapshot().records?.slice(0, 3)];
  });
  assert.deepEqual(sanitised, [undefined, ['professor.memory'], ['professor.memory', 'nell.wool', 'professor.hello']]);
  await prepare(page, url);
  await open();
  assert.equal(await desk.locator('.record-line').filter({ hasText: 'I stopped every clock' }).count(), 1);
  const screen = page.viewportSize();
  await page.evaluate(async () => {
    const { lines } = await import('/src/story/lines.ts');
    const list = Object.entries(lines).flatMap(([id, cues]) =>
      Object.entries(cues).map(([key, [text]]) => ({ id, key, text })),
    );
    const longest = list.sort((a, b) => b.text.length - a.text.length)[0];
    act('walk');
    j.speak(longest.id, longest.key, false);
    act('book');
    act('tab:1');
    act('records');
    document.documentElement.style.setProperty('--cap-scale', '1.35');
  });
  const sizes = [...layouts, [375, 667], [1280, 540], [320, 480], [742, 455], [540, 518]];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    const missed = await desk.evaluate(async (pane) => {
      await document.fonts.ready;
      await new Promise(requestAnimationFrame);
      const issues = [];
      for (const el of pane.querySelectorAll('button:not(:disabled),.record-text,.record-index')) {
        if (!el.offsetWidth) continue;
        if (el.scrollWidth > el.clientWidth + 1 && !el.classList.contains('record-line'))
          issues.push(el.className + ' clips horizontally');
        if (el.classList.contains('record-line')) el.scrollIntoView({ block: 'nearest', behavior: 'instant' });
        const box = el.getBoundingClientRect();
        if (box.top < -0.5 || box.bottom > innerHeight + 0.5 || box.right > innerWidth + 0.5 || box.left < -0.5)
          issues.push(el.className + ' outside');
        if (
          el.tagName === 'BUTTON' &&
          document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)?.closest('button') !== el
        )
          issues.push(el.dataset.do + ' blocked');
        if (
          el.classList.contains('record-text') &&
          el.scrollHeight > el.clientHeight + 1 &&
          getComputedStyle(el).overflowY !== 'auto'
        )
          issues.push('caption cut off');
      }
      return [...new Set(issues)];
    });
    assert.deepEqual(missed, [], width + '×' + height + ' ' + missed.join(', '));
  }
  await page.setViewportSize(screen);
  await page.evaluate(() => {
    document.documentElement.style.removeProperty('--cap-scale');
    act('record:leave');
    j.pass.reset();
  });
  assert.equal(await page.evaluate(() => j.pass.snapshot().records), undefined);
  console.log(
    'Voice records · captions, filtering, real playback, pause, return, reload, restart, ' +
      sizes.length +
      ' largest-text layouts',
  );
}
