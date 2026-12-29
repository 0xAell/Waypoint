import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { quietPage } from './quiet.mjs';

// Synchronous framebuffer pairs. Hold the simulation still, including
// the street film, so both passes have exactly the same camera and rain.
function pairs() {
  const { renderer, game, journey: j, input, run, draw } = window.waypoint;
  const R = renderer;
  const gl = R.getContext();
  function capture() {
    draw();
    const { calls, triangles } = R.info.render;
    const { drawingBufferWidth: w, drawingBufferHeight: h } = gl;
    const pixels = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    return { pixels, calls, triangles };
  }
  const rows = [];
  function compare(name) {
    const { scene, sightline: screen } = j.world;
    const visible = [];
    const narrow = screen.narrow;
    screen.narrow = () => {};
    let full;
    try {
      draw();
      full = capture();
      scene.traverse((o) => visible.push([o, o.visible]));
    } finally {
      screen.narrow = narrow;
    }
    const clipped = capture();
    if (visible.some(([o, flag]) => o.visible !== flag)) throw Error(name + ' changed a prop');
    let changed = 0;
    for (let k = 0; k < full.pixels.length; k++) if (Math.abs(full.pixels[k] - clipped.pixels[k]) > 3) changed++;
    if (changed > 4) throw Error(name + ' lost ' + changed + ' colour samples');
    if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) throw Error(name + ' interrupted');
    const saved = full.triangles - clipped.triangles;
    if (saved < 0 || clipped.calls > full.calls) throw Error(name + ' regressed');
    rows.push({ name, saved, draws: full.calls - clipped.calls });
  }
  if (game.tour) {
    game.tour.remove();
    game.tour = undefined;
  }
  j.pass.reset();
  j.enter();
  for (const t of [3.88, 5.3, 6.68, 7.2, 9.2, 12.8, 17.3]) {
    run(t - j.timer);
    compare('intro ' + t);
  }
  j.act('skip');
  for (const [x, z, yaw, pitch] of [
    [0, 4, 0, 0],
    [0, 4, Math.PI, 0],
    [2.58, 19, 0, 0],
    [2.58, 20, 1.5, 0],
    [10, 0, Math.PI, -0.35],
    [-10, 0, Math.PI, -0.35],
  ]) {
    j.act('walk');
    j.driver.reset({ x, z });
    j.world.snap = true;
    input.lookX = yaw;
    input.lookY = pitch;
    run(0.6);
    compare('walk ' + [x, z, yaw, pitch].join(','));
  }
  return rows;
}

function fidelity() {
  const { renderer: r, composer, budget, buffer, draw, game: g, journey: j } = window.waypoint;
  const gl = r.getContext();
  const initial = [];
  function sample() {
    draw();
    const { drawingBufferWidth: w, drawingBufferHeight: h } = gl;
    const pixels = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    let light = 0;
    for (let k = 0; k < pixels.length; k += 4) light += pixels[k] + pixels[k + 1] + pixels[k + 2];
    if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) throw Error('Lost graphics connection');
    if (!r.shadowMap.enabled || !g.profile.settings || g.profile.settings.eco) throw Error('Lighting switched');
    const t = composer.renderTarget2;
    if (w !== t.width || h !== t.height) throw Error('Mismatched effects');
    const view = j.world.camera;
    initial.push([
      w,
      h,
      Math.round(light / (3 * w * h)),
      r.info.programs.length,
      t.samples,
      view.position.x,
      view.position.y,
      view.position.z,
    ]);
  }
  sample();
  sample();
  for (const [fps, frames] of [
    [14, 240],
    [60, 1800],
  ]) {
    for (let n = 0; n < frames; n++)
      if (budget.frame(1 / fps, true)) {
        buffer();
        sample();
      }
  }
  return initial.slice(1);
}

