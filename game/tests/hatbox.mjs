import assert from 'node:assert/strict';

export async function hatbox(page, checkButtons, prepare, url, layouts) {
  await page.evaluate(() => localStorage.clear());
  await prepare(page, url);
  const status = () => page.evaluate(() => [j.phase, j.role, j.cue]);
  const tap = async (key) => {
    await page.locator('.hat-scene [data-do="hat:' + key + '"]').tap();
    await page.evaluate(() => r(0.13));
  };
  await page.evaluate(() => act('book'));
  await page.locator('.directory [data-do="hatbox"]').tap();
  await page.evaluate(() => {
    until('hatbox');
    r(1.104);
    waypoint.draw();
    window.songs = [];
    const fx = j.world.fx;
    j.world.fx = (name, pitch) => {
      if (['trill', 'peep', 'doublet', 'sneeze'].includes(name)) songs.push(name);
      fx?.(name, pitch);
    };
  });
  assert.deepEqual(await status(), ['hatbox', 'linnet', 'hat']);
  await checkButtons(page, '.hat-scene');
  for (const name of ['maker', 'order', 'first', 'bride', 'aisle']) {
    await tap('more');
    assert.deepEqual(await status(), ['hatbox', 'linnet', name]);
    if (name === 'order') await checkButtons(page, '.hat-scene');
    await page.evaluate(() => r(6.52));
  }
  const sounds = () => page.evaluate(() => songs.splice(0));
  assert.deepEqual(await sounds(), ['sneeze']);
  for (const [bird, heard] of [
    ['velvet', []],
    ['bobbin', ['peep']],
    ['thimble', ['doublet']],
  ]) {
    await tap(bird);
    await page.evaluate(() => r(5.4));
    assert.deepEqual(await sounds(), heard);
    assert.equal((await status())[2], bird);
  }
  await page.keyboard.press('h');
  await page.evaluate(() => {
    r(0.849);
    j.pause();
    r(4.59);
  });
  assert.deepEqual(await sounds(), ['doublet']);
  assert.ok(await page.evaluate(() => j.hat.listening));
  await page.evaluate(() => {
    j.pause(false);
    r(1.756);
  });
  assert.deepEqual(await sounds(), ['trill', 'peep']);
  await page.evaluate(() => r(1.746));
  assert.deepEqual(await status(), ['hatbox', 'linnet', 'all']);
  await tap('repeat');
  await tap('punchCall');
  await page.evaluate(() => r(3.46));
  assert.deepEqual(await sounds(), ['doublet', 'trill', 'peep']);
  await tap('more');
  assert.deepEqual(await status(), ['hatbox', 'linnet', 'fare']);
  await page.evaluate(() => {
    j.key('KeyE');
    r(4.95);
  });
  assert.equal((await status())[2], 'lull');
  // The hat in her hands clears the shell of the seat ahead, even
  // during a sneeze or while lifting the brim to show Pip the nest.
  const gap = await page.evaluate(() => {
    const m = j.world.linnet,
      s = m.mesh;
    let left = 1,
      right = -1,
      bottom = 5,
      top = 0,
      front = 1,
      back = 1,
      lip = 1,
      checks = 0;
    const point = new waypoint.THREE.Vector3();
    m.mixer = undefined;
    for (const key of ['hat', 'order', 'first', 'bobbin', 'all', 'lull']) {
      m.speak(key);
      for (let t = 0; t < 6; t += 1 / 15) {
        m.update(t, 1 / 15, false, true);
        if (Math.round(t * 15) % 6) continue;
        m.root.updateMatrixWorld(true);
        s.skeleton.update();
        for (let i = 0; i < s.geometry.attributes.position.count; i++) {
          s.getVertexPosition(i, point);
          const { x, y, z } = point;
          left = Math.min(left, x);
          right = Math.max(right, x);
          bottom = Math.min(bottom, y);
          top = Math.max(top, y);
          if (y > 0.487 && y < 1.236) front = Math.min(front, 0.449 + 0.08 * (y - 0.87) + z);
          if (y > 0.683 && y < 0.876 && Math.abs(x) < 0.226) front = Math.min(front, 0.407 + 0.08 * (y - 0.78) + z);
          if (y > 0.364 && y < 0.459) lip = Math.min(lip, -0.301 - z);
          if (y > 0.666 && y < 1.237) back = Math.min(back, 0.249 - 0.08 * (y - 0.87) - z);
          checks++;
        }
      }
    }
    return { left, right, bottom, top, front, back, lip, checks };
  });
  console.log('Row nine fit', gap);
  assert.ok(
    gap.left > -0.35 &&
      gap.right < 0.35 &&
      gap.bottom > -0.001 &&
      gap.top < 1.913 &&
      gap.front > 0.004 &&
      gap.back > 0.001 &&
      gap.lip > 0.001,
  );
  await tap('punchCall');
  await page.keyboard.press('Escape');
  await page.evaluate(() => r(3.89));
  assert.deepEqual(await sounds(), []);
  assert.equal(await page.evaluate(() => j.phase), 'walk');
  assert.equal(await page.evaluate(() => j.nearby), 'hatbox');
  await page.keyboard.press('h');
  await page.evaluate(() => r(3.67));
  assert.deepEqual(await sounds(), ['doublet', 'trill', 'peep']);
  await page.evaluate(() => {
    act('interact');
    r(0.05);
  });
  assert.deepEqual(await status(), ['hatbox', 'linnet', 'hat']);
  await page.evaluate(() => {
    for (let k = 0; k < 8; k++) j.key('KeyE');
    r(1.13);
  });
  assert.ok(
    await page.evaluate(
      () => j.phase === 'walk' && !j.hat && !j.world.linnet.whisper && !j.world.linnet.birds.some((b) => b.singing),
    ),
  );
  console.log(
    'The wedding hat · 12 lines, 4 calls, interruption, pause, keyboard, ' +
      layouts.length +
      ' layouts and a quiet exit passed.',
  );
}
