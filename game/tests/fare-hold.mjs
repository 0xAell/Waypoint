import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  const ids = await p.evaluate(async () => {
    const { services } = await import('/src/manhattan/line.ts');
    const { manifest } = await import('/src/manhattan/schedule.ts');
    const { needsHelp } = await import('/src/manhattan/reader.ts');
    const ids = [];
    for (const paid of [true, false]) {
      let i = 1;
      for (; i < 3000; i++) {
        const first = manifest(services[0], i, 1)[0];
        if (first.paid === paid && needsHelp(first)) break;
      }
      if (i === 3000) throw Error('No sample');
      ids.push(i);
    }
    return ids;
  });
  for (const [index, mode] of ['driver', 'march', 'rider', 'fast'].entries()) {
    await p.evaluate(
      ({ seed, mode }) => {
        const { city: c, run, draw, input } = waypoint;
        c.start(0, 1, seed, undefined, mode !== 'fast', 'local', true);
        const d = c.duty,
          b = d.bus,
          q = d.coach,
          m = d.model;
        if (mode !== 'fast') {
          c.act('starter');
          run(2.7);
          input.stick.hold = true;
          run(1);
          input.stick.hold = false;
          run(0.38);
        }
        c.act('doors');
        run(25, () => !!q.reader?.active);
        if (mode !== 'fast') {
          if (!q.reader?.active || q.boardings || q.clear || d.status !== 'loading')
            throw Error('Did not hold the first passenger');
          const rider = q.people.find((x) => x.rider.checkingFare).rider;
          const start = rider.fig.root.position.clone();
          c.act('doors');
          run(0.67);
          const fig = rider.fig;
          if (
            !b.locked ||
            m.stepwells.front < 0.99 ||
            d.status !== 'loading' ||
            start.distanceTo(fig.root.position) > 0.002 ||
            fig.pace > 0.05
          )
            throw Error('Rider or door moved before resolution');
          c.act('doors');
          draw();
        }
        if (mode === 'march') c.act('bags');
      },
      { seed: ids[index % 2], mode },
    );
    if (mode === 'driver') {
      await p.locator('.ms-letter[data-city=remind]').click({ timeout: 1900 });
      await p.keyboard.press('f');
    }
    const result = await p.evaluate((mode) => {
      const { city: c, run } = waypoint;
      const d = c.duty,
        q = d.coach,
        expected = d.boardings.filter((x) => x.from === 0);
      run(40, () => q.clear);
      run(0.09);
      const m = d.calls[0]?.meter;
      if (
        !m ||
        m.board !== expected.length ||
        q.tap !== expected.filter((x) => x.paid).length ||
        q.paid + q.tap !== expected.length
      )
        throw Error('Duplicate or lost fare ' + JSON.stringify([m, q.tap, expected.length, q.paid]));
      if (q.reader.active || q.people.some((x) => x.rider.checkingFare)) throw Error('Orphaned passenger');
      return [mode, m.check, m.board];
    }, mode);
    console.log(result);
    assert.equal(result[1]?.by, mode === 'fast' ? undefined : mode);
  }
});
