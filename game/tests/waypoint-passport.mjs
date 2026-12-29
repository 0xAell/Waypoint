import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, test } from 'node:test';
import { createServer } from 'vite';
const vite = await createServer({
  configFile: false, appType: 'custom', logLevel: 'error',
  server: { watch: null, hmr: false, ws: false, middlewareMode: true },
  optimizeDeps: { noDiscovery: true },
});
const load = (name) => vite.ssrLoadModule('/src/' + name + '.ts');
after(() => vite.close());

const { Postmarks } = await load('waypoint/postmarks');
const { readPassport } = await load('waypoint/passport');
const { Sleeve, runningOrder, sides, sideFor } = await load('album/sequence');
const { places } = await load('album/worlds/places');
const { Passage } = await load('story/route');
const { storySlot } = await load('story/storage');
const { journeys, isChoice } = await load('voyage/events');
const { fromRecord, isPattern } = await load('manhattan/patterns');
const dutySlot = 'waypoint-avenues-v1';

function cabinet(entries = {}) {
  const values = Object.entries(entries);
  const writes = [];
  return {
    length: values.length, key: (i) => values[i]?.[0] ?? null,
    getItem: (slot) => {
      const data = entries[slot];
      if (data instanceof Error) throw data;
      return data === undefined ? null : typeof data === 'string' ? data : JSON.stringify(data);
    },
    setItem: (key) => writes.push(key), removeItem: (key) => writes.push(key), writes,
  };
}

function inspect(entries, live = {}) {
  const storage = cabinet(entries);
  const result = readPassport({ storage, ...live });
  assert.deepEqual(storage.writes, [], 'Reading the passport must never change a save');
  return result;
}
const milestone = (p, id) => p.milestones.find((m) => m.id === id);
const current = (p, id) => milestone(p, id).current;
const done = (p, id) => milestone(p, id).earned;
const link = (p, id) => milestone(p, id).href;
const story = (stage, served, ends = []) => ({ version: 1, stage, boarded: true, served, ends, met: [], arches: [] });
const album = (...visits) => ({ v: 1, visits });
const ticket = (opts = {}) => {
  const code = opts.code ?? '13M', pattern = opts.pattern ?? 'local';
  const calls = fromRecord({ code, pattern }).calls.length + 1;
  return {
    year: 1798552700000, time: 482, sky: 1, seed: 498, points: 88, aboard: 22,
    calls, missed: 0, code, pattern, ticket: 'local',
    detail: Array.from({ length: calls }, () => ({ miss: false })),
    ...opts,
  };
};

function assertRoutes(page) {
  assert(page.milestones.includes(page.next));
  assert.equal(page.completed, page.milestones.filter((m) => m.earned).length);
  if (page.completed !== page.milestones.length) assert(!page.next.earned);
  for (const m of page.milestones) {
    assert(m.current >= 0 && m.current <= m.target && m.target > 0);
    assert.equal(m.earned, m.current === m.target);
    assert([m.id, m.title, m.objective, m.reward, m.cta].every((x) => x.trim() && !/[<>]/.test(x)));
    if (m.href === '#aisle') continue;
    if (m.href.startsWith('#songs/')) {
      const n = Number(m.href.slice(7));
      assert(runningOrder.includes(n));
      assert(places.some((p) => p.number === n));
    } else {
      const [code, ticket, pattern = 'local'] = m.href.slice(1).split('/');
      assert(isChoice(ticket) && isPattern(pattern) && fromRecord({ code, pattern }), m.href);
    }
  }
}

test('A blank book is immutable, open at every destination, and gives no unearned stamps', () => {
  const p = inspect({});
  assertRoutes(p);
  assert.equal(p.saved, true);
  assert.equal(p.completed, 0);
  assert.equal(p.next.href, '#13M/local');
  assert(p.milestones.length >= 8 && p.milestones.length <= 12);
  assert.equal(new Set(p.milestones.map((m) => m.id)).size, p.milestones.length);
  assert(Object.isFrozen(p) && Object.isFrozen(p.milestones) && p.milestones.every(Object.isFrozen));
  assert.equal(places.find((p) => p.number === 119).name, 'Lantern Marsh');
  assert.equal(places.find((p) => p.number === 31).name, 'Friends’ Crossing');
  assert.equal(sides[sideFor(63)].name, 'Letters never sent');
});

