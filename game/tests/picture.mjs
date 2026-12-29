import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { connect } from './gamepad.mjs';
import { quietPage } from './quiet.mjs';
import { printSize } from './prints.mjs';

function setup() {
  const { game: g, run, draw } = window.waypoint;
  window.g = g;
  g.audio.setMuted(true);
  g.audio.announce = false;
  g.start(1, true);
  run(0.25);
  draw();
  window.park = (i) => {
    if (waypoint.roadPhoto.active) throw Error('Close camera before moving');
    g.s = i < 0 ? g.route.stops[4] + 167 : g.route.stops[i];
    g.lat = 2.1;
    g.bus.place(g.s, g.lat);
    g.traffic.clear(g.s, 30);
    g.traffic.update(0, g.bus, g.s, g.lat);
    run(0.08);
    draw();
  };
  window.sceneTime = () => [
    g.time,
    g.shift,
    g.bus.x,
    g.bus.z,
    g.bus.v,
    g.bus.yaw,
    g.model.damage.wear,
    g.weather.tracksLaid,
    ...g.traffic.cars.flatMap((c) => [c.s, c.u]),
  ];
  window.colours = () =>
    g.model.finish.panels.map((panel) => {
      const { array } = panel.attributes.color;
      let n = 0;
      for (let i = 0; i < array.length; i++) n += (1 + (i % 39)) * array[i];
      return n;
    });
}

function overflow() {
  const modal = document.querySelector('.picture-run');
  return [...modal.querySelectorAll('button,input,.film-holder,h2,blockquote')]
    .filter((el) => {
      const { width, height, left, right, bottom, top } = el.getBoundingClientRect();
      return width && height && (top < -0.5 || left < -0.5 || right > innerWidth + 1 || bottom > innerHeight + 1);
    })
    .map((b) => b.dataset.run || b.className || b.tagName);
}

