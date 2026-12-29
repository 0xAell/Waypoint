import assert from 'node:assert/strict';

const menu = (page) => {
  const button = (code) => page.locator('[data-save="' + code + '"]');
  const at = (key) => button('drawer-' + key);
  const note = () => page.locator('.case-message').textContent();
  const ready = async () => at(2).waitFor({ timeout: 8000 });
  const click = async (code) => {
    await button(code).click({ timeout: 8000 });
    await page.waitForFunction(() => !document.querySelector('.save-office[aria-busy="true"]'));
  };
  const open = async () => {
    await page
      .locator('.intermission:not([hidden]) [data-do=locker],.screen.title.on .locker')
      .click({ timeout: 9000 });
    await ready();
  };
  const load = async (key) => {
    await click('drawer-' + key);
    await click('load');
  };
  const copy = async (key, name, keyboard = false) => {
    await click('drawer-' + key);
    if (await button('rewrite').count()) await click('rewrite');
    const input = page.locator('#copy-name');
    await input.fill(name);
    if (keyboard) await input.press('Enter');
    else await click('write');
    await ready();
  };
  const save = async (code = 'export') => {
    const [file] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), click(code)]);
    assert.match(file.suggestedFilename(), /^Waypoint-[\dT-]+\.json$/);
    const stream = await file.createReadStream();
    const data = [];
    for await (const chunk of stream) data.push(chunk);
    await file.delete();
    return JSON.parse(Buffer.concat(data).toString('utf8'));
  };
  const read = async (value) => {
    const [file] = await Promise.all([page.waitForEvent('filechooser', { timeout: 9000 }), click('import')]);
    await file.setFiles({
      name: 'test.json',
      mimeType: 'application/json',
      buffer: Buffer.from(typeof value === 'string' ? value : JSON.stringify(value)),
    });
    await page.waitForFunction(() => !document.querySelector('.save-office[aria-busy="true"]'));
  };
  const state = () =>
    page.evaluate(() => ({
      story: j.pass.snapshot(),
      prints: j.prints.snapshot(),
      album: j.album.prints,
      duty: g.profile.snapshot(),
      settings: g.profile.settings,
    }));
  return { button, at, note, ready, click, open, load, copy, save, read, state };
};

const sizes = [
  [1440, 900],
  [1024, 768],
  [768, 1024],
  [720, 530],
  [620, 485],
  [390, 844],
  [360, 640],
  [320, 568],
  [844, 390],
  [620, 320],
  [568, 320],
  [480, 300],
];
async function fit(page) {
  const original = page.viewportSize();
  let hits = 0;
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    const result = await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise(requestAnimationFrame);
      const dialog = document.querySelector('.save-office'),
        pane = dialog.querySelector('.case-page');
      const errors = [];
      const dim = (el) => [el.clientWidth, el.scrollWidth, el.clientHeight, el.scrollHeight];
      if (pane.scrollWidth > pane.clientWidth + 1) errors.push(['Overflow', dim(pane)]);
      if (dialog.scrollHeight > dialog.clientHeight + 1) errors.push(['Height', dim(dialog)]);
      const elts = [...dialog.querySelectorAll('button:not(:disabled),input:not([hidden])')].filter(
        (x) => x.offsetWidth > 0,
      );
      for (const el of elts) {
        el.scrollIntoView({ block: 'nearest' });
        const box = el.getBoundingClientRect();
        const hit = document
          .elementFromPoint(box.x + 0.5 * box.width, box.y + 0.5 * box.height)
          ?.closest('button,input');
        const inside =
          box.x >= -0.5 && box.y >= -0.5 && box.right <= innerWidth + 0.5 && box.bottom <= innerHeight + 0.5;
        if (!inside || hit !== el || el.scrollWidth > el.clientWidth + 1)
          errors.push([el.dataset.save || el.id, hit?.dataset.save, dim(el)]);
      }
      pane.scrollTop = 0;
      return { errors, n: elts.length };
    });
    assert.deepEqual(result.errors, [], 'Saved games ' + width + ' × ' + height + ' ' + JSON.stringify(result.errors));
    assert.ok(result.n > 1);
    hits += result.n;
  }
  await page.setViewportSize(original);
  return hits;
}

async function clearFilm(page) {
  await page.evaluate(() => {
    j.prints.clear();
    j.album.clear();
  });
}

