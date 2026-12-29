import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  const tick = (n = 0.13) =>
    p.evaluate((t) => {
      waypoint.run(t);
      waypoint.draw();
    }, n);
  const c = (k) => p.locator('[data-city=' + k + ']');
  const press = async (k, t = 0.13) => {
    await c(k).filter({ visible: true }).click({ timeout: 6500 });
    await tick(t);
  };
  await p.evaluate(() => {
    window.c = waypoint.city;
    c.selected = 0;
    c.sky = 1;
    c.choose();
  });
  await press('operator');
  assert.ok(await c('desk').isVisible(), 'Switchboard toggle');
  assert.ok(await c('starter').isVisible(), 'Cold start control');
  await press('starter', 2.2);
  await press('brakeTest', 1.8);
  assert.equal(await p.evaluate(() => c.duty.operation.checked), true);
  await press('doors', 25);
  await press('doors', 2.5);
  await press('selectD');
  await press('hazards');
  await press('wiper');
  await press('beam');
  await press('vent');
  await press('retard');
  const op = await p.evaluate(() => {
    const d = c.duty;
    return [
      d.gear.range,
      d.operation.beam,
      d.operation.mode,
      d.operation.wiper,
      d.operation.hazards,
      d.gear.retarder,
    ];
  });
  assert.deepEqual(op, ['D', 1, 1, 2, true, 1]);
  await p.evaluate(() => (waypoint.game.profile.settings.touch = true));
  const failures = [];
  for (const [w, h] of [
    [393, 852],
    [820, 385],
    [568, 320],
    [480, 320],
    [740, 360],
    [640, 360],
    [375, 667],
    [320, 568],
    [1024, 768],
    [1600, 900],
    [1280, 720],
    [1920, 1080],
    [3440, 1440],
    [2560, 1080],
    [1440, 900],
    [1440, 768],
    [1536, 864],
    [1600, 753],
    [1280, 800],
    [1280, 960],
    [3840, 2160],
    [390, 850],
    [600, 912],
    [667, 375],
    [621, 381],
    [844, 390],
    [812, 375],
    [720, 1280],
    [834, 1194],
    [900, 600],
    [670, 554],
    [412, 915],
    [360, 640],
    [1024, 530],
    [1366, 768],
    [604, 975],
    [620, 812],
    [480, 768],
    [748, 941],
    [920, 481],
    [414, 715],
    [345, 706],
    [823, 612],
  ]) {
    await p.setViewportSize({ width: w, height: h });
    await p.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    await tick();
    await p.evaluate(() => {
      const speech = c.cab.road.querySelector('.ms-conversation');
      speech.hidden = false;
      speech.querySelector('[data-display=speaker]').textContent = 'On board';
      speech.querySelector('[data-display=words]').textContent =
        'Next stop, East Ninety-second Street. Jewish Museum.';
    });
    if (process.env.WAYPOINT_STILLS)
      await p.screenshot({ path: process.env.WAYPOINT_STILLS + '/desk-' + w + '.jpg', quality: 92 });
    const bad = await p.evaluate(() => {
      const rect = (el) => el.getBoundingClientRect(),
        top = (el) =>
          el ===
          document
            .elementFromPoint(rect(el).x + rect(el).width / 2, rect(el).y + rect(el).height / 2)
            ?.closest('button');
      const buttons = Array.from(document.querySelectorAll('.ms-road button')).filter((b) => rect(b).width);
      const layers = [
        '.ms-conversation',
        '.ms-center',
        '.ms-commands',
        '.ms-instruments',
        '.ms-utility',
        '.ms-stop',
        '.ms-circuit',
      ];
      const overlaps = [];
      for (let i = 0; i < layers.length; i++) {
        const a = rect(c.cab.road.querySelector(layers[i]));
        for (const bName of layers.slice(i + 1)) {
          const b = rect(c.cab.road.querySelector(bName));
          const w = Math.min(a.right, b.right) - Math.max(a.left, b.left),
            h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          if (w > 1 && h > 1) overlaps.push(layers[i] + ' × ' + bName + ' ' + Math.round(w) + '×' + Math.round(h));
        }
      }
      const tray = c.cab.road.querySelector('.ms-circuit');
      if (tray.scrollHeight > tray.clientHeight + 2) overlaps.push('Clipped switch panel');
      const hidden = buttons
        .filter((b) => rect(b).left < 0 || rect(b).right > innerWidth || !top(b))
        .map((b) => b.dataset.city || b.dataset.pedal);
      return [...overlaps, ...hidden];
    });
    if (bad.length) {
      console.log(w, h, bad.join(' / '));
      failures.push([w, h, bad]);
    }
    await press('desk');
    assert.ok(!(await c('starter').isVisible()));
    await press('desk');
  }
  assert.deepEqual(failures, [], 'inaccessible controls or overlapping cab display');
  await p.keyboard.press('0');
  await tick();
  assert.ok(!(await c('starter').isVisible()));
  await p.keyboard.press('b');
  await tick();
  assert.ok(!(await c('desk').isVisible()), 'Passenger cannot operate cab');
  console.log('Operator switches by pointer and keyboard at 43 sizes including smallest portrait and landscape.');
});
