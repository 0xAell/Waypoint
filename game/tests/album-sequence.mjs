import assert from 'node:assert/strict';
import { NightQueue, Sleeve, sides } from '../src/album/sequence.ts';

import catalog from '../src/album/list.json' with { type: 'json' };
const all = catalog.map((t) => t.number);
assert.equal(all.length, 89);
assert.deepEqual(
  sides.flatMap((p) => p.tracks).sort((a, b) => a - b),
  all,
);
const random = () => 0.37;
let q = new NightQueue(random);
q.plan(119, 'all', [1, 2, 3, 4, 5, 119, 117, 120, 121]);
assert.equal(q.current, 119);
assert.equal(q.remaining, 7);
assert.equal(q.next, 117);
assert.equal(q.previous(), 119);
assert.equal(q.proceed(), 117);
assert.equal(q.proceed(), 120);
assert.equal(q.proceed(), 1);
assert.equal(q.previous(), 120);
assert.equal(q.proceed(), 1);
assert.equal(q.proceed(), 2);
q.putNext(5);
q.putNext(5);
assert.equal(q.next, 5);
assert.equal(q.proceed(), 5);
assert.equal(q.proceed(), 3);
assert.equal(q.proceed(), 4);
assert.equal(q.proceed(), null, 'Unknown track 121 is dropped');

q.plan(21, 'once', [5, 8, 21]);
assert.equal(q.next, null);
assert.equal(q.proceed(), null);
q.plan(21, 'side', [1, 21, 3, 4, 5]);
assert.equal(q.next, 3);
assert.equal(q.remaining, 4);
assert.deepEqual([q.proceed(), q.proceed(), q.proceed(), q.proceed(), q.proceed()], [3, 4, 5, 1, null]);
q.plan(21, 'radio', [1, 3, 4, 5]);
assert.equal(q.current, 21);
assert.equal(new Set([q.current, ...Array.from({ length: 4 }, () => q.proceed())]).size, 5);
assert.equal(q.rest() >= 85, true);
q.plan(1, 'radio', all);
const set = Array.from({ length: all.length * 2 }, () => {
  const n = q.current;
  q.proceed();
  return n;
});
assert(!set.some((n, i) => n === set[i - 1]));
assert.equal(new Set(set.slice(0, all.length)).size, all.length);
assert.equal(new Set(set.slice(all.length)).size, all.length);
q.plan(9, 'radio', []);
assert.equal(q.proceed(), null, 'do not create endless phantom records');
q.plan(21, 'all', [1, 2, 2, 3, 19, 21]);
assert.equal(q.remaining, 3);

const memory = new Map();
const storage = { getItem: (k) => memory.get(k), setItem: (k, y) => memory.set(k, y) };
const s = new Sleeve(storage);
s.bookmark(77, 102, 190, false);
s.favourite(9);
s.favourite(2);
s.favourite(2);
s.adjust(9, -0.25);
s.heard(1, 0, 103, 200);
s.heard(1, 70, 110, 200);
s.heard(1, 115, 200, 200);
s.heard(4, 20, 25, 147);
assert.equal(s.finished(1), false);
s.heard(1, 110, 115, 200);
assert.equal(s.finished(1), true);
s.heard(4, 110, 50, 147);
assert.equal(s.finished(4), false);
s.watched(10);
s.watched(10);
s.bookmark(16, 20, 160, true);
s.flush();
const after = new Sleeve(storage);
assert.deepEqual(after.mark, { number: 77, time: 102, length: 190 });
assert.deepEqual(after.hearts, [9]);
assert.deepEqual(after.visits, [10]);
assert.deepEqual(after.complete, [1]);
assert.equal(after.offset(9), -0.25);
assert.equal(after.offset(57), 0);
assert.equal(after.position(77), 102);
assert.equal(after.saved, true);
// Pausing for the day, losing power or returning to the bookmark must not
// require an otherwise uninterrupted song to be heard again from bar one.
after.heard(4, 25, 147, 147);
after.flush();
const gap = new Sleeve(storage);
assert(!gap.finished(4));
gap.heard(4, 0, 19.8, 147);
gap.flush();
const bridge = new Sleeve(storage);
assert(!bridge.finished(4), 'the first 200ms gap still counts');
bridge.heard(4, 19.8, 20, 147);
assert(bridge.finished(4), 'join real spans across three listening sessions');
bridge.heard(5, 0, 80, 90);
bridge.flush();
const replacement = new Sleeve(storage);
replacement.heard(5, 80, 100, 100);
assert(!replacement.finished(5), 'old take must not count toward a different cut');
replacement.heard(5, 0, 80, 100);
assert(replacement.finished(5));
replacement.flush();
const storageData = JSON.parse([...memory.values()][0]);
assert.deepEqual(storageData.partial, [], 'do not retain spans after completing a song');
const tampered = new Sleeve({
  getItem: () =>
    JSON.stringify({
      v: 1,
      partial: [
        [
          1,
          180,
          [
            [0, 90],
            [70, 95],
          ],
        ],
        [2, 130, [[0, 129999]]],
        [3, 130, [[0, '24']]],
        [5, 90.5, [[0, 32]]],
        [8, 120, [[0, 12]]],
        [
          105,
          100,
          [
            [1, 90],
            [45, 100],
          ],
        ],
      ],
    }),
  setItem: () => {},
});
tampered.heard(1, 95, 180, 180);
tampered.heard(2, 128, 130, 130);
tampered.heard(3, 24, 130, 130);
tampered.heard(5, 32, 90.5, 90.5);
tampered.heard(105, 0, 1, 100);
assert.deepEqual(tampered.complete, [5], 'restore valid rows and ignore corrupt neighbours');
after.bookmark(77, 189.9, 190, false);
assert.equal(after.position(77), 0);
const bad = new Sleeve({
  getItem: () => '{',
  setItem: () => {
    throw Error();
  },
});
bad.favourite(1);
bad.flush();
assert.equal(bad.saved, false);
const corrupt = new Sleeve({
  getItem: () =>
    JSON.stringify({
      v: 1,
      visits: [109, -1, 'x', 122, 109, 8],
      offsets: { 1: 'abc' },
      bookmark: { number: 2, time: 1234, length: 1 },
    }),
  setItem: () => {},
});
assert.equal(corrupt.offset(1), 0);
assert.deepEqual(corrupt.visits, [109]);
assert.equal(corrupt.mark, null);
console.log(
  'Night queue • 12 distinct sleeves, every id exactly once, no-repeat radio, continuity, private log and coverage passed',
);

