import assert from 'node:assert/strict';
import { serveTests } from './album-server.mjs';
await serveTests(async (load) => {
  const { Library, measure } = await load('library');
  const { Conductor } = await load('director');
  const fixture = Array.from({ length: 4 }, (_, i) => ({
    id: 'track-' + i,
    number: i + 1,
    artist: 'Ar',
    title: 'One ' + i,
    titleEn: 'Song ' + i,
  }));
  const captions = {
    timing: 'timed',
    source: 'fixture',
    cues: [
      { start: 3, end: 11, text: 'Scene one' },
      { start: 12, end: 17, text: 'Scene two' },
    ],
  };
  const files = JSON.stringify({
    version: 1,
    tracks: fixture.map((t) => ({
      ...t,
      length: 20,
      recorded: false,
      captions: { ...captions, id: t.id, number: t.number },
    })),
  });
  const lib = new Library(fixture, files);
  assert.equal(lib.available.length, 0);
  assert.equal(lib.track(2), fixture[1]);
  assert.equal(lib.has(3), false);
  assert.equal(lib.length(2), 20);
  const mock = {
    numberOfChannels: 2,
    sampleRate: 100,
    length: 2000,
    duration: 20,
    getChannelData: () => new Float32Array(2000).fill(0.16),
  };
  assert.equal(measure(mock).length, 200);
  const context = { decodeAudioData: async () => mock };
  const fake = (name, s = 'a') => new File([s], name);
  const result = await lib.attach([
    fake('001.m4a'),
    fake('002.mp3'),
    fake('003.flac'),
    fake('Random.wav'),
    fake('004.srt', '00:00:00,500 --> 00:00:02,300\nA title'),
    fake('005.zip'),
  ]);
  assert.equal(result.records, 3);
  assert.equal(result.lines, 1);
  assert.equal(result.missed, 2);
  assert.equal(lib.cap(4).cues[0].text, 'A title');
  assert.equal(lib.has(4), false);
  assert.deepEqual(lib.available, [1, 2, 3]);
  assert.ok((await lib.attach([fake('a.mp3'), fake('b.mp3')], 4)).missed === 2);
  assert.equal(lib.has(4), false);
  const match = await lib.cut(3, context);
  assert.equal(match.buffer, mock);
  assert.equal(match.energy.length, 200);
  assert.equal((await lib.cut(4, context)).buffer, null);
  assert.ok((await lib.cut(3, null)).warning);
  const dest = (id) => ({ name: 'Park ' + id, accent: '#ffee55' });
  const p = new Conductor(lib, { context, focus() {}, output: {} }, dest, true);
  p.select(1, 'all', 0, 7);
  await p.ready;
  p.update(1, true);
  assert.equal(p.frame, null);
  for (let i = 0; i < 10; i++) p.update(1, false);
  assert.equal(p.frame, null, 'hold while driver is outside');
  assert.equal(p.platform, undefined, 'Dispatch never changes the initial boarding call early');
  p.update(8, true);
  assert.ok(p.frame && p.frame.number === 1);
  p.update(4, true);
  assert.equal(p.frame.cue.text, 'Scene one');
  assert.equal(p.frame.preview, false);
  const playing = p.frame.time;
  assert.equal(p.keepPlaying(1, 'once'), true, 'a new order should not replay the first bar');
  assert.equal(p.frame.time, playing);
  assert.equal(p.queue.next, null);
  assert.equal(p.keepPlaying(1, 'all'), true);
  assert.equal(p.queue.next, 2);
  assert.equal(p.keepPlaying(2, 'radio'), false);
  const replacement = fake(
    'song.srt',
    '00:00:03,500 --> 00:00:07,500\nDifferent cut\n\n00:00:11.000 --> 00:00:17.000\nScene two',
  );
  await lib.attach([replacement], 1);
  assert.equal(p.keepPlaying(1, 'all'), true);
  assert.equal(p.frame.time, playing);
  assert.equal(p.frame.cue.text, 'Different cut');
  lib.unlink(1);
  assert.equal(p.keepPlaying(1, 'all'), false, 'disconnected media must not be replayed');
  await lib.attach([fake('001.m4a')]);
  assert.equal(p.keepPlaying(1, 'all'), false, 'needs the new file even if it has the same name');
  p.pause();
  const stamp = p.frame.time;
  p.update(12, true);
  assert.equal(p.frame.time, stamp);
  assert.ok(p.frame.paused);
  p.seek(12);
  assert.equal(p.frame.cue.text, 'Scene two');
  p.play();
  p.update(7, true);
  assert.equal(p.frame.number, 1);
  const end = p.frame.duration;
  p.update(2, true);
  assert.equal(end, 20);
  assert.equal(p.frame, null, 'natural end restores the street');
  assert.equal(p.sleeve.finished(1), false);
  assert.equal(p.farewell, undefined, 'A skip cannot light the chart');
  assert.equal(p.queue.next, 2);
  assert.equal(p.rest, 18);
  assert.equal(p.platform, fixture[1], 'A companion may wait at the stop before the first note');
  assert.deepEqual(p.intervalBoard, { number: 2, title: 'Song 1', wait: 18, scenery: false, paused: false });
  assert.equal(p.intervalBoard, p.intervalBoard, 'Retain interval layout between seconds');
  p.pause();
  assert.equal(p.intervalBoard.paused, true);
  p.play();
  p.update(17, true);
  assert.equal(p.frame, null);
  p.update(1.5, true);
  assert.equal(p.platform, fixture[1], 'Keep the boarding call through file preparation');
  await p.ready;
  p.update(0.02, true);
  assert.equal(p.frame.number, 2);
  assert.equal(p.platform, undefined, 'The record carries the same passenger from here');
  for (let i = 0; i < 2402; i++) p.update(1 / 120, true);
  assert.ok(p.sleeve.finished(2));
  assert.equal(p.farewell?.kind, 'first');
  assert.equal(p.farewell?.set, 2);
  assert.deepEqual(p.farewell?.stamps, [0, 2, 0, 0, 0, 0, 0]);
  p.update(1.7, true);
  assert.equal(p.outlook, 0, 'An automated passenger can see the set card');
  assert.equal(p.eta, 17, 'No additional pause for a card');
  p.pause();
  p.update(19, true);
  assert.equal(p.farewell?.kind, 'first');
  p.play();
  p.update(10, true);
  assert.equal(p.farewell, undefined);
  assert.ok(p.outlook > 0.9, 'After the card the street is visible');
  assert.deepEqual([...p.sleeve.visits], [1, 2]);
  assert.ok(!p.sleeve.finished(1));
  p.next();
  await p.ready;
  p.update(2, true);
  assert.equal(p.frame.number, 3);
  p.select(4, 'once');
  await p.ready;
  for (let i = 0; i < 4; i++) p.update(1, true);
  assert.equal(p.frame.preview, true);
  assert.equal(p.frame.energy, 0);
  p.update(100, true);
  assert.ok(!p.sleeve.finished(4), 'no stamps from silent rides');
  assert.equal(p.frame, null);
  p.update(1000, true);
  assert.equal(p.frame, null);
  assert.equal(p.canReplay, true, 'The last stop of a one-song journey offers a replay');
  p.transport();
  await p.ready;
  p.update(0.02, true);
  assert.equal(p.frame.number, 4);
  assert.equal(p.frame.time, 0);
  assert.equal(p.canReplay, false);
  p.transport();
  p.update(2, true);
  assert.equal(p.paused, true);
  assert.equal(p.frame.time, 0);
  p.transport();
  p.update(2, true);
  assert.equal(p.frame.time, 2);
  p.home();
  p.update(3, true);
  assert.equal(p.canReplay, false);
  p.transport();
  assert.equal(p.waiting, false);
  assert.equal(p.paused, false);
  p.select(1, 'radio', 2, 0);
  await p.ready;
  p.update(0.016, true);
  assert.equal(p.frame.number, 1);
  assert.ok(Math.abs(p.frame.time - 2) < 0.1);
  p.home();
  for (let i = 0; i < 4; i++) p.update(0.8, true);
  assert.equal(p.frame, null);
  assert.equal(p.queue.next, null);
  p.select(3, 'tour');
  await p.ready;
  p.update(0.02, true);
  assert.equal(p.queue.next, 4, 'World tour includes a destination without sound');
  assert.equal(p.intervalBoard, undefined, 'No schedule while reading the song');
  p.update(21, true);
  assert.equal(p.intervalBoard.scenery, true);
  assert.equal(p.intervalBoard.number, 4);
  p.next();
  await p.ready;
  p.update(2, true);
  assert.equal(p.frame.number, 4);
  assert.equal(p.frame.preview, true);
  assert.equal(p.queue.next, 1, 'Continue with the first recording after the scenic ride');
  p.select(3, 'all');
  await p.ready;
  p.update(0.02, true);
  assert.equal(p.queue.next, 1, 'In order skips the scenic ride');
  p.home();
  p.update(2, true);
  // Reopening preserves a hand-chosen running order. Resume from the
  // street interval must keep the last slot and never wrap a completed set.
  const board = () => new Conductor(lib, { context, focus() {}, output: {} }, dest, true);
  const now = board();
  now.select(1, 'all');
  await now.ready;
  now.update(0.1, true);
  now.update(7.12, true);
  now.putNext(3);
  now.dispose();
  assert.equal(lib.log.resumeOrder?.mode, 'all');
  assert.equal(lib.log.mark.number, 1);
  const resume = board();
  resume.select(1, 'all', lib.log.mark.time, 0, true);
  await resume.ready;
  resume.update(0.1, true);
  assert.equal(resume.queue.next, 3);
  assert(Math.abs(resume.frame.time - 7.12) < 0.01);
  resume.update(22, true);
  assert(resume.inTown);
  assert.equal(lib.log.mark.number, 3, 'save during a city interval');
  assert.equal(lib.log.mark.time, 0);
  resume.dispose();
  const last = board();
  last.select(3, 'all', 0, 0, true);
  await last.ready;
  last.update(0.1, true);
  assert.equal(last.queue.previousNumber, 1);
  assert.equal(last.queue.next, 2);
  last.update(22, true);
  last.update(19, true);
  await last.ready;
  last.update(0.1, true);
  assert.equal(last.frame.number, 2);
  assert.equal(last.queue.next, null, 'do not replay earlier records');
  last.update(22, true);
  assert.equal(lib.log.mark, null, 'a completed programme has no bookmark');
  last.dispose();
  // A long ordinary drive stays ordinary until the last city stop. The
  // new call must follow a changed order while the last track winds down.
  const local = new Conductor(lib, null, (id) => ({ name: id, accent: '#fe7' }), true);
  local.select(1, 'radio');
  await local.ready;
  local.update(0.05, true);
  local.update(20.1, true);
  assert(local.rest >= 90);
  assert.equal(local.platform, undefined);
  local.update(local.rest - 17, true);
  assert.equal(local.platform.number, local.queue.next);
  local.putNext(3);
  assert.equal(local.platform.number, 3);
  local.home();
  assert.equal(local.platform, undefined);
  local.dispose();

  const pending = new Map();
  lib.cut = (n) => new Promise((resolve) => pending.set(n, () => resolve(match)));
  p.select(1, 'once');
  p.select(2, 'once');
  pending.get(2)();
  await p.ready;
  pending.get(1)();
  await Promise.resolve();
  p.update(1, true);
  assert.equal(p.frame.number, 2);
  p.select(3, 'once');
  p.dispose();
  pending.get(3)();
  await p.ready;
  p.update(8, true);
  assert.equal(p.frame, null);
  console.log(
    'Night player • local pairing/import, held seat, no track restart, finish, queue, clock, visits, no stale decodes passed',
  );
});
