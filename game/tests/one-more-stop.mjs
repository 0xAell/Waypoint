// The main reel doubles as a route picker. Exercise it with no player and with real, muted media.
import assert from 'node:assert/strict';
const chapters = [
  [0, '#aisle'],
  [780, '#13M/local'],
  [1728, '#ride/13M/local'],
  [2449, '#ride/68'],
  [3318, '#songs/68'],
  [3826, '#ride/68.87.23.12.103.39.84.107.119'],
  [4728, '#ride/119'],
];
export async function oneMoreStop(page, url, feature, shot) {
  const controls = page.locator('.ticket li');
  assert.equal(await controls.count(), chapters.length);
  const scenes = await controls.evaluateAll((items) =>
    items.map((node) => [
      Number(node.querySelector('button').dataset.frame),
      new URL(node.querySelector('a').href).hash,
    ]),
  );
  assert.deepEqual(scenes, chapters);
  for (const [width, height] of [
    [1440, 960],
    [1024, 704],
    [854, 390],
    [740, 360],
    [768, 1024],
    [414, 896],
    [390, 844],
    [360, 740],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    const result = await page.evaluate(() => {
      const table = Array.from(
        document.querySelectorAll('.ticket li a,.ticket li button,#join,.projector:not([hidden])'),
      );
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        unusable: table
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return (
              r.x < 0 ||
              r.right > innerWidth + 0.1 ||
              r.height < 41.9 ||
              r.width < 41.9 ||
              el.scrollWidth > el.clientWidth + 1
            );
          })
          .map((el) => el.outerHTML.slice(0, 80)),
      };
    });
    assert.deepEqual(result, { overflow: 0, unusable: [] }, JSON.stringify({ width, result }));
    if ([1440, 854, 390, 320].includes(width)) await shot('premiere' + width);
  }
  assert.equal(await page.locator('a.through').getAttribute('href'), '../' + chapters[5][1]);
  if (!feature[2]) return;
  await page.setViewportSize({ width: 1340, height: 900 });
  const button = (i) => controls.nth(i).locator('button');
  assert.equal(await page.locator('.projector').isVisible(), true);
  for (const index of [5, 1, 6, 2, 4, 3, 0]) {
    const [frame, hash] = chapters[index];
    if (index === 5) await button(index).press('Enter');
    else await button(index).click();
    await page.waitForFunction(
      (t) =>
        v.error || (!v.paused && !v.seeking && v.readyState >= 2 && v.currentTime >= t && v.currentTime < t + 4),
      frame / 60,
    );
    const actual = await page.evaluate(() => {
      v.pause();
      return [
        v.error?.message ?? null,
        v.videoWidth,
        v.videoHeight,
        Math.round(v.duration * 60),
        v.muted,
        v.volume,
        document.querySelector('#fault').hidden,
      ];
    });
    assert.deepEqual(actual, [null, 1920, 1080, 5280, true, 0, true]);
    assert.equal(await page.locator('.ticket li.active').count(), 1);
    assert.equal(await button(index).getAttribute('aria-current'), 'time');
    assert.equal(await page.locator('#join').getAttribute('href'), '../' + hash);
    assert.equal(
      await page.locator('#join').innerText(),
      await controls.nth(index).locator('a').getAttribute('aria-label'),
    );
    assert.equal(new URL(await controls.nth(index).locator('a').getAttribute('href'), page.url()).href, url + hash);
  }
  await page.evaluate(() => {
    v.textTracks[0].mode = 'showing';
    v.currentTime = 3.75;
  });
  await page.waitForFunction(() => v.textTracks[0].cues?.length === 14 && v.textTracks[0].activeCues?.length > 0);
  assert.match(await page.evaluate(() => v.textTracks[0].activeCues[0].text), /scarf in row twelve/);
  await shot('premiere-captions');
  await page.evaluate(() => {
    v.currentTime = v.duration - 0.38;
    return v.play();
  });
  await page.waitForFunction(() => v.ended);
  await button(0).click();
  await page.waitForFunction(() => !v.paused && v.currentTime > 0 && v.currentTime < 1.8);
  await page.evaluate(() => v.pause());
}
