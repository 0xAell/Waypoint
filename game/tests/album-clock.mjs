import assert from 'node:assert/strict';
import { cuePair, energyAt, shapeEnvelope, RecordPlayer, buildFrame, appearance } from '../src/album/clock.ts';

const cues = [
  { start: 0, end: 1, text: 'First' },
  { start: 1.2, end: 3, text: 'Second' },
  { start: 3, end: 6, text: 'Last' },
];
for (const [s, at, next] of [
  [-1, null, 0],
  [0, 0, 1],
  [0.999, 0, 1],
  [1, null, 1],
  [1.15, null, 1],
  [1.2, 1, 2],
  [3, 2, null],
  [6, null, null],
  [5, 2, null],
  [1, null, 1],
]) {
  assert.deepEqual(cuePair(cues, s), [cues[at] ?? null, cues[next] ?? null]);
}
assert.deepEqual(cuePair([], 13), [null, null]);
assert.equal(appearance(65, 0), 0);
assert.equal(appearance(65, 20), 1);
assert.equal(appearance(65, 65), 0);
assert.equal(appearance(65, 67), 0);
assert.equal(appearance(4, 2), 1);
assert.equal(appearance(60, 3), appearance(60, 57));
assert.ok(appearance(60, 1) < 0.2);
assert.equal(energyAt(undefined, 10), 0);
assert.equal(energyAt([0, 255], 0.05), 0.5);
assert.equal(energyAt([0, 255], 0.3), 1);
let e = shapeEnvelope([-Infinity, -82, -75, -40, -30, -24, -22, -18, -15, -12, -9, -4, undefined, NaN]);
assert.equal(e.length, 14);
assert.ok(e.every((n) => Number.isInteger(n) && n >= 0 && n <= 255));
assert.ok(e[2] < e[6] && e[6] < e[10] && e[11] > 160);
const book = { number: 16, id: 'demo', artist: 'Artist', title: 'Demo', titleEn: 'Demo' };
const cap = { ...book, cues, timing: 'timed', duration: 6, source: 'local' };
const mood = { name: 'Place', accent: '#bae120' };
// Neither shifting the subtitle nor an exact backward seek can spend
// one frame in the previous line. 15.751 + .25 - .25 rounds down.
for (const adjustment of [-.25, 0, .25, -.5, .5]) {
  const edge = 15.751, instant = edge-adjustment;
  const pair = [{start:4,end:edge,text:'Before'},{start:edge,end:19,text:'Now'}];
  const at = time=>buildFrame(book,{...cap,cues:pair},undefined,{time,duration:25},mood,adjustment).cue;
  assert.equal(at(instant-1e-7)?.text,'Before');
  assert.equal(at(instant)?.text,'Now','exact corrected line at '+adjustment);
  assert.equal(at(instant)?.start,instant);
  assert.equal(at(19-adjustment),null);
}
const started = [],
  stopped = [],
  occupied = [];