test('Finished shift totals omit misses and request passes, validate old cards, and respect the 30-duty history', () => {
  const card = ticket({ pattern: 'request', missed: 1 });
  card.detail[2].miss = true;
  card.detail[4].clear = true;
  const p = inspect({ [dutySlot]: [card, card] });
  assert.equal(current(p, 'stops'), card.calls - 2);
  assert(done(p, 'first-fare'));
  assert.equal(current(p, 'home'), 0);
  assert.equal(p.next.href, '#songs/119');
  const legacy = ticket({ code: '13P', detail: undefined, pattern: undefined });
  assert(done(inspect({ [dutySlot]: [legacy] }), 'stops'));
  const files = Array.from({ length: 30 }, (_, i) => ticket({ year: i + 1 }));
  files.push(ticket({ ticket: 'tour', stamps: 31, note: 'case', collected: 3 }));
  const long = inspect({ [dutySlot]: files });
  assert.equal(current(long, 'tour'), 0);
  assert.equal(current(long, 'post'), 0);
  assert(!done(inspect({ 'waypoint-relief-v1': card }), 'first-fare'));
});

test('Only actual passages and punched tour segments connect Pelagos to the song world', () => {
  const pending = ticket({ ticket: 'tide' });
  assert.equal(current(inspect({ [dutySlot]: [pending] }), 'crossing'), 0);
  const island = inspect({ [Sleeve.key]: album(31) });
  assert.equal(island.next.href, '#13P/tide');
  const tour = ticket({ ticket: 'tour', stamps: 0b00111, passage: 'future' });
  const wet = ticket({ year: 1, ticket: 'chance', passage: 'tide' });
  const sky = ticket({ year: 2, ticket: 'future', passage: 'future' });
  const p = inspect({ [dutySlot]: [tour, wet] });
  assert.equal(current(p, 'tour'), 4);
  assert.equal(p.next.href, '#songs/31');
  const complete = inspect({ [dutySlot]: [tour, wet, sky], [Sleeve.key]: album(31) });
  assert(done(complete, 'tour') && done(complete, 'crossing'));
  const bogus = inspect({ [dutySlot]: [
    ticket({ ticket: 'tour', stamps: 32 }), ticket({ year: 1, ticket: 'local', passage: 'tide' }),
  ] });
  assert.equal(current(bogus, 'tour'), 0);
});

test('An onboard clue and the Horseman’s deterministic errand both lead to the same unvisited side', () => {
  const chance = inspect({ [dutySlot]: [ticket({ note: 'case', collected: 1 })] });
  const pip = inspect({ [storySlot]: story(2, [0, 2, 3, 4, 8]) });
  for (const page of [chance, pip]) {
    assert.equal(page.next.id, 'post');
    assert.equal(sideFor(Number(page.next.href.split('/')[1])), sideFor(63));
  }
  const both = inspect({ [dutySlot]: [ticket({ note: 'invite', collected: 1 })], [Sleeve.key]: album(21) });
  assert(done(both, 'post'));
  assert.equal(link(inspect({ [Sleeve.key]: album(35) }), 'post'), '#aisle');
  assert(!current(inspect({ [dutySlot]: [ticket({ note: 'case', collected: 0 })] }), 'post'));
});

test('Old town saves are read without migration, inaccessible gifts and endings never count', () => {
  const legacy = story(1, [0, 1, 5]);
  const p = inspect({ 'waypoint-alderwick-v1': legacy });
  assert(done(p, 'market') && done(p, 'photograph'));
  assert.equal(current(p, 'transfers'), 1);
  const active = inspect({ 'waypoint-alderwick-v1': legacy, [storySlot]: story(0, [2]) });
  assert.equal(current(active, 'market'), 1);
  assert.equal(active.next.id, 'market');
  const noShortcut = inspect({ [storySlot]: story(3, [0, 0, 5, 9, 72], ['land', 'bridge']) });
  assert.equal(current(noShortcut, 'market'), 1);
  assert.equal(current(noShortcut, 'transfers'), 0);
  assert.equal(current(noShortcut, 'photograph'), 0);
  assert.equal(current(noShortcut, 'home'), 0);
  const incomplete = story(3, [0, 1, 3, 4, 6, 7, 9], ['bridge']);
  assert.equal(current(inspect({ [storySlot]: incomplete }), 'home'), 0);
  assert.equal(current(inspect({ [storySlot]: { ...incomplete, ends: ['roam'] } }), 'home'), 1);
});

