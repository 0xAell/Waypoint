import { printSize } from './prints.mjs';
import assert from 'node:assert/strict';

// Modal, controller and touch share these rows. Follow the actual links.
// Individual puzzles have their own suites. Here the hand-off matters.
export async function conduct(page) {
  const old = page.viewportSize();
  await page.evaluate(async () => {
    const { punches, keeper, count, complete } = await import('/src/story/duty.ts');
    const { errands } = await import('/src/story/conductor.ts');
    const s = j.pass;
    const mark = () => punches(s);
    s.reset();
    j.enter();
    act('skip');
    r(0.75);
    check(mark() === 0 && s.boarded, 'Unexpected stamp on boarding');
    act('book');
    act('tab:4');
    act('gift:10');
    act('mooring:2');
    act('tab:61');
    check(
      j.phase === 'book' && document.querySelectorAll('button.task-row').length === 13,
      'Locked prize or harbour opened early',
    );
    const use = (row, phase) => {
      act('book');
      act('tab:4');
      const button = document.querySelectorAll('.task-row')[row];
      check(button?.dataset.do, 'No instruction for ' + row);
      const cue = button.dataset.do;
      button.click();
      if (j.phase !== phase) r(60, () => j.phase === phase);
      check(j.phase === phase, `${cue} stopped in ${j.phase}, expected ${phase}`);
      act('walk');
    };
    use(0, 'seat');
    use(1, 'reader');
    use(2, 'sheet');
    use(3, 'talk');
    use(4, 'gazette');
    s.scarf = 1;
    use(0, 'talk');
    s.scarf = 2;
    for (let z = 0; z < 3; z++) {
      for (let i = 0; i < 3; i++) s.complete(z * 3 + i);
      check(errands(s)[12][2] === 'press', 'Take the drive when all local requests are done');
      j.arrive(3);
    }
    check(s.stage === 3, 'Missing drive');
    for (const index of [0, 3, 2, 1, 4]) {
      act('book');
      act('tab:4');
      const row = document.querySelectorAll('.task-row')[5];
      if (index === 0) row.click();
      else act('mooring:' + index);
      r(60, () => j.phase === 'window');
      check(j.phase === 'window' && j.world.terminus.packet === index, 'Missed a boat at landing ' + index);
      act('punchCall');
      r(0.14);
      act('walk');
    }
    check(s.letters === 31 && mark() === 33, 'Five letters should earn exactly one punch');
    check(errands(s, true)[6][2] === 'gather', 'Lost the current duckling rescue');
    use(6, 'barrow');
    use(8, 'photos');
    use(10, 'post');
    use(12, 'talk');
    s.complete(9);
    use(12, 'pick');
    const successive = (index, apply) => {
      const before = mark();
      apply();
      check((before ^ (1 << index)) === mark() && count(mark()) === count(before) + 1, 'Bad stamp ' + index);
    };
    successive(1, () => (s.reader = 4));
    successive(2, () => (s.calls = 2047));
    s.halfFare = 4;
    s.cutting = true;
    check(errands(s)[3][2] === 'plant', 'Geranium instruction');
    successive(3, () => (s.watered = true));
    successive(4, () => (s.extra = [4, 4, 4, 4]));
    successive(6, () => (s.subscribers = 63));
    s.notes = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    check(errands(s)[7][2] === 'printer', 'Last ticket should lead to the printer');
    successive(7, () => Object.assign(s.press, { visited: true, turned: true, printed: true }));
    successive(8, () => Object.assign(s.press, { invited: true, reviewed: true, delivered: true }));
    successive(9, () => [0, 1, 2].forEach((i) => s.repack(i, 3)));
    successive(10, () => [0, 1, 2].forEach((i) => s.deliver(i, 0)));
    s.ending('roam');
    s.ending('bridge');
    const watch = () => j.world.pip.bag.getObjectByName('Nell’s watch');
    act('walk');
    r(0.4);
    check(!keeper(s) && !watch()?.visible, 'Watch one punch early');
    successive(12, () => s.ending('land'));
    check(mark() === complete && keeper(new s.constructor(s.snapshot())), 'Did not survive save and restore');
    act('walk');
    r(1);
    check(watch()?.visible, 'Missing watch from satchel');
    act('book');
    act('tab:1');
  });
  await page.locator('.round-register').tap();
  assert.equal(await page.locator('.task-row.punched').count(), 13);
  const [file] = await Promise.all([page.waitForEvent('download'), page.locator('[data-do=keep-pass]').click()]);
  const parts = [];
  for await (const chunk of await file.createReadStream()) parts.push(chunk);
  const image = Buffer.concat(parts);
  assert.deepEqual(printSize(image), [2400, 1440]);
  const dims = await page.evaluate(async (data) => {
    const img = new Image();
    img.src = 'data:image/jpeg;base64,' + data;
    await img.decode();
    return [img.naturalWidth, img.naturalHeight];
  }, image.toString('base64'));
  assert.deepEqual(dims, [2400, 1440]);
  await file.delete();
  const screens = [
    [1280, 720],
    [844, 390],
    [540, 360],
    [390, 844],
    [320, 568],
  ];
  for (const [width, height] of screens) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => {
      j.futures();
      act('end:land');
      r(0.42);
      act('credits');
      r(0.2);
    });
    await page.locator('.farewell .read-round').tap();
    const issues = await page.evaluate(async () => {
      await document.fonts.ready;
      const bad = [];
      function within(selector) {
        for (const el of document.querySelectorAll(selector)) {
          if (el.scrollWidth > el.clientWidth + 1) bad.push(el.className + ' clipped');
          // Georgia descenders can paint just beyond a heading's line box.
          if (
            el.closest('.pocket') &&
            getComputedStyle(el).overflowY !== 'visible' &&
            el.scrollHeight > el.clientHeight + 1
          )
            bad.push(el.tagName + '.' + el.className + ' cropped');
          if (el.closest('.pocket')) {
            const box = el.getBoundingClientRect();
            if (box.bottom > innerHeight + 1 || box.top < -1) bad.push(el.tagName + ' off screen');
          }
        }
      }
      within('.night-record,.round-ticket,.round-report,.task-row,.punch-tally,.pages');
      document.querySelector('.reward-pocket').click();
      r(0.2);
      const second = j.pocket.hinge.getObjectByName('second'),
        start = second.rotation.z;
      r(1.1);
      check(j.settings.reduced || second.rotation.z < start, 'Seconds hand stuck');
      for (let i = 0; i < 2; i++) {
        within('.pocket,.pocket-copy,.pocket h2,.pocket p,.pocket button');
        const extent = (key) => document.querySelector('.pocket-copy ' + key).getBoundingClientRect();
        check(
          extent('h2').bottom <= extent('p').top && extent('p').bottom <= extent('.pocket-options').top,
          'Notes overlapped',
        );
        act('flip-gift');
        r(0.12);
      }
      act('close-case');
      check(document.activeElement?.matches('.reward-pocket'), 'Lost focus closing the watch');
      return bad;
    });
    assert.deepEqual(issues, [], width + ' × ' + height);
  }
  await page.setViewportSize(old);
  await page.evaluate(() => {
    act('walk');
    j.pass.reset();
    j.enter();
    act('skip');
    r(0.4);
    check(!j.world.pip.bag.getObjectByName('Nell’s watch').visible, 'Badge leaked to a new save');
    act('book');
    act('tab:4');
    check(!document.querySelector('.punched.task-row,.reward-pocket'), 'Old stamps in new game');
    act('walk');
  });
  console.log('Nell’s round · 13 earned stamps · 5 mail boats · 5 display sizes · print, inspection and clean restart');
}
