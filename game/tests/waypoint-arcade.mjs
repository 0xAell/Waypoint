import assert from 'node:assert/strict';
import { cabinetX, cabinetYaw, cabinetZ, clearLens, entranceZ, passJukebox } from '../src/arcade/entrance.ts';
import { ArcadeLine, Stroll, span } from '../src/arcade/itinerary.ts';
import { runningOrder } from '../src/album/sequence.ts';
import { labelFor, pressingFor, bankFor } from '../src/album/stereo/codes.ts';

assert.equal(new Set(runningOrder.map(labelFor)).size, 89);
for (const n of runningOrder) {
  const code = labelFor(n);
  assert.match(code, /^[A-HJK][1-9]$/);
  assert.equal(pressingFor(' ' + code.toLowerCase() + ' '), n);
  assert.ok(bankFor(n).includes(n));
  assert.ok(bankFor(n).every((other) => labelFor(other)[0] === code[0]));
}
assert.equal(pressingFor('A2'), 117);
assert.equal(pressingFor('I1'), undefined);
assert.equal(pressingFor('K9'), undefined);

// The illuminated face is within reach from the sill, with room to walk
// through on either side of the centre line without camera or path drift.
assert(Math.hypot(cabinetX, entranceZ - cabinetZ) <= 1.85);
for (const side of [-0.35, 0, 0.35]) {
  for (const direction of [-1, 1]) {
    const step = direction * 0.08;
    for (let i = 0; i < 63; i++) {
      const metres = (direction > 0 ? -entranceZ : 0) + i * step;
      assert.equal(clearLens(side, -metres), side);
      for (const guide of [true, false]) {
        const slide = passJukebox(side, metres, side, step, guide, 1 / 60);
        assert.equal(slide.x, side, 'A clear aisle stays straight');
        assert.equal(slide.step, step, 'Walking speed stays constant past the jukebox');
      }
    }
  }
}
const front = cabinetZ + 0.475 * Math.sin(cabinetYaw);
const back = cabinetZ - 0.475 * Math.sin(cabinetYaw) - 0.5 * Math.cos(cabinetYaw);
const rim = cabinetX + 0.475 * Math.cos(cabinetYaw);
assert(rim < -0.7 && front < entranceZ, 'Cabinet fits to the left, beyond the last row');
for (const edge of [back, cabinetZ, front]) {
  assert(clearLens(-1.5, edge) > rim, 'Orbit camera clears both corners of the angled case');
}
for (const direction of [-1, 1]) {
  const visitor = new Stroll();
  visitor.side = cabinetX;
  visitor.offset = direction > 0 ? -entranceZ : 0;
  for (let i = 0; i < 60; i++) visitor.advance(1 / 60, direction, 0);
  const stop = -visitor.metres;
  const gap = direction > 0 ? stop - front : back - stop;
  assert(gap > 0.2 && gap < 0.3, 'A walk toward the cabinet stops at shoulder distance');
  visitor.to(direction);
  for (let i = 0; i < 450; i++) visitor.advance(1 / 60, 0, 0);
  assert.equal(visitor.bay, direction, 'The guided walk skirts the jukebox');
  assert.equal(visitor.target, undefined);
  visitor.side = -1.5;
  visitor.to(-direction);
  for (let i = 0; i < 650; i++) visitor.advance(1 / 60, 0, 0);
  assert.equal(visitor.bay, -direction);
  assert.equal(visitor.target, undefined);
}
const line = new ArcadeLine(runningOrder, 109);
const size = runningOrder.length;
assert.equal(size, 89);
assert.equal(line.at(0), 109);
assert.throws(() => new ArcadeLine([], 0));
const checkpoint = Array.from({ length: 650 }, (_, i) => line.at(i - 325));
const stretch = (loop) => Array.from({ length: size }, (_, i) => line.at(loop * size + i));
for (let loop = -500; loop <= 500; loop++) {
  assert.deepEqual(new Set(stretch(loop)), new Set(runningOrder));
  assert.notEqual(line.at(loop * size - 1), line.at(loop * size));
  assert.ok(line.cached <= 3);
}
assert.deepEqual(
  checkpoint,
  Array.from({ length: 650 }, (_, i) => line.at(i - 325)),
);
assert.notDeepEqual(stretch(0), stretch(1));
for (const n of runningOrder) assert.equal(new ArcadeLine(runningOrder, n).at(0), n);
const stroll = new Stroll();
let measured = stroll.metres;
for (const dt of [1 / 60, 1 / 30, 1 / 90, 1 / 45]) {
  for (let i = 0; i < 120000; i++) {
    const { moved } = stroll.advance(dt, i > 80000 ? -1 : i > 40000 ? 1 : 0, i % 600 < 300 ? 1 : -1);
    measured += moved;
    assert.ok(Math.abs(stroll.offset) <= span / 2);
    assert.ok(stroll.side >= -1.5 && stroll.side <= 1.53);
    assert.ok(Math.abs(stroll.metres - measured) < 1e-6);
  }
  for (const goal of [stroll.bay + 3, stroll.bay - 3, stroll.bay - 1]) {
    stroll.to(goal);
    for (let i = 0; i < 20 / dt; i++) stroll.advance(dt, 0, 0);
    assert.equal(stroll.target, undefined);
    assert.equal(stroll.bay, goal);
    assert.ok(Math.abs(stroll.offset) < 0.08);
    assert.equal(stroll.speed, 0);
    measured = stroll.metres;
  }
}
stroll.to(578);
stroll.advance(1 / 60, -1, 0);
assert.equal(stroll.target, undefined);
assert.equal(stroll.auto, false);
console.log('Arcade · 1,001 complete catalogues · reversible · bounded · 480,000 steps');
