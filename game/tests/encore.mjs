import { printSize } from './prints.mjs';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { layouts } from './mapping.mjs';

export async function encore(page) {
  const sizes = [
    ...layouts,
    [375, 667],
    [1280, 720],
    [1218, 1024],
    [1800, 720],
    [1032, 1012],
    [960, 1024],
    [756, 1024],
    [790, 610],
    [890, 640],
    [765, 572],
    [830, 414],
    [720, 588],
    [344, 538],
    [1230, 563],
  ];
  await page.evaluate(async () => {
    await document.fonts.ready;
    document.documentElement.classList.add('reduced');
    window.measureFarewell = () => {
      const errors = [];
      const root = document.querySelector('.story');
      const bounds = (el) => el.getBoundingClientRect();
      const bad = (...a) => errors.push([innerWidth, innerHeight, j.phase, ...a]);
      const anywhere = (b) => b.offsetHeight && getComputedStyle(b).visibility === 'visible';
      const layout = [
        ...root.querySelectorAll(
          '.station-ident,.story-tools,.subtitle,.farewell,.film-btns,.party-print img,.party-print footer',
        ),
      ].filter(anywhere);
      for (const [i, block] of layout.entries()) {
        const box = bounds(block);
        if (box.top < -0.2 || box.left < -0.2 || box.bottom > innerHeight + 0.2 || box.right > innerWidth + 0.2)
          bad('outside', block.className);
        for (const q of layout.slice(i + 1)) {
          const c = bounds(q);
          if (
            Math.min(box.right, c.right) > Math.max(box.left, c.left) + 0.2 &&
            Math.min(box.bottom, c.bottom) > Math.max(box.top, c.top) + 0.2
          )
            bad('overlap', block.className, q.className);
        }
      }
      let targets = 0;
      for (const b of root.querySelectorAll('.layer button:not(:disabled),.story-tools button')) {
        if (!anywhere(b)) continue;
        b.scrollIntoView({ block: 'nearest', behavior: 'instant' });
        const { x, y, width: w, height: h } = bounds(b);
        const found = document.elementFromPoint(x + w / 2, y + h / 2)?.closest('button');
        if (
          found !== b ||
          Math.min(w, h) < 25 ||
          b.scrollWidth > b.clientWidth + 1 ||
          b.scrollHeight > b.clientHeight + 1
        )
          bad('target', b.dataset.do, b.scrollWidth - b.clientWidth, b.scrollHeight - b.clientHeight);
        targets++;
      }
      if (j.phase === 'credits' || (j.phase === 'ending' && j.index === 2)) {
        const w = j.world;
        const pos = [];
        for (const body of [...w.residents.map((n) => n.body), w.pip]) {
          const face = body.head.getWorldPosition(body.root.position.clone()).project(w.camera);
          const x = (1 + face.x) * 0.5 * innerWidth,
            y = (1 - face.y) * 0.5 * innerHeight;
          if (
            !body.root.visible ||
            Math.abs(face.x) > 0.926 ||
            Math.abs(face.y) > 0.9 ||
            layout.some((b) => {
              const q = bounds(b);
              return x > q.left && x < q.right && y >= q.top && y <= q.bottom;
            })
          )
            bad('missing face', pos.length, x, y);
          pos.forEach(([a, b], n) => {
            if (Math.hypot(x - a, y - b) < innerHeight * 0.038) bad('crossed faces', pos.length, n, x, y);
          });
          pos.push([x, y]);
        }
        if (pos.length !== 12) bad('cast');
      }
      return { errors, targets };
    };
    landing(3);
    j.pass.served.delete(3);
    j.pass.complete(9);
    j.futures();
    const third = document.querySelector('[data-do="end:bridge"]');
    if (!third?.disabled || !third.textContent.includes('one more neighbour'))
      throw Error('Missing return instructions');
    j.pass.complete(3);
    j.futures();
  });
  const errors = [];
  let steps = 0;
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    const results = await page.evaluate(async () => {
      await new Promise(requestAnimationFrame);
      const measurements = [];
      const check = () => {
        r(0.054);
        measurements.push(measureFarewell());
      };
      check();
      act('end:bridge');
      check();
      act('next');
      check();
      act('next');
      check();
      act('credits');
      check();
      act('pick');
      return measurements;
    });
    for (const test of results) {
      errors.push(...test.errors);
      steps += test.targets;
    }
  }
  const single = new Map();
  for (const [w, h, state, code, label, ...other] of errors)
    single.set(state + ' ' + code + ' ' + label, [w, h, other]);
  if (errors.length) console.log(JSON.stringify([...single.entries()].slice(0, 14)));
  assert.equal(errors.length, 0);
  for (const [width, height, ending] of [
    [1218, 1024, 'land'],
    [390, 844, 'roam'],
    [1366, 768, 'bridge'],
  ]) {
    await page.setViewportSize({ width, height });
    await page.locator('[data-do="end:' + ending + '"]').tap();
    await page.locator('[data-do=credits]').tap();
    await page.locator('[data-do=crew]').tap();
    await page.evaluate(() => {
      r(0.05);
      waypoint.draw();
    });
    const [realW, realH, issues] = await page.evaluate(async () => {
      const photo = document.querySelector('.party-print img');
      await photo.decode();
      return [photo.naturalWidth, photo.naturalHeight, measureFarewell().errors];
    });
    assert.deepEqual(issues, []);
    assert.deepEqual([realW, realH], height > width ? [1258, 1883] : [1878, 1542]);
    const [job] = await Promise.all([page.waitForEvent('download'), page.locator('[data-do=save-crew]').click()]);
    assert.equal(await job.failure(), null);
    assert.match(job.suggestedFilename(), /^Waypoint-.*\.jpg$/);
    const file = await readFile(await job.path());
    assert.deepEqual(printSize(file), [realW, realH]);
    const reopened = await page.evaluate(async (data) => {
      const image = new Image();
      image.src = 'data:image/jpeg;base64,' + data;
      await image.decode();
      return [image.naturalWidth, image.naturalHeight];
    }, file.toString('base64'));
    assert.deepEqual(reopened, [realW, realH]);
    await job.delete();
    await page.keyboard.press('Escape');
    await page.locator('[data-do=pick]').tap();
  }
  const reset = await page.evaluate(async () => {
    const { townsfolk } = await import('/src/story/route.ts');
    act('walk');
    r(0.25);
    return (
      j.pass.ends.size === 3 &&
      j.world.residents.every(({ body }, i) => {
        const p = body.root.position;
        return Math.abs(townsfolk[i].x - p.x) + Math.abs(townsfolk[i].z - p.z) < 0.001;
      })
    );
  });
  assert(reset, 'Curtain call did not restore the residents');
  console.log(
    'Final service · ' +
      steps +
      ' buttons, all 12 faces at ' +
      sizes.length +
      ' sizes, three signed postcards, crew restored',
  );
}