test('Live sources replace stale disk state, including a real camera frame without exposing its data', () => {
  const stale = { [dutySlot]: [ticket()], [Sleeve.key]: album(119), [storySlot]: story(1, [0, 1, 5]) };
  const pass = new Passage(story(0, [2]));
  const sleeve = new Sleeve(cabinet());
  sleeve.watched(31);
  const shot = Object.freeze({
    id: '1734000000-333-1', created: 1734000000, route: '13P', minute: '21:51',
    subject: 'Private subject', detail: 'Window', negative: 'Color', jpeg: 'data:image/jpeg;base64,/9j/AQID',
  });
  const live = { album: sleeve, story: pass, duties: Object.freeze([]), photos: Object.freeze([shot]) };
  const before = JSON.stringify([pass.snapshot(), sleeve.visits, live.photos]);
  const p = inspect(stale, live);
  assert(!done(p, 'first-fare') && !done(p, 'marsh'));
  assert.equal(current(p, 'market'), 1);
  assert.equal(current(p, 'crossing'), 1);
  assert(done(p, 'photograph'));
  assert(!JSON.stringify(p).includes(shot.jpeg) && !JSON.stringify(p).includes(shot.subject));
  assert.equal(JSON.stringify([pass.snapshot(), sleeve.visits, live.photos]), before);
  const empty = inspect(stale, { ...live, photos: [{ ...shot, jpeg: 'broken' }] });
  assert(!done(empty, 'photograph'));
  assert.equal(link(empty, 'photograph'), '#13P/local');
  const temporary = readPassport({ ...live, storage: null });
  assert.equal(temporary.saved, false);
  assert.equal(temporary.completed, p.completed);
});

test('Scenery visits count once per real world and side, independently of listens, favourites and bookmarks', async () => {
  const a = album(119, 119, 117, 0, -1, '31', null, 999);
  const p = inspect({ [Sleeve.key]: { ...a, complete: [31], hearts: [68], bookmark: { number: 99 } } });
  assert.equal(current(p, 'sides'), 1);
  assert.equal(current(p, 'map'), 2);
  assert.equal(current(p, 'crossing'), 0);
  const [side, world] = ['sides', 'map'].map((id) => Number(link(p, id).split('/')[1]));
  assert.notEqual(sideFor(side), sideFor(119));
  assert(!a.visits.includes(world));
  assert.equal(sides.length, 12);
  const records = JSON.parse(await readFile(new URL('../src/album/list.json', import.meta.url), 'utf8'));
  assert.equal(runningOrder.length, new Set(runningOrder).size);
  assert.deepEqual(new Set(runningOrder), new Set(places.map((place) => place.number)));
  assert.deepEqual(new Set(runningOrder), new Set(records.map((song) => song.number)));
  assert.equal(milestone(p, 'map').target, records.length);
});

test('Denied and broken storage leave the other independently readable ledgers intact', () => {
  const denied = new Error('Private browsing');
  const storage = inspect({ [dutySlot]: denied, [storySlot]: '{', [Sleeve.key]: album(119) });
  assert(!storage.saved && done(storage, 'marsh'));
  const mixed = inspect({ [dutySlot]: [
    null, {}, ticket({ calls: 200 }), ticket({ missed: 1 }), ticket({ detail: [null] }),
    ticket({ pattern: 'request', detail: undefined }), ticket({ detail: undefined, seed: { toString: 0 } }),
  ], [Sleeve.key]: { v: 2, visits: runningOrder } });
  assert.equal(current(mixed, 'map'), 0);
  assert(!mixed.saved);
  assert.equal(mixed.completed, 0);
  assert.equal(current(mixed, 'stops'), 0);
  const before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  try {
    Object.defineProperty(globalThis, 'localStorage', { get() { throw denied; }, configurable: true });
    const blank = readPassport();
    assert.equal(blank.completed, 0);
    assert(!blank.saved);
    assertRoutes(blank);
  } finally {
    if (before) Object.defineProperty(globalThis, 'localStorage', before);
    else delete globalThis.localStorage;
  }
});

