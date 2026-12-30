// Follow an actual edit decision per song. The view must be a function of
// elapsed track time, so a seek and playing through reach the same sight.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { serveTests } from './album-server.mjs';
const book = await readFile('docs/album-worlds.md', 'utf8');
const keyframes = new Map(
  [...book.matchAll(/^\|\s*(\d+)\s*\|[^|]+\|[^|]+\|\s*([.\d]+)\s*\|/gm)].map((m) => [Number(m[1]), Number(m[2])]),
);
const full = process.argv[2];
const records = full
  ? JSON.parse(
      (await readFile(resolve(full, 'Play.html'), 'utf8')).match(/id="waypoint-programme">(.+?)<\/script>/)?.[1],
    ).tracks
  : JSON.parse(await readFile('src/waypoint/performances.json','utf8')).tracks;
await serveTests(async (load) => {
  const { passages, vista } = await load('saloon/glances');
  let count = 0,
    wind = 0,
    total = 0,
    worst = 0,
    protectedGaps = 0,
    forced = 0,
    seen = 0;
  for (const { number, length, captions } of records) {
    const plan = passages(number, length, captions?.cues ?? [], 0);
    if (length >= 17) assert.ok(plan.length, 'No view for ' + number);
    assert.ok(plan[0].open < 28, 'First view took too long for '+number);
    if (number === 117) assert.equal(vista(plan, 12), 1, 'Reveal Calendar Road at twelve seconds');
    const centre = keyframes.get(number) * length;
    // The two last-verse landmarks fall 7.74 and 8.11 seconds before
    // the end. They must be visible on the late turn too.
    if (centre >= 9 && centre <= length - 7) {
      assert.equal(vista(plan, centre), 1, 'Landmark ' + number + ' omitted at ' + centre + ' / ' + length);
      seen++;
    }
    let prev = 0;
    for (const visit of plan) {
      assert.ok(visit.open >= 4.99 && visit.end <= length - 2.98 && visit.end - visit.open >= 5.8);
      assert.ok(prev === 0 || visit.open >= prev + 12, 'Overlapping movements ' + number);
      if (visit.quiet) {
        assert.ok(
          !captions?.cues.some((c) => c.start < visit.end && c.end > visit.open),
          'Singing during a quiet turn',
        );
        protectedGaps++;
      } else forced++;
      worst = Math.max(worst, visit.open - prev);
      prev = visit.end;
      count++;
    }
    worst = Math.max(worst, length - prev);
    let angle = 0;
    for (let frame = 0; frame < Math.ceil(length * 60); frame++) {
      const a = vista(plan, frame / 60);
      assert(a >= 0 && a <= 1 && Math.abs(a - angle) < 0.0115, 'Camera acceleration');
      angle = a;
      wind += a;
      total++;
    }
    assert.equal(angle, 0);
  }
  assert.equal(seen, records.length, 'Unverified landmark in the printed album');
  assert.ok(worst < 70, 'Longest wait ' + worst);
  const continuous = passages(501, 190, [{ start: 0, end: 190 }], 0);
  assert.ok(continuous.length >= 3 && !continuous.some((s) => s.quiet));
  assert.deepEqual(passages(45, 12, [], 0), []);
  assert.deepEqual(passages(44, 0, [], 0), []);
  const cues = Array.from({ length: 25 }, (_, i) => ({ start: i * 10, end: i * 10 + 2 }));
  for (const off of [0, -1.1, 2.35]) {
    const turns = passages(500, 250, cues, off);
    assert.ok(turns.filter((s) => s.quiet).length >= 3, 'Missed natural pauses');
    for (const turn of turns)
      if (turn.quiet) assert.ok(!cues.some((c) => c.start - off < turn.end && c.end - off > turn.open));
  }
  console.log({
    records: records.length,
    frames: total,
    seen,
    count,
    protectedGaps,
    forced,
    worst,
    window: Math.round((wind / total) * 100) + '%',
  });
});
