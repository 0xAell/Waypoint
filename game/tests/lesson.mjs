import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  await p.evaluate(() => {
    const c = waypoint.city;
    c.link('#school');
    if (!c.cab.panel.querySelector('.cl-brief')) throw Error('No route to practice');
    c.settings.touch = true;
    c.act('learn');
    waypoint.run(0.41);
    waypoint.draw();
    Object.assign(window, { c, t: (k) => c.act(k), d: c.duty, q: c.duty.school, r: waypoint.run, e: waypoint.input });
  });
  await p.setViewportSize({ width: 390, height: 844 });
  const verify = async () =>
    p.evaluate(() => {
      waypoint.draw();
      const road = c.cab.road;
      const rect = (x) => road.querySelector(x)?.getBoundingClientRect();
      const seen = (x) => {
        const l = road.querySelector(x),
          b = rect(x);
        return (
          b &&
          b.height > 0 &&
          b.width > 0 &&
          l.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2))
        );
      };
      return [seen('[data-city=one]'), seen('[data-city=two]'), road.querySelector('.ms-limit b').textContent];
    });
  assert.deepEqual(await verify(), [true, true, '5']);
  await p.locator('.ms-nav [data-city=two]').click();
  assert.equal(await p.evaluate(() => d.turn), 1);
  await p.evaluate(() => {
    t('starter');
    r(1.8);
    t('brakeTest');
    r(2);
    if (d.operation.panel) t('desk');
    r(0.2);
    const select = c.cab.road.querySelector('[data-city=rangeR]');
    if (!select?.offsetWidth) throw Error('Cab folded but no reverse button');
    select.click();
    r(0.25);
    waypoint.draw();
    if (!d.clearance.reversing) throw Error(d.flash);
    if (d.operation.panel) t('desk');
    r(0.2);
    waypoint.draw();
  });
  for (const [width, height] of [
    [390, 844],
    [812, 375],
    [1440, 900],
    [1080, 720],
    [360, 700],
    [740, 400],
    [768, 1024],
    [1280, 623],
  ]) {
    await p.setViewportSize({ width, height });
    const [left, right, sign] = await verify();
    assert.ok(left && right && sign === '5', [width, height, left, right, sign].join(' · '));
    const failures = await p.evaluate(() => {
      const nodes = Array.from(
        c.cab.road.querySelectorAll(
          ':scope > .ms-stop,:scope > .ms-utility,:scope > .ms-instruments,:scope > .ms-commands,:scope > .ms-glass,:scope > .ms-go,:scope > .ms-steer,:scope > .ms-center',
        ),
      );
      const hits = [];
      for (const [i, a] of nodes.entries()) {
        const u = a.getBoundingClientRect();
        if (u.bottom > innerHeight + 0.1 || u.left < -0.1 || u.right > innerWidth + 0.1)
          hits.push(a.className + ' offscreen');
        for (const b of nodes.slice(i + 1)) {
          const v = b.getBoundingClientRect();
          const w = Math.min(u.right, v.right) - Math.max(u.left, v.left),
            h = Math.min(u.bottom, v.bottom) - Math.max(u.top, v.top);
          if (w > 1 && h > 1) hits.push(a.className + ' / ' + b.className + ' ' + Math.ceil(w) + 'x' + Math.ceil(h));
        }
      }
      return hits;
    });
    assert.deepEqual(failures, [], width + ' × ' + height + ' ' + failures.join(', '));
  }
  const result = await p.evaluate(() => {
    t('pause');
    const retry = c.cab.panel.querySelector('[data-city=repeat-lesson]');
    if (!retry) throw Error('Retry missing');
    retry.click();
    r(0.2);
    if (!d.setBrake || d.gear.range !== 'N' || !q.live || d.crashes || d.tows) throw Error('No fresh practice');
    t('exit');
    r(82, () => d.relief.position === 'street');
    const a = d.s,
      clock = d.time;
    r(8);
    waypoint.draw();
    return {
      live: q.live,
      step: d.index,
      spot: d.relief.position,
      distance: Math.abs(a - d.s),
      time: d.time - clock,
      grade: q.slip,
      limit: c.cab.road.querySelector('.ms-limit b').textContent,
    };
  });
  assert.deepEqual(result, {
    live: false,
    step: 0,
    spot: 'street',
    distance: 0,
    time: 0,
    grade: undefined,
    limit: '25',
  });
  console.log('8 cab sizes · touch signals · parking brake reset · March took over and waited at the first stop');
});
