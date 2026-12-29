import assert from 'node:assert/strict';

export async function backStep(page, checkButtons, layouts) {
  const state = () =>
    page.evaluate(() => {
      const w = j.world,
        f = w.backStep;
      return {
        mode: j.phase,
        phase: f?.phase,
        target: f?.next,
        camera: f?.lens,
        wave: f?.wave,
        berth: j.nearby,
        z: j.driver.z,
        y: j.driver.y,
      };
    });
  const tap = async (p) => page.locator('.rail-pass :visible[data-do="rail:' + p + '"]').tap({ timeout: 3600 });
  await page.evaluate(() => {
    const w = j.world;
    j.driver.reset({ x: -9.479, z: 1 });
    w.snap = true;
    r(0.62);
  });
  assert.equal((await state()).berth, 'platform:0');
  await page.locator('.near [data-do="interact"]').tap();
  await page.evaluate(() => {
    until('barrow');
    r(0.36);
  });
  assert.equal((await state()).mode, 'barrow');
  await checkButtons(page, '.rail-invite', layouts);
  await tap('to3');
  assert.equal((await state()).target, 3);
  const held = await page.evaluate(() => {
    const f = j.world.backStep;
    r(40, () => f.phase === 'ride');
    r(0.56);
    const first = [f.car.z, f.time, j.driver.z, j.driver.y];
    j.key('KeyP');
    r(2);
    const second = [f.car.z, f.time, j.driver.z, j.driver.y];
    j.key('Escape');
    r(0.033);
    return [first, second, j.paused];
  });
  assert.deepEqual(held[0], held[1]);
  assert(!held[2]);
  assert.equal((await state()).phase, 'ride');
  await checkButtons(page, '.ride-options', layouts);
  await tap('wave');
  await tap('camera');
  assert((await state()).wave > 1);
  assert.equal((await state()).camera, 1);
  await page.keyboard.press('c');
  assert.equal((await state()).camera, 2);
  await tap('leave');
  assert.equal((await state()).target, 1);
  await page.evaluate(() => {
    until('walk');
    r(0.32);
  });
  const stop = await state();
  assert.equal(stop.z, -15.5);
  assert.equal(stop.y, 0);
  assert.equal(stop.berth, 'platform:1');
  assert.equal(stop.phase, undefined);

  // A cancelled call and a second booking. Check that quitting midway
  // cannot snapshot Pip suspended above the tracks.
  const returnTrip = await page.evaluate(() => {
    act('book');
    const button = j.content.querySelector('.places [data-do="stand:1"]');
    if (!button) throw Error('No local stop on the walking map');
    button.click();
    until('barrow');
    r(0.11);
    j.key('Escape');
    until('walk');
    r(0.38);
    const before = [j.driver.x, j.driver.z];
    j.key('KeyE');
    until('barrow');
    j.key('Digit3');
    const f = j.world.backStep;
    r(42, () => f.phase === 'ride');
    r(2.23);
    const on = [j.driver.x, j.driver.z, j.driver.y, f.next];
    j.walk();
    r(0.4);
    return { before, on, after: [j.driver.x, j.driver.z, j.driver.y], free: !j.world.backStep && j.phase === 'walk' };
  });
  assert.deepEqual(returnTrip.before, [-9, -15.5]);
  assert.equal(returnTrip.on[3], 2);
  assert(returnTrip.on[2] > 0.26 && returnTrip.on[1] < -18);
  assert.deepEqual(returnTrip.after, [-9, -15.5, 0]);
  assert(returnTrip.free);
  console.log(
    'Back step — booking, pause, three views, early stop, recall, interruption and ' + layouts.length * 2 + ' layouts',
  );
}