const server = await createServer({
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 0, hmr: false, open: false, watch: null },
});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({
    args: [
      '--mute-audio',
      ...(process.platform === 'darwin' ? ['--enable-gpu', '--use-angle=metal'] : ['--enable-unsafe-swiftshader']),
    ],
  });
  const p = await browser.newPage({ viewport: { width: 1360, height: 800 }, acceptDownloads: true });
  p.setDefaultTimeout(60000);
  await p.addInitScript(quietPage);
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  const go = async () => {
    await p.goto(server.resolvedUrls.local[0] + '?manual', { waitUntil: 'domcontentloaded', timeout: 120000 });
    await p.waitForFunction(() => window.waypoint !== undefined);
    await p.evaluate(setup);
  };
  const button = (key) => p.locator('[data-run="' + key + '"]').first();
  const press = (key) => p.keyboard.press(key);
  const click = (key) => button(key).click();
  const page = () => p.evaluate(() => document.querySelector('.picture-run')?.dataset.page);
  const sizes = [
    [1360, 800],
    [1024, 600],
    [768, 1024],
    [390, 844],
    [320, 568],
    [844, 390],
    [568, 320],
  ];
  async function fit(mode) {
    assert.equal(await page(), mode);
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height });
      await p.evaluate(() => {
        const touch = innerWidth < 920;
        g.profile.settings.touch = touch;
        document.documentElement.classList.toggle('touch', touch);
        document.querySelector('.picture-run').scrollTop = 0;
      });
      const excess = await p.evaluate(overflow);
      assert.deepEqual(excess, [], mode + ' ' + width + '×' + height + ' ' + excess.join(','));
    }
    await p.setViewportSize({ width: 1360, height: 800 });
    await p.evaluate(() => {
      g.profile.settings.touch = false;
      document.documentElement.classList.remove('touch');
    });
  }
  const proof = process.env.WAYPOINT_PICTURE_PROOFS;
  if (proof) await mkdir(proof, { recursive: true });
  const save = async (key = 'save', dims = [1920, 1200], name = '') => {
    const [file] = await Promise.all([p.waitForEvent('download'), click(key)]);
    assert.match(file.suggestedFilename(), /^Waypoint - .*\.jpg$/);
    const bytes = await readFile(await file.path());
    assert.deepEqual(printSize(bytes), dims);
    if (proof && name) await file.saveAs(join(proof, name + '.jpg'));
    return bytes.length;
  };
  await go();
  assert.equal(await p.evaluate(() => g.profile.city.filter(Boolean).length), 0);
  const claret = await p.evaluate(() => colours());
  const before = await p.evaluate(() => sceneTime());
  await press('v');
  await fit('finder');
  await press('c');
  await press('t');
  await click('hour-2');
  await p.locator('[data-dial=angle]').focus();
  await press('ArrowLeft');
  assert.equal(await p.locator('[data-dial=angle]').inputValue(), '-1');
  await press('r');
  assert.equal(await p.locator('[data-dial=angle]').inputValue(), '0');
  await p.evaluate(() => waypoint.run(12));
  assert.deepEqual(await p.evaluate(() => sceneTime()), before);
  assert.equal(await p.evaluate(() => g.freeLight), 0.911);
  await click('expose');
  await fit('print');
  assert.ok((await save('save', [1920, 1200], '01')) > 50000);
  const first = await p.evaluate(() => g.profile.city[0]);
  assert.match(first, /^data:image\/jpeg;base64,/);
  await click('find');
  await click('before');
  await click('hour-0');
  await click('expose');
  await fit('print');
  assert.equal(await p.evaluate(() => g.profile.city[0]), first);
  await click('swap');
  assert.notEqual(await p.evaluate(() => g.profile.city[0]), first);
  await press('j');
  assert.equal(await page(), 'album');
  assert.ok(await button('coat').isDisabled());
  await click('see-3');
  await fit('leaf');
  await press('Escape');
  assert.equal(await page(), 'album');
  await press('Escape');
  assert.equal(await page(), 'finder');
  await press('Escape');
  assert.equal(await page(), undefined);
  assert.deepEqual(await p.evaluate(() => sceneTime()), before);
  console.log(
    'Shutter · advancing 720 fixed steps leaves the world still. First print, discarded retake, exchange and ' +
      sizes.length +
      ' screen sizes verified.',
  );

  // Walk through the actual public camera, standing at each authored bay.
  const hours = [0, 2, 1, 3, 0, 2, 3, 3, 1, 0, 2];
  for (let i = 1; i < 11; i++) {
    await p.evaluate((i) => {
      park(i);
      g.view = ['chase', 'cab', 'wheel'][i % 3];
    }, i);
    await p.locator('.drive .take-picture').click();
    assert.equal(await p.evaluate(() => waypoint.roadPhoto.place), i);
    if (i === 6) {
      assert.equal(await button('hour-1').count(), 0);
      await fit('finder');
      assert.match(await button('expose').textContent(), /print/);
    } else await click('hour-' + hours[i]);
    await click('expose');
    if (proof || i === 6) await save('save', [1920, 1200], String(i + 1).padStart(2, '0'));
    assert.equal(await p.evaluate(() => g.profile.city.filter(Boolean).length), i + 1);
    if (i < 10) await press('v');
  }
  await click('album');
  assert.equal(await p.locator('.road-mat.kept img').count(), 11);
  assert.ok((await save('poster', [3300, 2550], 'loop')) > 180000);
  assert.equal(await p.evaluate(() => g.profile.harbour), false);
  await click('coat');
  assert.equal(await page(), 'finder');
  const green = await p.evaluate(() => colours());
  assert.ok(green.length >= 3 && green.every((n, i) => n !== claret[i]), 'Body and hinged leaves should change');
  assert.equal(await p.evaluate(() => g.model.blindText), 'Picture run');
  await click('album');
  await click('coat');
  assert.deepEqual(await p.evaluate(() => colours()), claret);
  await click('album');
  await click('coat');
  await press('v');
  const parcel = await p.evaluate(async () => {
    const { pack, readCase } = await import('/src/story/passport.ts');
    const { pass, prints, album } = waypoint.journey;
    const save = pack({ pass, prints, album, profile: g.profile }, 'All the way round');
    const file = new File([JSON.stringify(save)], 'Line 13.json');
    const back = await readCase(file);
    return [
      file.size,
      back.duty.city.filter(Boolean).length,
      back.duty.city.every((data, i) => data === g.profile.city[i]),
    ];
  });
  assert.ok(parcel[0] < 506000 && parcel[1] === 11 && parcel[2]);
  await go();
  assert.deepEqual(await p.evaluate(() => colours()), green);
  assert.equal(await p.evaluate(() => g.profile.city.filter(Boolean).length), 11);
  await p.evaluate(() => {
    g.start(1);
    waypoint.run(0.1);
  });
  assert.deepEqual(await p.evaluate(() => colours()), claret);
  await press('v');
  assert.equal(await page(), undefined);
  console.log(
    'Picture Run · eleven keepsakes in ' +
      parcel[0] +
      ' bytes with the journey. 300 dpi route poster, green enamel, doors, restoration and service colours passed.',
  );

  await p.evaluate(() => {
    g.start(1, true);
    park(-1);
  });
  await press('v');
  assert.equal(await p.evaluate(() => waypoint.roadPhoto.place), -1);
  await fit('finder');
  const loss = await p.evaluate(() => {
    window.gpu = waypoint.renderer.getContext().getExtension('WEBGL_lose_context');
    if (!window.gpu) return false;
    window.gpu.loseContext();
    return true;
  });
  if (loss) {
    await p.waitForSelector('dialog.recovering #problem:not([hidden])');
    await press('Escape');
    assert.ok(
      await p.evaluate(
        () =>
          document.querySelector('.picture-run').inert && !!document.querySelector('#problem').closest('dialog:modal'),
      ),
    );
    await p.evaluate(() => gpu.restoreContext());
    await p.waitForFunction(() => document.querySelector('#problem').hidden);
    assert.equal(await page(), 'finder');
    assert.ok(await p.evaluate(() => !document.querySelector('.picture-run').inert));
  }
  const old = await p.evaluate(() => g.profile.city.join(''));
  await click('expose');
  await fit('print');
  assert.equal(await button('swap').count(), 0);
  await press('v');
  await p.evaluate(() => {
    g.start(1, true, 'bridge');
    waypoint.run(0.1);
    waypoint.draw();
  });
  await press('v');
  assert.equal(await p.evaluate(() => waypoint.roadPhoto.place), -1);
  await click('hour-1');
  await press('v');
  assert.equal(await p.evaluate(() => g.freeLight), 0.778);
  assert.ok(
    await p.evaluate(() => {
      const t = g.time;
      waypoint.run(0.25);
      waypoint.draw();
      return g.time > t && g.freeCam === null;
    }),
  );
  assert.equal(await p.evaluate(() => g.profile.city.join('')), old);
  await connect(p);
  await p.evaluate(() => {
    window.j = waypoint.journey;
    sample();
    sample({ 11: 1, 3: 1 });
    sample();
    check(waypoint.roadPhoto.active && waypoint.roadPhoto.state === 'finder', 'Open camera with stick and view');
    sample({}, [0, 0, -0.8, 0.7], 12);
    sample();
    sample({ 7: 1 });
    sample();
    const dial = (name) => document.querySelector('[data-dial="' + name + '"]').valueAsNumber;
    check(dial('angle') < -3 && dial('rise') < -2 && dial('zoom') > 1, 'Reframe on right stick and trigger');
    tap(2);
    check(dial('angle') === 0 && dial('zoom') === 1, 'Cycle the lens');
    tap(3);
    check(waypoint.roadPhoto.state === 'album', 'Open road book');
    tap(1);
    check(waypoint.roadPhoto.state === 'finder', 'Return to road camera');
    tap(9);
    check(!waypoint.roadPhoto.active && g.mode === 'drive', 'Back to driving');
  });
  console.log('Controller · chord, shutter menu, lenses, stick, triggers, album, back and resume.');
  assert.deepEqual(errors, []);
  console.log(
    'Loose print and test course leave the album intact.' +
      (loss ? ' Graphics interruption recovered with the camera open.' : ''),
  );
} finally {
  await browser?.close();
  await server.close();
}
