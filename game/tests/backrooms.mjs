import assert from 'node:assert/strict';
import { subscribers } from './paper-deliveries.mjs';
import { backStep } from './rail-pass.mjs';
import { stationery } from './cardstock.mjs';
import { boatPost } from './school-post.mjs';

export async function lateShift(page, checkButtons, prepare, url, layouts) {
  await page.evaluate(() => localStorage.clear());
  await prepare(page, url);
  const stats = await page.evaluate(() => {
    const { world: w, driver: p, pass } = j;
    const desk = w.street.counters;
    const list = desk.staff;
    const baking = list.find((r) => r.shop === 1);
    const stand = (row) => ({ x: Math.sign(row.front.x) * 11.65, z: row.front.z });
    if (desk.nearby(stand(baking), pass) || baking.company.model.visible) throw Error('Served bread before the repair');
    for (let i = 0; i < 3; i++) {
      for (let k = 3 * i; k < 3 * i + 3; k++) pass.complete(k);
      j.arrive(3);
    }
    for (let i = 0; i < 9; i++) pass.notes.add(i);
    window.browse = (shop) => {
      const pos = stand(list.find((r) => r.shop === shop));
      p.reset(pos);
      w.snap = true;
      r(0.251);
      if (j.nearby !== 'counter:' + shop) throw Error('Cannot reach counter ' + shop + ' got ' + j.nearby);
    };
    const errors = [];
    for (const row of list) {
      browse(row.shop);
      const original = [p.x, p.z, pass.served.size];
      j.key('KeyE');
      r(0.883);
      const first = j.content.querySelector('.shop-stop p')?.textContent;
      if (j.phase !== 'window' || !first) throw Error('No slip ' + row.shop);
      j.key('KeyH');
      r(0.75);
      const last = j.content.querySelector('.shop-stop p')?.textContent;
      if (first === last || !last || !row.company.model.visible) errors.push(row.shop + ' slip');
      j.key('Escape');
      r(0.034);
      if (
        j.phase !== 'walk' ||
        Math.abs(original[0] - p.x) > 0.005 ||
        Math.abs(original[1] - p.z) > 0.005 ||
        pass.served.size !== original[2]
      )
        errors.push(row.shop + ' return');
    }
    // Test hand targets through new off-duty gestures as well as the
    // blends from a live job into a wave. Do not change joint lengths.
    let gap = 0,
      who = '',
      checked = 0,
      seen = 0,
      min = -1;
    for (const row of list) {
      p.reset(stand(row));
      desk.visit(row);
      w.set('window');
      w.snap = true;
      w.update(0);
      for (let i = 0; i < 450; i++) {
        row.elapsed = (i % 103) / 30;
        desk.shift(w, 0.045 * i + 0.013 * row.shop, 0, i % 101 === 0);
        for (const person of row.company.people) {
          if (!row.company.model.visible) throw Error(row.shop + ' missing in person');
          if (person.head.position.y < 0.3 || person.head.position.y > 1) throw Error('Wrong anchor');
          const eye = person.onHead(0, 0.01, -0.089).applyMatrix4(person.root.matrixWorld);
          if (!Number.isFinite(eye.y) || eye.y > 2.09 || eye.y < 1.292)
            throw Error('Sightline ' + row.shop + ' ' + eye.y);
          const distance = Math.abs(eye.x) - 14.52;
          if (distance < 0.17 || distance > 0.851) throw Error('Struck stock or rear wall');
          const projected = eye.project(w.camera);
          min = Math.max(min, Math.abs(projected.x));
          for (const arm of person.arms) {
            const err = Math.abs(arm.lower.position.distanceTo(arm.hand.position) - 0.334);
            if (!Number.isFinite(err)) throw Error('Bad arm');
            if (err > gap) {
              gap = err;
              who = [row.shop, i, arm.side].join('/');
            }
            checked++;
          }
          if (person.arms[0].hand.position.y > 1.424) seen++;
        }
      }
    }
    act('walk');
    r(0.35);
    return {
      shops: list.length,
      staff: list.flatMap((e) => e.company.people).length,
      checked,
      who,
      gap,
      min,
      seen,
      errors,
    };
  });
  console.log('Counter visits', stats);
  assert.equal(stats.shops, 10);
  assert.equal(stats.staff, 11);
  assert.deepEqual(stats.errors, []);
  assert.ok(stats.gap < 0.0001 && stats.min < 0.912 && stats.seen >= 100, JSON.stringify(stats));

  await page.evaluate(() => {
    browse(12);
  });
  await page.locator('.near [data-do="interact"]').tap();
  await page.evaluate(() => r(1.6));
  await checkButtons(page, '.shop-stop', layouts);
  await page.locator('.shop-stop [data-do="punchCall"]').tap();
  await page.evaluate(() => r(0.718));
  assert.match(await page.locator('.shop-stop p').innerText(), /Six spaces/);
  const glass = await page.evaluate(async () => {
    const { world: w, prints } = j;
    const rack = w.street.counters.rack;
    const tick = () => rack.update(prints, w.camera.position);
    const flush = () =>
      new Promise((resolve) => {
        const once = () => {
          if (rack.pending.size) requestAnimationFrame(once);
          else resolve();
        };
        once();
      });
    const sample = () => {
      const ctx = rack.ctx;
      const { width, height } = ctx.canvas;
      return Array.from({ length: 6 }, (_, i) =>
        [...ctx.getImageData((i < 3 ? 0.25 : 0.75) * width, (((i % 3) + 0.5) * height) / 3, 1, 1).data].slice(0, 3),
      );
    };
    const before = sample();
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 100;
    const ctx = c.getContext('2d');
    const put = (slot, colour) => {
      ctx.fillStyle = colour;
      ctx.fillRect(0, 0, 160, 100);
      const data = c.toDataURL('image/jpeg', 0.98);
      if (!prints.mount(slot, { data, stock: 0, town: 1 })) throw Error('Slot ' + slot + ' failed');
      tick();
    };
    for (let i = 4; i < 10; i++) put(i, '#cc33ff');
    put(5, '#acec40');
    prints.remove(8);
    tick();
    await flush();
    const shown = sample();
    // Even a change of album before an older decode finishes cannot
    // put one player's photographs in someone else's window.
    put(4, '#df108b');
    const { Roll } = await import('/src/story/film.ts');
    const other = new Roll([]);
    rack.update(other, w.camera.position);
    await flush();
    const absent = sample();
    tick();
    await flush();
    return { before, shown, absent, after: sample() };
  });
  assert.deepEqual(glass.absent, glass.before);
  assert.deepEqual(glass.before[4], glass.shown[4]);
  assert.deepEqual(glass.shown[1], glass.after[1]);
  for (const i of [0, 2, 3, 5]) assert.ok(glass.shown[i][0] >= 199 && glass.shown[i][2] >= 248);
  assert.ok(glass.shown[1][1] >= 228 && glass.shown[1][2] < 72 && glass.after[0][0] > 218);
  await page.locator('.shop-stop [data-do="walk"]').tap();
  await page.evaluate(() => r(0.47));
  assert.equal(await page.evaluate(() => j.phase), 'walk');
  console.log('Postcard rack — six prints, rapid replacement, deletion, album swap and return');
  await boatPost(page, checkButtons, layouts);
  await stationery(page, checkButtons, layouts);
  await backStep(page, checkButtons, layouts);
  await subscribers(page, checkButtons, layouts);
}
