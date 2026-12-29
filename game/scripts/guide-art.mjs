// Set the print plates directly from the live route and Night 1 roster.
// There are no player stats or authored save data in the book.
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { quietPage } from '../tests/quiet.mjs';
const output = 'captures/guide';
await mkdir(output, { recursive: true });
const server = await createServer({
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 0, strictPort: true, open: false, hmr: false, watch: null },
});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({
    headless: true,
    args: ['--mute-audio', '--enable-gpu', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.addInitScript(quietPage);
  await page.goto(server.resolvedUrls.local[0] + '?manual', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.waypoint), undefined, { timeout: 70000 });
  const { plates, stops, km } = await page.evaluate(async () => {
    const g = waypoint.game;
    const [{ map }, { printBlock }, { runningCard }, { bookings }, { STOPS }] = await Promise.all([
      import('/src/ui/turnsheet.ts'),
      import('/src/ui/printBlocks.ts'),
      import('/src/ui/runningCard.ts'),
      import('/src/passengers/roster.ts'),
      import('/src/world/route.ts'),
    ]);
    const portrait = document.querySelector('img[data-riders]');
    portrait.loading = 'eager';
    const mono = '600 32px "Overpass Mono"';
    await Promise.all([
      portrait.decode(),
      document.fonts.load(mono),
      document.fonts.load('640 14px "Atkinson Next"'),
      document.fonts.load('670 36px Fraunces'),
    ]);
    await document.fonts.ready;
    const plates = { 'duty-01.jpg': runningCard(1, bookings(1), g.profile) };
    const container = document.createElement('section');
    container.innerHTML = map(g, false);
    const svg = container.querySelector('.route-map');
    const { width, height } = svg.viewBox.baseVal;
    svg.setAttribute('width', width * 2);
    svg.setAttribute('height', height * 2);
    const illustration = new Image();
    illustration.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.outerHTML);
    await illustration.decode();
    const sheet = document.createElement('canvas');
    sheet.width = width * 2;
    sheet.height = height * 2;
    const c = sheet.getContext('2d');
    c.scale(2, 2);
    c.drawImage(illustration, 0, 0, width, height);
    c.font = mono;
    c.lineWidth = 5;
    c.strokeStyle = '#143943';
    c.textAlign = 'center';
    const stops = [];
    for (const b of container.querySelectorAll('.survey-dot')) {
      const k = Number(b.dataset.station);
      const x = (Number.parseFloat(b.style.left) * width) / 100;
      const y = (Number.parseFloat(b.style.top) * height) / 100;
      const n = Number(b.textContent);
      c.beginPath();
      c.arc(x, y, 32, 0, 2 * Math.PI);
      c.fillStyle = k ? '#fff3d6' : '#ffbf44';
      c.fill();
      c.stroke();
      c.fillStyle = '#123942';
      c.fillText(b.textContent, x, y + 12);
      stops[n - 1] = { name: STOPS[k].name, index: k, x, y };
    }
    plates['map.png'] = sheet.toDataURL();
    for (const { index } of stops) {
      sheet.width = 480;
      sheet.height = 368;
      printBlock(c, index, 0, 0, sheet.width);
      plates['block-' + index + '.png'] = sheet.toDataURL();
    }
    return { plates, stops, km: (g.route.length / 1000).toFixed(2) };
  });
  assert.equal(stops.length, 11);
  assert.equal(stops[10].name, 'Central Station');
  assert.equal(Object.keys(plates).length, 13);
  for (const [file, src] of Object.entries(plates)) {
    const data = Buffer.from(src.split(',')[1], 'base64');
    assert.ok(data.length > 1000, file);
    await writeFile(output + '/' + file, data);
  }
  await writeFile(output + '/stops.json', JSON.stringify({ km, stops }, null, 2) + '\n');
  console.log(
    'Set ' + stops.length + ' relief prints, city map and first duty sheet in ' + output + ' (' + km + ' km)',
  );
} finally {
  await browser?.close();
  await server.close();
}
