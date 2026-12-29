// A single out-of-set request does not change the set. The listener may be
// stepping back to the wheel, opening the files next day, or pausing at a stop.
import assert from 'node:assert/strict';
import { serveTests } from './album-server.mjs';
import { Sleeve, runningOrder, sides } from '../src/album/sequence.ts';
const { Conductor } = await serveTests((load) => load('director'));
const all = runningOrder.map((number) => ({ id: 'slot-' + number, number, titleEn: String(number) }));
function fixture() {
  let data;
  const store = {
    getItem: () => data ?? null,
    setItem: (_, v) => {
      data = v;
    },
  };
  const open = () => {
    const lib = {
      log: new Sleeve(store),
      list: all,
      available: runningOrder,
      has: (n) => runningOrder.includes(n),
      track: (n) => all.find((t) => t.number === n),
      cap: () => undefined,
      revision: () => 1,
      length: () => 100,
      cut: async () => ({ length: 100, buffer: { duration: 100 } }),
    };
    return new Conductor(
      lib,
      { context: {}, focus() {}, output: {} },
      (id) => ({ name: id, accent: '#fff' }),
      true,
    );
  };
  return open;
}
async function perform(p) {
  await p.ready;
  p.update(1.7, true);
}
const start = async (open) => {
  const p = open();
  p.select(119, 'side');
  await perform(p);
  p.update(15, true);
  p.putNext(98);
  p.update(85, true);
  assert.equal(p.rest, 18);
  assert.equal(p.queue.next, 98);
  return p;
};
{
  const p = await start(fixture());
  p.update(18, true);
  await perform(p);
  p.update(12, true);
  assert.equal(p.current, 98);
  const before = p.queue.snapshot();
  assert.deepEqual(before.source, sides[0].tracks);
  assert.equal(p.keepPlaying(98, 'side'), true);
  assert.equal(p.frame.time, 12);
  assert.deepEqual(p.queue.snapshot(), before, 'Reseating a guest track must preserve the original set');
  assert.equal(p.queue.sideHome, 119);
  p.keepPlaying(98, 'once');
  assert.equal(p.queue.next, null);
  p.keepPlaying(98, 'side');
  assert.equal(p.queue.sideHome, 63, 'A new set begins when explicitly changing the mode');
  assert.equal(p.queue.next, 21);
}
for (const at of [-1, 0, 0.001, 0.96, 1.9, 2, 13, 98.7, 98.9, 99.98, 99.999, 100]) {
  const open = fixture();
  const p = await start(open);
  if (at >= 0) {
    p.update(18, true);
    await perform(p);
    p.update(at, true);
  }
  p.pause();
  p.dispose();
  const q = open();
  const m = q.sleeve.mark;
  assert(m, 'Lost the queue at ' + at);
  const n = at === 100 ? 117 : 98;
  assert.equal(m.number, n, 'Wrong record at ' + at);
  assert(m.time >= 0 && m.time < m.length);
  if (at < 2 || at === 100) assert.equal(m.time, 0, 'Include the opening');
  else assert(m.time <= at && m.time > at - 0.2, 'Keep the playback position');
  q.select(m.number, q.sleeve.resumeOrder.mode, m.time, 0, true);
  await perform(q);
  assert.equal(q.frame.number, n);
  assert.equal(q.frame.time, m.time, 'The clock must load the bookmark at ' + at);
  assert.equal(q.queue.previousNumber, at === 100 ? 98 : 119);
  assert.equal(q.queue.next, at === 100 ? 109 : 117);
  if (n === 98) {
    q.update(101 - m.time, true);
    assert(q.sleeve.finished(98), 'An uninterrupted listen split at ' + at + ' earned no ticket');
    assert.equal(q.sleeve.mark.number, 117);
  }
}
console.log(
  'Cross-set request, role handoff and twelve close/reopen boundaries preserve the set and every earned ticket.',
);

