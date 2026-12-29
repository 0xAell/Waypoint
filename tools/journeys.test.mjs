import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { fieldBook, joinTrips, rideLink } from './journeys.mjs';
import { readCatalog, table, notes } from './catalog.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const { entries } = readCatalog();
const load = (filename) => JSON.parse(fs.readFileSync(new URL('../game/src/' + filename, import.meta.url), 'utf8'));
const routes = load('waypoint/routes.json');
const sets = load('album/sets.json');
test('The same number is never silently lent to another recording', () => {
  const src = routes[0];
  for (const property of ['artist', 'title', 'film', 'recording', 'languages', 'id']) {
    assert.throws(() => joinTrips(entries, [{ ...src, [property]: 'different' }]));
  }
  assert.throws(() => joinTrips(entries, [src, src]), /Duplicate/);
  assert.throws(() => joinTrips(entries, [{ ...src, number: 0 }]), /Unknown/);
  assert.throws(() => joinTrips(entries, [{ ...src, place: '<script>' }]), /Invalid/);
  assert.throws(() => joinTrips(entries, [{ ...src, seconds: -1 }]), /Invalid/);
});
test('Every commissioned stop has its own itinerary, public song and listening link', () => {
  const { linked, paper } = fieldBook(root, entries);
  assert.equal(linked.filter((e) => rideLink(e)).length, routes.length);
  assert.equal(linked.length, entries.length);
  assert.equal(paper, fs.readFileSync(new URL('../docs/journeys.md', import.meta.url), 'utf8'));
  const pages = [table(linked), notes(linked), paper];
  for (const route of routes) {
    const id = 'https://0xaell.github.io/Waypoint/#songs/' + route.number + ')';
    for (const page of pages) assert.equal(page.split(id).length, 2, route.place);
    assert.equal(paper.split('listening-notes.md#song-' + String(route.number).padStart(3, '0') + ')').length, 2);
  }
  for (const s of sets) assert.equal(paper.split('#ride/' + s.tracks.join('.') + ')').length, 2, s.name);
  const stripped = joinTrips(entries, []);
  assert(!stripped.some((entry) => rideLink(entry)));
});
