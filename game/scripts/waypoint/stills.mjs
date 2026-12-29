// File a matching set of publicity stills and three first-frame crops.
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
  'public/preview.jpg': [stills, 'preview'],
  'public/upright.jpg': [stills, 'cover960'],
  'public/tablet.jpg': [stills, 'cover1200'],
  'public/manhattan.jpg': [city, 'rotunda'],
  'public/watch/poster.jpg': [stills, 'title'],
  'public/cab/poster.jpg': [city, 'dusk'],
};
for (const file of (await readdir('docs/media')).filter((f) => f.endsWith('.jpg')).sort()) {
  const name = file.slice(0, -4);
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