// The album shelf is also a role switch. It must reflect the board before
// the conductor starts the next title and leave both the pause and count-in intact.
for (const mode of ['side', 'radio', 'all', 'favourites', 'once']) {
  const open = fixture();
  const p = open();
  for (const id of [119, 117, 109]) p.sleeve.favourite(id);
  p.select(119, mode);
  await perform(p);
  p.putNext(98);
  p.update(100, true);
  p.update(7, true);
  const wait = p.rest;
  assert(wait >= 11);
  p.pause();
  assert.equal(p.departure, 98);
  assert.equal(p.intervalBoard.number, p.departure);
  const before = p.queue.snapshot();
  assert(p.keepPlaying(p.departure, mode));
  assert.equal(p.rest, wait);
  assert(!p.paused);
  assert.deepEqual(p.queue.snapshot(), before);
  p.update(wait, true);
  await p.ready;
  assert.equal(p.waiting, true);
  assert.equal(p.departure, 98);
  assert(p.keepPlaying(98, mode), 'Preserve count-in');
  p.putNext(83);
  p.flush();
  p.dispose();
  const q = open();
  assert.equal(q.sleeve.mark.number, 98);
  assert.equal(q.sleeve.resumeOrder.history.at(-1), 119);
  assert.equal(q.sleeve.resumeOrder.bag[0], 83);
}
for (const seconds of [0, 1, 5.8]) {
  const open = fixture();
  const p = await start(open);
  p.select(109, 'side', 8.1, 6.2);
  await p.ready;
  p.update(seconds, true);
  p.putNext(63);
  p.dispose();
  const q = open();
  assert.deepEqual(q.sleeve.mark, { number: 109, time: 8.1, length: 100 });
  assert.equal(q.sleeve.resumeOrder.bag[0], 63);
  assert.equal(q.sleeve.position(109), 8.1);
  assert(!q.sleeve.finished(109));
  assert(!q.sleeve.visits.includes(109));
}
// A failed decode may be viewed as a silent scene. It must not replace a saved song.
{
  const open = fixture();
  const p = await start(open);
  p.library.cut = async () => ({ buffer: null, length: 100, warning: 'Could not decode' });
  p.select(83, 'side', 0, 4);
  await p.ready;
  p.flush();
  p.dispose();
  assert.equal(open().sleeve.mark?.number, 98);
}
{
  const open = fixture();
  const p = open();
  for (const n of [119, 117, 109, 100]) p.sleeve.favourite(n);
  p.select(119, 'favourites');
  await perform(p);
  p.putNext(98);
  p.next();
  await perform(p);
  p.update(10, true);
  p.sleeve.favourite(117);
  p.sleeve.favourite(103);
  p.favouritesChanged();
  assert.deepEqual(p.queue.upcoming, [109, 100, 103]);
  assert.equal(p.queue.previousNumber, 119);
  p.putNext(99);
  p.flush();
  p.dispose();
  const q = open();
  q.sleeve.favourite(100);
  q.sleeve.favourite(9);
  q.select(98, 'favourites', 10, 0, true);
  await perform(q);
  assert.equal(q.frame.time, 10);
  assert.equal(q.queue.previousNumber, 119);
  assert.equal(q.queue.next, 99);
  assert.deepEqual(q.queue.upcoming, [99, 109, 103, 9]);
}
console.log('Transfers during waits, requests on pending records, silent scenes and favourite changes passed.');

{
  // Simulate a late pagehide just after the WebAudio suspension, not a transport pause.
  // No audio, browser or GPU. Sound.pause(true) is asynchronous. The driver’s page
  // changes state synchronously and issues all the usual save samples before it settles.
  const list = [119, 117, 109].map((number) => ({ number, id: 's' + number, title: '', titleEn: '', artist: '' }));
  const wire = () => ({
    connect(x) {
      return x;
    },
    start() {},
    stop() {},
    disconnect() {},
    gain: { setValueAtTime() {}, cancelScheduledValues() {}, linearRampToValueAtTime() {} },
  });
  for (const delta of [0, 128 / 48000, 128 / 44100, 1024 / 48000]) {
    let value;
    const storage = { getItem: () => value || null, setItem: (_, s) => (value = s) };
    const open = async (n, t) => {
      const log = new Sleeve(storage),
        lib = {
          log,
          list,
          available: list.map((t) => t.number),
          track: (n) => list.find((t) => t.number === n),
          cap: () => undefined,
          has: (n) => true,
          revision: (n) => 1,
          length: () => 100,
          cut: async () => ({ length: 100, buffer: { duration: 100 } }),
        };
      const context = { state: 'running', currentTime: 0, createGain: wire, createBufferSource: wire };
      const p = new Conductor(lib, { context, output: {}, focus() {} }, () => ({ name: 'test' }));
      p.select(n, 'side');
      await p.ready;
      p.update(0.001, true);
      context.currentTime = t;
      p.update(1 / 60, true);
      p.flush();
      p.flush();
      p.flush();
      return { p, context };
    };
    const a = await open(119, 11);
    a.context.currentTime += delta;
    a.context.state = 'suspended';
    const b = await open(117, 27);
    const before = JSON.parse(value).bookmark;
    a.p.flush();
    assert.deepEqual(JSON.parse(value).bookmark, before, 'Async suspension took the other window’s bookmark');
  }
}

