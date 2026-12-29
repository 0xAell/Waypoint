// Exercise the editor at every cue boundary, through approximate captions,
// rewind, absent files and the original twelve sets. No disk audio required.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { serveTests } from './album-server.mjs';
const sights = JSON.parse(await readFile('src/album/saloon/sights.json', 'utf8'));
const tracks = process.argv[2]
  ? JSON.parse(
      (await readFile(join(process.argv[2], 'Play.html'), 'utf8')).match(/id="waypoint-programme">(.+?)<\/script>/)[1],
    ).tracks
  : sights.map((_, i) => ({ number: i + 1, length: 100 + 2 * i }));
await serveTests(async (load) => {
  const { edit, activeShot } = await load('saloon/cuts');
  const usage = {};
  let n = 0,
    anchors = 0,
    seconds = 0,
    inset = 0;
  for (const { number, length, captions } of tracks) {
    const cues = captions?.cues ?? [];
    const run = edit(number, length, cues, 0);
    assert.deepEqual(edit(number, length, cues, 0), run);
    const aim = sights[number - 1]?.[0] * length;
    if (aim > 12 && aim < length - 12) {
      const hero = activeShot(run, aim);
      assert.equal(hero?.kind, 'portrait', 'Scene missing in ' + number);
      assert.ok(aim - hero.start > 2 && hero.end - aim > 2);
      anchors++;
    }
    let last = 0;
    for (const cut of run) {
      assert.ok(
        cut.start >= last + 4 && cut.end <= length - 3 && cut.end - cut.start >= 4.1 && cut.end - cut.start <= 11,
        number + ' ' + JSON.stringify({ last, cut, length }),
      );
      assert.equal(activeShot(run, cut.start), cut);
      assert.equal(activeShot(run, cut.end), undefined);
      assert.equal(activeShot(run, cut.start - 0.01), undefined);
      last = cut.end;
      n++;
      usage[cut.kind] = (usage[cut.kind] || 0) + 1;
      inset += cut.end - cut.start;
    }
    assert.ok(length < 46 || run.length >= 2, number + ' needs movement');
    assert.equal(activeShot(run, 0), undefined);
    assert.equal(activeShot(run, Infinity), undefined);
    assert.equal(activeShot(run, NaN), undefined);
    for (let i = 1; i <= 133; i++) {
      const t = (length * ((i * 83) % 137)) / 137;
      assert.equal(
        activeShot(run, t),
        run.find((s) => t >= s.start && t < s.end),
      );
    }
    seconds += length;
  }
  for (const t of [0, 1, 12, NaN, Infinity, -1]) assert.deepEqual(edit(1, t, [], 0), []);
  for (const t of [20, 29, 30, 33, 45, 61, 92, 312, 3599.4]) {
    const shots = edit(
      117,
      t,
      Array.from({ length: 510 }, (_, i) => ({ start: i + 0.9, end: i + 1, text: 'demo' })),
      4.2,
    );
    for (const [i, s] of shots.entries()) assert.ok(s.start >= (shots[i - 1]?.end ?? 0) + 4 && s.end <= t - 3);
  }
  const wishes = edit(119, 255.14, [], 0);
  for (const [at, kind] of [
    [193.25, 'lift'],
    [203.3, 'drift'],
    [218.2, 'land'],
  ])
    assert.equal(activeShot(wishes, at)?.kind, kind);
  assert(!edit(119, 206, [], 0).some((s) => s.kind === 'land'));
  assert.ok(inset / seconds > 0.25 && inset / seconds < 0.49);
  for (const kind of ['front', 'bridge', 'march', 'portrait', 'visitor', 'street']) assert.ok(usage[kind] > 6);
  console.log(
    'Film •',
    n,
    'inserts,',
    anchors,
    'scenic anchors,',
    Math.round(100 - (100 * inset) / seconds) + '% in the seat',
    usage,
  );
});
