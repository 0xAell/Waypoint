// Exercise all 89 destinations, the film links, the field prints, and each
// local score through the real library. No WebGL, speakers or external requests.
import { strict as assert } from 'node:assert';
import { readFile, mkdir } from 'node:fs/promises';
import { createServer } from 'vite';
import { chromium, webkit } from 'playwright';
import { quietPage } from './quiet.mjs';
const source = await readFile('dist/index.html', 'utf8');
const routes = JSON.parse(await readFile('src/waypoint/routes.json', 'utf8'));
const out = process.env.WAYPOINT_PROOFS;
const engine = process.env.ENGINE === 'webkit' ? webkit : chromium;
if (out) await mkdir(out, { recursive: true });
const server = await createServer({
  server: { host: '127.0.0.1', port: 0, open: false, watch: null, hmr: false },
  logLevel: 'error',
});
let browser;
try {
  await server.listen();
  const url = server.resolvedUrls.local[0];
  browser = await engine.launch({
    headless: true,
    executablePath: engine === webkit ? process.env.WEBKIT_BIN || undefined : undefined,
    args: engine === chromium ? ['--disable-gpu', '--mute-audio'] : [],
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.error(m.text().slice(0, 200));
      errors.push(m.text().slice(0, 100));
    }
  });
  await page.addInitScript(quietPage);
  await page.route('**/*', (r) => {
    if (!r.request().url().startsWith(url)) {
      errors.push('External request ' + r.request().url().slice(0, 80));
      return r.abort();
    }
    if (!r.request().url().includes('/src/main.ts')) return r.continue();
    return r.fulfill({
      contentType: 'text/javascript',
      body: `
     import { Library } from '/src/album/library.ts';
     import { NightShelf } from '/src/album/shelf.ts';
     import { printAt } from '/src/waypoint/plates.ts';
     import { byNumber } from '/src/waypoint/radio.ts';
     import songs from '/src/album/list.json';
     const link=document.createElement('link');link.rel='stylesheet';
     link.href='/dist/${source.match(/href="\.\/(assets\/[^"]+\.css)"/)[1]}';
     document.head.append(link);
     await new Promise((ok,fail)=>{link.onload=ok;link.onerror=fail});
     document.querySelector('#platform').remove();
     const lib=new Library(songs,undefined,undefined,true);
     const shelf=new NightShelf(lib,{begin:q=>window.last=q,mute:()=>{},muted:()=>true,close:()=>{},queue:()=>{}});
     window.show=n=>shelf.show(n);
     window.show(119);
     window.ready=true;
     window.checkPhotos=async n=>{
       const r=byNumber.get(n);
       const used= r.visitor ? ['Views','Visitors','Keepsakes','Street'] : ['Views','Street'];
       for(const kind of used){
         const i=new Image();
         i.src=printAt(n,kind);
         await i.decode();
         if(!i.naturalWidth)throw Error(n+' Missing image '+kind);
       }
       return used.length;
     };
     const ctx=new OfflineAudioContext(2,1,16000);
     window.readScore=async n=>{
       const result=await lib.cut(n,ctx);
       const {buffer,cap,length}=result;
       if(!buffer||cap?.timing!=='letters')throw Error(n+' Empty score');
       const samples=buffer.getChannelData(0);
       let power=0,loudest=0,total=0;
       for(let i=0;i<samples.length;i+=17){const v=samples[i];power+=v*v;loudest=Math.max(Math.abs(v),loudest);total++;}
       return {length,rms:Math.sqrt(power/total),loudest,lines:cap.cues.length};
     };
     window.shelf=shelf;
   `,
    });
  });
  await page.goto(url);
  await page.waitForFunction(() => window.ready, null, { timeout: 17000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForSelector('.ns-plate img');
  assert.equal(await page.locator('.ns-row').count(), routes.length);
  const f = page.locator('[data-night="search"]');
  for (const search of ['не погасну', 'Alba Fen', 'Marytale', 'Lantern Marsh', '#119']) {
    await f.fill(search);
    assert.equal(await page.locator('[data-record="119"]').count(), 1, search);
  }
  await f.fill('');
  await page.setViewportSize({ width: 320, height: 568 });
  for (const [field, choice, label] of [
    ['line', '2', '13L'],
    ['sky', '3', 'Snow'],
    ['mode', 'once', 'Single'],
    ['line', '0', '13M'],
    ['sky', '2', 'Night'],
    ['mode', 'radio', 'Radio'],
  ]) {
    const query = '[data-night="' + field + '"]';
    await page.locator(query).selectOption(choice);
    const caption = page.locator(query + ' + .ns-dial');
    assert.equal(await caption.innerText(), label);
    assert.ok(await caption.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), label);
  }
  const sizes = (
    process.env.WAYPOINT_SIZES ||
    '1440x900 1280x720 1080x728 1024x768 768x1024 390x844 320x568 568x320 667x375 980x650 852x393 1440x425'
  ).split(' ');
  const shots = (process.env.WAYPOINT_PHOTOS || '1440x900 390x844 568x320 1080x728 768x1024 320x568').split(' ');
  for (const size of sizes) {
    const [width, height] = size.split('x').map(Number);
    await page.setViewportSize({ width, height });
    await page.evaluate(() => new Promise(requestAnimationFrame));
    const bad = await page.evaluate(() => {
      const issues = [];
      const q = document.querySelector('.night-shelf');
      for (const el of q.querySelectorAll(
        '.ns-top button,.ns-top h1,.ns-play button,.ns-foot button,.ns-foot select,.ns-ticket,.ns-desc,.ns-portrait h2,.ns-details',
      )) {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        const name = el.getAttribute('data-night') || el.className || el.textContent.trim().slice(0, 22);
        if (el.matches('.ns-custom select')) {
          const dial = el.nextElementSibling;
          if (dial?.getClientRects().length) {
            if (!dial.textContent.trim() || dial.scrollWidth > dial.clientWidth + 1) issues.push(name + ' label');
            if (!el.disabled && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) !== el)
              issues.push(name + ' picker covered');
            if (el.title !== el.selectedOptions[0]?.text) issues.push(name + ' selection drift');
          }
        }
        if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1)
          issues.push(name + ' bounds ' + [r.x, r.y, r.right, r.bottom].map(Math.round));
        if ((el.tagName === 'H1' || el.tagName === 'BUTTON') && el.scrollWidth > el.clientWidth + 3)
          issues.push(name + ' width ' + (el.scrollWidth - el.clientWidth));
        if (
          el.tagName === 'BUTTON' &&
          document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('button') !== el
        )
          issues.push(name + ' covered');
      }
      return issues;
    });
    if (bad.length) (errors.push([size, bad]), console.log(size, ...bad));
    const photo = out && shots.includes(size);
    if (photo) await page.screenshot({ path: out + '/' + size + '-shelf.jpg', quality: 94 });
    await page.locator('[data-night="liner"]').click({ timeout: 4000 });
    await page.waitForSelector('.wpt-liner[open]');
    await page.locator('[data-pic="Visitors"]').click();
    await page.waitForFunction(() => document.querySelector('.wpt-liner img')?.naturalWidth);
    assert.equal(await page.locator('.wpt-notes nav a').count(), 3);
    if (photo) await page.screenshot({ path: out + '/' + size + '-liner.jpg', quality: 94 });
    await page.keyboard.press('Escape');
    await page.waitForSelector('.wpt-liner[open]', { state: 'detached' });
    await page.locator('[data-night="plan"]').click({ timeout: 3500 });
    await page.waitForSelector('.wpt-desk[open]', { timeout: 4000 });
    assert.equal(await page.locator('.wpt-frontispiece h3').textContent(), 'First ride');
    assert.match(await page.locator('.wpt-frontispiece small').textContent(), /9:13/);
    const stops = page.locator('.wpt-stations li span');
    assert.deepEqual(await stops.allTextContents(), ['Between Banks', 'Amber Junction', 'Lantern Marsh']);
    await page.waitForFunction(() => document.querySelector('.wpt-frontispiece img')?.naturalWidth);
    if (photo) await page.screenshot({ path: out + '/' + size + '-trips.jpg', quality: 94 });
    await page.locator('[data-trip="3"]').click();
    assert.ok((await stops.allTextContents()).includes('Matchbox Pines'));
    await page.locator('[data-limit="5"]').click();
    const minutes = page.locator('.wpt-minutes input');
    assert.equal(await minutes.inputValue(), '5');
    assert.ok(await stops.count());
    await minutes.fill('0');
    assert.equal(await page.locator('[data-stage]:disabled').count(), 3);
    await minutes.fill('15');
    const filter = page.locator('.wpt-pool select');
    await filter.selectOption('pinned');
    assert.equal(await stops.first().textContent(), 'Lantern Marsh');
    await filter.selectOption('new');
    assert.ok(await stops.count());
    await page.locator('[data-trip="0"]').click();
    const role = sizes.indexOf(size) % 2 ? 'drive' : 'seat';
    await page.locator('[data-stage="' + role + '"]').click();
    const result = await page.evaluate(() => window.last);
    assert.equal(result.role, role);
    assert.deepEqual(result.mix, { songs: [82, 68, 119], gap: 18 });
    await page.evaluate(() => window.show(119));
  }
  console.log(sizes.length, 'sleeve sizes checked');
  const stats = { total: 0, lines: 0, seconds: 0, peak: 0, quiet: Infinity, photos: 0 };
  for (const r of routes) {
    const n = r.number;
    if (!process.env.SKIP_PRINTS) stats.photos += await page.evaluate((n) => window.checkPhotos(n), n);
    if (process.env.SKIP_SCORES) continue;
    const v = await page.evaluate((n) => window.readScore(n), n);
    assert.ok(v.rms > 0.003 && v.loudest <= 1.01, '#' + n + ' ' + JSON.stringify(v));
    assert.ok(Math.abs(r.seconds - v.length) < 0.01, '#' + n + ' length');
    stats.total++;
    stats.lines += v.lines;
    stats.seconds += v.length;
    stats.peak = Math.max(stats.peak, v.loudest);
    stats.quiet = Math.min(stats.quiet, v.rms);
    if (stats.total % 10 === 0) console.log(stats.total, 'scores');
  }
  console.log(stats);
  if (!process.env.SKIP_SCORES) assert.equal(stats.lines, 568);
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await server.close();
}
