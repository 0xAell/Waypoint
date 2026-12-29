// Test actual message lengths and button bounds with the local fonts.
// This is the last test in a disposable browser profile.
export async function portraitScreens(page) {
  const sizes = [
    [1280, 800],
    [390, 844],
    [320, 568],
    [568, 320],
    [844, 390],
    [820, 1180],
    [768, 768],
    [1024, 768],
    [1920, 1080],
  ];
  let samples = 0;
  await page.addStyleTag({ content: '.story *{animation:none!important;transition:none!important}' });
  await page.evaluate(async () => {
    j.pass.reset();
    j.enter();
    j.act('skip');
    j.pass.stage = 3;
    j.world.focus = j.npc = 0;
    j.world.set('talk');
    j.dialog(['hello', 'memory'], 'help');
    await document.fonts.ready;
  });
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    samples += await page.evaluate(async () => {
      const { cast } = await import('/src/story/route.ts');
      const { lines } = await import('/src/story/lines.ts');
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const w = j.world,
        v = new waypoint.THREE.Vector3(),
        c = w.camera;
      let frames = 0;
      for (let i = 0; i < cast.length; i++) {
        const n = cast[i];
        for (const key of ['hello', 'memory', 'hint', 'scarf', 'solved', 'relic', 'after']) {
          if (!(key in lines[n.id])) continue;
          const after = ['solved', 'relic', 'after'].includes(key);
          const last = ['hint', 'relic', 'after'].includes(key);
          const result = !after ? 'help' : key === 'after' ? 'after' : 'reward';
          w.set('talk');
          w.focus = j.npc = i;
          if (after) j.pass.served.add(i);
          else j.pass.served.delete(i);
          j.dialog(last ? [key] : [key, after ? 'relic' : 'hint'], result);
          w.since = 6.438;
          w.portrait.step(key === 'relic' ? 1.395 : 4.11, false, i);
          w.snap = true;
          w.update(1 / 60, false);
          const m = j.content.querySelector('.speak-box'),
            rect = m.getBoundingClientRect();
          function expect(ok, issue) {
            if (!ok) throw Error(n.name + ' / ' + key + ' ' + innerWidth + ' × ' + innerHeight + ' ' + issue);
          }
          expect(
            m.scrollHeight <= m.clientHeight + 1 && m.scrollWidth <= m.clientWidth + 1,
            'text overflows the card',
          );
          expect(rect.top > 0 && rect.left > 0, 'card outside screen');
          for (const item of m.querySelectorAll('button')) {
            const target = item.getBoundingClientRect();
            expect(
              target.width >= 27 &&
                target.height >= 30 &&
                target.right < rect.right + 1 &&
                target.bottom < rect.bottom + 1,
              'unreachable choice ' + item.dataset.do,
            );
          }
          const actor = w.locals[i];
          actor.body.root.updateMatrixWorld(true);
          const face = i === 8 && after ? actor.body.extras.pumpkin : actor.body.head;
          face.getWorldPosition(v);
          if (i === 8 && !after) v.y = 1.645;
          v.project(c);
          const x = 0.5 * innerWidth * (1 + v.x),
            y = 0.5 * innerHeight * (1 - v.y);
          expect(x > 0 && y > 0 && (x < rect.left - 14 || y < rect.top - 18), 'speaker covered');
          v.set(n.x, i === 8 && !after ? 1.765 : actor.h, n.z).project(c);
          expect(v.y < 0.921, 'no headroom ' + v.y + ' ' + actor.h);
          if (key === 'relic') {
            const gift = actor.gift.parcel;
            expect(gift?.visible, 'gift missing');
            const mat = new waypoint.THREE.Matrix4(),
              proj = new waypoint.THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
            let margin = Infinity;
            gift.traverse((o) => {
              if (!o.isMesh) return;
              mat.multiplyMatrices(proj, o.matrixWorld);
              const { position } = o.geometry.attributes;
              for (let k = 0; k < position.count; k++) {
                v.fromBufferAttribute(position, k).applyMatrix4(mat);
                const u = ((1 + v.x) * innerWidth) / 2,
                  t = ((1 - v.y) * innerHeight) / 2;
                margin = Math.min(
                  margin,
                  u,
                  t,
                  innerWidth - u,
                  innerHeight - t,
                  Math.max(rect.left - u, rect.top - t),
                );
              }
            });
            expect(margin >= 5 && Number.isFinite(margin), 'gift covered ' + margin);
          }
          expect(Math.abs(c.aspect - innerWidth / innerHeight) < 1e-4, 'stale aspect ratio');
          frames++;
        }
      }
      return frames;
    });
  }
  return { samples, sizes: sizes.length };
}
