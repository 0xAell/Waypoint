import assert from 'node:assert/strict';
import { createServer } from 'vite';
const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true, watch: null, ws: false, hmr: false },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
});
const load = (path) => server.ssrLoadModule('/src/' + path + '.ts');
try {
  const { week, Week, validSlot, shiftLine, evaluate, jobTime, slotKey } = await load('manhattan/roster');
  const { ticket } = await load('voyage/events');
  const { cast } = await load('company/casting');
  const { manifest } = await load('manhattan/schedule');
  const { ShiftNotes } = await load('manhattan/notes');
  const { needsHelp } = await load('manhattan/reader');
  const { Rng } = await load('core/math');
  const { skies } = await load('manhattan/skies');
  const { Recorder } = await load('manhattan/recorder');
  const { services } = await load('manhattan/line');
  assert.equal(week.length, 9);
  assert.equal(new Set(week.map((v) => v.line + ' ' + v.pattern)).size, 9);
  assert.equal(new Set(week.map((v) => v.seed)).size, 9);
  const saved = new Map();
  globalThis.localStorage = { getItem: (k) => saved.get(k) || null, setItem: (k, v) => saved.set(k, v) };
  function sample(i, who = 1) {
    const w = week[i],
      l = shiftLine(i),
      n = l.calls.length + 1;
    const detail = Array.from({ length: n }, (_, j) => {
      const r = new Recorder();
      if (j) r.add(0.5, 12, 0.4, 0, who);
      return {
        meter: {
          road: r.take(),
          mph: 21,
          board: 5,
          exit: 0,
          load: 2,
          brake: 1.1,
          side: 1.4,
          check: j === 0 ? { by: 'driver' } : undefined,
        },
        early: 4,
        dwell: 12,
        miss: false,
        exact: true,
      };
    });
    return {
      slot: i,
      seed: w.seed,
      sky: w.sky,
      code: services[w.line].code,
      pattern: l.pattern,
      manual: true,
      ticket: 'chance',
      rest: w.rest,
      calls: n,
      aboard: 18,
      helped: true,
      red: 0,
      rough: 0,
      missed: 0,
      crashes: 0,
      tows: 0,
      points: 97,
      detail,
      onTime: n,
      exact: n,
      speeding: 0,
    };
  }
  const book = new Week();
  assert.equal(book.completed, 0);
  assert.equal(book.next(), 0);
  assert.equal(book.enamel, 0);
  for (const [i, w] of week.entries()) {
    const line = shiftLine(i),
      part = manifest(line, w.seed, +w.rest),
      roles = cast(part);
    const n = new ShiftNotes(line, part, w.seed, w.rest);
    assert.equal(jobTime(i), skies[w.sky].hour * 3600 + new Rng(w.seed + 164).int(0, 11) * 300);
    const who = part.find((f) => roles.get(f).name === w.name);
    assert(who);
    assert.equal(line.calls[who.from].name, w.from);
    assert.equal(line.calls[who.to].name, w.to);
    if (i === 1) assert.equal(n.favor, who);
    if (i === 8) {
      assert(needsHelp(who));
      assert.equal(part.find(needsHelp), who);
    }
    assert.equal(
      ticket('chance', w.seed, line.calls.length).kind,
      [null, null, 'whales', null, null, 'past', null, null, null][i],
    );
    const row = sample(i);
    assert(validSlot(i, w.line, row));
    for (const patch of [{ sky: 8 }, { seed: 1 }, { pattern: 'snow' }, { rest: !w.rest }]) {
      assert(!validSlot(i, w.line, { ...row, ...patch }));
    }
    assert.equal(evaluate(row).star, true);
    const near = sample(i);
    const special = near.detail[who.to];
    if (i === 0) special.exact = false;
    if (i === 1) near.helped = false;
    if (i === 2) near.rough = 3;
    if (i === 3) special.early = -81;
    if (i === 4) special.meter.mph = 25.1;
    if (i === 5) near.points = 89;
    if (i === 6) near.onTime--;
    if (i === 7) near.rough = 1;
    if (i === 8) near.detail[0].meter.check.by = 'march';
    assert(!evaluate(near).star, w.day + ' request awarded in error');

    for (const patch of [{ red: 1 }, { crashes: 1 }, { tows: 1 }, { missed: 1 }]) {
      assert.equal(evaluate({ ...row, ...patch }).star, false);
    }
    const shared = sample(i, 2);
    assert.equal(evaluate(shared).star, false);
    shared.detail
      .slice(1, 1 + Math.ceil((shared.calls - 1) / 2))
      .forEach((s, j) => (s.meter.road = row.detail[j + 1].meter.road));
    assert.equal(evaluate(shared).star, true);
    assert.equal(evaluate({ ...row, helped: false }).star, i !== 1);
    assert.equal(evaluate({ ...row, manual: false }).star, i !== 8);
    assert.equal(book.file({ ...row, calls: row.calls - 1 }), false);
    assert.equal(book.file({ ...row, code: 'wrong' }), false);
    assert.equal(book.file(sample(i, 2)), true);
    assert.equal(book.slips[i].driver, 'march');
    assert.equal(book.slips[i].star, false);
    assert.equal(book.file({ ...row, points: 96 }), true);
    assert.equal(book.slips[i].star, true);
    assert.equal(book.slips[i].best, 97);
    assert.equal(book.slips[i].solo, undefined);
    if (i === 0) {
      const tab = new Week();
      tab.file({ ...sample(0, 0), points: 82 });
      book.file({ ...sample(0, 2), points: 55 });
      assert.equal(book.slips[0].solo, 82);
      assert.equal(book.slips[0].driver, 'march');
      assert.equal(book.slips[0].best, 97);
      assert.equal(book.slips[0].star, true);
    }
    assert.equal(book.enamel, i < 6 ? 0 : i < 8 ? 1 : 2);
  }
  assert.equal(book.completed, 7);
  assert.equal(book.stars, 9);
  assert.equal(book.next(), 0);
  assert.equal(new Week().enamel, 2);
  saved.set(slotKey(1), '{bad');
  saved.set(slotKey(2), JSON.stringify({ best: 100, driver: '<img>', star: true }));
  saved.set(slotKey(4), JSON.stringify({ best: -1, driver: 'solo', star: true, solo: 0 }));
  assert.equal(new Week().completed, 4);
  for (const i of [-1, 1.5, 9, 700, null, '2', '__proto__', NaN]) {
    assert.equal(validSlot(i, 0, sample(0)), false);
  }
  globalThis.localStorage = {
    getItem() {
      throw Error();
    },
    setItem() {
      throw Error();
    },
  };
  const blocked = new Week();
  assert.equal(blocked.file(sample(0)), true);
  assert.equal(blocked.temporary, true);
  assert.equal(blocked.completed, 1);
  console.log(
    'Nine jobs with live rider matches and operator goals. Relief attribution, recognition, replay, cross-tab merge, reload and unavailable storage passed.',
  );
} finally {
  await server.close();
}
