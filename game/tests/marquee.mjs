import assert from 'node:assert/strict';

// Validate the first frame after an orientation change, before another
// animation tick. A reduced-motion player might never see a second frame.
export async function marquee(page) {
  const old = page.viewportSize();
  const layouts = [
    [1600, 900],
    [1440, 960],
    [1920, 800],
    [2048, 642],
    [1024, 768],
    [970, 880],
    [921, 842],
    [820, 1180],
    [768, 1024],
    [620, 550],
    [390, 844],
    [360, 640],
    [320, 568],
    [832, 390],
    [720, 415],
    [620, 320],
    [568, 320],
    [480, 300],
  ];
  const stats = [];
  for (const [width, height] of layouts) {
    await page.setViewportSize({ width, height });
    const notes = await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise(requestAnimationFrame);
      const notes = [];
      const { camera, platform, bus, profile } = g;
      const mark = (x, y, z) => {
        const a = bus.toWorld(x, y, z);
        const p = new waypoint.THREE.Vector3(a.x, a.y, a.z).project(camera);
        return [(innerWidth * (1 + p.x)) / 2, (innerHeight * (1 - p.y)) / 2];
      };
      const snapshot = [
        profile.unlocked,
        profile.best,
        profile.stamps,
        profile.settings.reduced,
        g.selected,
        g.time,
        waypoint.journey.pass.boarded,
      ];
      for (const unlocked of [1, 12]) {
        profile.unlocked = unlocked;
        profile.best = unlocked > 1 ? 1850 : 0;
        profile.stamps = unlocked > 1 ? new Set(['professor', 'plumber', 'officer']) : new Set();
        profile.settings.reduced = unlocked === 12;
        waypoint.journey.pass.boarded = unlocked > 1;
        g.selected = unlocked;
        g.showTitle();
        for (const t of [0, 12.8, 39]) {
          g.time = t;
          g.updateCamera(1 / 60, { x: 0, y: 0 });
          camera.updateMatrixWorld();
          const menu = waypoint.hud.screen;
          const view = menu.querySelector('.say-hello').getBoundingClientRect();
          const tag = menu.querySelector('.t-tag').getBoundingClientRect();
          const offer = menu.querySelector('.story-start').getBoundingClientRect();
          if (
            [tag, offer].some(
              (box) => box.bottom > view.top && box.top < view.bottom && box.right > view.left && box.left < view.right,
            )
          )
            notes.push('Pip behind copy');
          const centre = platform.pip.head.getWorldPosition(new waypoint.THREE.Vector3()).project(camera);
          const x = ((1 + centre.x) * innerWidth) / 2,
            y = ((1 - centre.y) * innerHeight) / 2;
          if (document.elementFromPoint(x, y)?.closest('button') !== menu.querySelector('.say-hello'))
            notes.push('Greeting away from Pip');
          for (const end of [-5.64, 5.64])
            for (const side of [-1.26, 1.26]) {
              const [x, y] = mark(side, 1.2, end);
              if (x < 0 || x > innerWidth || y < 0 || y > innerHeight)
                notes.push('Coach cropped (' + x.toFixed(1) + ', ' + y.toFixed(1) + ')');
            }
          for (const el of menu.querySelectorAll('.brand,h1,.t-tag,.night-select,button:not([hidden])')) {
            if (!el.getClientRects().length) continue;
            const rect = el.getBoundingClientRect();
            if (rect.x < 0 || rect.y < 0 || rect.right > innerWidth + 1 || rect.bottom > innerHeight + 1)
              notes.push('Outside ' + el.className);
            if (el.scrollWidth > el.clientWidth + 1)
              notes.push('Overflow ' + el.className + ' ' + (el.scrollWidth - el.clientWidth));
            if (
              el.tagName === 'BUTTON' &&
              document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)?.closest('button') !==
                el
            )
              notes.push('Covered ' + el.className);
          }
        }
      }
      [
        profile.unlocked,
        profile.best,
        profile.stamps,
        profile.settings.reduced,
        g.selected,
        g.time,
        waypoint.journey.pass.boarded,
      ] = snapshot;
      g.showTitle();
      return [...new Set(notes)];
    });
    if (notes.length) stats.push([width, height, notes]);
  }
  await page.setViewportSize(old);
  assert.deepEqual(stats, []);
  await page.evaluate(() => {
    g.snapCamera();
    waypoint.draw();
  });
  await page.locator('.say-hello').focus();
  await page.keyboard.press('Enter');
  const [angle, spread, night] = await page.evaluate(() => {
    waypoint.run(0.88);
    waypoint.draw();
    const { wings, feet } = g.platform.pip;
    return [wings[0].rotation.z, feet[1].position.x - feet[0].position.x, g.mode];
  });
  assert.equal(night, 'title');
  assert.ok(angle < -1.5 && spread > 0.22, 'Pip raises a wing with both feet planted');
  console.log(
    'Terminus ·',
    layouts.length,
    'layouts across two save states · framing, active controls and keyboard greeting',
  );
}
