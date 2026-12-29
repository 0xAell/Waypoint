// Read/write synthetic browser data only. Isolated profile, no working web
// connection or audible sink. Exercise the same origin the edition opens on.
import { build } from 'vite';
import { chromium } from 'playwright';
import { quietPage } from './quiet.mjs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { mkdtemp, writeFile, unlink, rmdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
const assets = await build({
  configFile: false,
  logLevel: 'error',
  build: {
    minify: false,
    write: false,
    target: 'es2022',
    lib: { entry: resolve('src/album/library.ts'), name: 'album', formats: ['iife'] },
  },
});
const bundle = (Array.isArray(assets) ? assets[0] : assets).output.find((t) => t.type === 'chunk').code;
const tmp = await mkdtemp(resolve(tmpdir(), 'waypoint-unit-'));
const html = resolve(tmp, 'Play.html');
await writeFile(html, '<!doctype html><title>Test</title>');
const browser = await chromium.launch({ headless: true, args: ['--mute-audio'] });
try {
  const page = await browser.newPage({ offline: true });
  await page.addInitScript(quietPage);
  await page.addInitScript({ content: bundle + ';window.deck=album;' });
  const init = async () => {
    await page.goto(pathToFileURL(html).href);
    return await page.evaluate(async () => {
      window.book = new deck.Library(
        [1, 2, 3].map((number) => ({
          number,
          id: 'side-' + number,
          title: 'Track ' + number,
          titleEn: 'Track ' + number,
          artist: 'Local',
        })),
        null,
        new deck.Drawer(),
      );
      await book.restored;
      return book.available;
    });
  };
  assert.deepEqual(await init(), []);
  await page.evaluate(async () => {
    if (!book.drawer) throw Error('No private drawer found');
    const a = (name, text = 'first') => new File([text], name);
    const sub = 'WEBVTT\n\n00:01.000 --> 00:03.000\nCaption one';
    const r = await book.attach([a('001.m4a'), a('001.vtt', sub), a('002.m4a')]);
    if (r.records !== 2 || r.lines !== 1 || book.kept.size) throw Error('Temporary files unexpectedly stored');
  });
  assert.deepEqual(await init(), [], 'Unrequested copies must not survive a reload');
  const kept = await page.evaluate(async () => {
    const record = (name, s) => new File([s], name);
    const sub = '00:00:01,800 --> 00:00:03,200\nText on screen';
    await book.attach([record('001.srt', sub), record('002.m4a', 'private master')], undefined, {
      keep: true,
      probe: async () => 20,
    });
    // A later one-sided save must not retain anything previously temporary.
    await book.attach([record('001.m4a', 'unsaved')]);
    await book.attach([record('001.srt', sub)], undefined, { keep: true });
    await book.attach([record('002.srt', sub)], undefined, { keep: true });
    await book.attach([record('002.m4a', 'short-lived replacement')]);
    return [book.kept.size, book.linked(1), book.linked(2)];
  });
  assert.deepEqual(kept, [2, true, true]);
  assert.deepEqual(await init(), [2]);
  const after = await page.evaluate(async () => {
    const probe = {
      decodeAudioData: async (bytes) => ({
        duration: 20,
        numberOfChannels: 1,
        sampleRate: 100,
        length: 2000,
        getChannelData() {
          return new Float32Array(2000);
        },
        value: new TextDecoder().decode(bytes),
      }),
    };
    const current = await book.cut(2, probe);
    const bad = await book.attach([new File(['x'], '002.ogg')], undefined, {
      keep: true,
      probe: async () => {
        throw Error('Bad media');
      },
    });
    const second = await book.cut(2, probe);
    const existing = [
      current.buffer.value,
      second.buffer.value,
      bad.missed,
      book.cap(1).cues.length,
      book.cap(2).cues[0].end,
      book.kept.size,
    ];
    await book.forget(2);
    return [...existing, book.linked(2), book.kept.size];
  });
  assert.deepEqual(after, ['private master', 'private master', 1, 1, 3.2, 2, false, 1]);
  assert.deepEqual(await init(), []);
  const final = await page.evaluate(async () => {
    const before = book.kept.size;
    await book.attach([new File(['y'], '003.m4a')]);
    await book.forget();
    return [before, book.kept.size, book.linked(1), book.linked(3)];
  });
  assert.deepEqual(final, [1, 0, false, true]);
  await init();
  assert.equal(await page.evaluate(() => book.kept.size), 0);
  console.log('Private drawer passed · consent / reload / partial overlays / invalid audio / unpair / clear');
} finally {
  await browser.close();
  await unlink(html);
  await rmdir(tmp);
}
