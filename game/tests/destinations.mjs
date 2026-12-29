import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { paperRound } from './paper-round.mjs';
import { parcels } from './parcel-service.mjs';
import { recovery } from './recovery.mjs';
import { rehearsal } from './rehearsal.mjs';
import { formation } from './formation.mjs';
import { deliveries } from './sorting-office.mjs';
import { draught } from './draught.mjs';
import { freight } from './dispatch.mjs';
import { pavement } from './pavement.mjs';
import { tin } from './tin.mjs';
import { footpaths } from './footpaths.mjs';

// Enumerate the orders in which a player can reach the last stop by helping
// only two neighbours per district. The complete playthrough is in story.mjs.
const server = await createServer({
  configFile: false, logLevel: 'error', server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true }, appType: 'custom',
});
const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
try {
  let saved = null;
  const memory = {
    getItem() { return saved; },
    setItem(_, value) { saved = value; },
  };
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: memory });
  await parcels(server);
  await paperRound(server);
  await recovery(server);
  await rehearsal(server);
  await draught(server);
  await deliveries(server);
  await formation(server);
  await footpaths(server);
  await tin(server);
  await pavement(server);
  const haul = await freight(server);
  console.log('Freight', haul.samples, 'clear passes and crossings,', haul.drops, 'handovers');
  const { Passage } = await server.ssrLoadModule('/src/story/route.ts');
  const pairs = [[0,1],[0,2],[1,0],[1,2],[2,0],[2,1]];
  let routes = 0;
  for (const clock of pairs) for (const harbour of pairs) for (const foundry of pairs) {
    saved = null;
    let p = new Passage();
    p.boarded = true;
    for (const [district, pair] of [clock, harbour, foundry].entries()) {
      assert.equal(p.stage, district);
      assert.equal(p.complete(9), false);
      const first = district * 3 + pair[0];
      assert(p.complete(first));
      assert.equal(p.complete(first), false);
      assert.equal(p.arrive(3), false);
      assert(p.complete(district * 3 + pair[1]));
      p = new Passage();
      assert(p.ready);
      p.repack(district, 2);
      assert(p.arrive(1));
      p = new Passage();
      assert.equal(p.luggage[district], 2);
    }
    assert.equal(p.served.size,6);
    assert.equal(p.ending('land'), false);
    assert(p.complete(9));
    assert(p.ending('land'));
    assert(p.ending('roam'));
    assert(!p.ending('bridge'));
    for (let n = 8; n >= 0; n--) if (!p.served.has(n)) assert(p.complete(n));
    assert(p.ending('bridge'));
    for (let i=0;i<3;i++) {
      p.improveTrip(i,3);
      p.improveTrip(i,1);
      p.deliver(i,13);
      p.deliver(i,6);
      p.repack(i,3);
      p.repack(i,0);
    }
    p = new Passage();
    assert.equal(p.last, 'bridge');
    assert(p.all && p.wings && p.postman);
    assert.deepEqual(p.arches, [3,3,3]);
    assert.deepEqual(p.mail, [13,13,13]);
    assert.deepEqual(p.luggage, [3,3,3]);
    p.reset();
    p = new Passage();
    assert.equal(p.stage, 0);
    assert.equal(p.served.size, 0);
    assert(!p.wings && !p.postman && !p.boarded && !p.last);
    routes++;
  }
  assert.equal(routes,216);
  saved = JSON.stringify({version:1,stage:3,met:['bad'],served:[0,0,6,9],ends:['bridge'],last:'bridge',mail:[13,13,13]});
  const interrupted = new Passage();
  assert.equal(interrupted.stage,0);
  assert.deepEqual([...interrupted.served],[0]);
  assert(!interrupted.all && !interrupted.ready && !interrupted.last && !interrupted.postman);
  saved = '{"boarded"';
  assert.equal(new Passage().stage,0);
  memory.getItem = memory.setItem = () => { throw new Error('Storage is blocked'); };
  const temporary = new Passage();
  assert(temporary.complete(0) && temporary.complete(2) && temporary.arrive(1));
  assert.equal(temporary.safe, false);
  console.log(routes+' two-neighbour routes · backtracking, third ending, replay scores, reset and unavailable storage passed');
} finally {
  if(previous)Object.defineProperty(globalThis,'localStorage',previous);
  else delete globalThis.localStorage;
  await server.close();
}
