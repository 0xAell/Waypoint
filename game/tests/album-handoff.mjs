// Follow an active caption through a walk, a look at the river, a TV turn,
// and a passenger's return to the aisle, in the actual silent simulator.
import { studio } from '../scripts/album/studio.mjs';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
const out = process.env.WAYPOINT_ALBUM_EVIDENCE;
if (out) await mkdir(out, { recursive: true });
await studio(1352, 760, async (page) => {
  await page.evaluate(() => film.board({ record: 119, seed: 4, sky: 2, at: 5, ride: false, seek: 13.25 }));
  const run = async (label, action = null, time = 0.08) => {
    const value = await page.evaluate(
      ({ action, time }) => {
        const { city: c, run } = waypoint;
        c.minimal = false;
        const n = c.night,
          d = c.duty;
        // Seek inside a real recorded line to isolate readability from lyric gaps.
        n.conductor.seek(13.25);
        if (action) {
          const btn = document.querySelector('.night-rail [data-night="' + action + '"]');
          if (!btn || btn.hidden || btn.disabled) return { missing: action };
          btn.click();
        }
        run(time);
        n.conductor.seek(13.25);
        run(0.06);
        waypoint.draw();
        const box = document.querySelector('.nr-copy');
        const cue = n.frame?.cue;
        return {
          text: !!cue && box?.textContent === cue.text && box.checkVisibility(),
          cue: !!cue,
          row: n.rail.node.dataset.role,
          position: d.relief.position,
          adopted: d.relief.operating,
          mode: n.saloon.looking,
          leaving: d.relief.exitRequested,
          seat: n.saloon.seated,
          ready: n.saloon.current?.inPlace,
          view: n.saloon.outside,
          direction: n.saloon.current?.change,
          active: n.conductor.performing,
          subject: n.frame?.number,
        };
      },
      { action, time },
    );
    if (out) await page.screenshot({ path: join(out, label + '.jpg'), quality: 88 });
    return value;
  };
  const states = {};
  // The dashboard and TV are the only lyric surfaces on first play.
  // Select the optional Auto mode through the same control as a rider.
  const initial = await run('dashboard');
  assert.ok(initial.cue && !initial.text);
  const always = await run('always', 'lines');
  assert.equal(always.text, true);
  states.cab = await run('cab', 'lines');
  states.walk = await run('walk', 'switch', 0.5);
  states.ready = await run('ready', null, 6);
  states.window = await run('window', 'window', 3);
  states.turn = await run('turn', 'screen', 0.27);
  states.tv = await run('tv', null, 2.5);
  states.stand = await run('stand', 'stand', 0.3);
  if (out) await writeFile(join(out, 'check.json'), JSON.stringify(states, null, 2));
  console.log(
    JSON.stringify(
      Object.fromEntries(
        Object.entries(states).map(([k, v]) => [k, [v.cue, v.text, v.row, v.mode, v.ready, v.missing]]),
      ),
    ),
  );
  for (const k of ['cab', 'walk', 'window', 'turn'])
    assert.equal(states[k].text, true, 'No readable caption during ' + k);
  assert.equal(states.walk.ready, false);
  assert.equal(states.tv.text, false, 'Avoid duplicate subtitle over unobstructed TV');
  assert.equal(states.tv.ready, true);
  assert.equal(states.stand.seat, false, 'Touch players must be able to stand while March drives');
  assert.equal(states.stand.position, 'aisle');
  assert(states.stand.adopted && states.stand.active && !states.stand.leaving);
  assert.equal(states.stand.subject, 119);
});
console.log('Cab, walk, window, turn, TV and standing keep the same active recording.');
