// A progress file travels without the private recordings, caption lines,
// browser identity, telemetry or the operator's actual saved shift.
import assert from 'node:assert/strict';
import { Sleeve, runningOrder, NightQueue } from '../src/album/sequence.ts';

const fresh = (value = null) => {
  let tail = value;
  const store = {
    getItem() {
      return tail;
    },
    setItem(_, s) {
      tail = s;
    },
  };
  const open = () => new Sleeve(store);
  return { read: () => tail, open };
};
const a = fresh(),
  l = a.open();
const q = new NightQueue(() => 0.45);
q.plan(119, 'radio', runningOrder);
q.proceed();
q.proceed();
q.putNext(64);
l.watched(119);
l.watched(q.current);
l.favourite(77);
l.favourite(2);
l.adjust(2, 0.25);
l.adjust(51, -0.75);
l.bookmark(q.current, 111.2, 300, false, q);
l.heard(119, 0, 300, 300);
l.heard(q.current, 0, 111.2, 300);
l.heard(99, 0, 20, 290);
l.heard(1, 0, 20, 300);
l.flush();
const backup = l.toFile();
const info = Sleeve.inspectFile(backup);
assert.deepEqual(info, {
  complete: 1,
  visits: 2,
  hearts: 2,
  bookmark: { number: q.current, time: 111.2, length: 300 },
});
const blank = fresh(),
  v = blank.open();
v.mergeFile(backup);
assert.deepEqual(JSON.parse(blank.read()), JSON.parse(a.read()));
assert.deepEqual(blank.open().resumeOrder, q.snapshot());
assert.equal(v.toFile(), backup);
v.mergeFile(backup);
assert.equal(v.toFile(), backup);
const old = fresh(),
  x = old.open();
x.watched(117);
x.favourite(92);
x.favourite(77);
x.adjust(2, -0.75);
x.bookmark(117, 39, 45, false);
x.heard(117, 0, 39, 45);
x.heard(99, 20, 290, 290);
x.heard(1, 20, 310, 310);
x.flush();
x.mergeFile(backup);
assert.equal(x.mark.number, 117);
assert.equal(x.resumeOrder, undefined);
assert.deepEqual(x.complete, [119, 99]);
assert.deepEqual(x.hearts, [92, 77, 2]);
assert.equal(x.position(q.current), 39, 'Keep the local bookmark by default');
assert.equal(x.offset(2), -0.75);
assert.equal(x.offset(51), -0.75);
assert.deepEqual(
  JSON.parse(old.read()).partial.find((a) => a[0] === 1),
  [1, 310, [[20, 310]]],
);
x.mergeFile(backup, true);
assert.equal(x.mark.number, q.current);
assert.equal(x.position(q.current), 111.2);
assert.deepEqual(x.resumeOrder, q.snapshot());
assert.deepEqual(old.open().complete, [119, 99]);
const originals = old.read();
const bad = [
  '',
  '\n',
  '{}',
  '0',
  '[1]',
  'null',
  a.read(),
  ' '.repeat(790000) + backup,
  '<script>alert(1)</script>',
];
for (const edit of [
  (b) => b.v++,
  (b) => (b.format = 'test'),
  (b) => (b.source = 'someone@example.invalid'),
  (b) => b.hearts.push('119'),
  (b) => b.order.source.push(119),
  (b) => (b.order.current = 120),
  (b) => b.order.bag.push(8),
  (b) => b.complete.push(119),
  (b) => b.visits.push(-3),
  (b) => (b.partial[0][2][0][1] = -9),
  (b) => (b.partial[1][2][0][0] = '0'),
  (b) => (b.bookmark.name = '/demo'),
  (b) => (b.bookmark.time = 300),
  (b) => (b.order.song = 'name'),
  (b) => (b.positions[0].link = 'url'),
  (b) => (b.offsets['2'] = 150),
  (b) => (b.offsets['__data'] = 1),
  (b) => (b.offsets['002'] = 1),
  (b) => b.partial.push(null),
  (b) => (b.partial[0][2] = Array(122).fill([2, 4])),
]) {
  const changed = JSON.parse(backup);
  edit(changed);
  bad.push(JSON.stringify(changed));
}
for (const file of bad) {
  assert.throws(() => x.mergeFile(file, true));
  assert.equal(old.read(), originals);
}
const huge = fresh().open();
for (const n of runningOrder)
  for (let i = 0; i < 120; i++) huge.heard(n, 2 * i + 0.125, 2 * i + 0.125 + Math.SQRT1_2, 260);
const packed = huge.toFile();
assert(packed.length < 768 * 1024);
const guest = fresh().open();
guest.mergeFile(packed);
assert.equal(guest.toFile(), packed);
const lost = new Sleeve({
  getItem() {
    throw Error();
  },
  setItem() {
    throw Error();
  },
});
lost.mergeFile(backup);
assert(!lost.saved);
assert.equal(lost.toFile(), backup);
const contaminated = JSON.parse(a.read());
contaminated.order.secret = '/private';
contaminated.bookmark.url = 'https://example.invalid/';
contaminated.positions[0].file = 'owner-name';
assert.equal(fresh(JSON.stringify(contaminated)).open().toFile(), backup);
console.log(
  'Portable ticket file • empty, repeat, conflicts, Continue, session-only,',
  bad.length,
  'invalid files and 10,560 intervals passed.',
);