const ctx = {
  state: 'running',
  currentTime: 50,
  createBufferSource() {
    return {
      connect(to) {
        return to;
      },
      start(...args) {
        started.push({ args, bus: this });
      },
      stop(when) {
        stopped.push([when, this]);
      },
      disconnect() {},
    };
  },
  createGain() {
    return {
      connect(a) {
        return a;
      },
      gain: {
        setValueAtTime() {},
        linearRampToValueAtTime() {},
        cancelScheduledValues() {},
        cancelAndHoldAtTime() {},
      },
      disconnect() {},
    };
  },
};
const sink = {
  context: ctx,
  output: {},
  focus(on) {
    occupied.push(on);
  },
};
const p = new RecordPlayer(sink);
const media = { duration: 200 };
assert.equal(p.active, false);
p.load(media, 200, 1.32);
assert.equal(p.active, true);
assert.equal(p.paused, false);
assert.equal(started.length, 1);
assert.equal(started[0].args[1], 1.32);
assert.equal(occupied.at(-1), true);
ctx.currentTime += 1;
assert.ok(Math.abs(p.time - 2.32) < 1e-6);
const frame = buildFrame(book, cap, undefined, p, mood);
assert.equal(frame.cue.text, 'Second');
assert.equal(frame.next.text, 'Last');
assert.equal(frame.destination, 'Place');
assert.equal(frame.blend > 0, true);
assert.equal(frame.preview, false);
assert.equal(frame.duration, 200);
ctx.currentTime += 1;
p.pause();
let hold = p.time;
ctx.currentTime += 122;
assert.equal(p.time, hold);
assert.equal(p.paused, true);
assert.equal(stopped.length, 1);
p.seek(2.5);
assert.equal(started.length, 1);
assert.equal(p.time, 2.5);
p.play();
assert.equal(started.at(-1).args[1], 2.5);
const abandoned = started.at(-1).bus;
p.seek(3.5);
assert.equal(p.time, 3.5);
assert.equal(started.length, 3);
abandoned.onended?.();
assert.equal(p.time, 3.5);
assert.equal(p.ended, false);
assert.equal(buildFrame(book, cap, [255], p, mood).energy, 1);
// Both TVs recheck cue bounds in performance time, even on a seek or
// a pause. Alignment changes the bounds too, never the actual song clock.
const later = buildFrame(book, cap, [255], p, mood, -2);
assert.equal(later.cue.text, 'Second');
assert.equal(later.time, 3.5);
assert.ok(later.cue.start <= later.time && later.time < later.cue.end);
assert.equal(later.cue.start, 3.2);
assert.equal(later.next.start, 5);
assert.equal(buildFrame(book, cap, [255], p, mood, -2).cue, later.cue);
assert.equal(buildFrame(book, cap, [255], p, mood, 1).cue.end, 5);
assert.equal(buildFrame(book, cap, [255], p, mood, 0).cue.end, 6);
assert.equal(cues[1].start, 1.2);
p.seek(-20);
assert.equal(p.time, 0);
p.seek(NaN);
assert.ok(Number.isFinite(p.time));
ctx.currentTime += 199;
assert.equal(p.ended, false);
ctx.currentTime += 2;
assert.equal(p.time, 200);
assert.equal(p.ended, true);
p.stop();
assert.equal(p.active, false);
assert.equal(occupied.at(-1), false);
p.load(null, 6, 0, false);
assert.ok(p.paused && p.preview);
p.play();
ctx.currentTime += 1.3;
assert.equal(buildFrame(book, cap, [255], p, mood).cue.text, 'Second');
assert.equal(buildFrame(book, cap, [255], p, mood).energy, 0);
p.stop();
const q = new RecordPlayer(null);
q.load(null, 14, 4);
q.advance(2.123);
assert.equal(q.time, 6.123);
q.pause();
q.advance(6);
assert.equal(q.time, 6.123);
q.play();
q.advance(8);
assert.equal(q.ended, true);
q.stop();
assert.throws(() => q.load(media, 200));
const art = new RecordPlayer(sink, true);
art.load(media, 180, 0);
ctx.currentTime += 60;
art.advance(0.1);
assert.equal(art.time, 0.1);
art.advance(80);
assert.equal(art.time, 80.1);
assert.equal(art.preview, false);
assert.equal(art.duration, 200);
art.stop();
console.log(
  'Record clock • exact cues & gaps, mix focus, seek, pause, drift, silent preview, dynamics, deterministic filming passed',
);

// Some devices can disappear while the browser still reports a running
// audio graph. A muted player can continue watching. Someone listening
// must not lose verses or unexpectedly hear a stale source on reconnect.
let quiet = false;
const disconnected = new RecordPlayer({ ...sink, silent: () => quiet });
const ticks = seconds => { for (let i = 0; i < Math.round(seconds*60); i++) disconnected.advance(1/60); };
disconnected.load(media, media.duration, 11);
const lost = started.at(-1).bus;
ticks(2);
assert.equal(disconnected.time, 11);
assert.equal(disconnected.blocked, true, 'Warn when the output clock stopped');
quiet = true;
ticks(2);
assert.equal(disconnected.blocked, false);
assert.ok(Math.abs(disconnected.time - 13) < .00001);
assert.equal(stopped.at(-1)[1],lost);
const marked = disconnected.time;
quiet = false;
ticks(2);
assert.equal(disconnected.time, marked, 'An audible track waits for the device');
assert.equal(disconnected.blocked,true);
ctx.currentTime += 8;
assert.equal(disconnected.time, marked, 'The device can have a discontinuous absolute time');
ticks(1/60);
assert.equal(disconnected.time, marked);
assert.equal(started.at(-1).args[1],marked);
assert.equal(disconnected.blocked,false);
lost.onended?.();
ctx.currentTime += 2;
assert.equal(disconnected.time, marked+2);
ticks(.2);
assert.equal(disconnected.blocked,false);
quiet = true;
ticks(2);
assert.ok(disconnected.time>marked+2.5);
disconnected.pause();
const held=disconnected.time;
ticks(2);
assert.equal(disconnected.time,held);
disconnected.seek(18);
disconnected.play();
ctx.currentTime += 2;
ticks(1/60);
assert.equal(disconnected.time,20);
disconnected.stop();
disconnected.load(null,4);
ticks(6);
assert.equal(disconnected.ended,true,'A scenery preview must still move');
disconnected.stop();
console.log('Silent output failure, unplug, pause, seek and resync passed.');
