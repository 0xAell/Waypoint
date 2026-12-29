import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';
const vite = await createServer({
  configFile: false,
  appType: 'custom',
  logLevel: 'error',
  server: { watch: null, hmr: false, ws: false, middlewareMode: true },
  optimizeDeps: { noDiscovery: true },
});
after(() => vite.close());
const get = (name) => vite.ssrLoadModule('/src/' + name + '.ts');
const { passengerRequest, pickRequest, piles } = await get('waypoint/requests');
const { default: routes } = await vite.ssrLoadModule('/src/waypoint/routes.json');
const { services, alignment } = await get('manhattan/line');
const { manifest, run } = await get('manhattan/schedule');
const { ShiftNotes } = await get('manhattan/notes');
const { ticket } = await get('voyage/events');
const minutes = new Map(routes.map((r) => [r.number, r.seconds]));
const seconds = (n) => minutes.get(n),
  ready = (n) => minutes.has(n);
test('Each of the 29 guests gets a weather, a queue position and a chance to board', () => {
  const seen = new Set();
  for (let sky = 0; sky < 4; sky++) {
    for (let seed = 1; seed < 501; seed++) {
      const q = { sky, seed, notes: { kind: 'quiet' }, voyage: { choice: 'chance', plan: { kind: null } } };
      const offer = passengerRequest(q);
      assert.deepEqual(passengerRequest(q), offer);
      if (!offer) continue;
      assert.ok([1, 2].includes(offer.call));
      assert.deepEqual(new Set(offer.rank), new Set(piles[sky]));
      const n = pickRequest(offer, 900, [], seconds, ready);
      seen.add(n);
      assert.equal(n, offer.rank[0]);
      assert.equal(pickRequest(offer, 900, [n], seconds, ready), offer.rank[1]);
      assert.equal(
        pickRequest(offer, 900, [], seconds, (x) => x !== n),
        offer.rank[1],
      );
    }
  }
  assert.equal(seen.size, 29);
  assert.deepEqual(seen, new Set(routes.filter((r) => r.visitor).map((r) => r.number)));
});
test('One request at most, full record fits, no interruption to another story or duty', () => {
  const q = { sky: 1, seed: 1, notes: { kind: 'quiet' }, voyage: { choice: 'chance', plan: { kind: null } } };
  while (!passengerRequest(q) && q.seed < 200) q.seed++;
  const offer = passengerRequest(q);
  assert.ok(offer);
  for (const block of [
    { rest: true },
    { slot: 0 },
    { connection: {} },
    { sky: -1 },
    { notes: { kind: 'case' } },
    { notes: { kind: 'invite' } },
    { voyage: { choice: 'local', plan: { kind: null } } },
    { voyage: { choice: 'chance', plan: { kind: 'tide' } } },
  ])
    assert.equal(passengerRequest({ ...q, ...block }), undefined);
  for (const time of [0, Number.NaN, 80, 110, Infinity])
    assert.equal(pickRequest(offer, time, [], seconds, ready), undefined);
  assert.equal(pickRequest(offer, 120, [], seconds, ready), 82);
  for (const length of [NaN, Infinity, 0, -200, 500])
    assert.equal(
      pickRequest(offer, 500, [], () => length, ready),
      undefined,
    );
  assert.equal(
    pickRequest(offer, 500, [], seconds, () => false),
    undefined,
  );
});
test('Eligible city requests stay occasional on all three lines with the actual timetable', () => {
  const all = new Set();
  for (const line of services) {
    const track = alignment(line);
    let heard = 0,
      first;
    for (let seed = 1; seed <= 2400; seed++) {
      const sky = seed % 4;
      const bookings = manifest(line, seed, 0);
      const notes = new ShiftNotes(line, bookings, seed, false);
      const plan = ticket('chance', seed, line.calls.length);
      const offer = passengerRequest({ seed, sky, notes, voyage: { choice: 'chance', plan } });
      if (!offer) continue;
      assert.equal(plan.kind, null);
      assert.equal(notes.kind, 'quiet');
      const schedule = run(line, track, bookings, sky);
      const call = bookings.find((b) => b.from >= offer.call && b.from <= 3)?.from;
      if (call === undefined) continue;
      const remaining = schedule.at(-1).due - schedule[call].due;
      const song = pickRequest(offer, remaining, [], seconds, ready);
      if (song !== undefined) {
        first ??= { seed, sky, call, song };
        assert.ok(seconds(song) + 37 <= remaining * 0.88);
        all.add(song);
        heard++;
      }
    }
    console.log(line.code, heard, 'requests / 2400 fresh starts', first);
    assert.ok(heard > 28 && heard < 270);
  }
  assert.equal(all.size, 29);
});
