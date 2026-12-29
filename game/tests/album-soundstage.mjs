import { readFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

/** Supply the exact locally packed catalogue to Vite without ever serving
 * the containing folder. Only an on-demand request for a known disc is
 * fulfilled. The through-harness owns the silent browser and the clock. */
export async function mount(page, root = process.env.WAYPOINT_ALBUM_DISK, portraits = process.env.WAYPOINT_PORTRAITS) {
  const data = {};
  if (root) {
    const sheet = await readFile(resolve(root, 'Play.html'), 'utf8');
    for (const tag of ['waypoint-programme', 'waypoint-gallery']) {
      const body = sheet.match(new RegExp('id="' + tag + '">(.+?)</script>'))?.[1];
      if (body) data[tag] = body;
    }
    assert(data['waypoint-programme']);
    await page.route('**/Records/*.js', (route) => {
      const name = route.request().url().split('/').at(-1);
      if (!/^[a-zA-Z0-9_-]+\.js$/.test(name)) return route.abort();
      return route.fulfill({ path: resolve(root, 'Records', name), contentType: 'text/javascript' });
    });
  }
  if (portraits) {
    const gallery = [];
    for (const file of await readdir(portraits))
      if (/^\d{3}\.webp$/.test(file)) gallery.push(Number(file.slice(0, 3)));
    data['waypoint-gallery'] = JSON.stringify(gallery);
  }
  if (portraits || data['waypoint-gallery']) {
    const folder = portraits || resolve(root, 'Views');
    await page.route('**/Views/*.webp', (route) => {
      const file = route.request().url().split('/').at(-1);
      if (!/^\d{3}\.webp$/.test(file)) return route.abort();
      return route.fulfill({ path: resolve(folder, file), contentType: 'image/webp' });
    });
  }
  await page.addInitScript((content) => {
    if (typeof document !== 'undefined')
      document.addEventListener('readystatechange', () => {
        if (document.readyState !== 'interactive') return;
        for (const [id, text] of Object.entries(content)) {
          if (document.getElementById(id)) continue;
          const el = document.createElement('script');
          el.type = 'application/json';
          el.id = id;
          el.textContent = text;
          document.head.append(el);
        }
      });
  }, data);
}
