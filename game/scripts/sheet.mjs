// Render local game models into small transparent WebP contact sheets.
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { writeFileSync } from 'node:fs';
import { quietPage } from '../tests/quiet.mjs';

export async function bake(dest, module, source, draw) {
  const server = await createServer({
    logLevel: 'error',
    server: { host: '127.0.0.1', port: 0, strictPort: true, open: false, hmr: false, ws: false, watch: null },
  });
  let browser;
  try {
    await server.listen();
    browser = await chromium.launch({
      headless: true,
      args: [
        '--mute-audio',
        ...(process.platform === 'darwin' ? ['--enable-gpu', '--use-angle=metal'] : ['--enable-unsafe-swiftshader']),
      ],
    });
    const page = await browser.newPage();
    await page.addInitScript(quietPage);
    page.on('pageerror', (err) => console.error(err));
    page.on('console', (msg) => {
      if (['log', 'error'].includes(msg.type())) console.log(msg.text().slice(0, 280));
    });
    const gallery = `<!DOCTYPE html><html><body><script type="module">
    import * as T from 'three';
    import {${source}} from '${module}';
    window.plate = (${draw.toString()})(T,${source});
  </script></body></html>`;
    const self = '/contact-sheet.html';
    // This disposable sheet is rendered once. Omit the live-reload client.
    const html = (await server.transformIndexHtml(self, gallery)).replace(
      '<script type="module" src="/@vite/client"></script>',
      '',
    );
    await page.route('**' + self, (route) => route.fulfill({ status: 200, contentType: 'text/html', body: html }));
    await page.goto(server.resolvedUrls.local[0] + self.slice(1));
    const uri = await page.evaluate(() => window.plate);
    const galleryFiles = typeof uri === 'string' ? { [dest]: uri } : uri;
    if (!galleryFiles?.[dest]) throw Error('No contact sheet');
    for (const [name, encoded] of Object.entries(galleryFiles)) {
      if (
        !/^[a-z0-9-]+\.(webp|png)$/.test(name) ||
        !encoded.startsWith('data:image/' + name.split('.').pop() + ';base64,')
      )
        throw Error('Invalid format for ' + name);
      const bytes = Buffer.from(encoded.split(',')[1], 'base64');
      writeFileSync(new URL('../public/' + name, import.meta.url), bytes);
      console.log(name + ' · ' + bytes.length + ' bytes');
    }
  } finally {
    await browser?.close();
    await server.close();
  }
}