// A handmade set replaces only future stops. The wheel, needle, recent
// history, previous requests, and the current city interval are independent.
{
  const open = fixture(),
    p = open();
  p.select(119, 'side');
  await perform(p);
  p.update(34, true);
  p.arrange([117, 42, 2, 34], 60);
  assert.equal(p.current, 119);
  assert.equal(p.frame.time, 34);
  assert.equal(p.queue.mode, 'mix');
  assert.equal(p.queue.rest(), 60);
  assert.deepEqual(p.queue.upcoming, [117, 42, 2, 34]);
  assert(p.keepPlaying(119, 'mix'));
  assert.deepEqual(p.queue.upcoming, [117, 42, 2, 34]);
  p.pause();
  p.arrange([117, 2, 34, 42], 120);
  assert(p.paused);
  p.play();
  p.update(66, true);
  assert.equal(p.rest, 120);
  assert.equal(p.departure, 117);
  p.update(16, true);
  p.arrange([34, 42, 117], 300);
  assert.equal(p.rest, 104);
  assert.equal(p.departure, 34);
  assert.equal(p.sleeve.mark.number, 34);
  assert.equal(p.queue.rest(), 300);
  assert.deepEqual(p.sleeve.resumeOrder.bag, [42, 117]);
  const external = p.sleeve.toFile();
  assert.equal(Sleeve.inspectFile(external).bookmark.number, 34);
  const next = open();
  next.select(34, 'mix', 0, 0, true);
  await perform(next);
  assert.deepEqual(next.queue.upcoming, [42, 117]);
  assert.equal(next.queue.rest(), 300);
  assert.equal(next.queue.previousNumber, 119);
  next.update(4, true);
  next.previous();
  await perform(next);
  assert.equal(next.current, 119);
  assert.deepEqual(next.queue.upcoming, [34, 42, 117]);
  next.putNext(2);
  next.update(100, true);
  assert.equal(next.rest, 300);
  next.arrange([], 18);
  assert.equal(next.rest, 0);
  assert.equal(next.sleeve.mark, null);
  assert.equal(next.nextRecord, null);
  next.arrange([34, 42], 18);
  assert.equal(next.rest, 6);
  assert.equal(next.departure, 34);
  next.update(7, true);
  await perform(next);
  assert.equal(next.current, 34);
  assert.equal(next.queue.next, 42);
  next.update(100, true);
  assert.equal(next.rest, 18);
  next.update(18, true);
  await perform(next);
  assert.equal(next.current, 42);
  next.update(100, true);
  assert.equal(next.rest, 0);
  next.home();
  assert.equal(next.queue.mode, 'once');
  assert.equal(next.queue.rest(), 18);
  assert(!('gap' in next.queue.snapshot()));
}
{
  const open = fixture(),
    p = open();
  p.select(117, 'mix', 0, 6.2);
  p.arrange([119, 64], 60);
  assert.equal(p.sleeve.mark.number, 117);
  assert.deepEqual(p.sleeve.resumeOrder.bag, [119, 64]);
  assert.equal(p.sleeve.resumeOrder.gap, 60);
  const before = p.queue.snapshot();
  for (const [order, gap] of [
    [[17], 18],
    [[121], 18],
    [[5, '4'], 60],
    [[64, 2], 19],
    [[2], NaN],
    [[], 179],
  ]) {
    assert.throws(() => p.arrange(order, gap));
    assert.deepEqual(p.queue.snapshot(), before);
  }
  const save = JSON.parse(p.sleeve.toFile());
  for (const gap of [0, 1, '18', null, 3.5, 3610]) {
    save.order.gap = gap;
    assert.throws(() => Sleeve.inspectFile(JSON.stringify(save)));
  }
}
console.log(
  'Mixtape requests · change future songs during boarding, playback, a hold, a city interval and after the last song',
);
