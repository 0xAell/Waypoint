import assert from 'node:assert/strict';
import { layouts } from './mapping.mjs';

// Fit the longest dispatches and the largest caption scale. Use the real
// flight controls with an inert, stationary simulation for the layout pass.
export async function post(page) {
  const sizes = [
    ...layouts,
    [680, 460],
    [685, 900],
    [418, 680],
    [820, 600],
    [821, 700],
    [900, 405],
    [1180, 832],
    [426, 450],
    [1366, 768],
    [1920, 1080],
    [667, 375],
    [768, 512],
  ];
  await page.evaluate(async () => {
    const { reply, cockpit, Dashboard, office } = await import('/src/air/airmail.ts');
    const { Flight } = await import('/src/air/courier.ts');
    landing(2);
    const f = new Flight();
    f.reset(2, false);
    f.step(1 / 60, { right: 0, up: 0, boost: false });
    const entry = { ticks: 4351, strip: 'CCCCSSCCCCCCC', guided: true };
    for (let i = 0; i < 3; i++) {
      j.pass.deliver(i, 13, entry);
      j.pass.deliver(i, 13, { ...entry, guided: false });
    }
    await document.fonts.ready;
    document.head.insertAdjacentHTML(
      'beforeend',
      '<style>.story,.story *{transition:none!important;animation:none!important}</style>',
    );
    window.show = (phase, touch, scale) => {
      document.documentElement.classList.toggle('touch', touch);
      document.documentElement.style.setProperty('--cap-scale', String(scale));
      g.options.touch = touch;
      f.reset(2, false);
      if (phase === 'post') {
        j.mode('post', office(j.pass, touch));
        j.speak('sky', 'rack');
      } else if (phase === 'reply') {
        f.proof = entry;
        f.marks = [...'CCCCSSCCCCCCC'].map((s) => (s === 'C' ? 'centre' : 'stamp'));
        f.combo = 13;
        j.mode('reply', reply(j.pass, f, false));
        j.speak('sky', 'sweep');
      } else {
        j.mode('air', cockpit(f, touch));
        const dashboard = new Dashboard(j.content, f);
        if (phase === 'stamp') {
          f.t = 7;
          f.s = 128;
          f.marks = ['centre'];
          f.chain = 1;
        } else {
          f.t = 3.2;
          f.s = 15;
        }
        dashboard.update();
        j.speak('sky', phase === 'stamp' ? 'go' : 'start0');
      }
      const errors = [];
      const fail = (...msg) => errors.push([innerWidth, innerHeight, phase, touch, scale, ...msg]);
      const blocks = [];
      let count = 0;
      for (const el of j.root.querySelectorAll(
        '.story-tools,.airmail,.air-speed,.air-map,.air-instruct,.air-hit,.air-keys,.subtitle',
      )) {
        if (el.offsetWidth <= 0) continue;
        const key = el.classList[0];
        const scroll = el.closest('.layer')?.clientHeight || 0;
        const b = el.matches('.airmail') ? j.content.getBoundingClientRect() : el.getBoundingClientRect();
        if (b.left < -0.5 || b.top < -0.5 || b.bottom > innerHeight + 0.5 || b.right > innerWidth + 0.5)
          fail('outside', key, b.x, b.y, b.width, b.height, scroll);
        if (el.scrollWidth > el.clientWidth + 1) fail('overflow', key, el.scrollWidth - el.clientWidth);
        for (const [peer, box] of blocks) {
          if (
            Math.min(box.right, b.right) - Math.max(box.left, b.left) > 1 &&
            Math.min(box.bottom, b.bottom) - Math.max(box.top, b.top) > 1
          )
            fail('overlap', peer, key);
        }
        blocks.push([key, b]);
      }
      if (
        phase === 'reply' &&
        (j.content.querySelectorAll('.stamp-line span').length !== 13 || !j.content.textContent.includes('43.51 s'))
      )
        fail('incorrect_time');
      for (const b of j.root.querySelectorAll('button')) {
        if (!b.offsetHeight) continue;
        const name = b.dataset.do;
        b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
        const rect = b.getBoundingClientRect();
        if (rect.width < 31 || rect.height < 30) fail('too_small', name, rect.width, rect.height);
        if (rect.left < -0.5 || rect.right > innerWidth + 0.5) fail('button_bounds', name);
        const target = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
        if (!target || !b.contains(target)) fail('occluded', name, target?.className);
        count++;
      }
      if (
        (phase === 'air' || phase === 'stamp') &&
        !document.elementFromPoint(innerWidth * 0.5, innerHeight * 0.55)?.closest('.flight-pad')
      )
        fail('no_steering');
      return { count, errors };
    };
  });
  const before = page.viewportSize();
  let buttons = 0;
  const errors = [];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    const data = await page.evaluate(() => {
      const d = [];
      for (const [hand, size] of [
        [true, 1.35],
        [false, 1],
      ]) {
        for (const phase of ['post', 'reply', 'air', 'stamp']) d.push(show(phase, hand, size));
      }
      return d;
    });
    for (const next of data) {
      buttons += next.count;
      errors.push(...next.errors);
    }
  }
  await page.setViewportSize(before);
  if (errors.length) {
    const results = {};
    for (const row of errors) {
      const key = row.slice(5, 7).join(' ');
      if (!results[key]) results[key] = [0, row];
      results[key][0]++;
    }
    throw Error(JSON.stringify({ count: errors.length, results }));
  }
  const stats = await page.evaluate(() => {
    document.documentElement.style.removeProperty('--cap-scale');
    j.post();
    const fire = (key) => j.root.querySelector('[data-do="' + key + '"]').click();
    fire('flight:1');
    r(3);
    fire('pilot');
    r(1);
    fire('pilot');
    r(1);
    if (j.air.flight.assist) throw Error('Manual steering did not return');
    fire('rush');
    r(65, () => j.phase === 'reply');
    const report = j.content.querySelector('.post-mast')?.textContent;
    const timed = j.content.querySelector('.mail-counts')?.textContent;
    const good =
      j.phase === 'reply' &&
      j.air.flight.proof.guided &&
      !j.air.flight.assist &&
      report.includes('Glide') &&
      timed.includes('Time');
    fire('walk');
    return { report, timed, good, phase: j.phase };
  });
  assert.ok(stats.good && stats.phase === 'walk', JSON.stringify(stats));
  console.log(
    `Post office · ${buttons} actions at ${sizes.length} sizes, including large text, dispatch, flight, reply and partial Glide.`,
  );
}
