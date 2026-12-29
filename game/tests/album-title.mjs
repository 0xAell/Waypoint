import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { shift } from './through-harness.mjs';

const out = process.env.WAYPOINT_ALBUM_EVIDENCE;
const sizes = (
  process.env.WAYPOINT_TITLE_SIZES ||
  `2048x642 1920x800 2550x720 3440x650 2866x680 2240x612
1536x864 1440x900 1366x768 1280x720 1280x600 1280x562 1366x610 2048x560 1120x408 1920x500
980x780 818x666 730x610 820x1180 768x1024 620x550 390x844 360x640 320x568 832x390 720x415 620x320
568x320 480x300 1200x380 680x300 640x360 393x852 1440x375 1024x390 853x320 960x300`
)
  .trim()
  .split(/\s+/);
if (out) await mkdir(out, { recursive: true });
await shift(async (page) => {
  await page.evaluate(() => {
    waypoint.manual(true);
    waypoint.game.audio.setMuted(true);
    waypoint.game.audio.announce = false;
  });
  const problems = [];
  for (const size of sizes) {
    const [width, height] = size.split('x').map(Number);
    await page.setViewportSize({ width, height });
    const shot =
      out &&
      (process.env.WAYPOINT_TITLE_PHOTOS || '2048x642 1440x900 390x844 568x320 3440x650 320x568 960x300')
        .split(' ')
        .includes(size);
    const result = await page.evaluate(async (draw) => {
      const g = waypoint.game,
        p = g.profile,
        notes = [];
      for (const night of [1, 12]) {
        p.unlocked = g.selected = night;
        p.best = night === 12 ? 1850 : 0;
        p.stamps = night === 12 ? new Set(['professor', 'plumber', 'officer']) : new Set();
        p.settings.reduced = waypoint.journey.pass.boarded = night > 1;
        g.showTitle();
        await document.fonts.ready;
        await new Promise(requestAnimationFrame);
        g.time = 12.8;
        g.updateCamera(1 / 60, { x: 0, y: 0 });
        g.camera.updateMatrixWorld();
        if (draw && night === 12) waypoint.draw();
        const menu = waypoint.hud.screen;
        if (!menu.querySelector('.night-start')?.getClientRects().length) notes.push('Missing album');
        for (const el of menu.querySelectorAll('.brand,h1,.t-tag,.night-select,button:not([hidden])')) {
          if (!el.getClientRects().length) continue;
          const b = el.getBoundingClientRect(),
            id = night + ' ' + (el.className || el.tagName);
          if (b.x < -0.5 || b.y < -0.5 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1)
            notes.push(id + ' cropped ' + [b.x, b.y, b.right, b.bottom].map(Math.round));
          if (el.scrollWidth > el.clientWidth + 1)
            notes.push(id + ' overflow ' + (el.scrollWidth - el.clientWidth));
          if (
            el.tagName === 'BUTTON' &&
            document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)?.closest('button') !== el
          )
            notes.push(id + ' covered');
        }
      }
      return notes;
    }, Boolean(shot));
    if (result.length) problems.push([size, result]);
    if (shot) await page.screenshot({ path: out + '/' + size + '.jpg', quality: 90 });
  }
  for (const [size, notes] of problems) console.log(size, ...notes);
  console.log(sizes.length * 2, 'departures ·', problems.length, 'sizes with clipping or blocked actions');
  assert.equal(problems.length, 0);
});
