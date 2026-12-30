import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { marquee } from './marquee.mjs';
import { quietPage } from './quiet.mjs';
import { driveFromHud } from './night.mjs';
import { cabSpace } from './cab.mjs';
import { morning } from './morning.mjs';
import { priority } from './priority.mjs';
import { coachPassages } from './coach.mjs';

// Local, headless browser. No live account, network services or real-time waits
// are needed to play through a shift. The driver is excluded from the release.
const server = await createServer({
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 0, strictPort: true, open: false, hmr: false, watch: null },
});
let browser;
try {
  await server.listen();
  const url = server.resolvedUrls.local[0];
  browser = await chromium.launch({ args: ['--mute-audio', ...(process.platform === 'darwin' ? ['--enable-gpu', '--use-angle=metal'] : ['--enable-unsafe-swiftshader'])] });
  const errors = [];
  const open = async (touch = false) => {
    const p = await browser.newPage({
      hasTouch: touch, isMobile: touch,
      viewport: touch ? { width: 390, height: 844 } : { width: 1024, height: 640 },
    });
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (e) => { if (e.type() === 'error') errors.push(e.text()); });
    p.setDefaultTimeout(60000);
    await p.addInitScript(quietPage);
    if (touch) {
      // Privacy modes and some embedded browsers do not permit storage.
      await p.addInitScript(() => {
        Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Storage disabled'); } });
      });
    } else {
      await p.addInitScript(() => localStorage.setItem('waypoint-profile-v1', JSON.stringify({
        settings: { muted: true, radio: false, announce: false },
      })));
    }
    await p.goto(url + '?manual&depot', { timeout: 90000 });
    await p.waitForFunction(() => !!window.waypoint, undefined, { timeout: 90000 });
    await p.evaluate(() => {
      waypoint.manual(true);
      window.g = waypoint.game;
      g.audio.setMuted(true);
      g.audio.announce = false;
      if (window.speechSynthesis) throw Error('Speech output enabled in test');
    });
    return p;
  };

  const p = await open();
  await marquee(p);
  console.log('Boarding, seating and exit paths', await p.evaluate(coachPassages));
  console.log('Driver clearance', await p.evaluate(priority));
  console.log('Cab clearance and steering', await p.evaluate(cabSpace));
  const run = (t) => p.evaluate((t) => waypoint.run(t), t);
  const press = (key) => p.keyboard.press(key);
  const check = (read, expected = true) => p.evaluate(read).then((v) => assert.deepEqual(v, expected));

  // Validate the entire deal, including constraints which can only be satisfied
  // by displacing an earlier passenger. The same numbered night is replayable.
  const variations = await p.evaluate(async () => {
    const { bookings } = await import('/src/passengers/roster.ts');
    const orders = new Set();
    for (let n = 1; n <= 1000; n++) {
      const passengers = bookings(n);
      if (passengers.length !== 10 || new Set(passengers.map((r) => r.def.id)).size !== 10 ||
        passengers.some(({ leg, to, def }, i) => leg !== i + 1 || !def.homes.includes(leg) ||
          (n === 1 && def.home !== leg) || to > 11 || to <= leg ||
          (def.id === 'professor' && to < 5))) throw Error(`Invalid night ${n}`);
      const signature = (rows) => rows.map((r) => r.def.id + r.to).join('/');
      if (signature(passengers) !== signature(bookings(n))) throw Error('Unstable deal');
      orders.add(passengers.map((r) => r.def.id).join('/'));
    }
    return orders.size;
  });
  assert.ok(variations > 1);
  console.log(`1,000 complete and repeatable schedules · ${variations} different orders`);

  await p.locator('.help').click();
  await p.locator('[data-tab="3"]').click();
  await p.locator('[data-setting="reduced"]').click();
  await press('Escape');
  await p.locator('.title.on .big').click();
  await check(() => g.mode === 'drive' && g.phase === 'open');
  await press('e'); // queue, then disarm
  await press('e');
  await run(15);
  await check(() => g.phase === 'open' && g.settled() && document.querySelector('.stop-meta').textContent === 'Ready to depart');
  await press('e');
  await p.keyboard.down('w');
  await run(2);
  await check(() => g.leg === 1 && g.bus.kmh > 10 && !g.bus.locked);
  const beforeCamera = await p.evaluate(() => g.bus.kmh);
  await press('c');
  await run(.4);
  await check(() => g.view === 'cab');
  assert.ok(await p.evaluate(() => g.bus.kmh) > beforeCamera, 'Changing view must not cancel a held accelerator');
  await press('c'); await press('c');
  await press('p');
  await p.locator('.route-map').waitFor();
  const time = await p.evaluate(() => [g.time, g.shift, g.s]);
  await run(20);
  await check(() => [g.time, g.shift, g.s], time);
  await p.keyboard.up('w');
  await p.locator('.resume').click();
  await check(() => g.mode, 'drive');
  for (const view of ['cab', 'cabin', 'chase']) {
    await press('c');
    await check(() => g.view, view);
  }
  await press('g'); await press('l');
  await check(() => !g.profile.settings.assist && !g.model.cabinLight);
  await press('g'); await press('l');
  await p.keyboard.down('s'); await run(3);
  await check(() => g.bus.kmh === 0);
  await p.keyboard.up('s'); await run(.2);
  await p.keyboard.down('s'); await run(1);
  await check(() => g.bus.v < 0);
  await p.keyboard.up('s'); await press('r');
  await check(() => g.bus.v === 0 && g.bus.slip === 0 && g.bus.impact === 0);
  console.log('Guide, pause, queue, cameras, lights, braking, reverse and reset passed');

  const legs = await p.evaluate(() => {
    const shifts = [];
    for (const night of [1, 2, 8, -1, 1]) {
      g.start(Math.abs(night));
      g.autopilot = waypoint.makeAutopilot({ accept: night > 0 });
      const duration = waypoint.run(900, () => g.mode === 'report');
      if (g.mode !== 'report' || g.log.length !== 10 || g.leg !== 11 || g.served !== 11 ||
        g.money !== g.fares + g.tips + g.coinsGot + g.bonus + g.precision - g.fines ||
        (night < 0 && g.tips !== 0)) throw Error(`Bad report on night ${night}`);
      shifts.push([duration, g.money, g.onTime, g.berths, g.tips]);
    }
    g.autopilot = null;
    return shifts;
  });
  assert.deepEqual(legs[0], legs.at(-1));
  assert.equal(legs[0][3], 11);
  await check(() => g.profile.unlocked, 1); // Automated shifts never submit high scores.
  console.log('Five complete shifts and reconciled fare totals passed');

  // Finish the first special stop by hand. The dialogue must hold the clock.
  await p.evaluate(() => {
    g.start(1);
    g.autopilot = waypoint.makeAutopilot();
    waypoint.run(100, () => g.leg === 1 && g.phase === 'open');
    g.autopilot = null;
    waypoint.run(30, () => g.mode === 'dialog');
  });
  await check(() => g.mode, 'dialog');
  const held = await p.evaluate(() => g.shift);
  await run(10);
  await check(() => g.shift, held);
  await press('1');
  await run(8);
  await p.locator('.ticket').first().click();
  await p.locator('.onboard').waitFor();
  await press('Escape');
  await check(() => g.mode, 'drive');

  // The bridge must be long enough for both speed requests to succeed.
  await p.evaluate(() => {
    g.start(1);
    g.autopilot = waypoint.makeAutopilot();
    waypoint.run(240, () => g.leg === 5);
    g.autopilot = null;
  });
  const before = await p.evaluate(() => g.shift);
  await p.keyboard.down('w'); await run(18.8); await p.keyboard.up('w');
  await check(() => g.doorsLocked && g.aboard.find((a) => a.id === 'professor').mood === 100);
  assert.ok(await p.evaluate(() => g.shift) < before - 40);
  await p.keyboard.down('Space'); await run(1.13); await p.keyboard.up('Space');
  await run(6.8);
  await check(() => !g.doorsLocked && g.aboard.find((a) => a.id === 'officer').mood === 100);
  console.log('Passenger conversation, ticket inspection, time rewind and timed speed rule passed');

  // End the shift using the real door action, then check persisted records.
  await p.evaluate(() => {
    g.start(1);
    g.autopilot = waypoint.makeAutopilot();
    waypoint.run(800, () => g.leg === 11 && g.phase === 'open' && g.settled());
    g.autopilot = null;
  });
  await press('e');
  await check(() => g.mode === 'report' && g.profile.unlocked === 2 && g.profile.best === g.money && g.profile.stamps.size > 0);
  await check(async () => {
    const { Profile } = await import('/src/core/profile.ts');
    const loaded = new Profile();
    return loaded.unlocked === 2 && loaded.best === g.money && loaded.stamps.size === g.profile.stamps.size;
  });
  await morning(p);
  await p.locator('.r-btns .text-link').click();
  await p.locator('.prev').click();
  await check(() => g.selected, 1);
  console.log('High score, ticket collection and unlocked nights persisted');

  await p.locator('.title.on .big').click();
  const drive = await p.evaluate(driveFromHud);
  assert.equal(drive.stops, 11);
  assert.equal(drive.passengers, 10);
  assert.equal(drive.figures[0], '11/11 stops served');
  assert.ok(drive.peak >= 88);
  assert.equal(drive.next, 'Drive night 2');
  console.log('Keyboard-only run with steering assist:', drive);
  // Exercise the practice lane using keys, including repair vs. a full reset.
  await p.locator('.r-btns .text-link').click();
  const record = () => [g.profile.unlocked, g.profile.best, [...g.profile.stamps]];
  const beforePractice = await p.evaluate(record);
  await p.locator('.practice-start').click();
  await check(() => g.freeDrive && g.mode === 'drive' && !g.bus.locked && g.riders.length === 0);
  await press('c');
  await press('c');
  await check(() => g.view === 'wheel' && !g.mirrorOn);
  await press('t');
  const slowStart = await p.evaluate(() => g.shift);
  await run(1);
  assert.ok(Math.abs(await p.evaluate(() => g.shift) - slowStart - .25) < 1e-5);
  await check(() => !!document.querySelector('.lamps .lamp:last-child.on'));
  await check(() => document.querySelector('.blind-night').getBoundingClientRect().left -
    document.querySelector('.blind-clock').getBoundingClientRect().right >= 6);
  await p.locator('.tool.slow').click();
  await check(() => !g.slowMotion);
  await p.keyboard.down('w');
  await p.evaluate(() => waypoint.run(16, () => g.route.delta(g.route.stops[0], g.s) >= 88));
  await check(() => g.roadside.broken >= 10 && g.roadside.debris.jets.length === 1 &&
    g.roadside.debris.pieces.length > 8 && g.model.damage.wear > 0);
  await press('c');
  await p.evaluate(() => waypoint.run(6, () => g.route.delta(g.route.stops[0], g.s) >= 133));
  await p.keyboard.up('w');
  await p.keyboard.down('Space');
  await run(.76);
  await p.keyboard.up('Space');
  const damage = await p.evaluate(() => {
    waypoint.draw();
    return { props: g.roadside.broken, wear: g.model.damage.wear, tracks: g.weather.tracksLaid };
  });
  assert.ok(damage.props >= 12 && damage.wear > 1 && damage.tracks > 0);
  await press('r');
  await check(() => [g.model.damage.wear, g.roadside.broken, g.bus.kmh], [0, damage.props, 0]);
  await press('e');
  await check(() => g.freeDrive && !g.roadside.broken && !g.roadside.debris.pieces.length &&
    !g.roadside.debris.jets.length && !g.weather.tracksLaid && !g.model.damage.wear);

  // Drive the public bridge course from rest. An early stop has to
  // prevent the collision. A second pass on the throttle must cause it.
  await press('x');
  await check(() => g.course === 'bridge' && g.traffic.active.length === 2 && g.bus.kmh === 0);
  await p.keyboard.down('w');
  await p.evaluate(() => waypoint.run(16, () => g.s - g.testStart > 62));
  await p.keyboard.up('w');
  await p.keyboard.down('Space');
  await run(4);
  await p.keyboard.up('Space');
  await check(() => g.bus.kmh < .5 && !g.model.damage.wear && !g.traffic.carsDamaged &&
    g.testTarget - g.s > 8 && g.s - g.testStart > 70);
  await press('e');
  await p.keyboard.down('w');
  await p.evaluate(() => waypoint.run(16, () => g.strikeImpulse > 0));
  await p.keyboard.up('w');
  await run(.45);
  await check(() => g.strikeSpeed > 60 && g.strikeSpeed < 78 && g.strikeImpulse > 10000 &&
    g.traffic.carsDamaged === 2 && g.traffic.active.every(c => c.mesh.bumpers.some(p => p.loose)) &&
    g.roadside.debris.count >= 28 && g.weather.tracksLaid > 4 && g.model.damage.wear > 20);
  await run(4);
  await check(() => g.roadside.debris.pieces.every(p => Number.isFinite(p.p.y) && p.v.length() < 45));
  await press('e');
  await check(() => g.course === 'bridge' && !g.traffic.carsDamaged && !g.roadside.debris.count &&
    !g.weather.tracksLaid && !g.strikeImpulse && g.traffic.active.every(c => c.mesh.bumpers.every(p => !p.loose)));
  await p.locator('.drive .course').click();
  await check(() => g.course === 'city' && g.traffic.active === g.traffic.cars && g.traffic.cars.every(c => c.mesh.visible));
  console.log('Bridge crash test · stopping, pileup, trim, skids and recovery passed');

  // Rear-end a queue at 72 km/h on the straight. The second car
  // should receive an impulse through the first one and deform too.
  const chain = await p.evaluate(() => {
    const start = g.route.stops[0] + 87;
    g.s = start;
    g.bus.place(start, 2.2);
    g.bus.v = 20;
    g.traffic.clear(start, 45);
    const queued = g.traffic.cars.filter(c => c.dir === 1 && !c.cross && c.mesh.userData.kind === 'car').slice(0, 2);
    queued.forEach((c, i) => { c.s = start + 9 + 5.7 * i; c.lat = 2.2; c.v = 0; });
    waypoint.run(.23);
    const result = [g.model.damage.wear > 0, g.bus.v < 20, ...queued.map(c => c.v > 2 && !!c.drift && c.mesh.damage > 0)];
    g.toggleDoors();
    result.push(queued.every(c => !c.mesh.damage && !c.drift));
    return result;
  });
  assert.deepEqual(chain, [true, true, true, true, true]);

  // Isolate three harder contacts using the actual road and bus geometry.
  // Exercise the same damage handlers as a live impact without adding
  // test obstacles to the game world or relying on a specific route yaw.
  const impacts = await p.evaluate(async () => {
    const { contact } = await import('/src/world/colliders.ts');
    const b = g.bus;
    const crash = other => {
      const d = b.hz + other.hz - .03;
      b.yaw = other.yaw;
      b.x = other.x - b.fx * d;
      b.z = other.z - b.fz * d;
      b.v = 19;
      b.side = b.spin = 0;
      const hit = b.strike(contact(b, other));
      g.impact(hit, true);
      return hit;
    };
    const lamp = g.lamps.lamps[0];
    const [pane, screen] = g.stopsProps.panes.entries().next().value;
    const poleHit = crash(lamp.box), glassHit = crash(pane);
    const wall = crash({ x: 0, z: 0, hx: 3, hz: .1, yaw: 0, surface: 'masonry' });
    const d = g.model.damage;
    b.place(g.s, 2.2);
    waypoint.run(.55);
    const result = {
      pole: poleHit.broken && lamp.box.disabled && lamp.fall.angle > .2,
      pane: glassHit.broken && pane.disabled && !screen.visible,
      crush: !wall.broken && d.glass.visible && d.broken.some(Boolean) &&
        d.skin.attributes.position.array.some((v, i) => v !== d.original[i]),
    };
    g.toggleDoors();
    result.restored = !lamp.box.disabled && !lamp.fall && !pane.disabled && screen.visible &&
      !d.glass.visible && !d.broken.some(Boolean) && d.skin.attributes.position.array.every((v, i) => v === d.original[i]);
    return result;
  });
  assert.deepEqual(impacts, { pole: true, pane: true, crush: true, restored: true });
  await press('p');
  await p.locator('[data-tab="3"]').click();
  await p.locator('[data-setting="rain"]').click();
  await p.locator('.resume').click();
  await run(.12);
  await check(() => !g.weather.rain.visible && g.bus.wetness < .1);
  await press('p');
  await p.locator('.home').click();
  await check(() => g.mode === 'title' && !g.freeDrive && g.roadside.broken === 0);
  await check(record, beforePractice);
  console.log(`Practice · ${damage.props} objects · ${damage.tracks} tyre marks · lamp, glass, dents, repair, weather and save isolation passed`);
  await p.close();

  const m = await open(true);
  const checkLayout = async () => {
    for (const [width, height] of [[320, 568], [360, 720], [430, 932], [568, 320], [390, 844]]) {
      await m.setViewportSize({ width, height });
      const conflicts = await m.evaluate(() => {
        const visible = '.panel-tl,.tools button,.course,.line,.speed,.touch-pad button,.dash,.mirror';
        const boxes = [...document.querySelectorAll('.drive :is(' + visible + ')')]
          .filter(el => el.offsetWidth && getComputedStyle(el).visibility !== 'hidden')
          .map(el => ({ r: el.getBoundingClientRect(), name: el.className || el.dataset.hold }));
        const errors = [];
        for (const [i, { r: a, name }] of boxes.entries()) {
          if (a.left < 0 || a.top < 0 || a.right > innerWidth + 1 || a.bottom > innerHeight + 1) errors.push(name);
          for (const { r: b, name: other } of boxes.slice(i + 1)) {
            if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) errors.push([name, other]);
          }
        }
        return errors;
      });
      assert.deepEqual(conflicts, [], `Overlapping controls at ${width} × ${height}`);
    }
  };
  await m.locator('.practice-start').tap();
  await m.locator('.tool.slow').waitFor({ state: 'visible' });
  await checkLayout();
  await m.locator('.drive .course').tap();
  assert.ok(await m.evaluate(() => g.course === 'bridge'));
  await m.locator('.tool.slow').tap();
  assert.ok(await m.evaluate(() => g.slowMotion));
  await m.locator('.touch-pad .doors').tap();
  assert.ok(await m.evaluate(() => g.freeDrive && g.course === 'bridge' && !g.slowMotion));
  await m.locator('.tool.pause').tap();
  await m.locator('.home').tap();
  await m.locator('.big').tap();
  await m.locator('.touch-pad .doors').waitFor({ state: 'visible' });
  await checkLayout();
  await m.locator('.touch-pad .doors').tap();
  await m.evaluate(() => waypoint.run(20));
  assert.equal(await m.evaluate(() => g.leg), 1);
  const cdp = await m.context().newCDPSession(m);
  const finger = async (key, id) => {
    const rect = await m.locator(`[data-hold="${key}"]`).boundingBox();
    return { id, x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
  };
  const a = await finger('KeyW', 1), b = await finger('KeyA', 2);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a, b] });
  await m.evaluate(() => waypoint.run(.85));
  assert.ok(await m.evaluate(() => g.bus.steer > .15 && g.bus.v > 0));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  await m.evaluate(() => waypoint.run(.7));
  assert.ok(await m.evaluate(() => g.bus.throttle === 0 && !document.querySelector('.pressed')));
  await m.locator('.tool.pause').tap();
  await m.locator('[data-tab="3"]').tap();
  await m.locator('[data-setting="eco"]').tap();
  await m.locator('.resume').tap();
  assert.ok(await m.evaluate(() => { waypoint.draw(); return g.mode === 'drive' && !g.profile.saved; }));
  await m.setViewportSize({ width: 844, height: 390 });
  await m.locator('.tool.pause').tap();
  await m.locator('.route-map').waitFor();
  await m.locator('.resume').tap();
  await m.close();
  console.log('Multi-touch, orientation change, unavailable storage and performance mode passed');
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await server.close();
}