export async function copies(page, reload) {
  const { button, at, open, load, click, copy, save, read, note, state } = menu(page);
  await open();
  assert.match(await note(), /browser/);
  await copy(1, 'First day', true);
  assert.match(await at(1).textContent(), /First day/);
  const empty = await save();
  assert.equal(empty.story.boarded, false);
  await click('drawer-2');
  await page.keyboard.type('M P J V 13 F A R Z');
  assert.equal(await page.evaluate(() => g.mode), 'title');
  assert.equal((await state()).settings.muted, true);
  let hits = await fit(page);
  await page.keyboard.press('Escape');
  await at(1).waitFor({ timeout: 7000 });
  await page.keyboard.press('Escape');
  await page.waitForSelector('.save-office', { state: 'detached' });
  assert.equal(await page.evaluate(() => document.activeElement?.classList.contains('locker')), true);
  // A loaded endgame with real JPEGs, all three endings, stamps, finished
  // deliveries, digital negatives and a printed ticket puzzle.
  await page.evaluate(async () => {
    landing(3);
    j.pass.complete(9);
    for (const ending of ['bridge', 'land', 'roam']) j.pass.ending(ending);
    for (let i = 0; i < 9; i++) j.pass.notes.add(8 - i);
    for (let i = 0; i < 3; i++) {
      j.pass.deliver(i, 13 - i);
      j.pass.repack(i, 3);
    }
    j.pass.scarf = 2;
    j.pass.reader = 4;
    Object.assign(j.pass.press, {
      visited: true,
      turned: true,
      invited: true,
      printed: true,
      reviewed: true,
      delivered: true,
      order: Array.from({ length: 9 }, (_, i) => i),
      moves: 11,
    });
    j.pass.save();
    g.profile.finish(4, 525, 4, ['professor']);
    const c = document.createElement('canvas');
    const pic = document.querySelector('[data-school]');
    pic.loading = 'eager';
    await pic.decode();
    c.width = 320;
    c.height = 200;
    const ctx = c.getContext('2d');
    const pictures = [];
    for (let i = 0; i < 10; i++) {
      ctx.drawImage(pic, 0, 0, 320, 200);
      ctx.fillStyle = '#ad311a';
      ctx.fillRect(i, 26, 4, 2);
      const data = c.toDataURL('image/jpeg', 0.73);
      if (!j.prints.mount(i, { data, matches: i, stock: i % 4, town: i % 5 })) throw Error('no print ' + i);
      if (i < 3) pictures.push(data);
    }
    j.album.negatives = pictures;
    j.album.develop();
    j.pause(true);
  });
  const full = await state();
  await open();
  await copy(2, 'Wing & writing desk');
  assert.match(await at(2).textContent(), /13 photos/);
  await copy(3, '<strong>Last & final');
  assert.equal(await at(3).locator('strong').count(), 0);
  assert.match(await at(3).textContent(), /strongLast & final/);
  await copy(3, 'Second thoughts');
  assert.match(await at(3).textContent(), /Second thoughts/);
  await click('drawer-3');
  await click('remove');
  await click('back');
  assert.match(await at(3).textContent(), /Second thoughts/);
  await click('drawer-3');
  await click('remove');
  await click('discard');
  assert.match(await at(3).textContent(), /Save a copy/);
  const exported = await save();
  assert.deepEqual(exported.story, full.story);
  assert.deepEqual(exported.duty.records, [{ night: 4, money: 525, stars: 4, streak: 0 }]);
  assert.deepEqual(exported.whales, full.album);
  assert.deepEqual(exported.pictures, full.prints);
  assert.ok(!Object.hasOwn(exported.duty, 'settings'));
  await click('drawer-2');
  hits += await fit(page);
  const backup = await save('file');
  assert.deepEqual(backup.story, exported.story);
  assert.equal(backup.label, 'Wing & writing desk');
  await click('back');
  await load(1);
  assert.equal(await page.evaluate(() => g.mode), 'title');
  assert.equal((await state()).story.boarded, false);
  assert.equal((await state()).duty.best, 525);
  await open();
  hits += await fit(page);
  await load('previous');
  assert.deepEqual(await state(), full);
  assert.equal(await page.evaluate(() => g.mode), 'inside');
  await reload();
  assert.deepEqual(await state(), full);
  await open();
  assert.match(await at(2).textContent(), /Wing & writing desk/);
  const old = await page.evaluate(() => JSON.stringify({ ...localStorage }));
  for (const damaged of [
    '{',
    'x'.repeat(3400001),
    { ...exported, duty: { ...exported.duty, city: ['https://invalid.test/this-is-not-a-print'] } },
    { ...exported, duty: { ...exported.duty, city: ['data:image/jpeg;base64,/9j/AA==',...Array(10).fill(null)] } },
    { ...exported, edition: 100 },
    { ...exported, label: '<svg/onload=alert(1)>' },
    { ...exported, story: { ...exported.story, served: ['look here'] } },
    { ...exported, duty: { ...exported.duty, stamps: ['unknown'] } },
    { ...exported, duty: { ...exported.duty, records: [{ night: 4, stars: 6, money: 500, streak: 10 }] } },
    { ...exported, duty: { ...exported.duty, records: [...exported.duty.records, ...exported.duty.records] } },
    { ...exported, whales: ['data:image/jpeg;base64,/9j/QQ==', ...exported.whales.slice(1)] },
    { ...exported, pictures: [{ data: 'https://example.invalid', stock: 0, town: 0 }, ...exported.pictures.slice(1)] },
  ]) {
    await read(damaged);
    assert.match(await note(), /isn’t|can’t|could not/);
    assert.equal(await button('load').count(), 0);
    assert.equal(await page.evaluate(() => JSON.stringify({ ...localStorage })), old);
  }
  await click('close');
  await page.evaluate(() => {
    landing(1);
    j.pause(true);
    g.profile.finish(8, 777, 5, ['mothman']);
    g.profile.settings.assist = false;
    g.profile.save();
  });
  await clearFilm(page);
  const before = await state();
  await open();
  await read(exported);
  await click('load');
  assert.deepEqual(await state(), {
    ...full,
    settings: before.settings,
    duty: {
      best: 777,
      unlocked: 9,
      stars: 5,
      stamps: ['professor', 'mothman'],
      records: [
        { night: 8, money: 777, stars: 5, streak: 0 },
        { night: 4, money: 525, stars: 4, streak: 0 },
      ],
    },
  });
  await page.evaluate(() => {
    j.pause(true);
  });
  await open();
  await load('previous');
  assert.deepEqual(await state(), before);
  console.log(
    'Saved games · ' +
      hits +
      ' reachable controls across ' +
      sizes.length +
      ' layouts · three slots, album, undo, refresh, file round trip, ten invalid files, best scores and preferences preserved',
  );
  await conflicts(page);
  await outOfSpace(page);
  await page.evaluate(() => {
    act('book');
    act('tab:3');
    act('confirm');
  });
  await page.locator('.story [data-do="locker"]:visible').click({ timeout: 7000 });
  await at(3).waitFor({ timeout: 7000 });
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await click('close');
  await page.waitForSelector('.save-office', { state: 'detached' });
  assert.equal(await page.evaluate(() => j.paused), false);
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-do')), 'locker');
  await page.locator('.story [data-do="tab:3"]:visible').click();
  assert.equal((await state()).story.stage, 1);
}

