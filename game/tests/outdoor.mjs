import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  const scan = await p.evaluate(() => {
    const { city: c, run, draw } = waypoint;
    c.start(2, 3, 600, undefined, false, 'local');
    run(0.14);
    draw();
    c.act('guide');
    const d = c.duty,
      w = d.foot.walk;
    Object.assign(window, { c, d, w, run, draw });
    const data = c.atlas.data;
    return data.search('', 'walks').map((e) => {
      const plan = d.book.preview(e),
        end = plan.steps.at(-1);
      return [
        e.id,
        e.name,
        plan.stop.name,
        Math.round(plan.distance),
        end ? Math.hypot(end.x - e.x, end.z - e.z) : 999,
        !!d.district.col.circle(e.x, e.z, 0.32),
      ];
    });
  });
  console.log('Curb, foot distance, offset to destination and obstructions', scan.slice(0, 15));
  assert(scan.length >= 8 && scan.length <= 14);
  for (const [, , stop, m, offset, blocked] of scan) {
    assert(stop);
    assert(m > 0 && m < 650);
    assert(offset < 1 && !blocked);
  }
  const press = async (key) =>
    p
      .locator('[data-city="' + key + '"]:visible')
      .first()
      .click();
  const search = p.locator('.og-find input');
  await search.fill('chess');
  assert.equal(await p.locator('.og-list button').count(), 3);
  await press('filter-walks');
  await search.fill('69th chess');
  await press('pin');
  assert.equal(await p.evaluate(() => d.book.pin.street), 69);
  await p.keyboard.press('z');
  assert.match(await p.locator('.og-title').innerText(), /chess/i);
  for (const [width, height] of [
    [1410, 844],
    [320, 660],
    [724, 354],
  ]) {
    await p.setViewportSize({ width, height });
    const room = await p.evaluate(() => {
      const rect = (x) => document.querySelector(x).getBoundingClientRect();
      const nav = rect('.og-tags');
      return [
        nav.left,
        nav.right,
        rect('[data-city=filter-near]').x,
        rect('[data-city=filter-repairs]').right,
        rect('.og-list').height,
      ];
    });
    assert(room[2] >= room[0] - 2 && room[3] <= room[1] + 2 && room[4] > 42, room.join());
  }
  await press('filter-walks');
  await search.fill('97th chess');
  await press('pin');
  const card = await p.evaluate(() => {
    c.act('exit');
    run(30, () => w.active);
    run(1.6);
    const pin = d.book.pin;
    Object.assign(w.here, { x: pin.x, z: pin.z });
    w.rise = w.level();
    w.heading = pin.yaw;
    w.tilt = -0.23;
    run(0.28);
    draw();
    const hint = d.book.hint(),
      prompt = w.prompt;
    c.act('doors');
    run(2.6);
    return { hint, prompt, seated: w.seated, street: pin.street, waiting: d.relief.position };
  });
  console.log(card);
  assert.match(card.hint, /Face east/);
  assert.match(card.prompt, /chess/);
  assert(card.seated && card.street === 97 && card.waiting === 'street');
});
