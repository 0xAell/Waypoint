import assert from 'node:assert/strict';
import { layouts } from './mapping.mjs';

/** Read the last driven journey back from the four report pages. As well
 * as money, reconcile the visible rows to the timestamps in the book. */
export async function morning(page) {
  const initial = page.viewportSize();
  await page.evaluate(async () => {
    const { inspect, mergeMarks, marks, cash } = await import('/src/core/service.ts');
    const { Profile } = await import('/src/core/profile.ts');
    const { game: g } = waypoint;
    const stored = new Profile();
    const prior = stored.records.find((d) => d.night === g.night);
    if (!prior || prior.money !== g.money || prior.streak !== g.bestStreak || prior.stars !== g.profile.stars)
      throw Error('Personal marks missing');
    const prev = mergeMarks(
      [{ night: 4, money: 145, stars: 4, streak: 9 }],
      [{ night: 4, money: 165, stars: 3, streak: 11 }],
    );
    if (prev.length !== 1 || prev[0].money !== 165 || prev[0].stars !== 4 || prev[0].streak !== 11)
      throw Error('A better mark disappeared');
    if (marks([...prev, ...prev]).length || marks([{ ...prev[0], streak: 12 }]).length) throw Error('Invalid record');
    let book = [];
    for (let n = 0; n < 20; n++) book = mergeMarks([{ night: n + 1, money: 95, stars: 3, streak: 4 }], book);
    if (book.length !== 12 || book[0].night !== 20 || book[11].night !== 9) throw Error('Night book order');
    if (cash(-10) !== '−$10' || cash(0) !== '$0' || cash(140) !== '$140') throw Error('Currency');
    for (const [n, o] of [
      [0, 1],
      [44, 1],
      [45, 2],
      [61, 2],
      [62, 3],
      [77, 4],
      [92, 5],
      [100, 5],
    ]) {
      const check = inspect(n, n, n, 100, 0);
      if (check.points !== n || check.stars !== o) throw Error('Threshold ' + n);
    }
    const press = (n) => document.querySelector('[data-review="' + n + '"]').click();
    const text = (k) => document.querySelector(k).textContent;
    const header = document.querySelector('img[data-dawn]');
    const active = document.querySelector('.r-cover img');
    if (!header || header.src !== active.src) throw Error('Poster missing');
    await active.decode();
    if (!active.naturalWidth || active.naturalWidth < 900) throw Error('Poster size');
    await document.fonts.ready;
    if (text('.total strong') !== cash(g.money)) throw Error('Totals');
    const amounts = [g.fares, g.tips, g.coinsGot, g.precision, g.bonus, -g.fines];
    const cells = document.querySelectorAll('.r-till td');
    if (cells.length !== amounts.length) throw Error('Ledger row count');
    amounts.forEach((amount, i) => {
      if (cells[i].textContent !== cash(amount)) throw Error(`Ledger row ${i + 1} should show ${cash(amount)}`);
    });
    if (amounts.reduce((sum, amount) => sum + amount, 0) !== g.money) throw Error('Ledger out');
    press(1);
    const rows = [...document.querySelectorAll('.r-party li')];
    if (
      rows.length !== 10 ||
      rows.some(
        (b, i) =>
          !b.querySelector('.sitter') ||
          b.querySelector('.r-name b').textContent !== g.log[i].def.name ||
          !b.querySelector('.r-outcome').textContent.includes(g.log[i].mood + '%'),
      )
    )
      throw Error('Ticket list');
    press(2);
    const calls = [...document.querySelectorAll('.r-calls li')];
    if (calls.length !== 11 || !calls[10].textContent.includes('Central Station')) throw Error('Stop list');
    const bonuses = calls.reduce((a, b) => a + Number(b.querySelector('b').textContent.slice(1)), 0);
    if (bonuses !== g.bonus + g.precision) throw Error('Stop bonuses');
    if (calls.filter((b) => b.querySelector('strong').textContent === 'On time').length !== g.onTime)
      throw Error('Timing');
    press(3);
    if (!text('.r-score').includes(cash(g.fines)) || document.querySelectorAll('.r-factor').length !== 3)
      throw Error('Score details');
    press(0);
  });
  let n = 0;
  const cases = [...layouts, [1296, 810], [1050, 450], [1920, 1080], [540, 300], [372, 772], [668, 480]];
  for (const [width, height] of cases) {
    await page.setViewportSize({ width, height });
    const [errors, hits] = await page.evaluate(async () => {
      await new Promise(requestAnimationFrame);
      const fail = [];
      let hits = 0;
      const sheet = document.querySelector('.report-sheet');
      const stage = document.querySelector('.r-wrap');
      if (stage.scrollHeight > stage.clientHeight + 1 || stage.scrollWidth > stage.clientWidth + 1)
        fail.push(['stage', stage.clientHeight, stage.scrollHeight, stage.clientWidth, stage.scrollWidth]);
      for (const b of stage.querySelectorAll('button')) {
        const rect = b.getBoundingClientRect();
        const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)?.closest('button');
        if (
          hit !== b ||
          rect.height < 40 ||
          rect.width < 40 ||
          rect.bottom > innerHeight + 0.5 ||
          rect.right > innerWidth + 0.5 ||
          b.scrollWidth > b.clientWidth + 1 ||
          b.scrollHeight > b.clientHeight + 1
        )
          fail.push(['button', b.textContent, rect.width, rect.height]);
        hits++;
      }
      for (const button of document.querySelectorAll('.r-sections button')) {
        button.click();
        if (
          sheet.scrollTop !== 0 ||
          sheet.clientHeight < 88 ||
          sheet.scrollWidth > sheet.clientWidth + 1 ||
          button.getAttribute('aria-pressed') !== 'true'
        )
          fail.push([button.textContent, sheet.clientHeight, sheet.scrollWidth, sheet.clientWidth]);
        sheet.scrollTop = sheet.scrollHeight;
        const bottom = sheet.lastElementChild.getBoundingClientRect().bottom;
        if (bottom > sheet.getBoundingClientRect().bottom + 1)
          fail.push(['end unreachable', button.textContent, bottom]);
      }
      return [fail, hits];
    });
    assert.deepEqual(errors, [], JSON.stringify([width, height, errors]));
    n += hits;
  }
  await page.setViewportSize(initial);
  await page.locator('[data-review="0"]').focus();
  await page.keyboard.press('ArrowLeft');
  assert.equal(await page.locator('.r-sections [aria-pressed=true]').textContent(), 'Rating');
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('.r-sections [aria-pressed=true]').textContent(), 'Takings');
  console.log(
    `Shift report · four pages, ${n} controls at ${cases.length} sizes, fares, tips, precision, stars and personal marks reconciled`,
  );
}
