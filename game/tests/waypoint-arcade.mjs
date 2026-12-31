import assert from 'node:assert/strict';
import { cabinetX, cabinetYaw, cabinetZ, centreX, entranceZ, tangent, laneWidth, galleryZ, pathX } from '../src/arcade/entrance.ts';
import { gallery, sweep, onCurve } from '../src/arcade/course.ts';
import { ArcadeLine, Stroll, span } from '../src/arcade/itinerary.ts';
import { Rest, benchZ, benchX } from '../src/arcade/rest.ts';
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

// Each timber frame is straight. Neither the arch radius nor an address
// far past the end of the first set of prints should bend a cushion.
for(const bay of [0,1,2,3,4,8,12,91,1507,606023])for(const side of [-1,1]){
  const anchor=gallery(bay*span-benchZ,side*(benchX-.045));
  for(const pad of [-1,0,1]){
    const seat=new Rest(bay,side,pad), eye=gallery(seat.at,seat.seatX);
    const dx=eye.x-anchor.x-.63*pad*Math.sin(anchor.yaw);
    const dz=eye.z-anchor.z-.63*pad*Math.cos(anchor.yaw);
    assert(Math.hypot(dx,dz)<1e-6,`Cushion ${pad} at span ${bay}`);
  }
}
assert.equal(pressingFor('K9'), undefined);

// The actual runner, the view and the two-way walk must agree. A camera
// pan through a straight hall would not pass this check.
assert.equal(centreX(entranceZ), 0);
assert.equal(centreX(galleryZ), -2.58);
assert.equal(tangent(entranceZ), 0);
assert.equal(tangent(galleryZ), 0);
assert(tangent((galleryZ + entranceZ) / 2) > 0.5);
assert(Math.hypot(cabinetX, entranceZ - cabinetZ) <= 1.85);
const c = Math.cos(cabinetYaw), s = Math.sin(cabinetYaw);
for (let i = 0; i <= 1440; ++i) {
  const z = entranceZ - i / 100;
  const x = centreX(z);
  assert(x <= centreX(z + 0.01) && Math.abs(x - centreX(z + 0.01)) < 0.0063);
  assert(Math.abs(tangent(z) - tangent(z + 0.01)) < 0.005, 'No kinks in the turn');
  for (const sign of [-1, 0, 1]) {
    const dx = pathX(z, sign * laneWidth(z)) - cabinetX, dz = z - cabinetZ;
    const u = Math.abs(dx * c - dz * s), v = dx * s + dz * c;
    const space = Math.hypot(Math.max(0, u - .475), Math.max(0, v, -v - .5));
    assert(space > .225, 'Shoulders clear the angled plinth');
  }
}
for (const dt of [1/120, 1/60, 1/30, 1/15]) {
  const visitor = new Stroll();
  visitor.offset = -entranceZ;
  visitor.side = 0;
  let max = 0;
  for (const dir of [1,-1]) {
    for (let i = 0; i < 14 / dt; i++) {
      const z = -visitor.metres;
      const prevX = pathX(z, visitor.side);
      visitor.advance(dt, dir * .5, 0, true);
      const next = -visitor.metres;
      max = Math.max(max,Math.hypot(pathX(next, visitor.side) - prevX, z - next) / dt);
      if (dir > 0 ? next < galleryZ - 1 : next > entranceZ) break;
    }
    assert(dir > 0 ? -visitor.metres < galleryZ - 1 : -visitor.metres > entranceZ);
    assert.equal(visitor.side,0, 'No lateral drift on return');
  }
  assert(max < 2.02 && max > 1.94, 'Stride length is measured along the curve');
}
// Check both ends of the actual metalwork against the walking line.
const close = (a,b,what) => assert(Math.abs(a-b)<1e-7, what+' '+a+' vs '+b);
const headings = new Set();
for(const id of [...Array.from({length:250},(_,i)=>i), 79318, 950671]) {
  const at=id*span;
  const row=gallery(at);
  headings.add(row.yaw.toFixed(3));
  for(const end of [-6,-2.75,0,1.91,6]){
    for(const x of [-2.82, -1.5, 0, 1.53, 2.82]){
      const bent=onCurve(sweep(id),x,end);
      const route=gallery(at-end,x);
      close(row.x + bent.x*Math.cos(row.yaw) + bent.z*Math.sin(row.yaw),route.x,'runner x');
      close(row.z - bent.x*Math.sin(row.yaw) + bent.z*Math.cos(row.yaw),route.z,'runner z');
      close(row.yaw+bent.yaw,route.yaw,'facing');
      const left=gallery(at-end-.0001,x),right=gallery(at-end+.0001,x);
      assert(Math.abs(Math.atan2(left.x-right.x,left.z-right.z)-route.yaw)<2e-5,'rail tangent');
    }
  }
}
assert(headings.size>=3,'The print walk includes both left and right bends');
assert.equal(gallery(-13.1).z,13.1);
assert.equal(gallery(-13.1).x,0);
for(const side of [-1.46,0,1.5]){
  const t=new Stroll();
  t.bay=2;t.offset=-5;t.side=side;t.stop();
  for(let i=0;i<8000;i++){
    const before=gallery(t.metres,t.side);
    t.advance(1/60,i<4000?.78:-.78,0,true);
    const after=gallery(t.metres,t.side);
    assert(Math.abs(Math.hypot(after.x-before.x,after.z-before.z)*60-Math.abs(t.speed))<.002,
      'The same stride on the inside and outside kerbs');
  }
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
