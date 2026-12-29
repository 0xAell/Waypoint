// Listen to the short crossing. Test a fresh ticket, a whole sleeve,
// the final ticket and a replay on the same physical coach.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { studio } from '../scripts/album/studio.mjs';
import sides from '../src/album/sets.json' with { type: 'json' };
const out = process.env.WAYPOINT_ALBUM_EVIDENCE;
if (out) await mkdir(out, { recursive: true });
await studio(1280, 720, async (page) => {
  await page.evaluate(() => film.board({ record: 82, at: 11.25, seed: 4 }));
  for (const name of ['first', 'set', 'album', 'again']) {
    const v = await page.evaluate(
      async ({ name, sides }) => {
        const { city: c, draw, run } = waypoint;
        const n = c.night,
          p = n.conductor,
          log = n.library.log;
        const side = sides.at(-1);
        const check = (q, m) => {
          if (!q) throw Error(name + ' ' + m);
        };
        if (name !== 'first') {
          const tracks = name === 'set' ? side.tracks : sides.flatMap((t) => t.tracks);
          log.complete = tracks.filter((t) => name === 'again' || t !== 82);
          p.select(82, name === 'set' ? 'all' : 'once');
          await p.ready;
          run(1);
        }
        n.command('auto');
        const wait = p.frame.duration - p.frame.time;
        run(wait - 1.2);
        check(!p.farewell, 'An earned stamp cannot displace a lyric');
        run(4.32);
        check(p.inTown && log.finished(82), 'Expect an earned ticket and the street');
        const board = n.saloon.cabinets;
        const tv = board.tv.prior;
        const cab = board.reader.prior;
        if (name === 'again') {
          check(!p.farewell && !tv.includes('~'), 'Replay credited a second time');
        } else {
          check(p.farewell?.kind === name && tv.endsWith('~' + name + 11), 'Wrong set card ' + tv);
          check(!cab.includes('~'), 'Cab should give precedence to the timetable');
          check(
            p.farewell.stamps.length === 8 &&
              p.farewell.stamps.filter(Boolean).length === (name === 'first' ? 1 : 8),
            'Wrong stamps',
          );
        }
        draw();
        return { tv, cab, eta: p.eta, completed: log.complete.length };
      },
      { name, sides },
    );
    console.log(name, v);
    if (out) await page.screenshot({ path: out + '/' + name + '.jpg', quality: 93 });
    if (name === 'set') assert.ok(v.eta === 15);
    if (name === 'again') continue;
    const age = await page.evaluate(() => {
      waypoint.run(11);
      const p = waypoint.city.night.conductor;
      return [p.farewell?.kind || 'street', p.inTown, p.eta];
    });
    assert.equal(age[0], 'street');
    assert.equal(age[1], true);
    if (name === 'set') assert.equal(age[2], 4);
  }
});
