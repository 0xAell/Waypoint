import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { quietPage } from './quiet.mjs';

// Walk, solve, drive and fly under the same fixed-step simulation as a player.
// Use only ordinary game actions to earn progress. Never pre-fill a save.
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
  const page = await browser.newPage({ viewport: { width: 1120, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.addInitScript(quietPage);
  await page.addInitScript(() => {
    localStorage.setItem(
      'waypoint-profile-v1',
      JSON.stringify({ settings: { muted: true, radio: false, announce: false } }),
    );
  });
  const open = async () => {
    await page.goto(server.resolvedUrls.local[0] + '?manual&depot', { timeout: 90000 });
    await page.waitForFunction(() => !!window.waypoint, null, { timeout: 90000 });
    await page.evaluate(async () => {
      window.j = waypoint.journey;
      window.g = waypoint.game;
      window.act = (code) => j.act(code);
      window.run = waypoint.run;
      window.routeData = await import('/src/story/route.ts');
      window.mechanisms = await import('/src/story/machines.ts');
      window.contacts = await import('/tests/saddle.mjs');
      window.launchTests = await import('/tests/departure.mjs');
      window.dockTests = await import('/tests/delivery.mjs');
      window.bankTests = await import('/tests/geography.mjs');
      window.framesTest = await import('/tests/finder.mjs');
      if (!waypoint.audio.muted || window.speechSynthesis) throw Error('Game tests must remain silent');
      window.travel = (code, want) => {
        for (let k = 0; k < 3; k++) {
          act(code);
          run(33, () => j.phase !== 'walk');
          if (j.phase === want) return;
          // A previously unseen ticket may interrupt a walk.
          if (j.phase === 'page') {
            act('walk');
            continue;
          }
          break;
        }
        throw Error(`${code} expected ${want} but landed in ${j.phase} at ${j.driver.x}, ${j.driver.z}`);
      };
      window.notes = () => {
        for (const [i, item] of routeData.clippings.entries()) {
          if (item.z < j.driver.boundary || j.pass.notes.has(i)) continue;
          travel('note:' + i, 'page');
          act('walk');
        }
      };
    });
  };
  await open();
  await page.locator('#hud .story-start').focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => j.phase), 'intro');
  const fleet = await page.evaluate(async () => {
    const { fleetCheck } = await import('/tests/fleet.mjs');
    const { dry, Walker } = await import('/src/inside/quays.ts');
    return fleetCheck({
      ...routeData,
      Walker,
      dry,
      Fleet: j.world.fleet.constructor,
      scene: j.world.scene.clone(false),
    });
  });
  assert.deepEqual(fleet.errors, []);
  assert.equal(fleet.damp, 0, 'The ducklings must keep to dry ground');
  assert(
    fleet.worst < 8.04 && fleet.minBird > 0.44 && fleet.minPlayer > 0.51,
    'Impossible motion or overlapping escort',
  );
  assert(fleet.skip < 120, 'The fleet did not follow Pip');
  console.log('Fleet · six pickup orders, overflight, walking back through the aisle and a complete roll call.');
  assert.equal(
    await page.evaluate(() => {
      run(58, () => j.phase === 'walk');
      waypoint.draw();
      return j.pass.boarded;
    }),
    true,
  );
  await page.keyboard.press('j');
  assert.equal(await page.evaluate(() => j.phase), 'book');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => j.phase), 'walk');

  for (let n = 0; n < 10; n++) {
    const task = await page.evaluate((n) => {
      travel('go:' + n, 'talk');
      if (j.npc !== n) throw Error('Wrong passenger');
      run(0.36);
      for (let k = 0; j.phase === 'talk' && k < 4; k++) act('next');
      run(1);
      const f = j.workshop,
        m = mechanisms;
      const tap = (keys) => {
        for (const i of keys) {
          f.press(i);
          run(0.21);
        }
      };
      const task = routeData.cast[n].task;
      switch (task) {
        case 'echo':
          for (const a of m.tune) {
            run(5);
            tap(a);
          }
          break;
        case 'pipe':
          for (const i of [5, 0, 1, 2, 7, 8, 13, 14, 9]) {
            for (let k = 0; k < 4 && f.joints[i] !== m.delivery[i]; k++) f.press(i);
          }
          break;
        case 'flock':
          for (let k = 0; k < 5 && j.phase === 'walk'; k++) {
            act('gather');
            run(11, () => !j.arriving || j.phase !== 'walk');
          }
          break;
        case 'arms':
          for (let i = 0; i < 3; i++) {
            run(5, () => m.inBand(f.t, i));
            f.press(i);
          }
          break;
        case 'bulbs':
          tap([0, 2, 3, 7]);
          break;
        case 'whales':
          for (const sample of framesTest.frames(j.world)) {
            if (sample.clipped || sample.invisible || sample.gutter <= 0.005)
              throw Error('Misframed print ' + JSON.stringify(sample));
          }
          for (let i = 0; i < 3; i++) {
            f.shortcut('Digit' + (i + 1));
            run(24, () => f.marked === i);
            f.shortcut('Space');
            waypoint.draw(); // Actual framebuffer capture used by the album
          }
          break;
        case 'stew':
          tap([0, 1, 2, 0, 4]);
          break;
        case 'ray':
          tap([4, 0, 1, 6, 7, 3]);
          break;
        case 'roll':
          for (const p of m.safeWay) {
            const b = f.ball;
            b.target = p;
            run(2.44, () => (Math.hypot(b.x - p.x, b.z - p.z) < 4 && Math.hypot(b.vx, b.vz) < 12) || f.stop > 0);
          }
          break;
        case 'souvenirs':
          tap([0, 1, 2]);
          break;
        default:
          throw Error('New quest needs a test');
      }
      run(1.2);
      if (!j.pass.served.has(n) || j.phase !== 'talk') throw Error(task + ' was not solved');
      act('next');
      act('next');
      run(0.66);
      return task;
    }, n);
    console.log('Solved', task);
    if (n === 5) {
      assert.equal(
        await page.evaluate(
          () =>
            new Set(j.world.album.prints.filter((x) => x.startsWith('data:image/jpeg;base64,') && x.length > 2000))
              .size,
        ),
        3,
      );
      await page.evaluate(() => act('air'));
      for (let i = 0; i < 3; i++) {
        assert.equal(
          await page.evaluate((i) => {
            act('flight:' + i);
            if (!i) {
              const sky = bankTests.geography(j.air);
              if (!(sky.lanes > sky.outer + 1 && sky.traffic > 2.3 && sky.trains > 2 &&
                  sky.turn < 13.01 && sky.turn > 12.99 && sky.steps > 9500))
                throw Error('Scenery clearance ' + JSON.stringify(sky));
              const rig = contacts.saddle(j.air);
              if (!(rig.grip < 0.0001 && rig.toe < 0.004 && rig.tip < 0.032 && rig.clearance > 0.04 && rig.span > 2))
                throw Error('Mail harness ' + JSON.stringify(rig));
              const off = launchTests.departure(j.air);
              if (!(
                off.steps > 2300 &&
                off.body > 1 &&
                off.eye > 0.53 &&
                off.line > 0.37 &&
                off.cast < 0.9 &&
                off.y < 0.6
              ))
                throw Error('Departure ' + JSON.stringify(off));
              const d = dockTests.delivery(j.air);
              if (!(
                d.frames > 3400 &&
                d.after === 5 &&
                !d.flags.length &&
                d.afloat < 0.00001 &&
                d.liftOff < 0.0001 &&
                d.dropped < 0.0001 &&
                d.mismatch < 0.00001 &&
                d.rope > 0.1 &&
                d.span < 2.64 &&
                d.heel > -0.003 &&
                d.pads > 0.038 &&
                d.camera > 1 &&
                d.capY > 1.04 &&
                d.nearest > 1 &&
                d.edge < 0.95 &&
                d.focus < 0.89
              ))
                throw Error('Mail delivery ' + JSON.stringify(d));
            }
            act('pilot');
            run(9);
            waypoint.draw();
            act('view');
            run(80, () => j.phase === 'reply');
            if (j.phase !== 'reply') throw Error('No reply from the air mail office');
            if (!j.pass.sorties[i].glide?.guided || document.querySelectorAll('.stamp-line span').length !== 13)
              throw Error('The completed flag strip was not posted');
            act('next');
            return j.pass.mail[i];
          }, i),
          13,
        );
      }
      await page.evaluate(() => act('walk'));
      console.log('Air Mail · all 39 flag pairs and three replies');
    }
    if (n % 3 !== 2) continue;
    const stage = (n - 2) / 3;
    const start = await page.evaluate(() => {
      notes();
      travel('press', 'depart');
      act('ride');
      run(2.7);
      waypoint.draw();
      return g.tour.remaining;
    });
    await page.locator('.bag-round').click({ timeout: 7000 });
    const before = await page.evaluate(() => {
      run(0.4);
      waypoint.draw();
      if (!j.rounding || !j.movingView?.clientWidth) throw Error('Road camera missing');
      return g.tour.remaining;
    });
    assert(before < start);
    await page.keyboard.press('p');
    assert.equal(
      await page.evaluate(() => {
        run(1);
        return g.tour.remaining;
      }),
      before,
    );
    await page.keyboard.press('p');
    for (let k = 1; k <= 3; k++) {
      await page.keyboard.press('e');
      assert.equal(
        await page.evaluate(() => {
          run(20, () => j.cargo.moving);
          run(1.05);
          return j.cargo.count;
        }),
        k,
      );
      if (!stage && k === 1) {
        await page.keyboard.press('b');
        assert.equal(
          await page.evaluate(() => {
            run(0.3);
            return j.rounding;
          }),
          false,
        );
        await page.keyboard.press('b');
        await page.evaluate(() => run(0.3));
      }
    }
    if (!stage) await page.keyboard.press('b');
    const results = await page.evaluate((stage) => {
      run(190, () => !g.tour);
      run(0.78);
      return [g.mode, j.phase, j.pass.stage, j.pass.arches[stage], j.pass.luggage[stage], !!j.movingView];
    }, stage);
    assert.deepEqual(results, ['inside', 'walk', stage + 1, 3, 3, false]);
    console.log('Trip', stage + 1, '· 3 lights, 3 cases, arrived in Alderwick');
  }
  await page.evaluate(() => {
    act('walk');
    notes();
    act('pick');
  });
  for (const ending of ['land', 'roam', 'bridge']) {
    const phase = await page.evaluate((ending) => {
      act('end:' + ending);
      run(10);
      waypoint.draw();
      run(25, () => j.phase === 'credits');
      if (j.phase !== 'credits') throw Error('Missing credits for ' + ending);
      act('pick');
      return j.phase;
    }, ending);
    assert.equal(phase, 'pick');
  }
  await page.evaluate(() => {
    act('walk');
    travel('seat', 'seat');
    run(3);
    waypoint.draw();
    act('walk');
  });
  await open();
  await page.locator('.story-start').click();
  const complete = await page.evaluate(() => {
    const p = j.pass;
    if (p.sorties.some(({ glide }) => !glide || glide.strip !== 'CCCCCCCCCCCCC' || glide.ticks <= 3000))
      throw Error('The Glide times did not survive reopening');
    return [
      j.phase,
      p.stage,
      p.served.size,
      p.notes.size,
      p.ends.size,
      p.last,
      p.mail,
      p.arches,
      p.luggage,
      p.postman,
      p.wings,
      j.world.album.prints.filter(Boolean).length,
    ];
  });
  assert.deepEqual(complete, ['walk', 3, 10, 9, 3, 'bridge', [13, 13, 13], [3, 3, 3], [3, 3, 3], true, true, 3]);
  console.log('All futures · walk back to the last seat · full save and photo album survived reload');
  await page.keyboard.press('j');
  await page.locator('.book-inner [data-do="tab:1"]').click();
  const checkPrints = async (width, height) => {
    await page.setViewportSize({ width, height });
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.querySelectorAll('.photo-strip img')].map((photo) => photo.decode()));
      document
        .querySelector('.photo-strip')
        .previousElementSibling.scrollIntoView({ block: 'start', behavior: 'instant' });
      await new Promise(requestAnimationFrame);
      waypoint.draw();
    });
    const report = await page.evaluate(() => {
      const prints = [...document.querySelectorAll('.photo-strip img')];
      const rects = prints.map((p) => p.getBoundingClientRect());
      const paper = document.querySelector('.pages');
      const edge = paper.getBoundingClientRect();
      return {
        photos: prints.filter(
          (p) => [640, 960].includes(p.naturalWidth) && p.naturalHeight === (p.naturalWidth * 5) / 8,
        ).length,
        fits: rects.every((p) => p.left >= edge.left && p.right <= edge.right && p.width >= 125),
        row:
          rects.every((p) => p.top >= edge.top && p.bottom <= edge.bottom) &&
          rects.every((p, i) => !i || p.left > rects[i - 1].right),
        column: rects.every((p, i) => !i || p.top > rects[i - 1].bottom),
      };
    });
    assert.deepEqual(report, { photos: 3, fits: true, row: width > 600, column: width <= 600 });
  };
  await checkPrints(1440, 900);
  if (process.env.WAYPOINT_SCREENSHOTS) {
    await page.screenshot({ path: 'test-results/journal.jpg', quality: 92 });
  }
  await checkPrints(390, 844);
  await page.locator('[data-do="plate:0"]').click();
  await page.keyboard.press('ArrowLeft');
  await page.locator('.lightbox img').evaluate((photo) => photo.decode());
  assert.equal(await page.locator('.lightbox img').getAttribute('alt'), 'Minnow in the rafters');
  await page.setViewportSize({ width: 844, height: 390 });
  await page.keyboard.press('ArrowRight');
  const visible = await page
    .locator('.lightbox')
    .evaluate((el) => el.clientWidth === el.scrollWidth && el.clientHeight === el.scrollHeight);
  assert(visible, 'Full photograph does not fit in landscape');
  await page.keyboard.press('Escape');
  assert(await page.locator('[data-do="plate:0"]').evaluate((b) => b === document.activeElement));
  console.log('Full silhouette captured, album survived reload and opened on desktop and phone');
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await server.close();
}
