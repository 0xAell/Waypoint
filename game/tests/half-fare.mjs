import assert from 'node:assert/strict';

// Use real controls for the switches. Advancing the simulated clock lets
// the test cover long runs without racing the audio or rendering every step.
export async function halfFare(page, prepare, url, layouts) {
  await page.evaluate(() => localStorage.clear());
  await prepare(page, url);
  const tap = async (key, area = '') => {
    const which = page.locator((area ? area + ' ' : '') + '[data-do="' + key + '"]:visible').first();
    await which.tap();
    await page.evaluate(() => r(0.08));
  };
  const press = async (key) => {
    await page.keyboard.press(key);
    await page.evaluate(() => r(0.08));
  };
  const table = async () =>
    page.evaluate(() => {
      const { game: t } = j.world.moss.tin;
      return [j.phase, t.round, t.mask, t.peg, t.active, t.done, j.pass.halfFare, j.pass.cutting];
    });
  const arrive = async (phase) => {
    await page.evaluate((phase) => {
      until(phase);
      r(0.31);
    }, phase);
  };
  const finish = async () => {
    await page.evaluate(() => {
      let budget = 7;
      while (j.phase === 'talk' && budget-- > 0) act('next');
      r(0.2);
    });
    assert.equal(await page.evaluate(() => j.phase), 'tin');
  };
  const story = async (first, last) => {
    await tap('tin:go', '.tin-guide');
    assert.deepEqual(await page.evaluate(() => [j.phase, j.cue, j.role]), ['talk', first, 'moss']);
    await page.evaluate(() => r(28));
    assert.equal(await page.evaluate(() => j.cue), last);
    await finish();
  };

  await tap('book');
  await tap('moss', '.directory');
  await arrive('talk');
  assert.deepEqual(await page.evaluate(() => [j.cue, j.world.view, j.world.focus, j.pass.halfFare]), [
    'knees',
    'moss',
    -1,
    0,
  ]);
  await tap('voice');
  await page.evaluate(() => r(27));
  assert.deepEqual(await page.evaluate(() => [j.cue, j.phase, j.pass.halfFare]), ['turn', 'talk', 1]);
  await finish();

  await tap('tin:go', '.tin-guide');
  await page.evaluate(() => r(5.1));
  assert.match(await page.locator('.tin-copy').textContent(), /Bakery.+Lighthouse.+real once/);
  await tap('tin:hint');
  assert.match(await page.locator('.tin-copy').textContent(), /Central.+East/);
  await page.locator('button.tin-hit[data-do="tin:0"]').tap();
  await page.locator('button.tin-hit[data-do="tin:2"]').tap();
  assert.deepEqual(await table(), ['tin', 0, 5, -1, false, false, 1, false]);
  await page.locator('button.tin-hit[data-do="tin:go"]').tap();
  await page.evaluate(() => r(1));
  await press('p');
  assert.equal(await page.evaluate(() => j.paused), true);
  assert.equal(
    await page.evaluate(() => {
      const g = j.world.moss.tin.game,
        before = g.lap;
      r(10);
      return g.lap === before;
    }),
    true,
  );
  await press('Escape');
  await page.evaluate(() => r(5));
  assert.deepEqual(await table(), ['tin', 0, 5, -1, false, true, 2, false]);
  await story('keeper', 'spring');

  await press('1');
  await press('2');
  await press('3');
  await press('r');
  await press('Space');
  await page.evaluate(() => r(6.6));
  assert.deepEqual(await table(), ['tin', 1, 2, -1, false, true, 3, false]);
  await story('wife', 'pin');
  assert.deepEqual(await table(), ['tin', 2, 2, 1, false, false, 3, false]);

  // Project from the model again on every resize. A click in the centre
  // of a brass arrow must always land on the corresponding control.
  const size = page.viewportSize();
  for (const [width, height] of layouts) {
    await page.setViewportSize({ width, height });
    const missed = await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise(requestAnimationFrame);
      r(0.083);
      const misses = [];
      const room = document.querySelector('.tin-room');
      for (const b of room.querySelectorAll('button:enabled')) {
        const rect = b.getBoundingClientRect();
        if (!rect.width) continue;
        const hit = document.elementFromPoint(rect.x + 0.5 * rect.width, rect.y + 0.5 * rect.height)?.closest('button');
        if (
          b !== hit ||
          rect.x < -0.5 ||
          rect.right > innerWidth + 0.5 ||
          rect.top < -0.5 ||
          rect.bottom > innerHeight + 0.5
        )
          misses.push([b.dataset.do, hit?.dataset.do, rect.x, rect.y, rect.right, rect.bottom]);
      }
      return misses;
    });
    assert.deepEqual(missed, [], width + ' × ' + height + ' ' + JSON.stringify(missed));
  }
  await page.setViewportSize(size);
  await page.evaluate(() => r(0.19));
  await press('h');
  assert.match(await page.locator('.tin-copy').textContent(), /twice.+peg to East/);
  await press('f');
  for (const id of [0, 1, 2]) await tap('tin:' + id, '.tin-guide');
  await tap('tin:go', '.tin-guide');
  await page.evaluate(() => r(17.2));
  assert.deepEqual(await table(), ['tin', 2, 5, 2, false, true, 4, false]);
  // Leave before hearing the gift story. It must still be there on reload.
  await press('Escape');
  await prepare(page, url);
  await page.evaluate(() => act('moss'));
  await arrive('talk');
  assert.equal(await page.evaluate(() => j.cue), 'gale');
  await finish();
  assert.deepEqual(await table(), ['tin', 3, 5, -1, false, false, 4, true]);
  await tap('tin:go', '.tin-guide');
  await page.evaluate(() => r(26));
  assert.deepEqual(await page.evaluate(() => j.world.moss.tin.game.visited.length), 4);
  await press('e');
  await tap('tin:r0');
  await page.evaluate(() => {
    act('tin:0');
    act('tin:2');
    act('tin:go');
    r(4.4);
  });
  assert.deepEqual(await table(), ['tin', 0, 5, -1, false, true, 4, true]);
  await tap('walk', '.tin-room');
  await page.evaluate(() => r(0.4));
  assert.deepEqual(
    await page.evaluate(() => [
      j.phase,
      j.world.camera.view?.enabled,
      j.pass.served.size,
      j.pass.notes.size,
      j.pass.stage,
    ]),
    ['walk', false, 0, 0, 0],
  );
  await prepare(page, url);
  await page.evaluate(() => act('moss'));
  await arrive('talk');
  assert.equal(await page.evaluate(() => j.cue), 'growing');
  await finish();
  assert.equal((await table())[1], 3);
  await press('Escape');
  await tap('book');
  await tap('tab:1');
  await tap('plant', '.handwritten');
  await arrive('flower');
  await tap('water', '.pot-nav');
  await page.evaluate(() => r(1.27));
  assert.deepEqual(
    await page.evaluate(() => [
      j.kettle.root.visible,
      j.pass.watered,
      j.world.bus.cutting.root.visible,
      waypoint.game.model.cutting.root.visible,
    ]),
    [true, true, true, true],
  );
  await page.evaluate(() => r(5));
  assert.deepEqual(
    await page.evaluate(() => [j.kettle.root.visible, j.world.bus.cutting.heads.map((o) => o.scale.x)]),
    [false, [1, 1, 1]],
  );
  // At the extremes of braking and cornering the stems can brush the air,
  // never the centre strip, the glass or the passenger boarding space.
  const clearance = await page.evaluate(() => {
    const { THREE: T, game } = waypoint;
    const sprig = game.model.cutting;
    const box = new T.Box3(),
      sample = new T.Box3(),
      frame = new T.Matrix4();
    for (let i = 0; i < 128; i++) {
      sprig.step(0.033, false, 17 * Math.cos(i * 0.13), 12 * Math.sin(i * 0.11));
      sprig.root.updateWorldMatrix(true, true);
      const relative = new T.Matrix4().copy(game.model.body.matrixWorld).invert();
      sprig.root.traverseVisible((mesh) => {
        if (!mesh.geometry) return;
        frame.multiplyMatrices(relative, mesh.matrixWorld);
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        box.union(sample.copy(mesh.geometry.boundingBox).applyMatrix4(frame));
      });
    }
    sprig.step(0.1, true, 10, 12);
    return [box.min.x, box.max.y, box.min.z, sprig.canopy.rotation.x, sprig.canopy.rotation.z];
  });
  assert.ok(clearance[0] > 0.026 && clearance[1] < 1.48 && clearance[2] > -5.461, JSON.stringify(clearance));
  assert.deepEqual(clearance.slice(-2), [0, 0]);
  await prepare(page, url);
  assert.deepEqual(
    await page.evaluate(() => [j.pass.watered, j.world.bus.cutting.root.visible, waypoint.game.model.cutting.root.visible]),
    [true, true, true],
  );
  await page.evaluate(() => {
    j.pass.reset();
    act('walk');
  });
  assert.deepEqual(
    await page.evaluate(() => [
      j.pass.halfFare,
      j.pass.cutting,
      j.pass.watered,
      j.world.bus.cutting.root.visible,
      waypoint.game.model.cutting.root.visible,
    ]),
    [0, false, false, false, false],
  );
  console.log(
    'Half Fare · walk from map, voiced hint and miss, rewind, pause, three services, interrupted gift, Sunday loop, replay, watering the cutting, road clearance, saves and ' +
      layouts.length +
      ' layouts',
  );
}
