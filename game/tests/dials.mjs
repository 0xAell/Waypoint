import assert from 'node:assert/strict';
import { layouts } from './mapping.mjs';

// Exercise the graphics-independent controls with a full passenger rack.
// The late penalty, fork, door help and a subtitle can all be visible at once.
export async function dials(page) {
  const sizes = [
    ...layouts,
    [820, 600],
    [1150, 720],
    [1024, 768],
    [820, 1080],
    [1900, 1024],
    [414, 720],
    [736, 414],
    [530, 525],
    [1366, 768],
    [810, 610],
  ];
  await page.evaluate(async () => {
    await document.fonts.ready;
    document.head.insertAdjacentHTML(
      'beforeend',
      '<style>.drive,.drive *{transition:none!important;animation:none!important}</style>',
    );
    window.playBoard = (turn) => {
      if (g.tour) {
        g.tour.remove();
        g.tour = undefined;
      }
      if (turn === 'story') {
        g.dispatch(1, true, () => {});
        r(5);
        return;
      }
      const h = waypoint.hud;
      g.start(1, turn === 'free', 'bridge');
      r(0.01);
      if (turn === 'free') return;
      const count = turn === 'full' ? 5 : 2;
      const requests = g.pending.slice(0, count);
      if (requests.length !== count) throw Error('Not enough sample tickets');
      for (const [i, d] of requests.entries()) {
        h.addTicket({
          def: d.def,
          to: d.to,
          rule: {
            view: {
              status: i === 1 ? 'You have to speed up. Quickly!' : 'Drive softly over the covers.',
              meter: { label: i === 1 ? 'Fuse' : 'Water 86%', value: 0.8, warn: i === 1 },
            },
            mood: 77,
          },
        });
      }
      r(0.03);
      h.setStop('Lighthouse Point', '412 m · on time', false);
      h.say('Professor Tock', 'Would you be so kind as to hold this? I must get a minute back.');
      h.setPrompt('Doors · Closing when clear');
      h.toast('Perfect stop ×4  +$5', 'good');
      h.toast('On time  +$5', 'good');
      h.advice('Right → · 38 m · 32 km/h', 'amber');
    };
    window.viewBoard = (turn, hand) => {
      const are = [];
      const unfit = (msg, ...items) => are.push([innerWidth, innerHeight, hand ? 1 : 0, turn, msg, ...items]);
      const d = document.querySelector('.drive');
      document.documentElement.classList.toggle('touch', hand);
      const metrics = [];
      const selected =
        '.panel-tl,.tools button,.course,.bag-round,.line,.speed,.dash,.mirror,.touch-pad button,.tickets,.toast,.cue,.bark.on,.prompt.on';
      let n = 0;
      const visible = (b) => b.offsetWidth > 0 && getComputedStyle(b).visibility === 'visible';
      if (!visible(d.querySelector('.line'))) unfit('No route');
      if (turn !== 'story' && !visible(d.querySelector('.assist'))) unfit('No steering');
      if (hand && Array.from(d.querySelectorAll('.touch-pad button')).filter(visible).length !== 5) unfit('No pedals');
      for (const b of d.querySelectorAll(selected)) {
        if (!visible(b)) continue;
        const box = b.getBoundingClientRect(),
          name = b.className || b.dataset.hold;
        if (box.left < -0.5 || box.top < -0.5 || box.right > innerWidth + 0.5 || box.bottom > innerHeight + 0.5)
          unfit('edge', name);
        if (b.tagName === 'BUTTON' && (b.clientHeight < b.scrollHeight - 1 || b.clientWidth < b.scrollWidth - 1))
          unfit('truncated', name, b.scrollWidth - b.clientWidth, b.scrollHeight - b.clientHeight);
        for (const [old, prev] of metrics) {
          const x = Math.min(box.right, prev.right) - Math.max(box.left, prev.left);
          const y = Math.min(box.bottom, prev.bottom) - Math.max(box.top, prev.top);
          if (x > 0.1 && y > 0.1) unfit('overlap', old, name, Math.ceil(x), Math.ceil(y));
        }
        metrics.push([name, box]);
      }
      const shelf = d.querySelector('.tickets');
      const seats = [...shelf.querySelectorAll('.ticket')];
      if ((turn === 'full' && seats.length !== 5) || (turn === 'pair' && seats.length !== 2)) unfit('incomplete');
      if (
        hand &&
        innerWidth / innerHeight < 1.2 &&
        turn === 'full' &&
        !seats.every((b) => b.classList.contains('warn') || visible(b.querySelector('.sitter')))
      )
        unfit('missing portrait');
      for (const b of d.querySelectorAll('button')) {
        if (!visible(b)) continue;
        if (b.closest('.tickets')) b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
        const { x, y, width: w, height: h } = b.getBoundingClientRect();
        const hit = document.elementFromPoint(x + w / 2, y + h / 2)?.closest('button');
        if (hit !== b || Math.min(w, h) < 24) unfit('blocked', b.className || b.dataset.hold, w, h, hit?.className);
        n++;
      }
      return { are, n };
    };
  });
  const conflicts = [];
  let targets = 0;
  for (const turn of ['story', 'free', 'pair', 'full']) {
    await page.evaluate((turn) => playBoard(turn), turn);
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      const data = await page.evaluate((turn) => [viewBoard(turn, true), viewBoard(turn, false)], turn);
      for (const { are, n } of data) {
        conflicts.push(...are);
        targets += n;
      }
    }
  }
  const firstByCause = new Map();
  for (const [w, h, hand, turn, error, a, b, c, d] of conflicts) {
    const code = [error, a, typeof b === 'string' ? b : '', turn, hand].join('/');
    if (!firstByCause.has(code)) firstByCause.set(code, [w, h, b, c, d]);
  }
  for (const [code, c] of firstByCause) console.log(code, ...c);
  assert.equal(conflicts.length, 0, 'Overlapping controls');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => {
    viewBoard('full', true);
    document.querySelector('.tickets').scrollTo(0, 0);
  });
  await page.locator('.ticket.warn').tap();
  assert.equal(await page.locator('.book .stamp[aria-pressed="true"]').count(), 1);
  await page.locator('.book .resume').tap();
  await page.locator('.drive .line').tap();
  await page.locator('.route-stub h3').waitFor();
  await page.locator('.book .resume').tap();
  console.log(
    'Driving controls · ' +
      targets +
      ' live targets in four modes at ' +
      sizes.length +
      ' sizes, including touch, passenger inspection and next stop',
  );
}
