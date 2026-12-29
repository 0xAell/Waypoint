// One ticket buys a whole set. Each set should introduce at least two
// passengers. Every diary entry and photograph must belong to its rider.
import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import { serveTests } from './album-server.mjs';
const read = (path) => readFile(path, 'utf8');
const data = async (path) => JSON.parse(await read(path));
const sets = await data('src/album/sets.json');
const titles = await data('src/album/list.json');
const shots = await data('scripts/album/visitor-lenses.json');
const notes = await data('scripts/album/guide/notes.json');
const tickets = await data('src/album/tickets/notes.json');
const castBook = (await read('docs/album-travelers.md')).split('\n');
const stops = new Set(titles.map((t) => t.number));
const guests = new Map();
for (const row of castBook) {
  const match = row.match(/^\| (\d+) · ([^|]+) \| ([^|]+) \| (.+) \|$/);
  if (!match || !stops.has(+match[1])) continue;
  assert(!guests.has(+match[1]), 'Double booking in the guide');
  guests.set(+match[1], match[3]);
}
await serveTests(async (load) => {
  const { cast } = await load('travelers/cast');
  const { reprises } = await load('saloon/inserts');
  assert.equal(sets.length, 12);
  const counts = sets.map(({ tracks }) => tracks.filter((n) => cast.has(n)).length);
  const empty = sets.filter((_, i) => counts[i] < 2);
  assert.deepEqual(
    empty.map((s) => s.name),
    [],
    'Fewer than two visitors',
  );
  assert.equal(cast.size, 29);
  assert.equal(
    counts.reduce((a, b) => a + b, 0),
    cast.size,
  );
  assert.deepEqual([...guests.keys()], [...cast.keys()]);
  assert.equal(new Set(guests.values()).size, cast.size);
  assert.deepEqual(
    [...stops].filter((n) => shots[n]),
    [...cast.keys()],
  );
  for (const [n, part] of cast) {
    assert.equal(part.name, guests.get(n), 'Mislabeled portrait for #' + n);
    const [t, wide, detail] = shots[n];
    assert(wide && detail && t > 0 && reprises[n]?.every((x) => x > t));
    assert(notes[n] && /\d:\d\d/.test(notes[n]), 'Missing timestamp for #' + n);
  }
  for (const n of [65, 88, 107]) {
    const [first] = cast.get(n).name.split(' ');
    for (const entry of [tickets[n], notes[n]]) assert(entry.includes(first), first + ' missing in ' + entry);
    assert(reprises[n].length > 0, 'A second chance after late boarding');
  }
  console.log('Passengers per listening set', counts.join(' / '));
});
