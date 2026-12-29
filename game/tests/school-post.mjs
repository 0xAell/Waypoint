import assert from 'node:assert/strict';

export async function boatPost(page, checkButtons, layouts) {
  const result = await page.evaluate(async () => {
    const { Passage } = await import('/src/story/route.ts');
    const { dry } = await import('/src/inside/quays.ts');
    const { pass, driver: p, world: w } = j,
      harbour = w.terminus;
    const list = harbour.boats;
    const assert = (ok, why) => {
      if (!ok) throw Error(why);
    };
    const all = pass.snapshot();
    assert(pass.stage === 3 && !pass.letters, 'Need a complete route with no boat post');
    const restore = (letters, stage = 3) => new Passage({ ...all, stage, letters }).letters;
    assert(restore('31') === 0 && restore(36) === 0 && restore(-1) === 0, 'Bad records');
    assert(restore(31, 0) === 1 && restore(31, 1) === 7 && restore(31, 2) === 31, 'Unreachable boats');
    const stop = (i) => ({ x: i % 2 ? 4.926 : -4.926, z: list[i].z + 1.31 });
    const spots = list.map((_, i) => stop(i));
    window.bank = (i) => {
      const here = spots[i];
      assert(dry(here.x, here.z, 3, 0, false, false), 'Wet bank at ' + i);
      p.reset(here);
      w.snap = true;
      r(0.3);
      assert(j.nearby === 'postboat:' + i, 'Skipped boat ' + i + ' for ' + j.nearby);
    };
    const log = [];
    for (const i of [2, 3, 0, 4, 2, 1]) {
      const before = pass.letters;
      const row = list[i],
        at = spots[i];
      assert(harbour.afloat(at, Math.ceil(i / 2)) === row, 'No stop');
      if (i > 0) assert(!harbour.afloat(at, Math.ceil(i / 2) - 1), 'Early stop');
      for (let k = 0; k < 16; k++) {
        harbour.update(pass, k * 11.357, 0.045, 10);
        assert(harbour.afloat(at, 3) === row, 'Lost prompt with the swell');
      }
      bank(i);
      if (i === 3) {
        j.key('KeyH');
        assert(row.skipper.wave > 0, 'No answer on the bank');
        j.key('KeyH');
        assert(row.skipper.wave <= 2.17, 'Overlapping waves');
      }
      j.key('KeyE');
      r(0.56);
      assert(j.phase === 'window' && w.view === 'launch', 'No close-up ' + i);
      assert(pass.letters === before, 'A front alone counts as read');
      const letter = document.querySelector('.small-post');
      const front = letter.querySelector('p').textContent;
      assert(letter.dataset.post === String(i), 'Mixed up the post');
      j.key('KeyH');
      r(0.55);
      assert(letter.querySelector('p').textContent !== front, 'Same face');
      assert(row.skipper.card.rotation.x > 2.79, 'Letter did not turn');
      assert(pass.letters === (before | (1 << i)), 'Missing letter ' + i);
      assert(new Passage().letters === pass.letters, 'Missing saved note');
      log.push(pass.letters);
      if (before === pass.letters || pass.letters < 31) {
        j.key('KeyH');
        r(0.48);
        assert(letter.querySelector('p').textContent === front, 'Early reply');
      }
      j.key('Escape');
      r(0.09);
      assert(j.phase === 'walk' && Math.hypot(p.x - at.x, p.z - at.z) < 0.042, 'Left bank');
    }
    const where = pass.snapshot();
    delete where.letters;
    assert(JSON.stringify(all) === JSON.stringify(where), 'Letters changed progress');
    const restored = new Passage();
    restored.reset();
    assert(restored.letters === 0, 'Reset kept letters');
    pass.save();
    bank(0);
    return log;
  });
  assert.deepEqual(result, [4, 12, 13, 29, 29, 31]);
  const forward = page.locator('.small-post [data-do="punchCall"]');
  await page.locator('.near [data-do="interact"]').tap();
  await page.evaluate(() => r(0.61));
  await forward.tap();
  await page.evaluate(() => r(0.63));
  await checkButtons(page, '.small-post', layouts);
  assert.match(await forward.innerText(), /Read reply/i);
  await forward.tap();
  assert.match(await page.locator('.small-post strong').innerText(), /Dad to Nina/);
  await forward.tap();
  assert.match(await page.locator('.small-post p').innerText(), /walk you to school/);
  await checkButtons(page, '.small-post', layouts);
  await forward.tap();
  assert.match(await page.locator('.small-post p').innerText(), /my sums/);
  await page.locator('.small-post [data-do="walk"]').tap();
  await page.evaluate(() => r(0.24));
  assert.equal(await page.evaluate(() => j.phase), 'walk');
  console.log('Small Boat Post — five moorings, shuffled and repeated notes, Dad’s reply, reset and recovery');
}
