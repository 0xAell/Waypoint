import { checkPrint } from './prints.mjs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { measureBoarding, readTicket } from './boarding.mjs';
import { measureReader } from './reader.mjs';
import { instruments } from './instruments.mjs';
import { conduct } from './round.mjs';
import { journal } from './journal.mjs';
import { gifts } from './pockets.mjs';
import { portraitScreens } from './conversation.mjs';
import { pipRig } from './pip.mjs';
import { quietPage } from './quiet.mjs';

// Cover the path from a cold first frame into the story, then back to a
// previously parked bus. Speaker output is disconnected for every page.
const server = await createServer({
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 0, strictPort: true, open: false, hmr: false, watch: null },
});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({
    headless: true,
    args: [
      '--mute-audio',
      ...(process.platform === 'darwin' ? ['--enable-gpu', '--use-angle=metal'] : ['--enable-unsafe-swiftshader']),
    ],
  });
  const page = await browser.newPage({ viewport: { width: 1240, height: 770 }, hasTouch: true });
  const errors = [];
  page.setDefaultTimeout(120000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.addInitScript(quietPage);
  await page.addInitScript(() =>
    localStorage.setItem(
      'waypoint-profile-v1',
      JSON.stringify({ settings: { muted: true, radio: false, announce: false } }),
    ),
  );
  const url = server.resolvedUrls.local[0] + '?manual';
  const ready = async () => {
    await page.waitForFunction(() => !!window.waypoint);
    await page.evaluate(() => {
      window.j = waypoint.journey;
      window.g = waypoint.game;
      window.r = waypoint.run;
      window.act = (s) => j.act(s);
      window.check = (ok, message) => {
        if (!ok) throw Error(message);
      };
      window.until = (phase) => {
        r(j.phase === 'intro' ? 58 : 24, () => j.phase === phase);
        check(j.phase === phase, `Expected ${phase} from ${j.phase}, at ${j.driver.z}`);
      };
      check(waypoint.audio.muted && !window.speechSynthesis, 'Speaker isolation');
      check(!document.querySelector('#platform'), 'Duplicate launch menu');
    });
  };

  // Hold the engine script. A tap during setup must select a valid mode
  // and survive the handover from the photograph to WebGL.
  let start;
  const barrier = new Promise((resolve) => {
    start = resolve;
  });
  await page.route(
    '**/src/main.ts*',
    async (route) => {
      await barrier;
      await route.continue();
    },
    { times: 1 },
  );
  await page.goto(url, { waitUntil: 'commit' });
  try {
    await page.locator('#platform .story-start').click();
    assert.equal(await page.locator('#platform').getAttribute('data-choice'), 'story-start');
  } finally {
    start();
  }
  await ready();
  await page.evaluate(() => {
    check(j.phase === 'intro', 'Early play choice');
    check(!g.streetReady && !g.traffic, 'Early story should not wait for the road');
    const count = g.scene.children.length;
    check(!g.scene.children.includes(g.model.root), 'Partial road exposed while boarding');
    for(let k=0;k<4;k++) check(!g.prepareStreet(), 'Expected an incremental scene build');
    check(g.scene.children.length === count, 'Street appeared in the middle of staging');
    const ticket = j.world.scene.getObjectByName('night-ticket');
    r(0.1);
    check(!ticket.visible, 'Ticket should be inside machine');
    r(3.8);
    check(ticket.visible, 'Ticket should be printed');
    r(10, () => j.index === 2 && j.timer > 1);
    check(j.phase === 'intro' && j.index === 2 && !ticket.visible, 'Row twelve');
    check(j.world.bus.scarf.parcel.visible, 'No scarf');
  });
  await page.locator('.story [data-do="take-scarf"]').click();
  await page.evaluate(() => {
    until('walk');
    // Probe the second scene pass without depending on GPU timing. Only a
    // stationary camera can reuse the texture. The test owns this camera.
    const { tide, scene, camera } = j.world;
    const c = camera.clone();
    c.position.set(0, 2.5, 4);
    c.lookAt(0, 0, -4);
    const capture = tide.capture.render;
    const clock = tide.time.value;
    try {
      let n = 0;
      tide.capture.render = () => ({ id: ++n });
      const sample = (delta, use = true) => {
        tide.time.value = clock + delta;
        tide.reflect(waypoint.renderer, scene, c, use);
      };
      sample(0, false);
      for (let i = 0; i < 60; i++) sample(i / 60);
      check(n === 20, 'Expected 20 stationary reflections in 60 frames, got ' + n);
      c.position.x += 0.01;
      sample(0.99);
      check(n === 21, 'Camera motion did not refresh water');
      c.aspect *= 0.9;
      c.updateProjectionMatrix();
      sample(0.99);
      check(n === 22, 'Resize did not refresh water');
      sample(1, false);
      check(!tide.uniforms.reflection.value && !tide.uniforms.wet.value, 'Old reflection in fallback');
      sample(1);
      check(n === 23, 'No new texture after fallback');
      console.log('Water · 20 secondary passes in 60 still frames, immediate pan, resize and return');
    } finally {
      tide.capture.render = capture;
      tide.time.value = clock;
      tide.reflect(waypoint.renderer, scene, c, false);
    }
    check(j.pass.scarf === 1 && j.world.carried.visible && !j.world.bus.scarf.parcel.visible, 'Carrying the scarf');
    act('go:0');
    until('talk');
    r(0.22);
    check(j.pass.scarf === 2 && j.world.returned.visible && !j.world.carried.visible, 'Returning the scarf');
    act('walk');
  });
  await page.keyboard.press('j');
  await page.locator('.story [data-do="sheet"]').first().click();
  await page.evaluate(() => {
    until('sheet');
    r(0.8);
  });
  const stopPoint = (n) =>
    page.evaluate((n) => {
      r(0.56);
      waypoint.draw();
      const t = j.world.bus.timetable,
        mesh = t.ink;
      const v = mesh.position.clone().set(0, 0.48 * (0.5 - (217 + (n + 0.5) * 64) / 1024), 0);
      v.applyMatrix4(mesh.matrixWorld).project(j.world.camera);
      const x = ((v.x + 1) * innerWidth) / 2,
        y = ((1 - v.y) * innerHeight) / 2;
      check(
        document.elementFromPoint(x, y)?.id === 'view',
        'Hidden stop ' + n + ' at ' + innerWidth + ' × ' + innerHeight,
      );
      check(
        t.hit(x, y, j.world.camera) === n,
        'Projected stop ' + n + ' at ' + innerWidth + ' × ' + innerHeight + ' hit ' + t.hit(x, y, j.world.camera),
      );
      return [x, y];
    }, n);
  for (const [width, height, n] of [
    [320, 568, 10],
    [375, 812, 0],
    [568, 320, 5],
    [768, 1024, 10],
    [1240, 770, 0],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(() => Math.abs(j.world.camera.aspect - innerWidth / innerHeight) < 0.001);
    await page.touchscreen.tap(...(await stopPoint(n)));
    assert.equal(await page.evaluate(() => j.world.bus.timetable.picked), n, 'Timetable at ' + width + ' x ' + height);
  }
  await page.evaluate(() => {
    const heard = new Set();
    for (let i = 0; i < 11; i++) {
      check(j.role === 'stops' && j.world.bus.timetable.picked === i, 'Wrong station');
      heard.add(j.cue);
      act('station:1');
    }
    check(heard.size === 11, 'Missing stops');
    check(j.pass.calls === 2047 && j.world.bus.timetable.count === 11, 'A replay duplicated a punch');
    act('turn-sheet');
    r(0.75);
    check(
      j.world.bus.timetable.back && document.querySelector('.run-slip p').textContent.includes('chimneys'),
      'Message on back',
    );
  });
  const sheetReady = page.waitForEvent('download');
  await page.locator('[data-do="save-sheet"]').click();
  const sheetCopy = await sheetReady;
  assert.equal(sheetCopy.suggestedFilename(), 'Waypoint - Timetable and harbour.jpg');
  assert.equal(await sheetCopy.failure(), null);
  await checkPrint(sheetCopy, [3072, 2048]);
  await sheetCopy.delete();
  await page.keyboard.press('Escape');
  await page.keyboard.press('j');
  await page.locator('.story [data-do="find:0"]').first().click();
  await page.evaluate(() => {
    until('reader');
    check(j.pass.reader === 1 && j.cue === 'card', 'Library card');
    const reader = j.world.bus.reader;
    act('find:2');
    until('reader');
    r(0.25);
    check(j.cue === 'reader', 'Meet the reader');
    act('read:0');
    r(1);
    check(j.cue === 'page', 'First page');
    act('read:1');
    r(1.5);
    check(j.cue === 'page2', 'Last page');
    act('read:2');
    r(0.3);
    check(j.pass.reader === 2, 'Carry the book');
    act('find:0');
    until('reader');
    check(j.pass.reader === 3, 'Return the book');
    check(reader.book.parent === reader.desk && reader.book.visible, 'Book left behind at desk');
    act('find:1');
    until('reader');
  });
  const clearances = await page.evaluate(measureReader);
  for (const [key, value] of Object.entries(clearances)) assert(value > -0.002, `${key} overlaps by ${-value}`);
  assert(clearances.headroom > 0.41 && clearances.edge > 0.14, 'Keep the whole jump visible');
  assert(clearances.water < 0.004 && clearances.saucer > 0, 'Check saucer height');
  assert(clearances.pad < 0.001 && clearances.carpet < 0.001, 'Feet rest on rug and mat');
  assert(clearances.shelf > 0.04 && clearances.panelling > 0.012 && clearances.lid > 0.009, 'Counter and case clear');
  await page.evaluate(() => {
    const reader = j.world.bus.reader;
    const stop = reader.animal.cat.position;
    check(j.pass.reader === 4 && stop.distanceTo(reader.rest) < 0.2, 'Settle at the counter');
    act('walk');
    act('title');
  });

  await page.locator('#hud .practice-start').click();
  await page.keyboard.down('w');
  await page.evaluate(() => {
    r(2);
    check(!g.canWalk && g.bus.v > 0.16, 'Accelerating');
  });
  await page.keyboard.up('w');
  await page.keyboard.press('b');
  assert.equal(await page.evaluate(() => g.mode), 'drive');
  await page.keyboard.down('Space');
  await page.evaluate(() => {
    r(9, () => g.canWalk);
    r(0.35);
    check(g.canWalk, 'Stopping at the kerb');
    const damage = g.model.damage;
    damage.hit({ closing: 6, lx: 0.7, lz: 5.55, nx: 0, nz: 1, impulse: 24000, surface: 'car' }, g.bus.yaw);
    check(damage.wear > 0, 'Wear fixture');
    window.statusOfBus = () => JSON.stringify([g.bus.x, g.bus.z, g.bus.yaw, g.model.damage.wear, g.s, g.shift, g.view]);
    window.beforeWalk = statusOfBus();
  });
  await page.keyboard.up('Space');
  await page.keyboard.press('b');
  await page.evaluate(() => {
    r(0.52);
    check(j.parked && j.phase === 'walk' && j.driver.z > 24, 'Walk from cab');
    check(j.world.camera.position.z < 27 && j.world.camera.position.y < 2.4, 'Stay inside the cab');
    check(j.world.returned.visible && j.pass.reader === 4, 'The two entrances share a story');
    act('seat');
    until('seat');
    act('walk');
    act('find:1');
    until('reader');
    check(j.cue === 'curled', 'Counter after boarding');
    act('walk');
    check(statusOfBus() === beforeWalk, 'The bus moved while parked');
  });
  await page.keyboard.press('b');
  assert(await page.evaluate(() => g.mode === 'drive' && statusOfBus() === beforeWalk));
  await page.keyboard.press('b');
  await page.keyboard.down('s');
  await page.evaluate(() => {
    r(0.45);
    check(j.nearby === 'back-cab', 'Reach driver seat');
  });
  await page.keyboard.up('s');
  await page.keyboard.press('e');
  assert(
    await page.evaluate(() => g.mode === 'drive' && statusOfBus() === beforeWalk),
    'Taking the wheel must not restart the drive',
  );
  await page.setViewportSize({ width: 375, height: 780 });
  await page.locator('.drive .bag-round').tap();
  await page.evaluate(() => {
    r(0.2);
    const rect = (s) => document.querySelector(s).getBoundingClientRect();
    check(rect('.mission:not([hidden])').right < rect('.story-tools').left, 'Touch controls overlap');
    check(j.parked && j.active, 'Touch visit');
    waypoint.draw();
    const { world } = j;
    check(
      !world.bus.station.visible && world.bus.root.getObjectByName('parked-street')?.visible,
      'Street at parking place',
    );
    check(g.model.root.visible, 'External coach restored');
  });
  await page.locator('.story-tools .back-cab').tap();
  assert(await page.evaluate(() => g.mode === 'drive' && statusOfBus() === beforeWalk));
  await page.reload();
  await ready();
  await page.evaluate(async () => {
    check(j.pass.scarf === 2 && j.pass.reader === 4, 'Resume story');
    check(j.pass.callCount === 11, 'Announcements missing after reload');
    const { storySlot, albumSlot, readStorySlot } = await import('/src/story/storage.ts');
    const save = localStorage.getItem(storySlot);
    const old = JSON.parse(save);
    delete old.scarf;
    delete old.reader;
    localStorage.setItem('waypoint-something-v1', JSON.stringify(old));
    localStorage.setItem('waypoint-something-album-v1', '["photo"]');
    check(readStorySlot(storySlot) === save, 'Newer save was overwritten');
    localStorage.removeItem(storySlot);
    localStorage.removeItem(albumSlot);
    check(readStorySlot(storySlot) === JSON.stringify(old), 'Import earlier progress');
    check(readStorySlot(albumSlot) === '["photo"]', 'Import album');
    check(localStorage.getItem(storySlot) === JSON.stringify(old), 'Migration persisted');
  });
  // Interrupt a second departure during construction. The same iterator
  // must still be usable afterwards, with the settings panel in charge.
  await page.evaluate(() => {
    waypoint.manual(false);
    document.querySelector('#hud .story-start').click();
    check(document.querySelector('#hud .story-start').getAttribute('aria-pressed') === 'true', 'No punch on ticket');
    document.querySelector('#hud .tune-card').click();
  });
  await page.waitForFunction(() =>
    !!document.querySelector('dialog[open]') && !document.querySelector('#hud .story-start[aria-pressed]'));
  await page.evaluate(() => {
    waypoint.manual(true);
    check(g.mode === 'title' && !j.active, 'Departure interrupted the options panel');
  });
  await page.locator('dialog[open] [data-dismiss]').click();
  // Choose to walk during the ticket feed. The driver can keep listening
  // at the back of the bus, or investigate the rows, at their own pace.
  await page.evaluate(() => {
    j.pass.reset();
    j.enter();
    r(2.75);
  });
  await page.locator('.story [data-do="on-foot"]').tap();
  await page.evaluate(() => {
    r(2);
    check(j.phase === 'intro' && !j.pass.boarded, 'Boarding interrupted');
    until('walk');
    check(j.driver.z > 24 && j.cue === 'seats' && j.pass.boarded, 'Board on foot');
    r(9);
    check(j.cue === 'seats' && j.driver.z > 24, 'Nell gave away the surprise');
    act('quay');
    r(3);
    check(j.cue === 'gate', 'Row twelve cue');
    r(6);
    check(j.cue === 'town' && j.driver.z < 7, 'Town cue');
    const feet = j.world.project(j.driver, 0);
    const captions = j.caption.getBoundingClientRect();
    check(feet.visible && feet.y < captions.top, 'Pip hidden under subtitles on quay');
    r(29);
    check(j.cue === 'first' && j.phase === 'walk', 'Finish the guided walk');
    act('title');
    j.pass.reset();
    j.enter();
    r(2);
  });
  await page.keyboard.down('w');
  await page.evaluate(() => {
    until('walk');
    const first = j.driver.z;
    r(0.83);
    check(j.driver.z < first - 0.8, 'Held forward input lost on the steps');
  });
  await page.keyboard.up('w');
  await page.evaluate(() => {
    act('title');
    j.pass.reset();
    j.enter();
    r(7.32);
    check(j.cue === 'seats' && j.remaining > 0, 'Partway down the aisle');
  });
  await page.keyboard.press('ArrowUp');
  await page.evaluate(() => {
    check(j.phase === 'walk' && j.remaining < j.length - 0.5 && !j.caption.hidden, 'Nell interrupted');
    const cam = j.world.camera.position.clone();
    r(1 / 60);
    check(cam.distanceTo(j.world.camera.position) < 0.3, 'Camera jumped on handover');
  });
  await page.evaluate(() => {
    act('title');
    j.pass.reset();
    j.enter();
  });
  let ticketFrames = 0;
  for (const [width, height] of [
    [320, 568],
    [360, 926],
    [390, 844],
    [568, 320],
    [844, 390],
    [1024, 768],
    [1240, 770],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(() => Math.abs(j.world.camera.aspect - innerWidth / innerHeight) < 0.001);
    ticketFrames += await page.evaluate(readTicket);
  }
  console.log('Boarding ticket ·', ticketFrames, 'projected frames with large captions');
  await page.evaluate(() => {
    act('title');
    j.pass.reset();
    j.enter();
  });
  const passage = await page.evaluate(measureBoarding);
  assert.ok(passage.distance > 8, 'Did not reach the saloon');
  assert.ok(passage.gap >= 0.4, 'Obstacle within a passenger’s reach ' + JSON.stringify(passage));
  assert.ok(passage.maxTurn < 80, 'Uncomfortable pan ' + JSON.stringify(passage));
  console.log(
    'Boarding clearance',
    (passage.gap * 100).toFixed(1) + ' cm each side',
    '· peak turn',
    passage.maxTurn.toFixed(1) + '°/s',
  );
  const pan = await page.evaluate(async () => {
    const { sightlines } = await import('/tests/sightlines.mjs');
    return sightlines(j.world);
  });
  assert.ok(pan.frames > 14500 && pan.actors > 1400, 'Incomplete quay sweep ' + JSON.stringify(pan));
  assert.ok(pan.turn < 0.61 && pan.closest > 2.75, 'Abrupt swing at a wall ' + JSON.stringify(pan));
  assert.ok(pan.low < 0.821 && pan.side < 0.08 && pan.high > 0.34, 'Pip outside safe frame ' + JSON.stringify(pan));
  assert.equal(pan.obstructions, 0, 'Occluded by cast ' + JSON.stringify(pan));
  console.log(
    'Quay sightlines',
    pan.frames,
    'views ·',
    pan.actors,
    'cast crossings ·',
    pan.closest.toFixed(2),
    'm closest lens',
  );
  const walkCamera = await page.evaluate(async () => {
    const { follow } = await import('/tests/follow.mjs');
    return follow(j.world);
  });
  assert.ok(
    walkCamera.frames > 6150 && walkCamera.arrived === 14,
    'Incomplete guide check ' + JSON.stringify(walkCamera),
  );
  assert.ok(
    walkCamera.heading < 94 && walkCamera.rate < 190 && walkCamera.jump < 0.3,
    'Sudden change of bearing ' + JSON.stringify(walkCamera),
  );
  assert.ok(
    walkCamera.near > 1.48 && walkCamera.side < 0.39 && walkCamera.rise < 0.56 && !walkCamera.blocked,
    'Sightline lost on a guided walk ' + JSON.stringify(walkCamera),
  );
  console.log(
    'Guided walks',
    walkCamera.arrived,
    '·',
    walkCamera.frames,
    'frames ·',
    walkCamera.heading.toFixed(1) + '°/s maximum turn',
  );
  const parcels = await page.evaluate(async () => {
    const { sorting } = await import('/tests/sorting.mjs');
    return sorting(j.world);
  });
  const handoff = JSON.stringify(parcels);
  assert.ok(parcels.pickups === 12 && parcels.drops === 12 && parcels.samples > 5100, 'Parcel cycle ' + handoff);
  assert.ok(parcels.error < 1e-5 && parcels.heel < 1e-6 && parcels.glide < 2.53, 'Slip ' + handoff);
  assert.ok(parcels.clearance > 0.024, 'Porter clearance ' + handoff);
  console.log(
    'Parcel handovers',
    parcels.samples,
    'frames ·',
    parcels.drops,
    'drops ·',
    (100 * parcels.clearance).toFixed(1),
    'cm minimum clearance',
  );
  await pipRig(page);
  await gifts(page);
  const portraits = await portraitScreens(page);
  assert.ok(portraits.samples >= 540);
  console.log('Conversations', portraits.samples, 'frames across', portraits.sizes, 'screen sizes');
  await instruments(page);
  await journal(page);
  await conduct(page);
  assert.deepEqual(errors, []);
  console.log(
    'The Long Aisle · early tap, handover, scarf, timetable, reader, parking, keyboard, touch, old and new saves verified.',
  );
} finally {
  await browser?.close();
  await server.close();
}
