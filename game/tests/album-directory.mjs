import assert from 'node:assert/strict';
import fs from 'node:fs';
import { lookupByFilename, searchable, discover, clockText, albumNumber } from '../src/album/directory.ts';

const catalog = JSON.parse(fs.readFileSync('src/album/list.json', 'utf8'));
assert.equal(catalog.length, 89);
assert.equal(new Set(catalog.map((x) => x.id)).size, catalog.length);
assert.equal(new Set(catalog.map((x) => x.artist)).size > 25, true);
for (const [i, s] of catalog.entries()) {
  assert(s.number > (catalog[i - 1]?.number ?? 0));
  assert.match(s.id, /^[a-z][a-z0-9-]+$/);
  assert.ok(s.title.length > 0 && s.titleEn.length > 0 && s.artist.length > 0);
  assert.equal(lookupByFilename(catalog, s.id + '.m4a')?.id, s.id);
  assert.equal(lookupByFilename(catalog, albumNumber(s.number) + '.FLAC')?.id, s.id);
  assert.equal(lookupByFilename(catalog, albumNumber(s.number) + ' - ' + s.id + '.wav')?.id, s.id);
}
assert.equal(lookupByFilename(catalog, 'song.m4a'), null);
assert.equal(lookupByFilename(catalog, 'track 02.m4a'), null);
assert.equal(lookupByFilename(catalog, '014 - life-letters.m4a'), null, 'contradictory labels are not guesses');
assert.equal(lookupByFilename(catalog, 'Banshee.mp3'), null);
assert.equal(lookupByFilename(catalog, 'Green Apelsin - Северный ветер.m4a')?.number, 102);
assert.equal(lookupByFilename(catalog, 'НЕ ПОГАСНУ.flac')?.number, 119);
assert.equal(lookupByFilename(catalog, '500.mp3')?.number, 87);
assert.equal(lookupByFilename(catalog, '../evil.m4a'), null);
assert.equal(lookupByFilename(catalog, '01.wav'), null);
assert.equal(searchable('Ёж · 夜 el TESORO / nº'), 'еж 夜 el tesoro no');
assert.equal(discover(catalog, '#119')[0].id, 'ne-pogasnu');
assert.equal(
  discover(catalog, 'lampabikt').some((x) => x.id === 'pust-vse-gorit' && x.number === 120),
  true,
);
assert.equal(discover(catalog, '#121').length, 0);
assert.equal(discover(catalog, 'pogasnu')[0].number, 119);
assert.equal(discover(catalog, 'солнце Green').length, 1);
assert.equal(clockText(62.991), '1:02');
assert.equal(clockText(NaN), '0:00');
assert.equal(clockText(60 * 78 + 4), '1:18:04');
console.log('89 stable numbers · original spellings · bilingual search · collision-safe local matching');
