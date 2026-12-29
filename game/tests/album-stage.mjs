import { shift } from './through-harness.mjs';
import { mkdir } from 'node:fs/promises';
import { mount } from './album-soundstage.mjs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
const path = process.env.WAYPOINT_ALBUM_EVIDENCE;
if (path) await mkdir(path, { recursive: true });
const offline = process.env.WAYPOINT_ALBUM_DISK;
await shift(async (p, url) => {
  const shot = async (name) => {
    if (path) {
      await p.evaluate(() => {
        window.waypoint.draw();
      });
      await p.screenshot({ path: resolve(path, name + '.png'), animations: 'disabled' });
    }
  };
  p.setDefaultTimeout(15000);
  await mount(p);
  await p.goto(url + '&night=1#songs/119', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.waypoint);
  const shelf = p.locator('dialog.night-shelf[open]');
  console.log(
    'Launch',
    await p.evaluate(() => [
      location.hash,
      document.querySelector('dialog.night-shelf')?.open,
      window.waypoint.city.night.library.count,
    ]),
  );
  await shelf.waitFor();
  await shot('shelf');
  await p.locator('[data-night="search"]').fill('117');
  assert.equal(await p.locator('[data-record]').count(), 1);
  await p.locator('[data-record="117"]').click();
  await p.locator('[data-night="search"]').fill('');
  await p.locator('[data-record="119"]').click();
  await p.locator('[data-night="seat"]').click();
  await p.waitForFunction(() => window.waypoint.city.night.conductor?.waiting);
  await p.evaluate(async () => {
    const { city: c, draw } = window.waypoint;
    await c.night.conductor.ready;
    draw();
  });
  const state = () =>
    p.evaluate(() => {
      const { city: c } = window.waypoint,
        d = c.duty,
        f = c.night.conductor?.frame;
      return {
        inTown: !f,
        n: f?.number,
        time: f?.time,
        mode: c.page,
        warning: c.night.conductor?.warning,
        scene: d?.voyage.landscape.substituted,
        preview: f?.preview,
        seat: c.night.saloon?.seated,
        position: d?.relief.position,
        cue: !!f?.cue,
        entrance: f?.blend,
        look: c.night.saloon?.looking,
        sim: d?.time,
      };
    });
  const run = (sec) =>
    p.evaluate((t) => {
      window.waypoint.run(t);
      window.waypoint.draw();
    }, sec);
  await run(7.6);
  console.log('Open', await state());
  await shot('start');
  await run(23);
  let s = await state();
  console.log('Passenger', s);
  assert.equal(s.mode, 'driving');
  assert.equal(s.n, 119);
  assert.equal(s.scene, true);
  if (offline) assert.equal(s.preview, false);
  assert.ok(s.seat && s.position === 'aisle');
  await shot('seat');
  await p.locator('[data-night="screen"]').click();
  await run(3);
  await shot('tv');
  // A pointer left on the TV button used to keep every overlay bright
  // for an entire song. Leave it there while aging the inactivity clock.
  await p.evaluate(() => {
    const { city: c, run } = window.waypoint;
    c.night.rail.seenMove = performance.now() - 7500;
    run(0.12);
  });
  const quietMode = async () =>
    p.evaluate(() =>
      ['.nr-strip', '.nr-view', '.ms-utility', '.ms-compass'].map((q) => {
        const el = document.querySelector(q);
        const style = getComputedStyle(el);
        return { q, opacity: Number(style.opacity), taps: style.pointerEvents };
      }),
    );
  await p.waitForTimeout(1380);
  const settled = await quietMode();
  console.log('Idle', settled);
  assert.ok(settled.every((e) => e.opacity === 0 && e.taps === 'none'));
  await shot('quiet');
  await p.mouse.move(420, 306);
  assert.ok((await quietMode()).some((e) => e.q === '.nr-view' && e.taps === 'auto'));
  await p.locator('[data-night="window"]').click();
  await run(3);
  await shot('window');
  const t = (await state()).time;
  await p.locator('[data-night="wheel"]').click();
  await run(2);
  s = await state();
  assert.ok(s.time > t);
  assert.equal(s.position, 'wheel');
  await shot('driver');
  await p.keyboard.press('n');
  console.log(
    'Launch',
    await p.evaluate(() => [
      location.hash,
      document.querySelector('dialog.night-shelf')?.open,
      window.waypoint.city.night.library.count,
    ]),
  );
  await shelf.waitFor();
  const stop = await state();
  await run(2);
  assert.equal((await state()).time, stop.time);
  await shot('library');
  await p.keyboard.press('Escape');
  await run(0.5);
  assert.equal((await state()).mode, 'driving');
  await p.evaluate(() => window.waypoint.city.night.conductor.seek(116.7));
  await run(0.05);
  await shot('caption');
  await p.locator('[data-night="switch"]').click();
  await run(7);
  await shot('back');
  await p.evaluate(() => {
    const player = window.waypoint.city.night.conductor;
    player.seek(player.frame.duration - 1);
  });
  await run(1.2);
  assert.equal((await state()).scene, false);
  assert.equal((await state()).inTown, true);
  await shot('home');
  const original = p.viewportSize();
  for (const [width, height] of [[1392,815],[390,844],[611,580],[610,556],[320,568],[844,390],[580,355],[1024,768]]) {
    await p.setViewportSize({width,height});
    const geometry = await p.evaluate(()=>{
      const box = (selector) => document.querySelector(selector).getBoundingClientRect();
      const speech=box('.ms-conversation');
      const controls=['.nr-view','.nr-strip'].map(box).filter(r=>r.height&&r.top>innerHeight/2);
      return {visible:speech.height>0, aboveBottom:Math.round(Math.min(...controls.map(r=>r.top))-speech.bottom),fits:speech.left>=0&&speech.right<=innerWidth};
    });
    assert.ok(geometry.visible && geometry.fits && geometry.aboveBottom >= 4 && Number.isFinite(geometry.aboveBottom), JSON.stringify({width,height,...geometry}));
  }
  await p.setViewportSize(original);
  await p.evaluate(() => window.waypoint.city.act('home'));
  assert.equal((await state()).mode, 'home');
  await shot('title');
  console.log('Album stage • film clock, seat/TV/street, cab, pause, shelf, return, teardown passed');
});
