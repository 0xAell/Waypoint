// Rebuild with the release's Street Centerline extract from scripts/survey.mjs.
// This independent query covers more of the park to the west. No runtime requests.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const path = 'captures/survey/waters.geojson';
if (process.argv.includes('--download')) {
  const u = new URL('https://data.cityofnewyork.us/resource/pjs3-c3z5.geojson');
  u.searchParams.set(
    '$where',
    "intersects(the_geom, 'POLYGON ((-73.9774 40.76446, -73.9581 40.7903, -73.954 40.7879, -73.972 40.762, -73.9774 40.76446))')",
  );
  u.searchParams.set('$limit', '200');
  const res = await fetch(u);
  if (!res.ok) throw Error('NYC hydrography ' + res.status);
  const raw = await res.text();
  assert.ok(JSON.parse(raw).features?.length);
  await writeFile(path, raw);
}
const water = await readFile(path);
const roads = await readFile('captures/survey/roads.geojson');
for (const b of [water, roads]) console.log(createHash('sha256').update(b).digest('hex'));
const a = [-73.973016, 40.764287],
  b = [-73.955779, 40.787922];
const angle = Math.atan2((b[0] - a[0]) * 84420, (b[1] - a[1]) * 111050);
const c = Math.cos(angle),
  s = Math.sin(angle);
const local = ([lng, lat]) => {
  const e = (lng - a[0]) * 84420,
    n = (lat - a[1]) * 111050;
  return [Math.round(10 * (e * c - n * s)), Math.round(10 * (-n * c - e * s))];
};
const waters = {};
for (const { properties, geometry } of JSON.parse(water).features) {
  const ring = geometry.coordinates[0][0].slice(0, -1).map(local);
  const key =
    properties.name === 'RESERVOIR'
      ? 'reservoir'
      : properties.name === 'BOAT BASIN'
        ? 'basin'
        : ring.some(([x, z]) => x < -1750 && z > -2000 && z < 0)
          ? 'pond'
          : '';
  if (!key) continue;
  assert.ok(!waters[key], key);
  waters[key] = ring
    .filter(([x, z], i) => {
      const [a, b] = ring[(i + ring.length - 1) % ring.length];
      return x !== a || z !== b;
    })
    .flat();
}
assert.deepEqual(Object.keys(waters).sort(), ['basin', 'pond', 'reservoir']);
const trails = [];
for (const { properties, geometry } of JSON.parse(roads).features) {
  const name = properties.stname_label;
  if (
    !/^(EAST DR|E MEADOW PATH|BRIDLE PATH|RESERVOIR LOOP|CENTRAL PARK PATH|HALLETT NATURE SANCTUARY PATH|TERRACE DR|CENTRAL PARK ENTRANCE E 60 ST)$/.test(
      name,
    )
  )
    continue;
  for (const path of geometry.coordinates) {
    const coords = path.map(local);
    if (!coords.some(([x, z]) => x > -2800 && z > -32200)) continue;
    trails.push([name, ...coords.flat()]);
  }
}
assert.ok(trails.length >= 12);
trails.sort((a, b) => a[2] - b[2] || a[1] - b[1]);
await mkdir('src/park', { recursive: true });
await writeFile('src/park/survey.json', JSON.stringify({ waters, trails }) + '\n');
console.log(trails.length, 'centreline segments and three shorelines');