async function conflicts(page) {
  const result = await page.evaluate(async () => {
    const { Cabinet } = await import('/src/story/cabinet.ts');
    const first = new Cabinet(),
      second = new Cabinet();
    await Promise.all([first.open(), second.open()]);
    const saved = first.entries.get(2);
    // A stale copy of the title screen may never erase another tab’s
    // save or silently pass off an I/O error as a successful write.
    await first.replace(3, saved);
    let message = '';
    try {
      await second.replace(3);
    } catch (e) {
      message = e.message;
    }
    await second.open();
    const label = second.entries.get(3).label;
    await second.replace(3);
    return { message, label };
  });
  assert.match(result.message, /another tab/);
  assert.equal(result.label, 'Wing & writing desk');
}

async function outOfSpace(page) {
  const { open, click, load, state, save, button } = menu(page);
  const current = await state();
  // The updated story would fit but the third write would exceed the
  // available quota. All changes must roll back, including the previous
  // recovery slot. Restore the native method before continuing to play.
  await page.evaluate(() => {
    window.priorKeys = { ...localStorage };
    const setter = Storage.prototype.setItem;
    window.resetStorage = () => {
      Storage.prototype.setItem = setter;
    };
    window.writes = 0;
    Storage.prototype.setItem = function (key, value) {
      if (++writes === 3) throw new DOMException('No space', 'QuotaExceededError');
      return setter.call(this, key, value);
    };
    j.pause(true);
  });
  await open();
  const earlier = await (async () => {
    await click('drawer-previous');
    const answer = await save('file');
    await click('back');
    return answer;
  })();
  await load(2);
  assert.equal(await button('temporary').count(), 1);
  assert.deepEqual(await state(), current);
  assert.ok(await page.evaluate(() => writes >= 5));
  const compare = () => page.evaluate(() => [window.priorKeys, { ...localStorage }]);
  const [past, now] = await compare();
  assert.deepEqual(now, past);
  await click('back');
  await click('drawer-previous');
  assert.deepEqual(await save('file'), earlier);
  await click('back');
  await page.evaluate(() => {
    writes = 0;
  });
  await load(2);
  await click('temporary');
  await page.evaluate(() => {
    resetStorage();
    j.pass.save();
    j.prints.remove(4);
    g.profile.settings.announce = true;
    g.profile.save();
    j.pause(true);
  });
  assert.equal((await state()).story.stage, 3);
  assert.ok(await page.evaluate(() => !j.pass.safe && !g.profile.saved && !j.prints.safe));
  assert.deepEqual((await compare())[1], past);
  await open();
  assert.equal((await save()).story.stage, 3);
  await load('previous');
  assert.equal((await state()).story.stage, 1);
  assert.equal(await page.evaluate(() => j.pass.safe), true);
  console.log(
    'Storage · stale tab refused, quota rollback, recovery copy retained, one-session load and normal saving restored',
  );
}

