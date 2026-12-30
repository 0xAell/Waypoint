// The three panels share the portable photo reader. Exercise their real DOM
// bindings without booting the renderer or requiring any external services.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { quietPage } from './quiet.mjs';

const server = await createServer({
  server: { host: '127.0.0.1', port: 0, open: false, watch: null, hmr: false },
  logLevel: 'error',
});
let browser;
try {
  await server.listen();
  const home = server.resolvedUrls.local[0];
  browser = await chromium.launch({ headless: true, args: ['--mute-audio', '--disable-gpu'] });
  const page = await browser.newPage();
  await page.addInitScript(quietPage);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/*', (r) => {
    const url = r.request().url();
    if (url === home) return r.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' });
    return url.startsWith(home) || url.startsWith('blob:') ? r.continue() : r.abort();
  });
  await page.goto(home);
  const photo = await readFile('public/Views/119.webp', 'base64');
  await page.evaluate(async (photo) => {
    const { printAt } = await import('/src/waypoint/plates.ts');
    const check = (ok, msg) => { if (!ok) throw Error(msg); };
    const embed = (id, text, type = 'application/octet-stream') => {
      const el = document.createElement('script');
      el.id = 'waypoint-' + id;
      el.type = type;
      el.textContent = text;
      document.body.append(el);
    };
    const cover = printAt(0);
    check(printAt(119) === './Views/119.webp', 'Web gallery lookup');
    embed('Views-119', photo);
    embed('Visitors-119', photo);
    embed('Views-082', photo);
    embed('Views-068', 'Not a photograph');
    embed('Views-003', btoa('A note from a passenger'));
    embed('Views-004', photo.slice(0, -8));
    embed('Views-005', photo, 'text/plain');
    for (const n of [68, 3, 4, 5]) check(printAt(n) === cover, 'Expected the cover for #' + n);
    const verifyPhoto = async (selector, url) => {
      const img = document.querySelector(selector);
      check(url.startsWith('blob:') && img.src === url, selector + ' should reuse a decoded print');
      await img.decode();
      check(img.naturalWidth > 0, 'Empty picture in ' + selector);
    };

    const { LinerNotes } = await import('/src/waypoint/liner.ts');
    const { byNumber } = await import('/src/waypoint/radio.ts');
    const label = 'Rain & "Sun" <i>East</i> <i>West</i>';
    const literal = (selector) => {
      const el = document.querySelector(selector);
      check(!el.childElementCount && el.textContent === label, 'Literal text in ' + selector);
    };
    const route = byNumber.get(119);
    route.place = label;
    route.film = 'missing film link';
    const liner = new LinerNotes();
    liner.show(119, true, label, () => {});
    literal('#wpt-source-title');
    literal('.wpt-liner [data-pic=Visitors]');
    check(!document.querySelector('.wpt-notes nav').textContent.includes('Lyric film'), 'Malformed link');
    await verifyPhoto('.wpt-liner figure img', printAt(119));
    document.querySelector('.wpt-liner [data-pic=Visitors]').click();
    await verifyPhoto('.wpt-liner figure img', printAt(119, 'Visitors'));
    liner.hide();

    const { TripDesk } = await import('/src/waypoint/trips.ts');
    const { Library } = await import('/src/album/library.ts');
    const { default: songs } = await import('/src/album/list.json');
    const desk = new TripDesk(new Library(songs, undefined, undefined, true));
    let selection;
    desk.open({ current: 119, choices: [119], start: (trip) => { selection = trip.songs; } });
    await verifyPhoto('.wpt-index img', printAt(82));
    await verifyPhoto('.wpt-frontispiece img', printAt(82));
    literal('.wpt-stations li:last-child span');
    const filter = document.querySelector('.wpt-pool select');
    check(filter.querySelector('[value=pinned]').textContent === 'From ' + label, 'Pinned place');
    filter.value = 'shown';
    filter.dispatchEvent(new Event('change'));
    check(document.querySelectorAll('.wpt-stations li').length === 1, 'Search results only');
    literal('.wpt-stations span');
    await verifyPhoto('.wpt-frontispiece img', printAt(119));
    document.querySelector('.wpt-ride [data-stage=seat]').click();
    check(selection?.join() === '119', 'Board selected trip');

    const { StampBook } = await import('/src/waypoint/stampbook.ts');
    const { readPassport } = await import('/src/waypoint/passport.ts');
    const book = readPassport();
    const stamps = new StampBook(() => {});
    stamps.observe(book);
    const milestones = [...book.milestones];
    milestones[1] = { ...milestones[1], title: label, earned: true, reward: label };
    stamps.open({ ...book, milestones, completed: 1, next: milestones[0] });
    literal('.wpt-entry h3');
    literal('.wpt-entry blockquote');
    await verifyPhoto('.wpt-souvenir img', printAt(119, 'Visitors'));
    const suggestion = document.querySelector('.wpt-pass [data-act=suggest]');
    check(suggestion.querySelector('b').textContent === '01', 'New stamp should not renumber the suggestion');
    suggestion.click();
    check(document.querySelector('.wpt-entry h3').textContent === milestones[0].title, 'Suggested trip');
  }, photo);
  assert.deepEqual(errors, []);
  console.log('Portable prints, damaged photo fallback, literal labels, boarding and stamp suggestions passed.');
} finally {
  await browser?.close();
  await server.close();
}
