import {after, test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
const kit = await createServer({
  configFile:false,appType:'custom',logLevel:'error',
  server:{watch:null,hmr:false,ws:false,middlewareMode:true}, optimizeDeps:{noDiscovery:true}
});
after(()=>kit.close());
const load = name => kit.ssrLoadModule('/src/' + name + '.ts');
const {continueJourney, existingLibraries, isTownSlot, shelfName, previousFile} = await load('core/archive');
const prefix = String.fromCharCode(111,119,108);
const old = prefix + '-line-';
const {marks} = await load('core/service');

test('Existing service continues once, with no changes to previous saves or current slots', () => {
  const saves = new Map([
    [old + 'week-v1-8','{"shift":9}'], [old + 'week-v1-9','"obsolete"'],
    [old + 'driver-v1','"bad'], [old + 'relief-v1','{"ride":4}'],
    [old + 'profile-v1','{"money":2}'],['waypoint-profile-v1','{"money":3}'],
    [prefix + '-night-album-1','{"visits":[120]}'],['third-party-photos-v2','"unrelated"']
  ]);
  const storage = {getItem:k=>saves.get(k)??null, setItem:(k,v)=>saves.set(k,v)};
  continueJourney(storage);
  assert.equal(saves.get('waypoint-night-album-1'),'{"visits":[120]}');
  assert.equal(saves.get('waypoint-week-v1-8'),'{"shift":9}');
  assert.equal(saves.get('waypoint-profile-v1'),'{"money":3}');
  assert.equal(saves.get(old+'profile-v1'),'{"money":2}');
  for (const suffix of ['week-v1-9','driver-v1','photos-v2']) assert(!saves.has('waypoint-'+suffix));
  assert(saves.delete('waypoint-relief-v1'));
  continueJourney(storage);
  assert(!saves.has('waypoint-relief-v1'));
  assert(isTownSlot(prefix+'-alderwick-v1'));
  assert(!isTownSlot('new-alderwick-v1'));
});

test('Legacy rating records retain the actual number of stars, without falling back from bad current marks', () => {
  const now = {night:3, stars:5, money:83, streak:2};
  const oldMark = {night:3,[prefix+'s']:5,money:83,streak:2};
  assert.deepEqual(marks([oldMark]),[now]);
  assert.deepEqual(marks([{...oldMark,stars:0}]),[]);
  assert.deepEqual(marks([{...oldMark,stars:2}]),[{...now,stars:2}]);
});
test('On-device negatives stay in place. Prefer the current cabinet when both exist', () => {
  existingLibraries([{name:old+'13'},{name:old+'trip-camera'},{name:'waypoint-13'}]);
  assert.equal(shelfName('13'),'waypoint-13');
  assert.equal(shelfName('trip-camera'),old+'trip-camera');
  assert.equal(shelfName('night-album-v1'),'waypoint-night-album-v1');
  existingLibraries([]);
  assert.equal(shelfName('trip-camera'),'waypoint-trip-camera');
});
test('Previous mix and progress files open, remain validated and export with the current signature', async () => {
  const {mixFrom,mixFile} = await load('album/tape');
  const {Sleeve,runningOrder}=await load('album/sequence');
  const legacy=text=>text.replace('waypoint-13',old+'13');
  assert.equal(previousFile('waypoint-13'),old+'13');
  const fresh = new Sleeve({getItem:()=>null,setItem(){}});
  const saved=fresh.toFile();
  assert.deepEqual(Sleeve.inspectFile(legacy(saved)),Sleeve.inspectFile(saved));
  assert.throws(()=>Sleeve.inspectFile(legacy(saved).replace(old,'wrong-line-')));
  assert.throws(()=>Sleeve.inspectFile(JSON.stringify({...JSON.parse(legacy(saved)), extra:true})));
  const plan = {gap:18,songs:runningOrder.slice(0,2)};
  const mix = mixFile(plan);
  assert.deepEqual(mixFrom(legacy(mix)),plan);
  assert.equal(mixFile(mixFrom(legacy(mix))),mix);
  assert.throws(()=>mixFrom(legacy(mix).replace(old,'wrong-line-')));
});
