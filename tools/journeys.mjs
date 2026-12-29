import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const station = 'https://0xaell.github.io/Waypoint/';
const clock = (duration) => Math.floor(duration / 60) + ':' + String(Math.floor(duration) % 60).padStart(2, '0');
const number = (n) => String(n).padStart(3, '0');
const neutral = (s) => s.replace(/[&<>\\|*_`\[\]~]/g, (c) => '&#' + c.charCodeAt(0) + ';');
const game = (fragment, label) => '[' + neutral(label) + '](' + station + '#' + fragment + ')';

export const rideLink = (e) => (e.place ? game('songs/' + e.number, 'Ride to ' + e.place) : '');

/** Connect a film by both its stable number and its file id. A new
 * catalogue entry never acquires an unrelated ride by position. */
export function joinTrips(entries, routes) {
  const byNumber = new Map(entries.map((x) => [x.number, x]));
  const byRide = new Map();
  for (const route of routes) {
    const e = byNumber.get(route.number);
    const id = number(route.number);
    assert.ok(e && e.file === route.id + '.json', 'Unknown destination ' + id);
    assert.equal(route.title, e.title, 'Changed title ' + id);
    assert.equal(route.artist, e.artist, 'Different artist ' + id);
    assert.deepEqual(route.languages, e.languages, 'Languages changed ' + id);
    assert.equal(route.film, e.youtube || undefined, 'Film changed ' + id);
    assert.equal(route.recording, e.recording || undefined, 'Recording changed ' + id);
    assert(!byRide.has(route.number), 'Duplicate destination ' + id);
    assert(
      typeof route.place === 'string' &&
        route.place.trim().length > 0 &&
        route.place.length < 75 &&
        !/[\r\n<>]/.test(route.place),
      'Invalid journey title ' + id,
    );
    assert(Number.isFinite(route.seconds) && route.seconds > 0, 'Invalid duration ' + id);
    byRide.set(route.number, route);
  }
  return entries.map((e) => (byRide.has(e.number) ? { ...e, place: byRide.get(e.number).place } : e));
}

export function fieldBook(directory, entries) {
  const read = (name) => JSON.parse(fs.readFileSync(path.join(directory, 'game', name), 'utf8'));
  if (!fs.existsSync(path.join(directory, 'game/src/waypoint/routes.json'))) return { linked: entries };
  const routes = read('src/waypoint/routes.json');
  const sets = read('src/album/sets.json');
  const score = new Map(read('src/waypoint/score.json').map((p) => [p.name, p.title]));
  const details = read('scripts/album/guide/notes.json');
  const linked = joinTrips(entries, routes);
  const order = sets.flatMap((side) => side.tracks);
  assert.deepEqual(
    order,
    routes.map((r) => r.number),
    'Changed running order',
  );
  const rows = new Map(routes.map((r) => [r.number, r]));
  const book = [
    '# Songs Between Stops',
    '',
    'Evelyn Price draws the route in blue pencil. Her passengers keep adding stops. Pick a destination below, or choose a whole set and sit beside the window. Mr. March knows the turns.',
    '',
    game('trips', 'Plan by time') +
      ' · ' +
      game('passport', 'My passport') +
      ' · [Six short rides](../game/docs/letters-from-the-road.md) · [All films](../README.md#watch-the-films)',
    '',
    'Download the [Line 13 wall map](Line-13.pdf) and open it in a PDF reader. Each photograph takes you to its stop. A red dot marks a guest, and the set names on the left start a whole ride.',
    '',
    '## Timetable',
    '',
    'A set includes 18 seconds of Manhattan traffic between stops. Allow a little extra time to board. The music comes from twelve original pieces, arranged to fit each road. English letters appear in the cab and on the passenger screens. The listening notes link to the songs and films that inspired the journeys.',
    '',
    '| Set | Stops | Ride time | First view |',
    '| --- | ---: | ---: | --- |',
  ];
  for (const [i, s] of sets.entries()) {
    const seconds = s.tracks.reduce((sum, n) => sum + rows.get(n).seconds, 18 * (s.tracks.length - 1));
    book.push(
      '| [' +
        neutral(s.name) +
        '](#set-' +
        (i + 1) +
        ') | ' +
        s.tracks.length +
        ' | ' +
        clock(seconds) +
        ' | ' +
        neutral(s.description) +
        ' |',
    );
  }
  for (const [i, s] of sets.entries()) {
    const items = s.tracks.map((n) => rows.get(n));
    const tip = items.find((r) => r.visitor && details[r.number]);
    book.push(
      '',
      '<a name="set-' + (i + 1) + '"></a>',
      '',
      '## ' + (i + 1) + ' · ' + neutral(s.name),
      '',
      game('ride/' + s.tracks.join('.'), 'Take this ride') + ' · [Timetable](#timetable)',
      '',
    );
    if (tip) book.push('**From the window at ' + neutral(tip.place) + '**', '', neutral(details[tip.number]), '');
    book.push('| Destination | Time | Music on board | Film and recording notes |', '| --- | ---: | --- | --- |');
    for (const r of items) {
      const n = number(r.number);
      const pieces = r.music.map((m) => {
        assert.ok(score.has(m.piece));
        return neutral(score.get(m.piece));
      });
      book.push(
        '| ' +
          game('songs/' + r.number, n + ' · ' + r.place) +
          ' | ' +
          clock(r.seconds) +
          ' | ' +
          pieces.join(' · ') +
          ' | [' +
          neutral(r.artist) +
          ' — ' +
          neutral(r.title) +
          '](listening-notes.md#song-' +
          n +
          ') |',
      );
    }
  }
  book.push('', '[Back to the timetable](#timetable) · [Play Waypoint](' + station + ')', '');
  return { linked, paper: book.join('\n') };
}
