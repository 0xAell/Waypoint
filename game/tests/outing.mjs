import assert from 'node:assert/strict';
import { layouts } from './mapping.mjs';

// Check the walking view in both directions, including the longest optional
// journey. Distances must diminish along the bridge even when the destination
// is closer as the crow flies.
export async function outing(page) {
  const sizes = [
    ...layouts,
    [1281, 720],
    [1024, 768],
    [718, 539],
    [730, 520],
    [720, 1280],
    [950, 600],
    [414, 812],
    [1536, 864],
    [820, 450],
    [1190, 740],
    [570, 715],
    [812, 375],
  ];
  await page.evaluate(async () => {
    await document.fonts.ready;
    document.head.insertAdjacentHTML(
      'beforeend',
      '<style>.story,.story *{transition:none!important;animation:none!important}</style>',
    );
    window.locate = (stop = 0) => {
      landing(stop);
      j.driver.place(stop);
      j.world.snap = true;
      act('walk');
      r(0.018);
    };
    locate(0);
    window.itinerary = (action, hand, large) => {
      g.options.touch = hand;
      document.documentElement.classList.toggle('touch', hand);
      document.documentElement.style.setProperty('--cap-scale', large ? '1.35' : '1');
      j.caption.hidden = true;
      j.notice('');
      if (action === 'out') {
        locate(0);
      } else if (action === 'inside') {
        j.pass.scarf = 0;
        j.pass.reader = 1;
        j.driver.reset({ x: 0.35, z: 15.2 });
        act('walk');
        r(0.04);
        j.speak('nell', 'town');
      } else if (action === 'fleet') {
        locate(0);
        j.collecting = true;
        act('walk');
        r(0.04);
      } else if (action === 'foundry') {
        locate(2);
        act('go:8');
        r(0.04);
        j.speak('nell', 'town');
      } else if (action === 'reunion') {
        locate(3);
        j.pass.complete(9);
        j.pass.ending('roam');
        const spot = j.targets().find((o) => o.key === 'go:9').p;
        j.driver.reset({ x: spot.x + 1.2, z: spot.z });
        act('walk');
        r(0.04);
      } else if (action === 'scarf') {
        locate(1);
        j.pass.scarf = 1;
        act('walk');
        r(0.04);
        j.notice('Dispatch unlocked   •   Harbour Gate', 4);
      }
      const story = j.root;
      if (j.phase !== 'walk') throw Error(action + ' ' + j.phase);
      const errors = [];
      const fail = (name, ...msg) =>
        errors.push([innerWidth, innerHeight, action, hand ? 'touch' : 'mouse', large ? '+' : '=', name, ...msg]);
      const layout = [];
      let buttons = 0;
      const shown = (b) => b.offsetWidth > 0 && b.offsetHeight > 0 && getComputedStyle(b).visibility === 'visible';
      for (const b of story.querySelectorAll(
        '.mission,.story-tools,.points .tag,.kit,.learn,.near,.joystick,.leap,.toastline,.subtitle',
      )) {
        if (!shown(b)) continue;
        const box = b.getBoundingClientRect(),
          field = b.classList[0];
        const n = Array.from(b.querySelectorAll('button')).filter(shown).length;
        if (field === 'mission' && n < 3) fail(field, 'missing tasks');
        if (hand && field === 'kit') fail(field, 'over joystick');
        for (const x of layout) {
          const other = x.box;
          if (
            Math.min(box.right, other.right) - Math.max(box.left, other.left) > 1 &&
            Math.min(box.bottom, other.bottom) - Math.max(box.top, other.top) > 1
          )
            fail('overlap', x.field, field);
        }
        layout.push({ field, box });
      }
      for (const btn of story.querySelectorAll('button:not(:disabled)')) {
        if (!shown(btn)) continue;
        const { left, top, right, bottom, width, height } = btn.getBoundingClientRect();
        const name = btn.dataset.do || btn.classList[0];
        if (left < -0.5 || top < -0.5 || right > innerWidth + 0.5 || bottom > innerHeight + 0.5) fail(name, 'bounds');
        // Labels have a small diamond pointing at their anchor below the box.
        if (
          btn.scrollWidth > btn.clientWidth + 2 ||
          btn.scrollHeight > btn.clientHeight + (btn.classList.contains('tag') ? 11 : 2)
        )
          fail(name, 'text', btn.scrollWidth - btn.clientWidth, btn.scrollHeight - btn.clientHeight);
        const hit = document.elementFromPoint(left + width / 2, top + height / 2);
        if (!hit || !btn.contains(hit)) fail(name, 'occluded', hit?.className);
        buttons++;
      }
      if (!layout.some((x) => x.field === 'mission')) fail('mission', 'missing');
      if (hand && !layout.some((x) => x.field === 'joystick')) fail('joystick', 'missing');
      if (action === 'foundry' && !layout.some((x) => x.field === 'near')) fail('walking', 'missing');
      return { buttons, errors };
    };
  });
  const errors = [];
  let measured = 0;
  const start = page.viewportSize();
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    const data = await page.evaluate(() => {
      const results = [];
      for (const [hand, large] of [
        [true, true],
        [false, false],
      ]) {
        for (const action of ['out', 'inside', 'fleet', 'scarf', 'foundry', 'reunion'])
          results.push(itinerary(action, hand, large));
      }
      return results;
    });
    for (const item of data) {
      measured += item.buttons;
      errors.push(...item.errors);
    }
  }
  await page.setViewportSize(start);
  if (errors.length) {
    const types = {};
    for (const row of errors) {
      const k = row.slice(5, 8).join('/');
      if (!types[k]) types[k] = [0, row.slice(0, 5)];
      types[k][0]++;
    }
    throw Error(JSON.stringify({ count: errors.length, types, first: errors.slice(0, 3) }));
  }
  const test = await page.evaluate(() => {
    document.documentElement.classList.remove('touch');
    document.documentElement.style.removeProperty('--cap-scale');
    g.options.touch = false;
    locate(0);
    const host = j.root;
    const use = (selector) => {
      const el = host.querySelector(selector);
      if (!el?.offsetWidth) throw Error('Missing ' + selector);
      el.click();
    };
    const count = () => host.querySelector('.mission .slips')?.offsetHeight;
    use('.mission .fold-list');
    if (count()) throw Error('Card did not fold');
    use('.mission .fold-list');
    if (!count()) throw Error('Card did not open');
    use('.district');
    if (j.phase !== 'book') throw Error('Missing map');
    act('walk');
    r(0.1);
    use('.mission [data-do="go:1"]');
    r(0.18);
    use('.near .walking');
    if (j.arriving || j.driver.route.length) throw Error('Failed to stop walk');
    j.onFoot = 23;
    r(0.08);
    use('.kit');
    if (j.phase !== 'book' || !host.querySelector('.book-inner nav [data-do="tab:1"][aria-current=page]'))
      throw Error('Missing gifts');
    locate(3);
    act('go:1');
    const metres = [],
      fractions = [];
    for (let i = 0; i < 180 && j.phase === 'walk'; ++i) {
      r(0.18);
      if (!j.arriving) break;
      const left = Number.parseInt(host.querySelector('.to-go').textContent);
      const pct = Number(host.querySelector('.walk-track i').style.transform.match(/[\d.]+/)[0]);
      if (left > metres.at(-1) || pct < fractions.at(-1)) throw Error('Walk turned back');
      metres.push(left);
      fractions.push(pct);
    }
    return { length: metres[0], finish: metres.at(-1), done: fractions.at(-1), phase: j.phase };
  });
  assert.ok(test.length > 36 && test.finish <= 2 && test.done > 0.9 && test.phase !== 'walk', JSON.stringify(test));
  console.log(
    `Alderwick · ${measured} controls at ${sizes.length} sizes, folding card, route across ${test.length} m and cancel`,
  );
}
