import assert from 'node:assert/strict';
import { serveTests } from './album-server.mjs';
const { Tape, mixFrom, mixFile, gapName, rideLink, rideFrom } = await serveTests((load) => load('tape'));
import { gaps, runningOrder, sides } from '../src/album/sequence.ts';
assert.equal(rideLink([117, 109, 119]), 'Play.html#ride/117.109.119');
for (const ids of [runningOrder, ...sides.map((s) => s.tracks), [117, 119, 117], [3], [120], [36, 120, 88]]) {
  const link = rideLink(ids);
  assert.equal(typeof link, 'string');
  assert.deepEqual(rideFrom(link.slice(9)), { songs: ids, gap: 18 });
}
for (const ids of [[], [0], [121], [117, 8], ['2'], Array(400).fill(117)]) assert.equal(rideLink(ids), undefined);
for (const suffix of [
  '',
  '.',
  '0001',
  '001',
  '0',
  '-1',
  '1.',
  '3.8',
  '117..119',
  '1+2',
  '119/8',
  '12?x',
  '%31',
  '1. 2',
  '1\n',
  '1.'.repeat(3000) + '1',
])
  assert.equal(rideFrom('#ride/' + suffix), undefined);
for (const gap of gaps) {
  const order = [119, 42, 117, 84];
  const tape = new Tape(order, gap);
  assert.equal(tape.changed, false);
  order.reverse();
  assert.equal(tape.songs[0], 119);
  assert.equal(
    tape.total((n) => 10),
    40 + 3 * gap,
  );
  assert.equal(tape.add([119, 42]), 0);
  assert(!tape.move(-1, 1));
  assert(!tape.move(0, -1));
  assert(!tape.remove(4));
  assert(!tape.changed);
  assert(tape.move(3, 0));
  assert.deepEqual(tape.songs, [84, 119, 42, 117]);
  tape.move(0, 3);
  assert.deepEqual(tape.songs, [119, 42, 117, 84]);
  assert(!tape.changed);
  tape.remove(1);
  assert.deepEqual(tape.songs, [119, 117, 84]);
  assert(tape.changed);
  assert.equal(tape.add(sides[0].tracks), 6);
  assert.equal(tape.add(sides[0].tracks), 0);
  const file = mixFile(tape);
  const copy = mixFrom(file);
  assert.deepEqual(copy.songs, tape.songs);
  assert.equal(copy.gap, gap);
  assert(!file.includes('http') && !file.includes('Mary') && file.length < 220);
  tape.wipe();
  assert.equal(tape.songs.length, 0);
  assert.equal(
    tape.total((n) => 10),
    0,
  );
  assert.throws(() => mixFile(tape));
  tape.undo();
  assert.deepEqual(tape.songs, copy.songs);
  tape.undo();
  assert.deepEqual(tape.songs, [119, 117, 84]);
  tape.restore(new Tape([119, 119, 117], 120));
  assert.deepEqual(tape.songs, [119, 119, 117]);
  assert.equal(tape.gap, 120);
  tape.undo();
  assert.deepEqual(tape.songs, [119, 117, 84]);
  assert.equal(tape.gap, gap);
}
const tape = new Tape();
assert.equal(tape.add(runningOrder), 89);
assert.equal(new Set(tape.songs).size, 89);
assert.equal(gapName(18), '18 sec');
assert.equal(gapName(300), '5 min');
const base = JSON.parse(mixFile(tape));
const longest = new Tape(Array(runningOrder.length+240).fill(120),18);
assert.equal(mixFrom(mixFile(longest)).songs.length, runningOrder.length+240);
for (const invalid of [
  { gap: 0 },
  { gap: '18' },
  { songs: [119, 121] },
  { songs: [8] },
  { songs: [-1] },
  { songs: ['119'] },
  { songs: Array(runningOrder.length+241).fill(119) },
  { songs: [null] },
  { songs: [] },
  { format: '1' },
  { path: 'bad' },
  { mix: {} },
]) {
  assert.throws(() => mixFrom(JSON.stringify({ ...base, ...invalid })), JSON.stringify(invalid).slice(0, 55));
}
for (const str of ['{', '{}', 'null', ' '.repeat(20000) + JSON.stringify(base)]) assert.throws(() => mixFrom(str));
console.log('Mixtape · 89 journeys, spacing, repeated plays, reordering, undo, private files and invalid data');
