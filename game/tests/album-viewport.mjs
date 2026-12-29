import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
import { mount } from './album-soundstage.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const path = process.env.WAYPOINT_ALBUM_EVIDENCE;
const browserSizes = [
  [1480, 900],
  [1280, 720],
  [1024, 768],
  [930, 645],
  [768, 1024],
  [768, 600],
  [414, 896],
  [393, 852],
  [360, 740],
  [320, 568],
  [852, 393],
  [740, 360],
  [568, 320],
  [479, 352],
  [414, 326],
  [390, 320],
  [320, 350],
  [400, 400],
  [353, 530],
];
const sizes = process.env.WAYPOINT_SIZES
  ? process.env.WAYPOINT_SIZES.split(' ').map((i) => i.split('x').map(Number))
  : browserSizes;
if (path) await mkdir(path, { recursive: true });
const failures = [];
await shift(
  async (page, url) => {
    await mount(page);
    await page.goto(url + '&layout=1#songs/119', { waitUntil: 'domcontentloaded' });
    await page.locator('dialog.night-shelf[open]').waitFor();
    const examine = async (context) => {
      for (const [width, height] of sizes) {
        const name = context + '-' + width + 'x' + height;
        await page.setViewportSize({ width, height });
        await page.evaluate(
          () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(null)))),
        );
        const issues = await page.evaluate(async (scene) => {
          await document.fonts.ready;
          const c = window.waypoint.city;
          c.settings.touch = innerWidth < 930;
          document.documentElement.classList.toggle('touch', c.settings.touch);
          window.waypoint.buffer();
          if (c.live) window.waypoint.run(0.13);
          window.waypoint.draw();
          const checks = [];
          const qa = (node, scope = '') => {
            const key = scope + ' ' + (node.dataset.night || node.getAttribute('aria-label') || node.className);
            const { width: w, height: h, left: l, right: r, bottom: b, top: t } = node.getBoundingClientRect();
            if (!w || !h || !node.checkVisibility()) return;
            if (t < -0.6 || l < -0.6 || b > innerHeight + 0.6 || r > innerWidth + 0.6)
              checks.push(key + ' offscreen ' + [l, t, r, b].map(Math.round));
            if (node.matches('button,input,select')) {
              const owner = document.elementFromPoint(l + w * 0.5, t + h * 0.5);
              if (!node.contains(owner)) checks.push(key + ' under ' + (owner?.className || owner?.tagName));
            }
          };
          for (const el of document.querySelectorAll(
            scene === 'shelf'
              ? 'dialog.night-shelf button:not([data-record]),dialog.night-shelf select,dialog.night-shelf input,.ns-post h2,.ns-song,.ns-details,.ns-desc,.ns-ticket'
              : '.night-rail button,.night-rail input,.nr-warning,.nr-copy,.nr-listen',
          ))
            qa(el);
          if (scene === 'shelf') {
            const box = document.querySelector('.ns-list');
            if (box.offsetHeight < 52) checks.push('No room to scroll through the songs ' + box.offsetHeight);
            const current = box.querySelector('[aria-current="true"]');
            if (
              !current ||
              current.getBoundingClientRect().bottom > box.getBoundingClientRect().bottom + 1 ||
              current.getBoundingClientRect().top < box.getBoundingClientRect().top - 1
            )
              checks.push('Choice scrolled out of view');
            if (box.scrollWidth > box.clientWidth + 1) checks.push('List overflows horizontally');
            const hero = document.querySelector('.ns-portrait');
            const kicker = hero.querySelector('.ns-ticket');
            if (
              kicker.checkVisibility() &&
              kicker.getBoundingClientRect().top < hero.getBoundingClientRect().top - 1
            )
              checks.push('Scene heading cut off');
            const art = hero.querySelector('img');
            if (!art || art.naturalWidth < 350) checks.push('Missing cover');
          } else {
            if (scene === 'seat' || scene === 'controls' || scene === 'seated-levels') {
              const bars = ['.nr-view', '.nr-strip', '.nr-listen']
                .map((k) => document.querySelector(k))
                .filter((x) => x.checkVisibility());
              for (const [i, a] of bars.entries())
                for (const b of bars.slice(i + 1)) {
                  const x = a.getBoundingClientRect(),
                    y = b.getBoundingClientRect();
                  if (
                    Math.min(x.right, y.right) > Math.max(x.left, y.left) + 0.5 &&
                    Math.min(x.bottom, y.bottom) > Math.max(x.top, y.top) + 0.5
                  )
                    checks.push(a.className + ' overlaps ' + b.className);
                }
            }
            // A click can still pass through lettered glass while it hides an
            // indicator. Also test visible surfaces, including a two-line read.
            if (scene === 'driver') {
              const copy = document.querySelector('.nr-copy');
              const original = [...copy.childNodes],
                hidden = copy.hidden;
              copy.hidden = false;
              const fixture = 'Keep the last warm light in sight\nwhile we follow the winter river home.';
              copy.replaceChildren(
                ...fixture.split(/(\s+)/).map((word) => {
                  if (word.trim() === '') return word;
                  const span = document.createElement('span');
                  span.textContent = word;
                  return span;
                }),
              );
              if (copy.scrollWidth > copy.clientWidth + 1) checks.push('Caption words outside the reading surface');
              const b = copy.getBoundingClientRect();
              const overlap = (a, b) =>
                Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
                Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
              for (const selector of ['.ms-instruments', '.ms-commands', '.ms-routine', '.ms-touch', '.nr-strip']) {
                for (const el of document.querySelectorAll(selector)) {
                  if (el.checkVisibility() && overlap(el.getBoundingClientRect(), b))
                    checks.push('Caption hides ' + selector);
                }
              }
              if (b.top < innerHeight * 0.48) checks.push('Caption in forward sightline');
              const prompt = document.querySelector('.ms-routine');
              const note = document.querySelector('.ms-note');
              const children = [prompt.querySelector('.ms-live-read'), prompt.querySelector('.ms-explain')];
              const old = children.map((el) => [...el.childNodes]);
              const shown = [prompt.hidden, note.hidden];
              prompt.hidden = false;
              children[0].textContent = 'Assisted boarding';
              children[1].textContent = 'The front plate will stow when clear';
              for (const withNote of [false, true]) {
                note.hidden = !withNote;
                for (const box of withNote ? [prompt, note] : [prompt]) {
                  if (!box.checkVisibility()) continue;
                  const bounds = box.getBoundingClientRect();
                  for (const el of document.querySelectorAll(
                    '.ms-instruments, .ms-commands, .ms-touch, .nr-strip, .ms-utility, .nr-copy',
                  )) {
                    if (el.checkVisibility() && overlap(bounds, el.getBoundingClientRect()))
                      checks.push(
                        box.classList[0] + ' overlaps ' + el.classList[0] + (withNote ? ' with note' : ''),
                      );
                  }
                }
              }
              [prompt.hidden, note.hidden] = shown;
              children.forEach((el, i) => el.replaceChildren(...old[i]));
              copy.replaceChildren(...original);
              copy.hidden = hidden;
            }
            const controls = document.querySelectorAll('#manhattan button');
            for (const b of controls) {
              if (!b.checkVisibility() || b.disabled || getComputedStyle(b).pointerEvents === 'none') continue;
              const r = b.getBoundingClientRect();
              if (!r.width || !r.height) continue;
              const test = document.elementFromPoint(r.left + r.width * 0.5, r.top + r.height * 0.5);
              if (test?.closest('.night-rail'))
                checks.push('Cab button covered ' + (b.dataset.city || b.textContent.slice(0, 18)));
            }
          }
          return checks;
        }, context);
        if (path && (!process.env.WAYPOINT_LAYOUT_FAST || issues.length))
          await page.screenshot({ path: resolve(path, name + '.png'), animations: 'disabled' });
        if (issues.length) {
          console.log(name, issues.join('; '));
          failures.push({ name, issues });
        }
      }
    };
    await page.waitForFunction(() => document.querySelector('.ns-plate img')?.complete);
    await examine('shelf');
    await page.setViewportSize({ width: 1256, height: 812 });
    await page.locator('[data-night=seat]').click();
    await page.evaluate(async () => {
      const p = waypoint.city.night.conductor;
      await p.ready;
      waypoint.run(27);
      p.seek(24);
      waypoint.run(0.1);
      waypoint.draw();
    });
    assert.equal(await page.evaluate(() => waypoint.city.night.saloon.seated), true);
    await examine('seat');
    await page.locator('[data-night=scope]').click();
    await examine('controls');
    await page.locator('[data-night=levels]').click();
    await examine('seated-levels');
    await page.locator('[data-night=levelsDone]').click();
    await page.locator('[data-night=scope]').click();
    await page.locator('[data-night=wheel]').click();
    await page.evaluate(() => {
      waypoint.run(2);
      waypoint.draw();
    });
    await examine('driver');
    await page.locator('[data-night=scope]').click();
    await examine('mix');
    await page.locator('[data-night=levels]').click();
    await examine('drive-levels');
    if (path) await writeFile(resolve(path, 'layout.json'), JSON.stringify(failures, null, 2));
    assert.equal(failures.length, 0, 'Layout issues');
    console.log(sizes.length * 7 + ' song layouts clear');
  },
  {},
  true,
);
