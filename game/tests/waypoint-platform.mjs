// Exercise the release stylesheet, real menu, passport and first frame without
// asking for a WebGL context. Full in-game coverage lives in album-title.mjs.
import { strict as assert } from 'node:assert';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createServer } from 'vite';
import { chromium, webkit } from 'playwright';
import { quietPage } from './quiet.mjs';

const pageSource = await readFile('dist/index.html', 'utf8');
const out = process.env.WAYPOINT_PROOFS;
if (out) await mkdir(out, { recursive: true });
const sizes = (
  process.env.WAYPOINT_SIZES ||
  '1920x1080 1440x900 1366x768 1280x720 1280x560 2048x642 2550x720 3440x650 2866x680 2240x612 1280x600 1366x610 2048x560 1120x408 1920x500 980x780 818x666 730x610 820x1180 768x1024 620x550 430x932 390x844 360x640 320x568 832x390 720x415 620x320 568x320 480x300 1200x380 680x300 640x360 393x852 1440x375 1024x390 853x320 960x300'
).split(' ');
const save = (
  process.env.WAYPOINT_PHOTOS || '1440x900 1280x720 390x844 320x568 568x320 980x780 768x1024 2048x642'
).split(' ');
const engine = process.env.ENGINE === 'webkit' ? webkit : chromium;
const server = await createServer({
  server: { host: '127.0.0.1', port: 0, open: false, watch: null, hmr: false },
  logLevel: 'error',
});
let browser;
try {
  await server.listen();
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
      console.error(m.text().slice(0, 300));
      errors.push(m.text().slice(0, 100));
    }
  });
  await page.addInitScript(quietPage);
  const url = server.resolvedUrls.local[0] + '?depot';
  // Route only the boot module. The real production styles load in their
  // compiled order, the UI and controller are unmodified.
  await page.route('**/src/main.ts*', (r) =>
    r.fulfill({
      contentType: 'text/javascript',
      body: `
 import { Hud } from '/src/ui/hud.ts';
 import { Profile } from '/src/core/profile.ts';
 import { readPassport } from '/src/waypoint/passport.ts';
 import { StampBook } from '/src/waypoint/stampbook.ts';
 import { fillPhoto,printAt } from '/src/waypoint/plates.ts';
 const link=document.createElement('link');
 link.rel='stylesheet';
 link.href='/dist/${pageSource.match(/href="\.\/(assets\/[^"]+\.css)"/)[1]}';
 document.head.append(link);
 await new Promise((ok,fail)=>{link.onload=ok;link.onerror=fail});
 const platform=document.querySelector('#platform');
 window.early=Array.from(platform.querySelectorAll('[data-choice]'),b=>b.dataset.choice);
 let hud,book;
 window.run=async n=>{
   if(!hud){
    const photo=platform.querySelector('picture');
    const screen=document.getElementById('view');
    photo.querySelector('img').style.cssText='width:100%;height:100%;object-fit:cover;object-position:68% 50%';
    photo.style.cssText='display:block;position:fixed;inset:0;z-index:0';
    screen.replaceWith(photo);platform.remove();
    hud=new Hud();
    book=new StampBook(link=>window.clicked=link);
    hud.onPassport=()=>book.open(readPassport(),hud.screen.querySelector('.wpt-book'));
    hud.onDepartureCard=()=>{
      const panel=hud.screen;
      fillPhoto(panel.querySelector('.wpt-seat-art'),printAt(119));
      panel.querySelector('.wpt-book small').textContent="0 / 12";
    };
   }
   const p=new Profile();
   p.unlocked=n;p.best=1850;p.settings.muted=true;
   hud.storyTitle=()=>n===1?'Start story':'Continue story';
   hud.storyInfo=()=>n===1?'The Long Aisle':'Alderwick · Lantern Arcade';
   hud.title(p,n,()=>{},()=>{},()=>{});
   await document.fonts.ready;
   await new Promise(requestAnimationFrame);
 };
 window.finished=()=>{
    const pass=structuredClone(readPassport());
    for(const m of pass.milestones){m.earned=true;m.current=m.target}
    pass.completed=pass.milestones.length;
    book.open(pass,hud.screen.querySelector('.wpt-book'));
 };
 window.ready=true;
 `,
    }),
  );
  await page.goto(url);
  await page.waitForFunction(() => window.ready, null, { timeout: 15000 });
  const first = await page.evaluate(() => window.early);
  // Only Play is available before the engine takes control. This fixture
  // exercises the full depot menu a player can open later, aboard the bus.
  assert.deepEqual(first, ['wp-play']);
  for (const size of sizes) {
    const [width, height] = size.split('x').map(Number);
    await page.setViewportSize({ width, height });
    const photo = out && save.includes(size);
    for (const n of [1, 12]) {
      const bad = await page.evaluate(async (n) => {
        await window.run(n);
        const issues = [];
        const q = document.querySelector('.screen.title.on');
        for (const el of q.querySelectorAll(
          '.brand,h1,.t-tag,.night-select,button:not([hidden]),.wpt-boardings button > span',
        )) {
          const b = el.getBoundingClientRect();
          if (!b.width || b.height <= 1) continue;
          const name = (el.className || el.textContent.trim()).slice(0, 23);
          if (b.left < -1 || b.right > innerWidth + 1 || b.top < -1 || b.bottom > innerHeight + 1)
            issues.push(name + ' bounds ' + [b.x, b.y, b.right, b.bottom].map(Math.round).join(','));
          if (el.scrollWidth > el.clientWidth + 2) issues.push(name + ' wide ' + (el.scrollWidth - el.clientWidth));
          if (
            el.tagName === 'BUTTON' &&
            document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)?.closest('button') !== el
          )
            issues.push(name + ' covered');
        }
        return issues;
      }, n);
      if (bad.length) (errors.push([size, n, bad]), console.log(size, n, bad.join(' | ')));
      if (photo) await page.screenshot({ path: out + '/' + size + '-n' + n + '.jpg', quality: 92 });
    }
    if (photo || size === sizes.at(-1)) {
      await page.locator('.wpt-book').click();
      const d = page.locator('.wpt-pass');
      assert.equal(await d.locator('[data-i]').count(), 12);
      assert.equal(await d.locator('[data-act=keep]').isVisible(), false, 'unearned postcard');
      await page.keyboard.press('ArrowRight');
      assert.equal(await d.locator('[aria-pressed=true]').getAttribute('data-i'), '1');
      await page.waitForFunction(() => document.querySelector('.wpt-souvenir img')?.naturalWidth);
      if (photo) await page.screenshot({ path: out + '/' + size + '-book.jpg', quality: 92 });
      await d.locator('[data-act=travel]').click();
      assert.equal(await page.evaluate(() => window.clicked), '#songs/119');
      await page.evaluate(() => {
        window.clicked = '';
      });
    }
  }
  // Trigger actual save actions while intercepting their download locally.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => {
    document.addEventListener(
      'click',
      (e) => {
        if (e.target instanceof HTMLAnchorElement && e.target.download) {
          e.preventDefault();
          window.postcard = { uri: e.target.href, name: e.target.download };
        }
      },
      true,
    );
    window.finished();
  });
  const d = page.locator('.wpt-pass');
  const distinct = new Set();
  for (let n = 0; n < 12; n++) {
    const number = String(n + 1).padStart(2, '0');
    await d.locator('[data-i="' + n + '"]').click();
    await page.waitForFunction(() => !document.querySelector('.wpt-pass [data-act=keep]').disabled);
    await page.evaluate(() => (window.postcard = null));
    await d.locator('[data-act=keep]').click();
    const result = await page.evaluate(async () => {
      if (!window.postcard) return;
      const { name, uri } = window.postcard;
      const img = new Image();
      img.src = uri;
      await img.decode();
      return {
        name,
        uri,
        w: img.naturalWidth,
        h: img.naturalHeight,
        source: document.querySelector('.wpt-souvenir img').src,
      };
    });
    assert.ok(result, 'No postcard ' + number);
    const { name, uri, w, h, source } = result;
    distinct.add(source);
    assert.ok(name.startsWith('Waypoint - ' + number + ' - ') && name.endsWith('.jpg'), name);
    assert.deepEqual([w, h], [1800, 1200], name);
    assert.ok(uri.startsWith('data:image/jpeg;base64,'));
    const jpeg = Buffer.from(uri.split(',')[1], 'base64');
    assert.equal(jpeg.toString('ascii', 6, 10), 'JFIF');
    assert.equal(jpeg[13], 1);
    assert.equal(jpeg.readUInt16BE(14), 300);
    assert.equal(jpeg.readUInt16BE(16), 300);
    if (out) await writeFile(out + '/postcard-' + number + '.jpg', jpeg);
  }
  assert.equal(distinct.size, 12);
  console.log('12 earned postcard prints checked at 1800 × 1200, 300 ppi');
  console.log(sizes.length * 2, 'departure cards,', errors.length, 'failures');
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await server.close();
}
