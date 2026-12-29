// Letters from the road. These checks need only Node and the public game files.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = name => readFileSync(new URL('../src/album/' + name + '.json', import.meta.url), 'utf8');
const catalog = JSON.parse(read('list'));
const sets = JSON.parse(read('sets'));
const raw = read('letters');
const letters = JSON.parse(raw);
const keys = Object.keys(letters);
const sorted = numbers => numbers.map(String).sort((a, b) => Number(a) - Number(b));

assert.equal(keys.length, 89);
assert.equal(sets.length, 12);
assert.deepEqual(keys, sorted(catalog.map(track => track.number)), 'Letter coverage differs from the catalog');
assert.deepEqual(keys, sorted(sets.flatMap(set => set.tracks)), 'Each letter needs one place in the sets');
// JSON.parse keeps the last occurrence of a repeated key.
assert.equal([...raw.matchAll(/"[^"]+"\s*:/g)].length, keys.length, 'Duplicate letter key');

const seen = new Map();
let longest = 0;
for (const id of keys) {
  assert.match(id, /^[1-9]\d*$/);
  const lines = letters[id];
  assert(Array.isArray(lines) && lines.length >= 6 && lines.length <= 8, '#' + id + ' needs 6–8 lines');
  const story = lines.join(' ');
  assert.match(story, /\b(I|me|my|we|us|our)\b/i, '#' + id + ' needs a narrator');
  assert.match(story, /\b(you|your|yours|yourself)\b/i, '#' + id + ' needs an addressee');
  for (const [i, line] of lines.entries()) {
    const label = '#' + id + ' line ' + (i + 1);
    assert.equal(typeof line, 'string', label);
    assert(line.length <= 68, label + ' exceeds 68 characters');
    assert.match(line, /^[A-Z][a-zA-Z ,'-]*[a-zA-Z'][.?!]$/, label + ' must be one plain sentence');
    assert.doesNotMatch(line, / {2}| ,|,(?! )/, label + ' has incorrect spacing');
    const key = line.toLowerCase().replace(/[^a-z ]/g, '');
    assert(!seen.has(key), label + ' repeats ' + seen.get(key));
    seen.set(key, label);
    longest = Math.max(longest, line.length);
  }
}

// The trip planner totals the full clock, including Manhattan, then
// displays whole seconds. Rounding individual stops can move the arrival.
const file = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const plans = JSON.parse(file('src/waypoint/itineraries.json'));
const routes = JSON.parse(file('src/waypoint/routes.json'));
const places = new Map(routes.map(route => [route.number, route]));
const guide = file('docs/letters-from-the-road.md');
const chapters = guide.split(/^## /m).slice(1);
assert.deepEqual(keys, sorted(routes.map(route => route.number)), 'Letter coverage differs from the road map');
assert(plans.length >= 4 && plans.length <= 6);
assert.deepEqual(plans[0].stops, [82, 68, 119], 'The first ride must match the departure board');
assert.equal(chapters.length, plans.length);
assert.equal(new Set(plans.map(p => p.title)).size, plans.length);
for (const [i, { title, blurb, stops }] of plans.entries()) {
  assert(title.trim() && blurb.trim(), 'Empty trip description');
  assert(stops.length >= 2 && stops.length <= 4 && new Set(stops).size === stops.length, title);
  assert(stops.every(n => Number.isInteger(n) && places.has(n)), title + ' has an unknown stop');
  const trip = stops.map(n => places.get(n));
  const seconds = Math.floor(trip.reduce((sum, r) => sum + r.seconds, 0) + 18 * (trip.length - 1));
  const time = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  const url = 'https://0xaell.github.io/Waypoint/#ride/' + stops.join('.');
  const [heading, route] = chapters[i].split('\n\n');
  assert.equal(heading, '[' + title + '](' + url + ') · ' + time, title + ' trip link or runtime');
  assert.equal(route, trip.map(r => r.place).join(' → '), title + ' stop order');
}

console.log('Letters from the road · %d sets · %d letters · %d unique lines · max %d characters · %d trips',
  sets.length, keys.length, seen.size, longest, plans.length);
