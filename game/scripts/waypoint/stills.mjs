// File the original story and avenue stills. The live first frame and walk
// gallery are a separate shoot. Do not replace them with the old station.
// Pass the directories from shoot.mjs stills, shoot.mjs details and manhattan.mjs, in order.
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const [stills, details, city] = process.argv.slice(2);
assert(city, 'Expected three capture directories: stills, details, avenues');
const characters = new Set(['tock-scarf', 'ducklings', 'keepsake', 'porters', 'baker', 'sorting', 'crash-test']);
const variants = {
  letter: 'card',
  market: 'stroll',
  'night-reader': 'story',
  'central-station': 'preview',
  workbench: 'clocks',
  'stepping-down': 'station',
  timetable: 'paper',
};
const prints = {
  'public/manhattan.jpg': [city, 'rotunda'],
  'public/watch/poster.jpg': [stills, 'title'],
  'public/cab/poster.jpg': [city, 'dusk'],
};
const walk = new Set([
  'rear-aisle', 'cabinet', 'jukebox', 'lending-desk', 'lending-files', 'night-tea', 'lantern-arcade',
  'clock', 'line-13-return', 'driver-panel', 'winter-stop',
]);
for (const file of (await readdir('docs/media')).filter((f) => f.endsWith('.jpg')).sort()) {
  const name = file.slice(0, -4);
  if (walk.has(name)) continue;
  prints['docs/media/' + file] = name.startsWith('manhattan-')
    ? [city, name.slice(10)]
    : [characters.has(name) ? details : stills, variants[name] || name];
}
// Catch stale or incomplete shoots before changing any files.
const ready = [];
for (const [target, [root, title]] of Object.entries(prints)) {
  const src = join(root, title + '.jpg');
  const buffer = await readFile(src);
  assert(
    buffer.length > 10000 && buffer.readUInt16BE() === 0xffd8 && buffer.readUInt16BE(buffer.length - 2) === 0xffd9,
    src,
  );
  ready.push([target, buffer]);
}
for (const [dest, content] of ready) await writeFile(dest, content);
console.log('Filed', ready.length, 'stills');