export async function noStorage(page) {
  const { open, copy, load, click, state, note, save, read } = menu(page);
  await open();
  assert.match(await note(), /tab closes/);
  await copy(3, 'A guest');
  const file = await save();
  await click('close');
  await page.evaluate(() => {
    landing(1);
    j.pause(true);
  });
  await open();
  await load(3);
  await click('temporary');
  assert.equal((await state()).story.stage, 0);
  await open();
  await load('previous');
  await click('temporary');
  assert.equal((await state()).story.stage, 1);
  await page.evaluate(() => {
    j.pause(true);
  });
  await open();
  await read(file);
  await click('load');
  await click('temporary');
  assert.equal((await state()).story.stage, 0);
  console.log('Blocked storage · file copy, memory slots and recovery remain usable');
}

export async function restart(page, reload) {
  const { state, open, at, load, click } = menu(page);
  await page.evaluate(() => {
    landing(2);
    j.pass.notes.add(0);
    j.pass.save();
    g.profile.finish(3, 120, 3, []);
    act('book');
    act('tab:3');
    act('confirm');
  });
  const active = await state();
  assert.equal(await page.evaluate(() => document.activeElement.dataset.do), 'tab:3');
  const old = page.viewportSize();
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    const issues = await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise(requestAnimationFrame);
      const rect = document.querySelector('.return-slip').getBoundingClientRect();
      const issues = [];
      if (rect.left < 0 || rect.top < -0.5 || rect.right > innerWidth + 0.5 || rect.bottom > innerHeight + 0.5)
        issues.push('edge');
      for (const b of document.querySelectorAll('.return-slip button')) {
        const r = b.getBoundingClientRect();
        if (document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('button') !== b)
          issues.push(b.dataset.do);
      }
      return issues;
    });
    assert.deepEqual(issues, [], 'Restart at ' + width + '×' + height + ' ' + issues.join());
  }
  await page.setViewportSize(old);
  await page.keyboard.press('Escape');
  assert.deepEqual(await state(), active);
  await page.locator('[data-do="confirm"]').click();
  // During a failed autosave, the reserved copy must be rolled back
  // and the open story must remain readable, even on a narrow display.
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    window.repair = () => {
      Storage.prototype.setItem = write;
    };
    Storage.prototype.setItem = function () {
      throw new DOMException('No space', 'QuotaExceededError');
    };
  });
  await page.locator('.return-slip [data-do=erase]').click();
  await page.locator('.recovery-note.error').waitFor({ timeout: 7000 });
  assert.deepEqual(await state(), active);
  await page.evaluate(() => repair());
  await page.locator('.return-slip [data-do=erase]').click();
  await page.waitForFunction(() => j.phase === 'intro', null, { timeout: 7000 });
  const after = await state();
  assert.deepEqual([after.story.stage, after.story.served.length, after.story.notes.length], [0, 0, 0]);
  assert.deepEqual(after.duty, active.duty);
  await reload();
  await open();
  assert.match(await at('restart').textContent(), /Before restart/);
  await load('restart');
  assert.deepEqual(await state(), active);
  await page.evaluate(() => j.pause(true));
  await open();
  assert.match(await at('previous').textContent(), /Before last load/);
  await click('close');
  const other = await page.context().newPage();
  try {
    await other.goto(new URL('/licenses/three.txt', page.url()).href);
    const later = await other.evaluate(() => {
      const k = 'waypoint-story-v2';
      const d = JSON.parse(localStorage.getItem(k));
      d.notes.push(1);
      localStorage.setItem(k, JSON.stringify(d));
      return localStorage.getItem(k);
    });
    await page.waitForFunction(() => !j.pass.safe, null, { timeout: 7000 });
    await page.evaluate(() => {
      j.pass.notes.add(2);
      j.pass.save();
      j.prints.clear();
      g.profile.save();
      if (j.prints.safe || g.profile.saved) throw Error('Stale autosave');
    });
    await open();
    assert.match(await page.locator('.case-message').textContent(), /Another tab/);
    await load('restart');
    await click('temporary');
    assert.equal(await other.evaluate(() => localStorage.getItem('waypoint-story-v2')), later);
  } finally {
    await other.close();
  }
  await reload();
  assert.deepEqual((await state()).story.notes, [0, 1]);
  console.log(
    'Restart · focus, cancel, quota failure, rollback, recovery after reload, two real tabs · ' +
      sizes.length +
      ' layouts',
  );
}
