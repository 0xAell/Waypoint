// npm ci, npx playwright install chromium, then pass the output folder of
// node scripts/shoot.mjs frames or the cut from through-cut.mjs (30 fps).
// Point it at a complete cab-reel.mjs roll for the driver's 60 fps film.
// Each picture is an opaque, independent keyframe. Chromium supplies and
// verifies the VP8 codec, including on Macs without a system WebP encoder.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { quietPage } from '../tests/quiet.mjs';

const from = resolve(process.argv[2] ?? '.');
// Pass a full-resolution one-walk or calendar-reel output folder
// followed by --walk or --calendar to print its muted README preview.
const [mode] = process.argv.slice(3);
assert(!mode || mode === '--walk' || mode === '--calendar', 'Unknown 60 Hz roll');
const city = existsSync(join(from, 'itinerary.json'));
const cab = existsSync(join(from, 'sheet.json'));
if (!mode && !city && !cab) assert.equal(JSON.parse(readFileSync(join(from, 'cuts.json'), 'utf8')).at(-1)[1], 2925, 'Expected the Long Aisle cut');
const out = mkdtempSync(join(from, 'loops-'));
function u24(n) {
  const b = Buffer.alloc(3);
  b.writeUIntLE(n, 0, 3);
  return b;
}
function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32LE(n);
  return b;
}
function part(name, ...payload) {
  const n = payload.reduce((sum, b) => sum + b.length, 0);
  return Buffer.concat([Buffer.from(name), u32(n), ...payload, Buffer.alloc(n & 1)]);
}
// Chromium can also return extended stills with an sRGB colour profile.
// The per-frame payload in an ANMF contains only the image chunk.
function key(data) {
  assert.equal(data.subarray(8, 12).toString('ascii'), 'WEBP');
  let i = 12;
  while (i + 8 <= data.length) {
    const kind = data.subarray(i, i + 4).toString('ascii'),
      size = data.readUInt32LE(i + 4);
    const next = i + 8 + size + (size & 1);
    assert.ok(next <= data.length);
    if (kind === 'VP8 ') return data.subarray(i, next);
    assert.ok(['ICCP', 'VP8X', 'EXIF', 'XMP '].includes(kind), 'Unexpected frame section ' + kind);
    i = next;
  }
  throw Error('Missing WebP keyframe');
}
function reel(w, h, frames) {
  const dims = Buffer.concat([u24(w - 1), u24(h - 1)]);
  const parts = [part('VP8X', u32(2), dims), part('ANIM', Buffer.alloc(6))];
  for (const [data, ms] of frames) {
    parts.push(part('ANMF', Buffer.alloc(6), dims, u24(ms), Buffer.from([2]), key(data)));
  }
  return part('RIFF', Buffer.from('WEBP'), ...parts);
}
// Local loopback gives the decoder a secure context. No files served.
const local = createServer((_req, res) =>
  res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><canvas></canvas>'),
);
await new Promise((resolve) => local.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--mute-audio'] });
  const page = await browser.newPage();
  await page.addInitScript(quietPage);
  await page.goto('http://127.0.0.1:' + local.address().port + '/');
  async function take(name, w, quality, edits) {
    const h = (w * 9) / 16;
    assert.ok(Number.isInteger(h));
    const frames = [];
    let elapsed = 0;
    for (const [start, end, stride, fps] of edits) {
      for (let i = start; i <= end; i += stride) {
        const filename = mode ? join('frames', 'f' + String(i).padStart(4, '0') + '.jpg')
          : String(i).padStart(cab ? 5 : 4, '0') + '.jpg';
        const image = readFileSync(join(from, filename)).toString('base64');
        const bits = await page.evaluate(
          async ({ image, w, h, quality }) => {
            const raw = Uint8Array.from(atob(image), (x) => x.charCodeAt(0));
            const bitmap = await createImageBitmap(new Blob([raw], { type: 'image/jpeg' }));
            const canvas = document.querySelector('canvas');
            canvas.width = w;
            canvas.height = h;
            const paint = canvas.getContext('2d', { alpha: false });
            paint.imageSmoothingQuality = 'high';
            paint.drawImage(bitmap, 0, 0, w, h);
            bitmap.close();
            return canvas.toDataURL('image/webp', quality).split(',')[1];
          },
          { image, w, h, quality },
        );
        const next = elapsed + 1000 / fps;
        const bytes = Buffer.from(bits, 'base64');
        if (!frames.length) key(bytes);
        frames.push([bytes, Math.round(next) - Math.round(elapsed)]);
        elapsed = next;
      }
    }
    const file = reel(w, h, frames);
    const stats = await page.evaluate(async (raw) => {
      const data = await fetch('data:image/webp;base64,' + raw).then((r) => r.arrayBuffer());
      const decoder = new ImageDecoder({ data, type: 'image/webp' });
      await decoder.tracks.ready;
      const { frameCount, animated } = decoder.tracks.selectedTrack;
      let duration = 0,
        width,
        height;
      for (let i = 0; i < frameCount; i++) {
        const { image } = await decoder.decode({ frameIndex: i });
        width = image.displayWidth;
        height = image.displayHeight;
        duration += image.duration;
        image.close();
      }
      decoder.close();
      return { width, height, animated, frameCount, duration };
    }, file.toString('base64'));
    assert.deepEqual(stats, {
      width: w,
      height: h,
      animated: true,
      frameCount: frames.length,
      duration: Math.round(elapsed) * 1000,
    });
    writeFileSync(join(out, name + '.webp'), file);
    console.log(out, name, w, h, frames.length, Math.round(elapsed) + 'ms', file.byteLength + ' bytes');
  }
  // [first frame, last frame, step in frames, GIF-like playback rate]
  if (mode === '--walk') {
    await take('lantern-walk', 720, .712, [[0, 1304, 8, 15]]);
  } else if (mode === '--calendar') {
    const { cut } = await import('./waypoint/calendar-camera.mjs');
    const shot = (name, at, frames = 18) => {
      const i = cut.findIndex(c => c[2] === name);
      const start = Math.round(at * 60), end = start + (frames - 1) * 4;
      assert(i >= 0 && start / 60 >= cut[i][0] && end / 60 < cut[i + 1][0], name);
      return [start, end, 4, 15];
    };
    await take('calendar-road', 800, .73, [
      shot('run', 37.44, 22), shot('wheel', 44.13), shot('ticket', 99.36),
      shot('glass', .32), shot('flight', 69.21), shot('lookout', 110.23, 22),
      shot('window', 10.58, 21), shot('rail', 56.61, 23), shot('goodbye', 136.04, 25)
    ]);
  } else if (cab) {
    const { fps, shots } = JSON.parse(readFileSync(join(from, 'sheet.json'), 'utf8'));
    assert.equal(fps, 60, 'Use the original cab exposures');
    function cut(name, start, duration) {
      const shot = shots.find((s) => s.name === name);
      assert.ok(shot && start >= 0 && start + duration <= shot.length, name);
      return [shot.at + start, shot.at + start + duration - 1, 3, fps / 3];
    }
    await take('at-the-wheel', 672, .72, [
      cut('start', 15, 81), cut('drive', 3, 72), cut('signal', 6, 69),
      cut('horn', 6, 57), cut('bend', 6, 267),
    ]);
  } else if(city){
    const index = new Map(JSON.parse(readFileSync(join(from, 'itinerary.json'), 'utf8')).map(([id,start,count]) => [id, {start,count}]));
    const roll=(name,offset,n)=>{
      const {start,count}=index.get(name);
      assert.ok(offset+n<=count);
      return [start+offset,start+offset+n-1,2,15];
    }
    if(index.has('pod')){
      await take('through-service',784,.683,[
        roll('curb',3,38),roll('dash',19,38),roll('rotunda',15,36),
        roll('bend',1,58),roll('rain',5,38),roll('handover',0,58),roll('stop',3,36),
        roll('pod',21,50),roll('vesper',9,35),roll('afloat',18,40),roll('orison',12,39)
      ]);
    } else await take('manhattan', 768, .688, [
      roll('arrivals',6,54),roll('cab',20,54),roll('rotunda',54,42),roll('steps',21,52),roll('rain',9,42),roll('passenger mirror',8,44),roll('late service',25,36)
    ]);
  } else {
  await take('long-aisle', 768, 0.668, [
    [8, 92, 4, 15],
    [102, 146, 3, 15],
    [182, 252, 2, 15],
    [292, 382, 5, 15],
    [566, 734, 5, 15],
    [816, 916, 4, 15],
  ]);
  await take('night-shift', 656, 0.658, [
    [2094, 2208, 3, 15],
    [2241, 2298, 2, 15],
    [2311, 2388, 3, 15],
    [2416, 2494, 3, 15],
    [2610, 2703, 3, 15],
  ]);
  }
} finally {
  await browser?.close();
  local.close();
}