const server = await createServer({
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 0, strictPort: true, open: false, hmr: false, watch: null },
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
  const page = await browser.newPage({ viewport: { width: 864, height: 496 } });
  const errors = [];
  page.setDefaultTimeout(180000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.addInitScript(quietPage);
  await page.addInitScript(() =>
    localStorage.setItem(
      'waypoint-profile-v1',
      JSON.stringify({ settings: { muted: true, radio: false, announce: false } }),
    ),
  );
  await page.goto(server.resolvedUrls.local[0] + '?manual');
  await page.waitForFunction(() => !!window.waypoint);
  assert.ok(
    await page.evaluate(() => {
      const { journey: j, game: g } = window.waypoint;
      for (let i = 0; i < 17; i++) j.scenery.build();
      return !j.world && !j.scenery.ready && g.mode === 'title' && !j.pass.boarded;
    }),
    'Fitting out the coach must leave the title and ticket untouched',
  );
  for (const [width, height] of [
    [864, 496],
    [468, 834],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(() => Math.abs(waypoint.game.camera.aspect - innerWidth / innerHeight) < 0.001);
    const rows = await page.evaluate(pairs);
    const best = Math.max(...rows.map((r) => r.saved));
    const draws = Math.max(...rows.map((r) => r.draws));
    console.log(width, height, rows.length, 'matched views, up to', best, 'triangles,', draws, 'calls saved');
    assert.ok(best > 100000 && draws > 20, 'No substantial savings');
  }
  const frame = await page.evaluate(fidelity);
  assert.equal(frame.length, 7);
  assert.ok(frame[3][0] < frame[0][0] * 0.68 && frame[3][4] === 0);
  for (const f of frame) {
    assert.ok(f[2] > 10 && Math.abs(f[2] - frame[0][2]) < 12, String(f));
    assert.equal(f[3], frame[0][3], 'No new shader programs');
    assert.deepEqual(f.slice(5), frame[0].slice(5), 'No camera pop');
  }
  assert.deepEqual(frame[6].slice(0, 2), frame[0].slice(0, 2));
  console.log('Sharpness recovered', frame.map((row) => row[0] + 'px').join(' → '));
  const resume = await page.evaluate(() => {
    const r = waypoint.renderer;
    window.resetView = r.getContext().getExtension('WEBGL_lose_context');
    if (!window.resetView) return;
    const { world, driver, phase } = waypoint.journey;
    window.resetView.loseContext();
    return [world.elapsed, driver.x, driver.z, phase];
  });
  if (resume) {
    await page.waitForSelector('#problem:not([hidden])');
    assert.ok(await page.evaluate(() => waypoint.journey.paused));
    await page.evaluate(() => waypoint.manual(false));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(360);
    await page.evaluate(() => {
      waypoint.manual(true);
      window.resetView.restoreContext();
    });
    await page.waitForFunction(() => document.querySelector('#problem').hidden);
    const reset = await page.evaluate(() => {
      const { journey: j, renderer: r } = waypoint;
      const { world, driver, phase } = j;
      const spot = [world.elapsed, driver.x, driver.z, phase];
      if (!j.paused || document.querySelector('#view').inert) throw Error('Pause state');
      j.pause(false);
      waypoint.run(0.1);
      waypoint.draw();
      const gl = r.getContext();
      const b = new Uint8Array(4 * 128 * 128);
      gl.readPixels(84, 155, 128, 128, gl.RGBA, gl.UNSIGNED_BYTE, b);
      let bright = 0;
      for (let k = 0; k < b.length; k += 4) if (b[k] + b[k + 1] + b[k + 2] > 39) bright++;
      return { spot, bright, error: gl.getError(), live: world.elapsed > spot[0] };
    });
    assert.deepEqual(reset.spot, resume);
    assert.equal(reset.error, 0);
    assert.ok(reset.bright > 500 && reset.live);
    console.log('Graphics context restored, same position and clock, animation resumed');
  } else console.warn('WEBGL_lose_context unavailable on this browser');
  // Reading a bus map shouldn't keep submitting a harbour behind the paper.
  // Exercise the real animation loop rather than the frame-step shortcut.
  const idle = await page.evaluate(async () => {
    const { journey: j, renderer } = waypoint;
    const frames = async (n) => {
      for (let k = 0; k < n; k++) await new Promise(requestAnimationFrame);
    };
    const sample = () => [j.world.elapsed, renderer.info.render.frame];
    j.act('walk');
    j.act('book');
    waypoint.manual(false);
    await frames(4);
    const map = sample();
    j.act('tab:4');
    await frames(5);
    const sheet = sample();
    window.dispatchEvent(new Event('resize'));
    await frames(5);
    const resize = sample();
    j.act('walk');
    await frames(7);
    const town = sample();
    waypoint.manual(true);
    return { map, sheet, resize, town };
  });
  assert.deepEqual(idle.map, idle.sheet, '3D clock or draw loop ran under the journal');
  assert.equal(idle.resize[0], idle.map[0], 'Resize advanced the clock');
  assert.ok(idle.resize[1] > idle.map[1], 'Resize failed to redraw');
  assert.ok(idle.town[0] > idle.map[0] && idle.town[1] > idle.resize[1], 'Return to play stalled');
  console.log('Journal · still while reading, redraw on resize and return to town');
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await server.close();
}
