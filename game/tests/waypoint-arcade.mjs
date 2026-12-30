import assert from 'node:assert/strict';
import { ArcadeLine, Stroll, span } from '../src/arcade/itinerary.ts';
import { runningOrder } from '../src/album/sequence.ts';

const line = new ArcadeLine(runningOrder, 109);
const size = runningOrder.length;
assert.equal(size, 89);
assert.equal(line.at(0), 109);
assert.throws(() => new ArcadeLine([], 0));
const checkpoint = Array.from({length: 650}, (_, i) => line.at(i - 325));
const stretch = loop => Array.from({length:size}, (_, i) => line.at(loop * size + i));
for (let loop = -500; loop <= 500; loop++) {
  assert.deepEqual(new Set(stretch(loop)), new Set(runningOrder));
  assert.notEqual(line.at(loop * size - 1), line.at(loop * size));
  assert.ok(line.cached <= 3);
}
assert.deepEqual(checkpoint, Array.from({length:650}, (_, i) => line.at(i - 325)));
assert.notDeepEqual(stretch(0), stretch(1));
for (const n of runningOrder) assert.equal(new ArcadeLine(runningOrder,n).at(0),n);
const stroll = new Stroll();
let measured = stroll.metres;
for (const dt of [1/60,1/30,1/90,1/45]) {
  for (let i=0; i<120000; i++){
    const {moved}=stroll.advance(dt,i>80000?-1:i>40000?1:0,i%600<300?1:-1);
    measured += moved;
    assert.ok(Math.abs(stroll.offset)<=span/2);
    assert.ok(stroll.side>=-1.5 && stroll.side<=1.53);
    assert.ok(Math.abs(stroll.metres-measured)<1e-6);
  }
  for(const goal of [stroll.bay+3,stroll.bay-3,stroll.bay-1]) {
    stroll.to(goal);
    for(let i=0; i<20/dt; i++)stroll.advance(dt,0,0);
    assert.equal(stroll.target,undefined);
    assert.equal(stroll.bay,goal);
    assert.ok(Math.abs(stroll.offset)<.08);
    assert.equal(stroll.speed,0);
    measured=stroll.metres;
  }
}
stroll.to(578);
stroll.advance(1/60,-1,0);
assert.equal(stroll.target,undefined);
assert.equal(stroll.auto,false);
console.log('Arcade · 1,001 complete catalogues · reversible · bounded · 480,000 steps');
