// Raw die proof. Parse as native paths, check the actual raster (including edges),
// and optionally print the whole drawer at stamp size to inspect by eye.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { dies } from '../src/album/tickets/dies.ts';
import { runningOrder } from '../src/album/sequence.ts';
const browser = await chromium.launch({ headless: true, args: ['--mute-audio', '--disable-gpu'] });
try {
  const page = await browser.newPage({ viewport: { width: 968, height: 790 } });
  await page.route('**/*', (r) => r.abort());
  const proof = await page.evaluate(
    ({ dies, order }) => {
      const results = [];
      document.body.style.cssText =
        'margin:0;background:#ede2c6;display:grid;grid-template-columns:repeat(11,88px)';
      for (const n of order) {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 256;
        canvas.style.cssText = 'width:74px;margin:3px auto 0;display:block';
        const ctx = canvas.getContext('2d');
        ctx.scale(4, 4);
        ctx.strokeStyle = '#1b483f';
        ctx.lineJoin = ctx.lineCap = 'round';
        ctx.lineWidth = 2.8;
        const path = new Path2D(dies[n]);
        ctx.stroke(path);
        // Inspect alpha only. The artwork has a transparent border for rotation.
        const sig = ctx.getImageData(0, 0, 256, 256).data;
        let pixels = 0,
          pad = 256;
        for (let i = 3; i < sig.length; i += 4) {
          if (!sig[i]) continue;
          const idx = i >> 2,
            x = idx % 256,
            y = idx >> 8;
          pixels++;
          pad = Math.min(pad, x, y, 255 - x, 255 - y);
        }
        const box = document.createElement('div'),
          small = document.createElement('div');
        small.textContent = String(n).padStart(3, '0');
        small.style.cssText = 'text-align:center;font:14px/20px monospace;color:#8e543a';
        box.style.cssText = 'border-right:1px dashed #0002;border-bottom:1px dashed #0002';
        box.append(canvas, small);
        document.body.append(box);
        results.push([n, pixels, pad]);
      }
      return results;
    },
    { dies, order: runningOrder },
  );
  if (process.env.WAYPOINT_STAMPS) await page.screenshot({ path: process.env.WAYPOINT_STAMPS, fullPage: true });
  console.log('Tightest', proof.sort((a, b) => a[2] - b[2]).slice(0, 8));
  console.log('First and last coverage', proof.sort((a, b) => a[1] - b[1])[0], proof.at(-1));
  assert.deepEqual(
    proof.filter(([, p, m]) => m < 7 || p < 4200 || p > 27500),
    [],
  );
} finally {
  await browser.close();
}
