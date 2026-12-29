// Distant West Side and Midtown silhouettes. Like scripts/survey.mjs,
// take the local metre frame at E 59 St with Fifth pointing north.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const a = [-73.973016, 40.764287],
  b = [-73.955779, 40.787922];
const angle = Math.atan2((b[0] - a[0]) * 84420, (b[1] - a[1]) * 111050);
const c = Math.cos(angle),
  s = Math.sin(angle);
const lonlat = ([x, z]) =>
  [(a[0] + (x * c - z * s) / 84420).toFixed(7), (a[1] - (x * s + z * c) / 111050).toFixed(7)].join(' ');
const local = ([lon, lat]) => {
  const x = (lon - a[0]) * 84420,
    z = (lat - a[1]) * 111050;
  return [x * c - z * s, -z * c - x * s];
};
const domain = [
  [-1160, -3550],
  [-775, -3550],
  [-775, 4],
  [442, 4],
  [442, 830],
  [-1160, 830],
  [-1160, -3550],
];
const file = 'captures/survey/skyline.geojson';
if (process.argv.includes('--download')) {
  const url = new URL('https://data.cityofnewyork.us/resource/5zhs-2jue.geojson');
  url.searchParams.set('$select', 'the_geom,height_roof,ground_elevation,construction_year');
  url.searchParams.set('$where', `intersects(the_geom, 'POLYGON ((${domain.map(lonlat).join(', ')}))')`);
  url.searchParams.set('$limit', '25000');
  const res = await fetch(url);
  if (!res.ok) throw Error(await res.text());
  const body = await res.text();
  assert.ok(JSON.parse(body).features.length);
  await writeFile(file, body);
}
const raw = await readFile(file);
const features = JSON.parse(raw).features;
console.log(features.length, createHash('sha256').update(raw).digest('hex'));
assert.ok(features.length < 25000);
const skyline = [];
for (const { properties, geometry } of features) {
  const h = Math.round(0.3048 * Number(properties.height_roof));
  if (!h || h < 26) continue;
  for (const [polygon] of geometry.coordinates) {
    const pts = polygon.map(local);
    const xs = pts.map((p) => p[0]),
      zs = pts.map((p) => p[1]);
    const x0 = Math.min(...xs),
      x1 = Math.max(...xs),
      z0 = Math.min(...zs),
      z1 = Math.max(...zs);
    if (x1 > -160 && x0 < 331 && z0 < 173) continue;
    if (z1 < 0 && x1 > -751) continue;
    const high = Math.max(4, Math.round(0.3048 * Number(properties.ground_elevation)) || 17);
    skyline.push([
      Math.round((x0 + x1) / 2),
      Math.round((z0 + z1) / 2),
      Math.round(x1 - x0),
      Math.round(z1 - z0),
      high,
      h,
      Number(properties.construction_year) || 0,
    ]);
  }
}
skyline.sort((a, b) => b[5] - a[5] || a[1] - b[1] || a[0] - b[0]);
console.log(skyline.length, 'distant towers', skyline.slice(0, 6));
console.log('west', skyline.filter(([x, z]) => x < -715 && z < -500).slice(0, 6));
await writeFile('src/park/skyline.json', JSON.stringify(skyline) + '\n');