test('Following the proposed next action reaches every stamp without lucky events or any recordings', () => {
  const visits = [], duties = [], served = [], ends = [];
  let stage = 0;
  const plot = [0, 1, 'punch', 3, 5, 'punch', 6, 8, 'punch', 9, 'land'];
  const next = () => inspect({
    [Sleeve.key]: album(...visits), [storySlot]: story(stage, served, ends), [dutySlot]: duties,
  });
  for (let i = 0; i < runningOrder.length + 30; i++) {
    const p = next();
    assertRoutes(p);
    if (p.completed === p.milestones.length) {
      assert.equal(p.next.id, 'home');
      assert.equal(p.next.href, '#13M/local/limited');
      assert.equal(visits.length, runningOrder.length);
      return;
    }
    const href = p.next.href;
    if (href === '#aisle') {
      const step = plot.shift();
      assert.notEqual(step, undefined, 'No reachable story step left');
      if (step === 'punch') stage++;
      else if (typeof step === 'number') served.push(step);
      else ends.push(step);
    } else if (href.startsWith('#songs/')) {
      const n = Number(href.slice(7));
      assert(!visits.includes(n), 'Unnecessary repeat of world ' + n);
      visits.push(n);
    } else {
      const [code, choice, pattern = 'local'] = href.slice(1).split('/');
      duties.unshift(ticket({ code, pattern, year: 1 + i, ticket: choice,
        ...(choice === 'tour' ? { stamps: (1 << journeys.length) - 1 } : choice === 'tide' ? { passage: 'tide' } : {}),
      }));
    }
  }
  assert.fail('The route fell into a recommendation loop');
});

test('Earned prints survive the 30-duty window. The ledger never rewrites a save, even across tabs', () => {
  const store=new Map();
  const desk={getItem:k=>store.get(k)??null,setItem:(k,v)=>{assert(!store.has(k));store.set(k,v)}};
  const a=new Postmarks(desk), b=new Postmarks(desk);
  const blank=inspect({});
  assert.equal(a.collect(blank).completed,0);
  assert.equal(store.size,0);
  const fare=a.collect(inspect({[dutySlot]:[ticket()]}));
  assert(done(fare,'first-fare'));
  const meadow=b.collect(inspect({[Sleeve.key]:album(119)}));
  assert(done(meadow,'first-fare') && done(meadow,'marsh'));
  assertRoutes(meadow);
  const back=a.collect(blank);
  assertRoutes(back);
  assert(done(back,'marsh') && done(back,'first-fare'));
  assert.equal(new Postmarks(desk).collect(blank).completed,back.completed);
  for(const [k,v] of store){assert.match(k,/^waypoint-stamp-v1:[a-z-]+$/);assert.equal(v,'1')}
  assert.equal(store.size,back.completed);
  assert.equal(blank.completed,0);
});
test('Temporary, denied and unknown stamp stores neither leak to disk nor break printing',()=>{
  const fare=inspect({[dutySlot]:[ticket()]});
  const temp=cabinet();
  const justHere=new Postmarks(temp);
  assert(!justHere.collect(fare,true).saved);
  assert(done(justHere.collect(inspect({}),true),'first-fare'));
  assert.deepEqual(temp.writes,[]);
  assert(!new Postmarks(temp).collect(inspect({})).completed);
  for(const shelf of [null,{getItem(){throw Error()}},{getItem(){return null},setItem(){throw Error()}},
      {getItem(){return 'future'},setItem(){assert.fail()}}]){
    const p=new Postmarks(shelf);
    assert.equal(p.collect(inspect({})).completed,0);
    assert(!p.collect(fare).saved);
    const kept=p.collect(inspect({}));
    assert(done(kept,'first-fare'));
    assert(!kept.saved);
    assertRoutes(kept);
  }
});
