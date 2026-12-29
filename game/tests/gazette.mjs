import assert from 'node:assert/strict';
import { once } from 'node:events';

// From the route map to a souvenir. Walk there in the same scene as the
// main story, leave after a single word, then collect every back issue.
export async function gazette(page, checkButtons, prepare, url, layouts) {
  const tap = async (action) => {
    const selector = '.night-desk [data-do="news:' + action + '"]:visible';
    await page.locator(selector).first().tap();
    await page.evaluate(() => r(0.09));
  };
  const open = async () => {
    await page.evaluate(() => act('book'));
    await page.locator('.directory [data-do="gazette"]').tap();
    await page.evaluate(() => {
      until('gazette');
      r(1.52);
      waypoint.draw();
    });
  };
  await page.evaluate(() => localStorage.clear());
  await prepare(page, url);
  await open();
  const status = () => page.evaluate(() => [j.phase, j.role, j.cue, j.pass.extra]);
  assert.deepEqual(await status(), ['gazette', 'finch', 'intro', [0, -1, -1, -1]]);
  assert.equal(await page.locator('.ink-archive button:disabled').count(), 3);
  await page.evaluate(() => {
    act('news:issue-4');
    act('news:issue-2');
  });
  assert.deepEqual(await status(), ['gazette', 'finch', 'intro', [0, -1, -1, -1]]);
  await tap('flip');
  await page.keyboard.press('1');
  await tap('key-0');
  assert.ok(await page.locator('.ink-err').count());
  await page.keyboard.press('h');
  await tap('hint');
  assert.equal(await page.locator('.news-puzzle .marked').count(), 2);
  await tap('key-0');
  await tap('spot-1');
  assert.deepEqual(await status(), ['gazette', 'finch', 'rules', [1, -1, -1, -1]]);
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => j.phase), 'walk');
  await prepare(page, url);
  await open();
  assert.deepEqual(await status(), ['gazette', 'finch', 'minute', [1, -1, -1, -1]]);
  await tap('flip');
  assert.equal(
    await page
      .locator('.ink-word')
      .innerText()
      .then((t) => t.replace(/\s/g, '')),
    'TOCK',
  );
  await page.evaluate(() => {
    act('walk');
    for (let i = 0; i < 3; i++) {
      for (let k = i * 3; k < i * 3 + 3; k++) j.pass.complete(k);
      j.arrive(3);
    }
  });
  await open();
  assert.deepEqual(await status(), ['gazette', 'finch', 'lunch', [1, -1, -1, 0]]);
  await checkButtons(page, '.night-desk', layouts);
  await tap('flip');
  await checkButtons(page, '.night-desk', layouts);
  for (const issue of [2, 1, 3, 0]) {
    await tap('issue-' + issue);
    await tap('flip');
    const count = await page.evaluate(() => j.editor.game.step);
    for (let n = count; n < 4; n++) {
      const [a, b] = await page.evaluate(() => [j.editor.game.which, j.editor.game.change]);
      if (n % 2) await tap('key-' + b);
      await tap('spot-' + a);
      if (n % 2 === 0) await tap('key-' + b);
    }
    assert.equal(await page.locator('.set-news strong').count(), 5);
    assert.equal(await page.evaluate((n) => j.pass.extra[n], issue), 4);
  }
  assert.deepEqual(await status(), ['gazette', 'finch', 'extra', [4, 4, 4, 4]]);
  await checkButtons(page, '.night-desk', layouts);
  await tap('issue-4');
  await checkButtons(page, '.night-desk', layouts);
  assert.deepEqual(await status(), ['gazette', 'finch', 'copy', [4, 4, 4, 4]]);
  const when = page.waitForEvent('download');
  await tap('save');
  const download = await when;
  assert.equal(download.suggestedFilename(), 'Waypoint-Extra.png');
  const stream = await download.createReadStream();
  const chunks = [];
  stream.on('data', (b) => chunks.push(b));
  await once(stream, 'end');
  const data = Buffer.concat(chunks);
  assert.equal(data.toString('ascii', 1, 4), 'PNG');
  assert.equal(data.readUInt32BE(16), 1440);
  assert.equal(data.readUInt32BE(20), 1980);
  await download.delete();
  await prepare(page, url);
  await open();
  assert.deepEqual(await status(), ['gazette', 'finch', 'copy', [4, 4, 4, 4]]);
  const sweep = await page.evaluate(() => {
    const f = j.world.finch,
      p = f.paper.root,
      pos = p.geometry.attributes.position,
      v = new waypoint.THREE.Vector3();
    let reach = 0,
      low = Infinity,
      lateral = 0;
    const phrases = ['intro', 'extra', 'rules', 'lovely', 'minute', 'copy', 'wait', 'pencil'];
    for (let step = 0; step < 160 * 60; step++) {
      const t = step / 60;
      if (step % 239 === 105) f.punchCall(t);
      if (step % 116 === 0) f.rustleAt(t);
      if (step % 367 === 1) f.speak(phrases[Math.floor(step / 367) % phrases.length]);
      f.update(t, 1 / 60, step > 7350, t % 15 < 3 || t % 15 > 10, 4, ((t % 15) - 7) * 2);
      f.root.updateMatrixWorld(true);
      for (let k = 0; k < pos.count; k++) {
        v.fromBufferAttribute(pos, k).applyMatrix4(p.matrixWorld).sub(f.root.position);
        reach = Math.max(reach, v.z);
        low = Math.min(low, v.y);
        lateral = Math.max(lateral, Math.abs(v.x));
      }
    }
    return [reach, low, lateral];
  });
  assert.ok(sweep[0] < 0.435 && sweep[1] > 0.659 && sweep[2] < 0.333, JSON.stringify(sweep));
  assert.deepEqual(
    await page.evaluate(() => {
      act('walk');
      r(1);
      const result = [j.pass.pressCard, j.world.pip.face.press.visible, j.world.finch.paper.last];
      act('book');
      act('tab:1');
      return [...result, document.querySelectorAll('.uniform-tray .earned').length];
    }),
    [true, true, 4, 1],
  );
  assert.equal(
    await page.evaluate(() => {
      j.pass.reset();
      act('walk');
      r(0.43);
      return j.world.pip.face.press.visible;
    }),
    false,
  );
  console.log(
    'Finch & Anchor · 9,600 sheet poses, 16 words, reload, archiving, souvenir and uniform · ' +
      layouts.length +
      ' sizes',
  );
}
