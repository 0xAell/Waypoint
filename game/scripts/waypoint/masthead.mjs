// The game's 16:9 title card. Render a clean in-engine frame and pass
// the unlettered frame here. No external fonts, images or network requests.
import { readFile, mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { wordmark } from '../../src/waypoint/lettering.ts';
import { chromium } from 'playwright';
import { quietPage } from '../../tests/quiet.mjs';
import { lineMark } from '../../src/waypoint/terminus.ts';

const [still, out] = process.argv.slice(2);
if (!still || !out) throw new Error('Pass a frame from the Lantern Marsh camera and an output folder');
const directory = resolve(out);
await mkdir(directory, { recursive: true });
const file = async (path) => (await readFile(path)).toString('base64');
const photo = await file(still),
  family = await file('src/ui/type/fraunces-latin-wght-normal.woff2');
const mono = await file('node_modules/@fontsource/overpass-mono/files/overpass-mono-latin-600-normal.woff2');
const browser = await chromium.launch({ headless: true, args: ['--disable-gpu', '--mute-audio'] });
try {
  const page = await browser.newPage({ offline: true, viewport: { width: 1920, height: 1080 } });
  await page.addInitScript(quietPage);
  await page.goto('about:blank');
  const type = `
 @font-face{font-family:Fraunces;src:url(data:font/woff2;base64,${family});font-weight:100 900;}
 @font-face{font-family:Mono;src:url(data:font/woff2;base64,${mono});font-weight:600;}
 *{margin:0;box-sizing:border-box}
 body{background:#1a1016; color:#ffefd0; height:100vh;overflow:hidden}
 main{position:relative;width:100vw;height:100vh;isolation:isolate;}
 img,.dusk{position:absolute;width:100%;height:100%;inset:0;object-fit:cover;z-index:-2;}
 .dusk{z-index:-1;background:radial-gradient(ellipse at center 30%,transparent 44%,#02101a36),linear-gradient(transparent 51%,#180e14c9 83%,#160d12f5)}
 section{position:absolute;bottom:7.9%;left:0;width:100%;text-align:center;}
 h1{font-size:217px;}
 h1 svg{display:block;width:5.3em;height:auto;margin:auto;filter:drop-shadow(0 5px 9px #0f0809a6)}
 .rules{display:flex;justify-content:center;align-items:center;gap:29px;color:#ffcf85;}
 .rules svg{width:96px;height:auto;display:block;}
 .rules:before,.rules:after{content:'';width:306px;height:2px;background:linear-gradient(90deg,#e9bf7711,#e9bf77);}
 .rules:after{transform:rotate(180deg)}
 p{font:600 33px/1 Mono;color:#f1c784;letter-spacing:.235em;text-transform:uppercase;}
 .journey section{bottom:5.95%;}
 .journey h1{font-size:207px;}
 .journey p{margin-top:43px;font-size:30px;letter-spacing:.206em;}
 .crest section{bottom:8%;}
 .crest .rules{position:relative;margin-bottom:18px;}
 .crest p{display:none;}
 .place section{bottom:6.55%}
 .place h1{font-size:192px;}
 .place .rules{margin-bottom:22px;}
 .place .rules svg{width:76px;}
 .place .rules:before,.place .rules:after{width:139px}
 .place p{font-size:29px;letter-spacing:.18em}
 .place .rules{gap:22px;}
 `;
  await page.setContent(
    `<!doctype html><style>${type}</style><main><img src="data:image/jpeg;base64,${photo}" alt="A Line 13 bus crossing Lantern Marsh"><div class="dusk"></div><section><div class="rules">${lineMark}</div><h1>${wordmark('poster')}</h1><p>Drive the night bus</p></section></main>`,
  );
  await page.evaluate(async () => {
    await document.fonts.ready;
    await document.querySelector('img').decode();
  });
  for (const design of ['crest', 'journey', 'place']) {
    await page.evaluate((name) => {
      document.body.className = name;
      if (name === 'place') {
        const motto = document.querySelector('p');
        motto.textContent = 'Line 13';
        document.querySelector('.rules').append(motto);
      }
    }, design);
    await page.screenshot({ path: join(directory, design + '.jpg'), quality: 95 });
  }
} finally {
  await browser.close();
}
