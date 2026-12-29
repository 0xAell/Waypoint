// Cinema and the Atlas can open several rides. An old, paused tab must
// never erase the work of its neighbour on a heart click or pagehide.
import assert from 'node:assert/strict';
import { NightQueue, Sleeve, runningOrder } from '../src/album/sequence.ts';

const key = 'waypoint-night-album-1';
function shared() {
  let payload;
  let writes = 0;
  const store = {
    refuse: false,
    blind: false,
    setItem(k, s) {
      assert.equal(k, key);
      if (this.refuse) throw Error('Quota');
      payload = s;
      ++writes;
    },
    getItem(k) {
      assert.equal(k, key);
      if (this.blind) throw Error('Blocked');
      return payload ?? null;
    },
  };
  return { open: () => new Sleeve(store), data: () => JSON.parse(payload), writes: () => writes, store };
}
function deck(n = 119) {
  const q = new NightQueue();
  q.plan(n, 'all', runningOrder);
  return q;
}
{
  const { open, data } = shared();
  const a = open(),
    b = open();
  a.favourite(117);
  a.heard(119, 0, 200, 200);
  a.watched(119);
  a.heard(52, 0, 50, 100);
  const order = deck(52);
  order.putNext(82);
  a.bookmark(52, 50, 100, false, order);
  a.adjust(117, 0.5);
  b.favourite(117);
  b.favourite(115);
  assert.deepEqual(data().complete, [119]);
  assert.deepEqual(data().visits, [119]);
  assert.deepEqual(data().partial, [[52, 100, [[0, 50]]]]);
  assert.deepEqual(data().hearts, [117, 115], 'A first add in two windows is one favourite, not a toggle off');
  assert.equal(b.offset(117), 0.5);
  assert.equal(b.mark.number, 52);
  assert.equal(b.resumeOrder.bag[0], 82);
  a.heard(52, 50, 80, 100);
  a.bookmark(52, 80, 100, false, order);
  a.flush();
  assert.deepEqual(data().hearts, [117, 115]);
  assert.equal(data().bookmark.time, 80);
  assert.equal(data().positions.length, 1);
  assert.equal(data().positions[0].time, 80);
  assert.equal(data().order.bag[0], 82);
  b.favourite(117);
  a.adjust(9, -1);
  assert.deepEqual(data().hearts, [115], 'An old tab must not resurrect a removed favourite');
  assert.deepEqual(data().offsets, { 117: 0.5, 9: -1 });
  b.adjust(117, 0);
  a.favourite(11);
  assert.deepEqual(data().offsets, { 117: 0, 9: -1 });
}
{
  const { open, data, writes } = shared();
  const a = open(),
    b = open();
  const q = deck(77);
  a.bookmark(77, 105, 190, false, q);
  a.flush();
  // A different ride became active while A was paused.
  const t = deck(117);
  t.putNext(82);
  b.bookmark(117, 103, 138, false, t);
  b.flush();
  assert.equal(b.position(77), 105);
  assert(a.refresh());
  assert(!a.refresh());
  assert.equal(a.mark.number, 117);
  const before = writes();
  a.bookmark(77, 105, 190, false, q);
  a.flush();
  assert.equal(writes(), before, 'No new time or queue on old pagehide');
  a.favourite(2);
  assert.equal(data().bookmark.number, 117);
  assert.equal(data().order.bag[0], 82);
  assert.equal(open().position(77), 105);
  // Completing an unrelated older track only clears its own position.
  a.bookmark(77, 190, 190, false, q);
  a.flush();
  assert.equal(open().position(77), 0);
  assert.equal(open().mark.number, 117);
  // A rest carries the following track at zero and its exact remaining order.
  b.atStop(t, 62);
  b.flush();
  const c = open();
  assert.equal(c.mark.number, 82);
  c.bookmark(83, 11, 181, false, deck(83));
  c.flush();
  b.atStop(t, 62);
  b.flush();
  assert.equal(data().bookmark.number, 83, 'Late pagehide in the street interval');
  t.putNext(99);
  b.atStop(t, 109);
  b.flush();
  assert.equal(data().bookmark.number, 99);
  assert.deepEqual(data().order, t.snapshot(true));
}
{
  const { open, data } = shared();
  const a = open(),
    b = open();
  a.watched(1);
  a.heard(1, 0, 25, 100);
  b.heard(1, 55, 100, 100);
  b.watched(2);
  b.heard(2, 0, 20, 20);
  b.flush();
  a.flush();
  assert.deepEqual(data().partial, [
    [
      1,
      100,
      [
        [0, 25],
        [55, 100],
      ],
    ],
  ]);
  assert.deepEqual(data().visits, [2, 1]);
  assert.deepEqual(data().complete, [2]);
  b.heard(1, 25, 54.8, 100);
  b.flush();
  a.heard(1, 54.8, 55, 100);
  a.flush();
  assert.deepEqual(data().complete, [2, 1]);
  b.favourite(2);
  assert.deepEqual(data().partial, []);
  assert.deepEqual(b.complete, [2, 1]);
  const c = open();
  c.heard(3, 0, 31, 110);
  c.flush();
  a.heard(3, 31, 99, 99);
  a.flush();
  assert(!open().finished(3), 'A shorter cut is a different take');
  c.adjust(11, 0.5);
  assert.deepEqual(
    data().partial,
    [[3, 99, [[31, 99]]]],
    'A caption change cannot restore progress from an old take',
  );
  const d = open();
  a.heard(4, 0, 34, 180.011);
  d.heard(4, 34, 180, 180);
  d.flush();
  a.flush();
  assert(open().finished(4), 'Small decoder duration differences are normal');
}
{
  const { open, store, data } = shared();
  const a = open(),
    b = open();
  store.refuse = true;
  a.favourite(5);
  a.bookmark(109, 3.4, 45, false, deck(109));
  a.heard(109, 0, 3.4, 45);
  a.flush();
  assert.equal(a.saved, false);
  store.refuse = false;
  b.favourite(7);
  b.watched(1);
  b.flush();
  a.flush();
  assert.equal(a.saved, true);
  assert.deepEqual(data().hearts, [7, 5]);
  assert.equal(data().bookmark.number, 109);
  assert.deepEqual(data().visits, [1]);
  store.blind = true;
  b.adjust(3, 2);
  assert.equal(b.saved, false);
  store.blind = false;
  assert(!data().offsets[3]);
  b.flush();
  assert.equal(data().offsets[3], 2);
  assert.deepEqual(data().partial, [[109, 45, [[0, 3.4]]]]);
  store.setItem(key, JSON.stringify({ v: 17, bookmark: 'unknown edition' }));
  a.favourite(11);
  assert.equal(a.saved, false);
  assert.equal(data().v, 17, 'Never overwrite a log from a newer pressing');
}
console.log(
  'Ticket order, independent hearts and offsets, partial listens, queue, pagehide, storage failure and recovery across tabs passed.',
);
