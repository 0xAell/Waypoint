import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
import assert from 'node:assert/strict';

// Reuse the exact release JS, CSS, embedded licenses and voice recordings.
// Nothing from the development server or the working directory is bundled.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');
const read = (name) => readFileSync(resolve(dist, name));
const names = (dir) => readdirSync(resolve(dist, dir)).sort();
const pack = (name) => read(name).toString('base64');
const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
let html = read('index.html').toString();
// The standalone file doesn't fetch icons or install a site when run from disk.
html = html
  .replace(/<link rel="manifest"[^>]*>/, '')
  .replace(/<link rel="apple-touch-icon"[^>]*>/, '')
  .replace('href="./waypoint-192.png"', 'href="data:image/png;base64,' + pack('waypoint-192.png') + '"');
for (const file of ['preview.jpg', 'upright.jpg', 'tablet.jpg']) {
  const src = html.match(/"\.\/[a-z]+\.jpg(?:\?[^"]+)?"/g)?.find((name) => name.startsWith('"./' + file));
  assert(src, 'Missing cover for ' + file);
  html = html.replace(src, '"data:image/jpeg;base64,' + pack(file) + '"');
}
assert(html.includes('data-clouds src="./cumulus.png"'), 'Missing weather texture');
html = html.replace(
  'data-clouds src="./cumulus.png"',
  'data-clouds src="data:image/png;base64,' + pack('cumulus.png') + '"',
);
for (const [role, file] of Object.entries({
  stamps: 'stamps.webp',
  school: 'school.webp',
  gifts: 'gifts.webp',
  break: 'tea.webp',
  dawn: 'dawn.webp',
  riders: 'riders.webp',
})) {
  const plain = `data-${role} src="./${file}"`;
  assert(html.includes(plain), 'Missing illustration for ' + role);
  html = html.replace(plain, `data-${role} src="data:image/webp;base64,${pack(file)}"`);
}
const script = /<script type="module"[^>]* src="\.\/(assets\/[\w.-]+\.js)"><\/script>/;
const style = /<link rel="stylesheet"[^>]* href="\.\/(assets\/[\w.-]+\.css)"\s*\/?>/;
assert.equal(names('assets').filter((n) => n.endsWith('.js')).length, 1, 'Bundle must be self contained');
assert(script.test(html) && style.test(html), 'Check new Vite output before packing');
html = html.replace(script, (_, file) => {
  // The web build fetches only the route prints the reader opens. In a
  // portable game, replace those exact Vite URLs with the same local bytes.
  const bundled = new Set();
  const code = read(file).toString();
  // An inlined raw catalogue at each call site adds over a megabyte.
  const { tracks } = JSON.parse(readFileSync(resolve(root, 'src/waypoint/performances.json'), 'utf8'));
  for (const { checksum } of tracks) {
    const first = code.indexOf(checksum);
    assert(first >= 0 && first === code.lastIndexOf(checksum), 'Expected one copy of each recording entry');
  }
  const body = code
    .replace(/new URL\(([`"'])(?:\.\/)?([\w.-]+\.(?:webp|jpg))\1,\s*import\.meta\.url\)\.href/g, (_, quote, name) => {
      bundled.add(name);
      return JSON.stringify('data:image/'+(name.endsWith('.jpg')?'jpeg':'webp')+';base64,' + pack('assets/' + name));
    })
    .replace(/<\/script/gi, '<\\/script');
  const photos = names('assets').filter((n) => /\.(webp|jpg)$/.test(n));
  assert.equal(photos.length, 21, 'Expected twelve departure prints, eight commemorative photos and one fallback cover');
  assert.deepEqual([...bundled].sort(), photos, 'Check the new Vite URL format before packing');
  return '<script type="module">' + body + '</script>';
});
html = html.replace(style, (_, file) => {
  const css = read(file)
    .toString()
    .replace(
      /url\(["']?\.\/([\w.-]+\.(woff2?))["']?\)/g,
      (_, name, format) => 'url(data:font/' + format + ';base64,' + pack('assets/' + name) + ')',
    );
  assert(!css.includes('url(./'), 'Unpacked font or image');
  return '<style>' + css + '</style>';
});
const sounds = names('sound').filter((name) => /^[a-z]+\.mp3$/.test(name));
assert(sounds.length >= 25, 'Incomplete soundtrack');
for(const name of ['vera','leon','june','kit','inez','frank']){
  assert(sounds.includes(name+'.mp3'),'Missing passenger reel for '+name)
}
const reels = sounds.map(
  (name) =>
    '<script type="application/octet-stream" id="waypoint-mp3-' +
    name.slice(0, -4) +
    '">' +
    pack('sound/' + name) +
    '</script>',
);
const baseOnly = process.argv.includes('--base-only');
// Keep the large album outside the startup document. Only the selected side
// is read from disk. All bytes come from the same checked distribution as the site.
const embedded = [];
const embed = (id, name) => {
  embedded.push('<script type="application/octet-stream" id="waypoint-' + id + '">' + pack(name) + '</script>');
};
if (!baseOnly) {
  const { tracks } = JSON.parse(readFileSync(resolve(root, 'src/waypoint/performances.json'), 'utf8'));
  assert.equal(tracks.length, 89);
  const folder = resolve(root, 'offline', 'Records');
  mkdirSync(folder, { recursive: true });
  for (const {number} of tracks) {
    const key = String(number).padStart(3,'0');
    assert(/^\d{3}$/.test(key));
    writeFileSync(resolve(folder, key + '.js'), 'document.currentScript.bytes="' + pack('pressings/' + key + '.mp3') + '";\n');
  }
  const routes = JSON.parse(readFileSync(resolve(root, 'src/waypoint/routes.json'), 'utf8'));
  const score = JSON.parse(readFileSync(resolve(root, 'src/waypoint/score.json'), 'utf8'));
  for (const {name} of score) {
    assert(/^[a-z]+$/.test(name));
    embed('music-' + name, 'orchestra/' + name + '.mp3');
  }
  for (const {number,visitor} of routes) {
    const key = String(number).padStart(3, '0');
    assert(/^[0-9]{3}$/.test(key));
    for (const section of visitor ? ['Views','Street','Visitors','Keepsakes'] : ['Views','Street']) {
      embed(section + '-' + key, section + '/' + key + '.webp');
    }
  }
}
const notices = names('licenses')
  .filter((f) => f.endsWith('.txt'))
  .map((name) => '<pre>' + escape(read('licenses/' + name).toString()) + '</pre>');
assert(notices.length >= 3);
html = html.replace(
  '</body>',
  () => reels.join('\n') + '\n<template id="third-party-notices">' + notices.join('\n') + '</template>\n</body>',
);
assert(!html.includes('src="./assets/') && !html.includes('href="./assets/'));
mkdirSync(resolve(root, 'offline'), { recursive: true });
const filename = baseOnly ? 'Base.html' : 'Waypoint.html';
const end = html.lastIndexOf('</body>');
assert(end > 0);
writeFileSync(resolve(root, 'offline', filename), Buffer.concat([
  Buffer.from(html.slice(0, end)), ...embedded.map(frame => Buffer.from(frame+'\n','ascii')), Buffer.from(html.slice(end)),
]));
console.log(
  'Offline game · offline/'+filename+' · ' +
    ((Buffer.byteLength(html)+embedded.reduce((n,s)=>n+s.length+1,0)) / 1e6).toFixed(2) +
    ' MB · ' +
    sounds.length +
    ' reels',
);