// Close the book in the middle of an album or during a regular city leg.
// Reopening must keep special requests and exactly the remaining records.
for (const order of ['all', 'radio', 'side', 'favourites', 'once']) {
  const shelf = new Map();
  const box = { getItem: (k) => shelf.get(k), setItem: (k, v) => shelf.set(k, v) };
  const log = new Sleeve(box);
  const queue = new NightQueue(() => 0.307);
  const line = [119, 117, 109, 52, 102, 118, 75, 100];
  queue.plan(119, order, line);
  queue.putNext(98);
  assert.equal(queue.proceed(), 98);
  queue.putNext(85);
  log.bookmark(98, 83.61, 250, false, queue);
  log.flush();
  const again = new Sleeve(box);
  assert.deepEqual(again.mark, { number: 98, time: 83.61, length: 250 });
  assert.equal(again.resumeOrder?.mode, order);
  const play = new NightQueue(() => 0.991);
  play.plan(98, order, line);
  assert(play.restore(again.resumeOrder, all));
  assert.equal(play.previousNumber, 119);
  assert.deepEqual(play.upcoming, queue.upcoming);
  assert.equal(play.previous(), 119);
  assert.equal(play.proceed(), 98);
  assert.equal(play.next, 85);
  // A seat swap or a clock change must not move the resumed request.
  again.atStop(play, 169.1);
  again.flush();
  const rest = new Sleeve(box);
  assert.deepEqual(rest.mark, { number: 85, time: 0, length: 169.1 });
  const next = new NightQueue(() => 0.014);
  next.plan(85, order, line);
  assert(next.restore(rest.resumeOrder, all));
  assert.equal(next.current, 85);
  assert.equal(next.previousNumber, 98);
  queue.proceed();
  // Night radio never repeats the record at the boundary. Cap the
  // comparison at the saved portion because the next shuffle is fresh.
  assert.equal(next.remaining, queue.remaining);
  while (queue.remaining) assert.equal(next.proceed(), queue.proceed());
  if (order !== 'radio') assert.equal(next.next, null);
  const other = new NightQueue();
  other.plan(85, order, line.slice(2));
  const original = other.upcoming;
  assert(!other.restore(rest.resumeOrder, all), 'never revive a stale side');
  assert.deepEqual(other.upcoming, original);
  next.plan(85, order, line);
  assert(!next.restore({ ...rest.resumeOrder, history: [8] }, all));
  assert(
    !next.restore(
      rest.resumeOrder,
      all.filter((n) => n !== 98),
    ),
  );
  next.plan(85, order === 'once' ? 'radio' : 'once', line);
  assert(!next.restore(rest.resumeOrder, all), 'a new mode overrides Continue');
  const corrupt = JSON.parse([...shelf.values()][0]);
  corrupt.order.bag = [null];
  const clean = new Sleeve({ getItem: () => JSON.stringify(corrupt), setItem: () => {} });
  assert.equal(clean.resumeOrder, undefined);
  assert.equal(clean.mark.number, 85);
}
console.log('Mid-song and stopover bookmarks keep the selected order, manual requests and history');

{
  // An imported mixtape can contain repeats. Requests and Back must keep
  // the remaining programme representable by a ticket and a mix file.
  const max = all.length + 240;
  const full = new NightQueue(random);
  full.plan(119, 'mix', []);
  full.arrange([117, 119, 2, 119], 60);
  full.putNext(119);
  assert.deepEqual(full.snapshot().bag, [119, 117, 2, 119]);
  full.proceed();
  full.arrange(Array(max - 1).fill(117), 600);
  assert.equal(full.previousNumber, null);
  assert.equal(full.previous(), 119);
  assert(!full.canRequest(42));
  assert(full.canRequest(117));
  full.putNext(42);
  assert.equal(full.remaining, max - 1);
  assert.throws(() => full.arrange(Array(max).fill(117), 60));
  for (let i = 0; i < 800; i++) {
    if (i % 2) full.proceed();
    else full.previous();
    const order = full.snapshot();
    assert(order.bag.length + 1 <= max);
    const again = new NightQueue(random);
    again.plan(order.current, 'mix', []);
    assert(again.restore(order, all));
    assert.deepEqual(again.snapshot(), order);
  }
  console.log('Full mixes stay exportable after 800 previous, next and resume cycles');
}
