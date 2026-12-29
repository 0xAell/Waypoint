import assert from 'node:assert/strict';

export async function lostProperty(page, checkButtons, prepare, url, layouts) {
  await page.evaluate(() => localStorage.clear());
  await prepare(page, url);
  await page.evaluate(() => {
    j.driver.reset({ x: 2.58, z: 15.64 });
    j.cab();
    r(1.75);
    if (j.world.bus.buckle.taking !== 0) throw Error('Boots visible under the scarf');
    waypoint.draw();
  });
  const seat = '.coat-check';
  await checkButtons(page, seat, layouts);
  await page.locator('[data-do="take-scarf"]').tap();
  await page.evaluate(() => {
    if (j.phase !== 'walk' || j.pass.scarf !== 1) throw Error('Missing scarf');
    r(1.1);
    j.cab();
    r(2.4);
    waypoint.draw();
  });
  assert.equal(await page.locator('[data-do="outfit"]').count(), 0);
  const [x, y] = await page.evaluate(() => {
    const b = j.world.bus.buckle,
      c = j.world.camera;
    const p = b.friend.caseBody;
    const pixel = p.getWorldPosition(p.position.clone()).project(c);
    return [((pixel.x + 1) * innerWidth) / 2, ((1 - pixel.y) * innerHeight) / 2];
  });
  await page.touchscreen.tap(x, y);
  assert.equal(
    await page.evaluate(() => {
      r(0.349);
      const b = j.world.bus.buckle;
      return b.friend.slip.visible && b.hops === 1;
    }),
    true,
  );
  await page.evaluate(() => {
    act('walk');
    for (let i = 0; i < 3; i++) {
      for (let k = 0; k < 3; k++) j.pass.complete(i * 3 + k);
      j.pass.repack(i, [3, 2, 3][i]);
      j.arrive(3);
    }
    j.cab();
    r(2.37);
  });
  // This state has all three journey stubs, the scarf return button,
  // and two hats earned. Only the hat in the middle should be skipped.
  await checkButtons(page, seat, layouts);
  for (const [n, title] of [
    [1, 'Cheese'],
    [3, 'Raincloud'],
    [0, 'No hat'],
    [1, 'Cheese'],
  ]) {
    await page.locator('[data-do="outfit"]').tap();
    const tag = await page.evaluate(() => {
      r(0.49);
      const b = j.world.bus.buckle;
      return [j.pass.costume, b.friend.hats.findIndex((m) => m.visible) + 1];
    });
    assert.deepEqual(tag, [n, n]);
    assert.ok((await page.locator('.tailor').textContent()).includes(title));
  }
  await page.locator('[data-do="repeat:1"]').click();
  assert.ok(await page.locator('.waybill').count());
  await page.keyboard.press('Escape');
  assert.ok(await page.locator(seat).count());
  await prepare(page, url);
  const result = await page.evaluate(async () => {
    const { Passage } = await import('/src/story/route.ts');
    const q = j.pass.snapshot(),
      wardrobe = (c, s = 1) => new Passage({ ...q, scarf: s, costume: c }).costume;
    return [
      j.pass.costume,
      j.pass.luggage,
      ...[0, 1, 2, 3, '1', null, undefined, 1.5, -1, 55].map((c) => wardrobe(c)),
      wardrobe(1, 0),
    ];
  });
  assert.deepEqual(result, [1, [3, 2, 3], 0, 1, 0, 3, 0, 0, 0, 0, 0, 0, 0]);
  await page.evaluate(() => {
    j.pass.scarf = 0;
    document.documentElement.style.setProperty('--cap-scale', '1.35');
    j.cab();
    r(1);
  });
  await checkButtons(page, seat, layouts);
  const stance = await page.evaluate(async () => {
    document.documentElement.style.removeProperty('--cap-scale');
    const { Luggage } = await import('/src/inside/luggage.ts');
    const w = j.world;
    const { root } = w.bus.buckle;
    const g = new Luggage(root.parent);
    let minSole = 1,
      maxLift = 0,
      shortest = 5,
      longest = 0,
      joins = 0;
    const v = root.position.clone();
    const boot = g.bag.valet.feet[0].children[0].geometry.attributes.position;
    // Reuse exact vertex list rather than inflated axis-aligned bounding boxes.
    const pairs = new Map();
    for (let i = 0; i < boot.count; i++) {
      const h = boot.getY(i),
        z = boot.getZ(i);
      if (h < 0.12) pairs.set(h + ',' + z, [h, z]);
    }
    for (let stage = 0; stage < 3; stage++) {
      g.enter({ stage });
      if (!g.bag.valet.hats[stage].visible) throw Error('Lost accessory');
      for (let n = 0; n < 360; n++) {
        g.step(w, { gLat: 0.57 * Math.cos(n * 0.051), gLong: 0.55 * Math.sin(0.079 * n) }, 1 / 60, false);
        const k = g.bag.valet;
        let floor = 99;
        for (let i = 0; i < 2; i++) {
          const shoe = k.feet[i],
            leg = k.legs[i];
          for (const [h, z] of pairs.values()) {
            floor = Math.min(floor, shoe.position.y + Math.cos(shoe.rotation.x) * h - Math.sin(shoe.rotation.x) * z);
          }
          shortest = Math.min(shortest, leg.scale.y);
          longest = Math.max(longest, leg.scale.y);
          const b = k.caseBody;
          const pin = shoe.position
            .clone()
            .set(shoe.position.x, -0.345, 0)
            .applyQuaternion(b.quaternion)
            .add(b.position);
          joins = Math.max(
            joins,
            v.set(0, leg.scale.y, 0).applyQuaternion(leg.quaternion).add(leg.position).distanceTo(pin),
          );
        }
        minSole = Math.min(minSole, floor);
        maxLift = Math.max(maxLift, floor);
      }
    }
    g.exit();
    g.group.removeFromParent();
    return { minSole, maxLift, shortest, longest, joins };
  });
  assert.ok(
    stance.minSole >= -1e-5 &&
      stance.maxLift < 0.007 &&
      stance.joins < 1e-7 &&
      stance.shortest > 0.032 &&
      stance.longest < 0.81,
    JSON.stringify(stance),
  );
  console.log(
    'Lost property · scarf, punchCall, unlocks, save recovery, replay · ' + layouts.length + ' sizes · 1,080 luggage poses',
  );
}
