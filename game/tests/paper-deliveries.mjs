import assert from 'node:assert/strict';

export async function subscribers(page, checkButtons, layouts) {
  const tap = async (key) => page.locator('.rail-pass [data-do="rail:' + key + '"]:visible').tap({ timeout: 4200 });
  const prep = async (at) =>
    page.evaluate((at) => {
      j.driver.reset({ x: -9, z: at ? -54.5 : 1 });
      j.world.snap = true;
      r(0.42);
      j.key('KeyE');
      until('barrow');
      r(0.42);
    }, at);
  const approach = async (n) =>
    page.evaluate((n) => {
      const f = j.world.backStep.paper;
      r(47, () => f.finished === n && f.aiming && f.gauge >= -0.53);
      if (!f.aiming || f.finished !== n || !document.querySelector('.throw-paper[data-signal="throw"]'))
        throw Error('No signal for box ' + n);
    }, n);
  const end = () =>
    page.evaluate(() => {
      until('walk');
      r(0.57);
      return [j.driver.z, j.pass.subscribers, j.world.street.papers.boxes.map((b) => b.cast.visible)];
    });

  await prep(0);
  await tap('paper');
  await approach(0);
  await checkButtons(page, '.paper-route', [...layouts, [700, 335], [390, 390]]);
  await page.keyboard.press('Space');
  const success = await page.evaluate(() => {
    const f = j.world.backStep.paper;
    r(0.624);
    return [f.score, f.delivered, j.pass.subscribers];
  });
  assert.deepEqual(success, [1, 1, 0]);
  // Cut the round short. One miss must leave the second address open.
  await tap('leave');
  const short = await end();
  assert.equal(short[0], -15.5);
  assert.equal(short[1], 1);
  assert.equal(short[2].filter(Boolean).length, 1);
  await prep(3);
  await page.keyboard.press('f');
  for (let n = 0; n < 6; n++) {
    await approach(n);
    if (n % 2 === 0) await tap('throw');
    else await page.keyboard.press('e');
  }
  const delivered = await end();
  assert.deepEqual(delivered.slice(0, 2), [1, 63]);
  assert(delivered[2][0]);
  const alive = await page.evaluate(async () => {
    const { Passage } = await import('/src/story/route.ts');
    const resume = new Passage(j.pass.snapshot());
    return [resume.subscribers, new Passage().subscribers];
  });
  assert.deepEqual(alive, [63, 63]);
  await page.evaluate(() => {
    act('photos');
    act('stationery');
  });
  await page.waitForSelector('.stock-exports button:not(:disabled)');
  assert.equal(await page.locator('[data-for="stamp"] strong').innerText(), 'Penny');
  const proof = await page.evaluate(() => {
    const s = j.stationer;
    const copies = [s.page(0), s.page(1)].map((b) => [b.width, b.height]);
    return [s.crew.length, s.card.stamp, copies[0][0], copies[1][1]];
  });
  assert.deepEqual(proof, [7, 6, 1800, 1200]);
  await page.evaluate(() => {
    act('layout:exit');
    act('walk');
  });
  console.log(
    'Paper delivery — timed touch and key throws, early arrival, return, saved subscriptions and Penny’s stamp',
  );
}
